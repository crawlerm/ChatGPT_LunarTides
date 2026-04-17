import type {
  DrawableLabel,
  DrawablePrimitive,
  LunarTidesColour,
  LunarTidesObjectRow,
  RendererOutput,
  ResolvedObjectGeometry
} from "@/lib/lunartides-schema";

type Point = { x: number; y: number };
type EllipseAggregate = { major: number; minor: number; rotation: number };

function toRadians(degrees: number) {
  return (degrees * Math.PI) / 180;
}

function normalizeRotation(rotation: number) {
  return ((rotation % 360) + 360) % 360;
}

function normalizeEllipseRotation(rotation: number) {
  return ((rotation % 180) + 180) % 180;
}

function rotatePoint(point: Point, degrees: number): Point {
  const radians = toRadians(degrees);
  const cos = Math.cos(radians);
  const sin = Math.sin(radians);

  return {
    x: point.x * cos - point.y * sin,
    y: point.x * sin + point.y * cos
  };
}

function isVisible(object: LunarTidesObjectRow, displayRotation: number) {
  if (object.VisibleFrom <= object.VisibleTo) {
    return displayRotation >= object.VisibleFrom && displayRotation <= object.VisibleTo;
  }

  return displayRotation >= object.VisibleFrom || displayRotation <= object.VisibleTo;
}

function resolveColourMap(colours: LunarTidesColour[]) {
  return new Map(colours.map((colour) => [colour.ColourName, colour.ColourCode]));
}

export function getDisplayRotation(masterRotation: number) {
  return normalizeRotation(masterRotation);
}

