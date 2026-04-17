"use client";

import { PointerEvent, useMemo, useRef, useState } from "react";

import { getIlluminatedMoonPath, getMoonPhaseInfo } from "@/lib/moon-phase";
import { buildRendererOutput, getMasterRotationFromObjectAngle } from "@/lib/renderer";
import type { DrawableRectangle, LunarTidesColour, LunarTidesObjectRow } from "@/lib/lunartides-schema";

const FALLBACK_VIEWBOX_SIZE = 920;

function toSvgPoint(value: number, center: number) {
  return center + value;
}

function toOpacity(transparency: number) {
  return Math.max(0.02, Math.min(1, transparency / 100));
}

function getStrokeDasharray(style: string) {
  return style === "dotted" ? "7 9" : undefined;
}

function getTextAnchor(textAlign: string) {
  if (textAlign === "left") {
    return "start";
  }

  if (textAlign === "right") {
    return "end";
  }

  return "middle";
}

function getHalfMoonPath(radius: number) {
  return [`M 0 ${-radius}`, `L 0 ${radius}`, `A ${radius} ${radius} 0 0 0 0 ${-radius}`, "Z"].join(" ");
}

function splitPanelText(text: string | null) {
  if (!text) {
    return [];
  }

  return text.split("\\n");
}

export function TideDiagram({
  colours,
  masterRotation,
  objects,
  mode = "crud",
  onMasterRotationChange
}: {
  colours: LunarTidesColour[];
  masterRotation: number;
  objects: LunarTidesObjectRow[];
  mode?: "display" | "crud";
  onMasterRotationChange?: (value: number) => void;
}) {
  const output = buildRendererOutput(objects, colours, masterRotation);
  const geometryByName = new Map(output.geometry.map((entry) => [entry.object.Name, entry]));
  const objectByName = useMemo(() => new Map(objects.map((object) => [object.Name, object])), [objects]);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [draggingObjectName, setDraggingObjectName] = useState<string | null>(null);
  const canvas = objects.find((object) => object.Name === "Canvas");
  const width = canvas && canvas.Dim1 > 0 ? canvas.Dim1 : FALLBACK_VIEWBOX_SIZE;
  const height = canvas && canvas.Dim2 > 0 ? canvas.Dim2 : FALLBACK_VIEWBOX_SIZE;
  const centerX = width / 2;
  const centerY = height / 2;
  const orbitGlowRadius = Math.max(220, Math.min(width, height) * 0.34);
  const sunGeometry = geometryByName.get("Sun");
  const moonGeometry = geometryByName.get("Moon");
  const moonPhase = sunGeometry && moonGeometry
    ? getMoonPhaseInfo(sunGeometry.objectAngle, moonGeometry.objectAngle)
    : null;
  const moonIlluminationAngle = sunGeometry && moonGeometry
    ? (Math.atan2(sunGeometry.finalY - moonGeometry.finalY, sunGeometry.finalX - moonGeometry.finalX) * 180) / Math.PI + 180
    : 0;
  const draggableNames = new Set(["Sun", "Moon"]);

  function updateRotationFromPointer(clientX: number, clientY: number, objectName: string) {
    const svg = svgRef.current;
    const object = objectByName.get(objectName);
    const geometry = geometryByName.get(objectName);

    if (!svg || !object || !geometry || !onMasterRotationChange || object.RotationRate === 0) {
      return;
    }

    const bounds = svg.getBoundingClientRect();

    if (bounds.width === 0 || bounds.height === 0) {
      return;
    }

    const svgX = ((clientX - bounds.left) / bounds.width) * width;
    const svgY = ((clientY - bounds.top) / bounds.height) * height;
    const relativeX = svgX - centerX - geometry.anchorX;
    const relativeY = svgY - centerY - geometry.anchorY;
    const targetAngle = (Math.atan2(relativeY, relativeX) * 180) / Math.PI;
    const nextMasterRotation = getMasterRotationFromObjectAngle(masterRotation, object, targetAngle);

    if (nextMasterRotation !== null) {
      onMasterRotationChange(nextMasterRotation);
    }
  }

  function handlePointerDown(event: PointerEvent<SVGGElement>, objectName: string) {
    if (!onMasterRotationChange) {
      return;
    }

    event.preventDefault();
    setDraggingObjectName(objectName);
    event.currentTarget.setPointerCapture(event.pointerId);
    updateRotationFromPointer(event.clientX, event.clientY, objectName);
  }

  function handlePointerMove(event: PointerEvent<SVGSVGElement>) {
    if (!draggingObjectName) {
      return;
    }

    event.preventDefault();
    updateRotationFromPointer(event.clientX, event.clientY, draggingObjectName);
  }

  function handlePointerEnd(event: PointerEvent<SVGSVGElement>) {
    if (!draggingObjectName) {
      return;
    }

    event.preventDefault();
    setDraggingObjectName(null);
  }

  return (
    <div className={`diagram card diagram--${mode}`}>
      {mode === "crud" ? (
        <>
          <div className="section-heading">
            <p className="eyebrow">Renderer Preview</p>
            <h2>Resolved geometry from schema data</h2>
          </div>
          <div className="diagram__meta">
            <span>{`Size ${Math.round(width)} × ${Math.round(height)}`}</span>
            <span>{`${output.drawables.length} visible objects`}</span>
          </div>
        </>
      ) : null}
      <div className="diagram__frame">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          aria-label="LunarTidesSim diagram preview"
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerEnd}
          onPointerCancel={handlePointerEnd}
          onPointerLeave={handlePointerEnd}
        >
        <defs>
          <radialGradient id="spaceGlow">
            <stop offset="0%" stopColor="rgba(184,214,255,0.20)" />
            <stop offset="100%" stopColor="rgba(255,255,255,0)" />
          </radialGradient>
          <radialGradient id="sunGlow">
            <stop offset="0%" stopColor="#fff0b7" />
            <stop offset="100%" stopColor="#ffb348" />
          </radialGradient>
          <radialGradient id="moonGlow">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="100%" stopColor="#cad4ef" />
          </radialGradient>
        </defs>

        <rect x="0" y="0" width={width} height={height} rx="36" fill="rgba(3,8,18,0.58)" />
        <circle cx={centerX} cy={centerY} r={orbitGlowRadius} fill="url(#spaceGlow)" opacity="0.45" />

        {output.drawables.map((drawable) => {
          const colourCode = drawable.colourCode ?? "#c8d7f7";
          const opacity = toOpacity(drawable.transparency);
          const strokeDasharray = getStrokeDasharray(drawable.strokeStyle);
          const stroke = drawable.strokeWidth > 0 ? colourCode : "transparent";
          const fill =
            drawable.fillStyle === "none" ? "transparent" : drawable.objectName === "Sun"
              ? "url(#sunGlow)"
              : drawable.objectName === "Moon"
                ? "url(#moonGlow)"
                : colourCode;

          const isDraggable = draggableNames.has(drawable.objectName) && Boolean(onMasterRotationChange);
          const isDragging = draggingObjectName === drawable.objectName;

          return (
            <g
              key={drawable.objectName}
              data-draggable-object={isDraggable ? drawable.objectName : undefined}
              onPointerDown={isDraggable ? (event) => handlePointerDown(event, drawable.objectName) : undefined}
              style={isDraggable ? { cursor: isDragging ? "grabbing" : "grab", touchAction: "none" } : undefined}
            >
              {drawable.primitive.kind === "Point" ? (
                <circle
                  cx={toSvgPoint(drawable.primitive.x, centerX)}
                  cy={toSvgPoint(drawable.primitive.y, centerY)}
                  r="4"
                  fill={fill}
                  opacity={opacity}
                />
              ) : null}

              {drawable.primitive.kind === "Line" ? (
                <line
                  x1={toSvgPoint(drawable.primitive.x1, centerX)}
                  y1={toSvgPoint(drawable.primitive.y1, centerY)}
                  x2={toSvgPoint(drawable.primitive.x2, centerX)}
                  y2={toSvgPoint(drawable.primitive.y2, centerY)}
                  stroke={stroke}
                  strokeWidth={Math.max(1, drawable.strokeWidth)}
                  strokeDasharray={strokeDasharray}
                  opacity={opacity}
                />
              ) : null}

              {drawable.primitive.kind === "Circle" ? (
                drawable.objectName === "Moon" ? (
                  <g>
                    <circle
                      cx={toSvgPoint(drawable.primitive.cx, centerX)}
                      cy={toSvgPoint(drawable.primitive.cy, centerY)}
                      r={drawable.primitive.radius}
                      fill={fill}
                      stroke={stroke}
                      strokeWidth={Math.max(1, drawable.strokeWidth)}
                      strokeDasharray={strokeDasharray}
                      opacity={opacity}
                    />
                    <g
                      transform={`rotate(${moonIlluminationAngle} ${toSvgPoint(drawable.primitive.cx, centerX)} ${toSvgPoint(drawable.primitive.cy, centerY)})`}
                    >
                      <path
                        d={getHalfMoonPath(drawable.primitive.radius)}
                        transform={`translate(${toSvgPoint(drawable.primitive.cx, centerX)} ${toSvgPoint(drawable.primitive.cy, centerY)})`}
                        fill="#4f596b"
                        opacity={0.78}
                      />
                    </g>
                  </g>
                ) : (
                  <circle
                    cx={toSvgPoint(drawable.primitive.cx, centerX)}
                    cy={toSvgPoint(drawable.primitive.cy, centerY)}
                    r={drawable.primitive.radius}
                    fill={fill}
                    stroke={stroke}
                    strokeWidth={Math.max(1, drawable.strokeWidth)}
                    strokeDasharray={strokeDasharray}
                    opacity={opacity}
                  />
                )
              ) : null}

              {drawable.primitive.kind === "Ellipse" ? (
                <ellipse
                  cx={toSvgPoint(drawable.primitive.cx, centerX)}
                  cy={toSvgPoint(drawable.primitive.cy, centerY)}
                  rx={drawable.primitive.radiusX}
                  ry={drawable.primitive.radiusY}
                  transform={`rotate(${drawable.primitive.rotation} ${toSvgPoint(drawable.primitive.cx, centerX)} ${toSvgPoint(drawable.primitive.cy, centerY)})`}
                  fill={fill}
                  stroke={stroke}
                  strokeWidth={Math.max(1, drawable.strokeWidth)}
                  strokeDasharray={strokeDasharray}
                  opacity={opacity}
                />
              ) : null}

              {drawable.primitive.kind === "Rectangle" ? (
                drawable.objectName === "MoonPhasePanel" && moonPhase ? (
                  <MoonPhasePanel
                    centerX={centerX}
                    centerY={centerY}
                    drawable={drawable}
                    fill={fill}
                    moonPhase={moonPhase}
                    opacity={opacity}
                    stroke={stroke}
                    strokeDasharray={strokeDasharray}
                  />
                ) : (
                  <g
                    transform={`rotate(${drawable.primitive.rotation} ${toSvgPoint(drawable.primitive.x + drawable.primitive.width / 2, centerX)} ${toSvgPoint(drawable.primitive.y + drawable.primitive.height / 2, centerY)})`}
                  >
                    <rect
                      x={toSvgPoint(drawable.primitive.x, centerX)}
                      y={toSvgPoint(drawable.primitive.y, centerY)}
                      width={drawable.primitive.width}
                      height={drawable.primitive.height}
                      rx="22"
                      fill={fill}
                      stroke={stroke}
                      strokeWidth={Math.max(1, drawable.strokeWidth)}
                      strokeDasharray={strokeDasharray}
                      opacity={opacity}
                    />
                    {drawable.primitive.text ? (
                      <RectanglePanelText
                        centerX={centerX}
                        centerY={centerY}
                        drawable={drawable as Extract<typeof drawable, { primitive: { kind: "Rectangle" } }>}
                      />
                    ) : null}
                  </g>
                )
              ) : null}

              {drawable.primitive.kind === "Image" ? (
                <image
                  href={drawable.primitive.imageUrl}
                  x={toSvgPoint(drawable.primitive.x, centerX)}
                  y={toSvgPoint(drawable.primitive.y, centerY)}
                  width={drawable.primitive.width}
                  height={drawable.primitive.height}
                  transform={`rotate(${drawable.primitive.rotation} ${toSvgPoint(drawable.primitive.x + drawable.primitive.width / 2, centerX)} ${toSvgPoint(drawable.primitive.y + drawable.primitive.height / 2, centerY)})`}
                  opacity={opacity}
                />
              ) : null}

              {drawable.label ? (
                <text
                  x={toSvgPoint(drawable.label.x, centerX)}
                  y={toSvgPoint(drawable.label.y, centerY)}
                  className="diagram__label"
                  textAnchor={getTextAnchor(drawable.label.textAlign)}
                >
                  {drawable.label.text}
                </text>
              ) : null}
            </g>
          );
        })}
        </svg>
      </div>
    </div>
  );
}

