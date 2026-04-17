export type ApiErrorPayload = {
  error: {
    code: string;
    message: string;
  };
};

export type {
  DrawablePrimitive,
  FillStyle,
  LunarTidesColour,
  LunarTidesObjectRow,
  RendererOutput,
  ResolvedObjectGeometry,
  StrokeStyle,
  TextAlign,
  TidalObjectShape
} from "@/lib/lunartides-schema";