export function getDateTime(masterRotation: number) {
  const safeRotation = Number.isFinite(masterRotation) ? masterRotation : 0;
  const totalDays = Math.floor(safeRotation / 360);
  const dayDegrees = normalizeRotation(safeRotation);
  const totalMinutes = Math.round((dayDegrees / 360) * 1440);
  const hours = Math.floor(totalMinutes / 60) % 24;
  const minutes = totalMinutes % 60;

  return `${String(totalDays).padStart(3, "0")}-${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}

export function getMasterRotationFromDateTime(dateTime: string) {
  const match = /^(\d+)-(\d{2}):(\d{2})$/.exec(dateTime.trim());

  if (!match) {
    return 0;
  }

  const [, dayText, hourText, minuteText] = match;
  const days = Number(dayText);
  const hours = Number(hourText);
  const minutes = Number(minuteText);
  const fractionalDay = (hours * 60 + minutes) / 1440;

  return (days + fractionalDay) * 360;
}

export function getMasterRotationFromObjectAngle(
  currentMasterRotation: number,
  object: Pick<LunarTidesObjectRow, "InitialRotation" | "RotationRate" | "OrbitRadius" | "X" | "Y">,
  targetAngle: number
) {
  if (!Number.isFinite(targetAngle) || object.RotationRate === 0) {
    return null;
  }

  const dragOffset = (Math.atan2(object.Y, object.OrbitRadius + object.X) * 180) / Math.PI;
  const desiredObjectAngle = targetAngle - dragOffset;
  const baseMasterRotation = (object.InitialRotation - desiredObjectAngle) / object.RotationRate;
  const period = 360 / Math.abs(object.RotationRate);

  if (!Number.isFinite(baseMasterRotation) || !Number.isFinite(period) || period === 0) {
    return null;
  }

  const nearestPeriodCount = Math.round((currentMasterRotation - baseMasterRotation) / period);
  return baseMasterRotation + nearestPeriodCount * period;
}

export function buildRendererOutput(
  objects: LunarTidesObjectRow[],
  colours: LunarTidesColour[],
  masterRotation: number
): RendererOutput {
  const colourMap = resolveColourMap(colours);
  const objectMap = new Map(objects.map((object) => [object.Name, object]));
  const geometryByName = new Map<string, ResolvedObjectGeometry>();
  const displayRotation = getDisplayRotation(masterRotation);

  function resolveGeometry(object: LunarTidesObjectRow, stack: string[] = []): ResolvedObjectGeometry {
    const cached = geometryByName.get(object.Name);

    if (cached) {
      return cached;
    }

    if (stack.includes(object.Name)) {
      throw new Error(`Anchor cycle detected: ${[...stack, object.Name].join(" -> ")}`);
    }

    const anchorGeometry = object.Anchor ? objectMap.get(object.Anchor) : null;
    const resolvedAnchor = anchorGeometry ? resolveGeometry(anchorGeometry, [...stack, object.Name]) : null;
    const anchorX = resolvedAnchor?.finalX ?? 0;
    const anchorY = resolvedAnchor?.finalY ?? 0;
    const objectAngle = object.InitialRotation - object.RotationRate * masterRotation;
    const orbitX = anchorX + object.OrbitRadius * Math.cos(toRadians(objectAngle));
    const orbitY = anchorY + object.OrbitRadius * Math.sin(toRadians(objectAngle));
    const rotatedOffset = rotatePoint({ x: object.X, y: object.Y }, objectAngle);
    const finalX = orbitX + rotatedOffset.x;
    const finalY = orbitY + rotatedOffset.y;
    const geometry: ResolvedObjectGeometry = {
      object,
      visible: isVisible(object, displayRotation),
      anchorX,
      anchorY,
      objectAngle,
      orbitX,
      orbitY,
      finalX,
      finalY,
      resolvedColourCode: object.Colour ? colourMap.get(object.Colour) ?? null : null
    };

    geometryByName.set(object.Name, geometry);
    return geometry;
  }

  const geometry = objects.map((object) => resolveGeometry(object));
  const drawables = geometry
    .filter((entry) => entry.visible)
    .sort((a, b) => a.object.LayerOrder - b.object.LayerOrder)
    .map((entry) => ({
      objectName: entry.object.Name,
      primitive: createPrimitive(entry, geometryByName),
      label: createLabel(entry),
      layerOrder: entry.object.LayerOrder,
      transparency: entry.object.Transparency,
      fillStyle: entry.object.FillStyle,
      strokeStyle: entry.object.StrokeStyle,
      strokeWidth: entry.object.StrokeWidth,
      colourCode: entry.resolvedColourCode
    }));

  return {
    geometry,
    drawables
  };
}

function createPrimitive(
  entry: ResolvedObjectGeometry,
  geometryByName: Map<string, ResolvedObjectGeometry>
): DrawablePrimitive {
  const { object, finalX, finalY, orbitX, orbitY, objectAngle } = entry;

  switch (object.Shape) {
    case "Point":
      return { kind: "Point", x: finalX, y: finalY };
    case "Line":
      if (object.Name === "CBulgeMaxisLine") {
        const aggregate = deriveCombinedBulge(entry, geometryByName);

        if (aggregate) {
          const halfLength = object.Dim1 / 2;
          const angleRadians = toRadians(aggregate.rotation);

          return {
            kind: "Line",
            x1: finalX - halfLength * Math.cos(angleRadians),
            y1: finalY - halfLength * Math.sin(angleRadians),
            x2: finalX + halfLength * Math.cos(angleRadians),
            y2: finalY + halfLength * Math.sin(angleRadians)
          };
        }
      }

      return {
        kind: "Line",
        x1: orbitX,
        y1: orbitY,
        x2: orbitX + object.Dim1 * Math.cos(toRadians(objectAngle)),
        y2: orbitY + object.Dim1 * Math.sin(toRadians(objectAngle))
      };
    case "Circle":
      return { kind: "Circle", cx: finalX, cy: finalY, radius: object.Dim1 };
    case "Ellipse":
      if (object.Name === "CombinedBulge") {
        // SunBulge and MoonBulge keep their own fixed axes from Dim1/Dim2.
        // CombinedBulge is the derived aggregate ellipse for their current relative rotation.
        const aggregate = deriveCombinedBulge(entry, geometryByName);

        if (aggregate) {
          return {
            kind: "Ellipse",
            cx: finalX,
            cy: finalY,
            radiusX: aggregate.major,
            radiusY: aggregate.minor,
            rotation: aggregate.rotation
          };
        }
      }

      return {
        kind: "Ellipse",
        cx: finalX,
        cy: finalY,
        radiusX: object.Dim1,
        radiusY: object.Dim2,
        rotation: objectAngle
      };
    case "Rectangle":
      return {
        kind: "Rectangle",
        x: finalX - object.Dim1 / 2,
        y: finalY - object.Dim2 / 2,
        width: object.Dim1,
        height: object.Dim2,
        rotation: objectAngle,
        text: object.ExtraText
      };
    case "Image":
      return {
        kind: "Image",
        x: finalX - object.Dim1 / 2,
        y: finalY - object.Dim2 / 2,
        width: object.Dim1,
        height: object.Dim2,
        rotation: objectAngle,
        imageUrl: object.ImageUrl ?? ""
      };
  }
}

function deriveCombinedBulge(
  _combined: ResolvedObjectGeometry,
  geometryByName: Map<string, ResolvedObjectGeometry>
): EllipseAggregate | null {
  const sunBulge = geometryByName.get("SunBulge");
  const moonBulge = geometryByName.get("MoonBulge");

  if (!sunBulge || !moonBulge || sunBulge.object.Shape !== "Ellipse" || moonBulge.object.Shape !== "Ellipse") {
    return null;
  }

  return aggregateEllipses([
    {
      major: sunBulge.object.Dim1,
      minor: sunBulge.object.Dim2,
      rotation: sunBulge.objectAngle
    },
    {
      major: moonBulge.object.Dim1,
      minor: moonBulge.object.Dim2,
      rotation: moonBulge.objectAngle
    }
  ]);
}

function aggregateEllipses(
  ellipses: Array<{ major: number; minor: number; rotation: number }>
): EllipseAggregate {
  const aggregate = ellipses.reduce(
    (accumulator, ellipse) => {
      const radians = toRadians(ellipse.rotation * 2);

      return {
        majorSum: accumulator.majorSum + ellipse.major,
        minorSum: accumulator.minorSum + ellipse.minor,
        vectorX: accumulator.vectorX + ellipse.major * Math.cos(radians),
        vectorY: accumulator.vectorY + ellipse.major * Math.sin(radians)
      };
    },
    { majorSum: 0, minorSum: 0, vectorX: 0, vectorY: 0 }
  );

  const resultant = Math.sqrt(aggregate.vectorX ** 2 + aggregate.vectorY ** 2);

  return {
    major: (aggregate.majorSum + resultant) / 2,
    minor: Math.max(aggregate.minorSum / 2, (aggregate.majorSum - resultant) / 2),
    rotation: normalizeEllipseRotation(Math.atan2(aggregate.vectorY, aggregate.vectorX) * (90 / Math.PI))
  };
}

function createLabel(entry: ResolvedObjectGeometry): DrawableLabel | null {
  const { object, finalX, finalY, orbitX, orbitY, objectAngle } = entry;

  if (!object.LabelVisible) {
    return null;
  }

  let x = finalX + object.LabelDx;
  let y = finalY + object.LabelDy;

  if (object.Shape === "Line") {
    x = orbitX + object.Dim1 * Math.cos(toRadians(objectAngle)) + object.LabelDx;
    y = orbitY + object.Dim1 * Math.sin(toRadians(objectAngle)) + object.LabelDy;
  }

  if (object.Shape === "Circle") {
    x = finalX - 10 + object.LabelDx;
    y = finalY + object.LabelDy;
  }

  return {
    text: object.Name,
    x,
    y,
    textAlign: object.TextAlign
  };
}