function MoonPhasePanel({
  centerX,
  centerY,
  drawable,
  fill,
  moonPhase,
  opacity,
  stroke,
  strokeDasharray
}: {
  centerX: number;
  centerY: number;
  drawable: ReturnType<typeof buildRendererOutput>["drawables"][number];
  fill: string;
  moonPhase: ReturnType<typeof getMoonPhaseInfo>;
  opacity: number;
  stroke: string;
  strokeDasharray: string | undefined;
}) {
  if (drawable.primitive.kind !== "Rectangle") {
    return null;
  }

  const panelX = toSvgPoint(drawable.primitive.x, centerX);
  const panelY = toSvgPoint(drawable.primitive.y, centerY);
  const panelRadius = 24;
  const discRadius = Math.min(drawable.primitive.height * 0.28, 24);
  const discCenterX = panelX + 46;
  const discCenterY = panelY + drawable.primitive.height / 2 + 4;
  const illuminatedPath = getIlluminatedMoonPath(discRadius, moonPhase.relativeAngle);

  return (
    <g
      transform={`rotate(${drawable.primitive.rotation} ${toSvgPoint(drawable.primitive.x + drawable.primitive.width / 2, centerX)} ${toSvgPoint(drawable.primitive.y + drawable.primitive.height / 2, centerY)})`}
    >
      <rect
        x={panelX}
        y={panelY}
        width={drawable.primitive.width}
        height={drawable.primitive.height}
        rx={panelRadius}
        fill={fill}
        stroke={stroke}
        strokeWidth={Math.max(1, drawable.strokeWidth)}
        strokeDasharray={strokeDasharray}
        opacity={opacity}
      />
      <circle cx={discCenterX} cy={discCenterY} r={discRadius} fill="#4f596b" opacity="0.95" />
      {illuminatedPath ? (
        <path
          d={illuminatedPath}
          transform={`translate(${discCenterX} ${discCenterY})`}
          fill="#f4f8ff"
          opacity="0.98"
        />
      ) : null}
      <circle cx={discCenterX} cy={discCenterY} r={discRadius} fill="none" stroke="#d5e4ff" strokeWidth="1.25" />
      <text x={panelX + 88} y={panelY + 34} className="diagram__panel-title" textAnchor="start">
        Moon Phase
      </text>
      <text x={panelX + 88} y={panelY + 58} className="diagram__panel-text" textAnchor="start">
        {moonPhase.phaseName}
      </text>
      <text x={panelX + 88} y={panelY + 76} className="diagram__panel-text" textAnchor="start">
        {`${moonPhase.relativeAngle.toFixed(1)}° from Sun`}
      </text>
    </g>
  );
}

function RectanglePanelText({
  centerX,
  centerY,
  drawable
}: {
  centerX: number;
  centerY: number;
  drawable: {
    objectName: string;
    primitive: DrawableRectangle;
  };
}) {
  const lines = splitPanelText(drawable.primitive.text);

  if (lines.length === 0) {
    return null;
  }

  return (
    <text
      x={toSvgPoint(drawable.primitive.x + 18, centerX)}
      y={toSvgPoint(drawable.primitive.y + 36, centerY)}
      className="diagram__panel-text"
      textAnchor="start"
    >
      {lines.map((line, index) => (
        <tspan
          key={`${drawable.objectName}-line-${index}`}
          x={toSvgPoint(drawable.primitive.x + 18, centerX)}
          dy={index === 0 ? 0 : 18}
        >
          {line}
        </tspan>
      ))}
    </text>
  );
}
