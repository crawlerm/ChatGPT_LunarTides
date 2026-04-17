export const tidalObjectShapes = [
  "Point",
  "Line",
  "Circle",
  "Ellipse",
  "Rectangle",
  "Image"
] as const;

export const fillStyles = ["none", "solid"] as const;
export const strokeStyles = ["solid", "dotted"] as const;
export const textAlignments = ["left", "center", "right"] as const;

export type TidalObjectShape = (typeof tidalObjectShapes)[number];
export type FillStyle = (typeof fillStyles)[number];
export type StrokeStyle = (typeof strokeStyles)[number];
export type TextAlign = (typeof textAlignments)[number];

export type LunarTidesColour = {
  ColourName: string;
  ColourCode: string;
};

export type LunarTidesObjectRow = {
  Name: string;
  ExtraText: string | null;
  X: number;
  Y: number;
  Anchor: string | null;
  InitialRotation: number;
  RotationRate: number;
  VisibleFrom: number;
  VisibleTo: number;
  LayerOrder: number;
  Dim1: number;
  Dim2: number;
  OrbitRadius: number;
  Shape: TidalObjectShape;
  Colour: string | null;
  FillStyle: FillStyle;
  StrokeStyle: StrokeStyle;
  Transparency: number;
  ImageUrl: string | null;
  StrokeWidth: number;
  TextAlign: TextAlign;
  LabelVisible: boolean;
  LabelDx: number;
  LabelDy: number;
};

export type LunarTidesVariables = {
  MasterRotation: number;
  DateTime: string;
  DisplayRotation: number;
};

export type ResolvedObjectGeometry = {
  object: LunarTidesObjectRow;
  visible: boolean;
  anchorX: number;
  anchorY: number;
  objectAngle: number;
  orbitX: number;
  orbitY: number;
  finalX: number;
  finalY: number;
  resolvedColourCode: string | null;
};

export type DrawablePoint = {
  kind: "Point";
  x: number;
  y: number;
};

export type DrawableLine = {
  kind: "Line";
  x1: number;
  y1: number;
  x2: number;
  y2: number;
};

export type DrawableCircle = {
  kind: "Circle";
  cx: number;
  cy: number;
  radius: number;
};

export type DrawableEllipse = {
  kind: "Ellipse";
  cx: number;
  cy: number;
  radiusX: number;
  radiusY: number;
  rotation: number;
};

export type DrawableRectangle = {
  kind: "Rectangle";
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  text: string | null;
};

export type DrawableImage = {
  kind: "Image";
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  imageUrl: string;
};

export type DrawablePrimitive =
  | DrawablePoint
  | DrawableLine
  | DrawableCircle
  | DrawableEllipse
  | DrawableRectangle
  | DrawableImage;

export type DrawableLabel = {
  text: string;
  x: number;
  y: number;
  textAlign: TextAlign;
};

export type RendererOutput = {
  geometry: ResolvedObjectGeometry[];
  drawables: Array<{
    objectName: string;
    primitive: DrawablePrimitive;
    label: DrawableLabel | null;
    layerOrder: number;
    transparency: number;
    fillStyle: FillStyle;
    strokeStyle: StrokeStyle;
    strokeWidth: number;
    colourCode: string | null;
  }>;
};

export const initialObjectNames = [
  "Canvas",
  "TimePanel",
  "Earth",
  "EarthMeridian",
  "EarthOrbit",
  "Sun",
  "SunMeridian",
  "SunOrbit",
  "SunBulge",
  "Moon",
  "MoonMeridian",
  "MoonOrbit",
  "MoonBulge",
  "CombinedBulge",
  "CBulgeMaxisLine",
  "EstablishmentMeridian",
  "MoonPhasePanel",
  "InfoPanel"
] as const;

export const colourSeedRows: LunarTidesColour[] = [
  { ColourName: "Red", ColourCode: "#FF0000" },
  { ColourName: "White", ColourCode: "#FFFFFF" },
  { ColourName: "Cyan", ColourCode: "#00FFFF" },
  { ColourName: "Silver", ColourCode: "#C0C0C0" },
  { ColourName: "Blue", ColourCode: "#0000FF" },
  { ColourName: "Gray", ColourCode: "#808080" },
  { ColourName: "Grey", ColourCode: "#808080" },
  { ColourName: "DarkBlue", ColourCode: "#00008B" },
  { ColourName: "Black", ColourCode: "#000000" },
  { ColourName: "LightBlue", ColourCode: "#ADD8E6" },
  { ColourName: "Orange", ColourCode: "#FFA500" },
  { ColourName: "Purple", ColourCode: "#800080" },
  { ColourName: "Brown", ColourCode: "#A52A2A" },
  { ColourName: "Yellow", ColourCode: "#FFFF00" },
  { ColourName: "Maroon", ColourCode: "#800000" },
  { ColourName: "Lime", ColourCode: "#00FF00" },
  { ColourName: "Green", ColourCode: "#008000" },
  { ColourName: "Magenta", ColourCode: "#FF00FF" },
  { ColourName: "Olive", ColourCode: "#808000" },
  { ColourName: "Pink", ColourCode: "#FFC0CB" },
  { ColourName: "Aquamarine", ColourCode: "#7FFFD4" }
];

export const initialObjectRows: LunarTidesObjectRow[] = initialObjectNames.map((name, index) => ({
  Name: name,
  ExtraText: null,
  X: 0,
  Y: 0,
  Anchor: null,
  InitialRotation: 0,
  RotationRate: 0,
  VisibleFrom: 0,
  VisibleTo: 360,
  LayerOrder: index,
  Dim1: 0,
  Dim2: 0,
  OrbitRadius: 0,
  Shape: name === "InfoPanel" || name === "TimePanel" || name === "MoonPhasePanel" ? "Rectangle" : "Point",
  Colour: null,
  FillStyle: "solid",
  StrokeStyle: "solid",
  Transparency: 100,
  ImageUrl: null,
  StrokeWidth: 1,
  TextAlign: "center",
  LabelVisible: true,
  LabelDx: 0,
  LabelDy: 0
}));
