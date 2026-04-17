import { defaultColours, defaultObjects } from "@/lib/default-objects";
import { buildRendererOutput, getMasterRotationFromObjectAngle } from "@/lib/renderer";

describe("buildRendererOutput", () => {
  it("derives CombinedBulge from the solar and lunar bulges", () => {
    const initialOutput = buildRendererOutput(defaultObjects, defaultColours, 0);
    const rotatedOutput = buildRendererOutput(defaultObjects, defaultColours, 90);
    const referenceObject = defaultObjects.find((object) => object.Name === "CombinedBulge")!;
    const initialCombined = initialOutput.drawables.find((drawable) => drawable.objectName === "CombinedBulge");
    const rotatedCombined = rotatedOutput.drawables.find((drawable) => drawable.objectName === "CombinedBulge");

    expect(initialCombined?.primitive.kind).toBe("Ellipse");
    expect(rotatedCombined?.primitive.kind).toBe("Ellipse");

    if (initialCombined?.primitive.kind !== "Ellipse" || rotatedCombined?.primitive.kind !== "Ellipse") {
      throw new Error("CombinedBulge was not rendered as an ellipse.");
    }

    expect(initialCombined.primitive.radiusX).not.toBeCloseTo(referenceObject.Dim1, 4);
    expect(initialCombined.primitive.radiusY).not.toBeCloseTo(referenceObject.Dim2, 4);
    expect(rotatedCombined.primitive.rotation).not.toBeCloseTo(initialCombined.primitive.rotation, 4);
    expect(rotatedCombined.primitive.radiusX).not.toBeCloseTo(initialCombined.primitive.radiusX, 4);
  });

  it("adds aligned bulges linearly on the major and minor axes", () => {
    const alignedObjects = defaultObjects.map((object) => {
      if (object.Name === "SunBulge" || object.Name === "MoonBulge") {
        return { ...object, InitialRotation: 0, RotationRate: 0 };
      }

      return object;
    });
    const alignedOutput = buildRendererOutput(alignedObjects, defaultColours, 0);
    const combined = alignedOutput.drawables.find((drawable) => drawable.objectName === "CombinedBulge");
    const sun = alignedObjects.find((object) => object.Name === "SunBulge")!;
    const moon = alignedObjects.find((object) => object.Name === "MoonBulge")!;

    if (combined?.primitive.kind !== "Ellipse") {
      throw new Error("CombinedBulge was not rendered as an ellipse.");
    }

    expect(combined.primitive.radiusX).toBeCloseTo(sun.Dim1 + moon.Dim1, 4);
    expect(combined.primitive.radiusY).toBeCloseTo((sun.Dim2 + moon.Dim2) / 2, 4);
  });

  it("uses cosine superposition for the combined major axis", () => {
    const output = buildRendererOutput(defaultObjects, defaultColours, 0);
    const sun = defaultObjects.find((object) => object.Name === "SunBulge")!;
    const moon = defaultObjects.find((object) => object.Name === "MoonBulge")!;
    const combined = output.drawables.find((drawable) => drawable.objectName === "CombinedBulge");
    const sunVector = {
      x: sun.Dim1 * Math.cos((2 * sun.InitialRotation * Math.PI) / 180),
      y: sun.Dim1 * Math.sin((2 * sun.InitialRotation * Math.PI) / 180)
    };
    const moonVector = {
      x: moon.Dim1 * Math.cos((2 * moon.InitialRotation * Math.PI) / 180),
      y: moon.Dim1 * Math.sin((2 * moon.InitialRotation * Math.PI) / 180)
    };
    const resultant = Math.sqrt((sunVector.x + moonVector.x) ** 2 + (sunVector.y + moonVector.y) ** 2);

    if (combined?.primitive.kind !== "Ellipse") {
      throw new Error("CombinedBulge was not rendered as an ellipse.");
    }

    expect(combined.primitive.radiusX).toBeCloseTo((sun.Dim1 + moon.Dim1 + resultant) / 2, 4);
  });

  it("draws CBulgeMaxisLine centered on Earth and aligned to the CombinedBulge major axis", () => {
    const output = buildRendererOutput(defaultObjects, defaultColours, 0);
    const combined = output.drawables.find((drawable) => drawable.objectName === "CombinedBulge");
    const axisLine = output.drawables.find((drawable) => drawable.objectName === "CBulgeMaxisLine");
    const earth = output.geometry.find((entry) => entry.object.Name === "Earth");

    expect(combined?.primitive.kind).toBe("Ellipse");
    expect(axisLine?.primitive.kind).toBe("Line");
    expect(earth).toBeDefined();

    if (combined?.primitive.kind !== "Ellipse" || axisLine?.primitive.kind !== "Line" || !earth) {
      throw new Error("Combined bulge axis geometry was not resolved.");
    }

    const lineCenterX = (axisLine.primitive.x1 + axisLine.primitive.x2) / 2;
    const lineCenterY = (axisLine.primitive.y1 + axisLine.primitive.y2) / 2;
    const lineAngle = ((Math.atan2(
      axisLine.primitive.y2 - axisLine.primitive.y1,
      axisLine.primitive.x2 - axisLine.primitive.x1
    ) * 180) / Math.PI + 360) % 180;

    expect(lineCenterX).toBeCloseTo(earth.finalX, 4);
    expect(lineCenterY).toBeCloseTo(earth.finalY, 4);
    expect(lineAngle).toBeCloseTo(combined.primitive.rotation, 4);
  });

  it("moves rotating objects in the opposite direction for increasing master rotation", () => {
    const output = buildRendererOutput(defaultObjects, defaultColours, 90);
    const moon = output.geometry.find((entry) => entry.object.Name === "Moon");

    expect(moon).toBeDefined();

    if (!moon) {
      throw new Error("Moon geometry was not resolved.");
    }

    expect(moon.finalY).toBeLessThan(0);
  });

  it("solves the nearest master rotation for a dragged object angle", () => {
    const moon = defaultObjects.find((object) => object.Name === "Moon")!;
    const targetAngle = moon.InitialRotation - moon.RotationRate * 730;
    const nextRotation = getMasterRotationFromObjectAngle(725, moon, targetAngle);

    expect(nextRotation).toBeCloseTo(730, 4);
  });
});
