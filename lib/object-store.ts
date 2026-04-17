import { createClient } from "@supabase/supabase-js";

import { defaultColours, defaultObjects } from "@/lib/default-objects";
import {
  fillStyles,
  strokeStyles,
  textAlignments,
  tidalObjectShapes,
  type LunarTidesColour,
  type LunarTidesObjectRow
} from "@/lib/lunartides-schema";

const OBJECTS_TABLE_NAME = "LunarTidesSim";
const COLOURS_TABLE_NAME = "Colours";

type HttpError = Error & {
  status: number;
  code: string;
};

function createHttpError(status: number, code: string, message: string): HttpError {
  const error = new Error(message) as HttpError;
  error.status = status;
  error.code = code;
  return error;
}

export function isHttpError(error: unknown): error is HttpError {
  return (
    error instanceof Error &&
    typeof (error as Partial<HttpError>).status === "number" &&
    typeof (error as Partial<HttpError>).code === "string"
  );
}

function parseString(value: unknown, field: string, allowNull = false) {
  if ((value === null || value === undefined) && allowNull) {
    return null;
  }

  if (typeof value !== "string" || !value.trim()) {
    throw createHttpError(400, `invalid_${field.toLowerCase()}`, `${field} must be a non-empty string.`);
  }

  return value.trim();
}

function parseNumber(value: unknown, field: string) {
  const number = typeof value === "string" ? Number(value) : value;

  if (typeof number !== "number" || Number.isNaN(number) || !Number.isFinite(number)) {
    throw createHttpError(400, `invalid_${field.toLowerCase()}`, `${field} must be a valid number.`);
  }

  return number;
}

function parseInteger(value: unknown, field: string) {
  const number = parseNumber(value, field);

  if (!Number.isInteger(number)) {
    throw createHttpError(400, `invalid_${field.toLowerCase()}`, `${field} must be an integer.`);
  }

  return number;
}

function parseBoolean(value: unknown, field: string) {
  if (typeof value !== "boolean") {
    throw createHttpError(400, `invalid_${field.toLowerCase()}`, `${field} must be true or false.`);
  }

  return value;
}

function parseEnum<T extends readonly string[]>(
  value: unknown,
  field: string,
  allowedValues: T
): T[number] {
  if (typeof value === "string" && allowedValues.includes(value)) {
    return value as T[number];
  }

  throw createHttpError(400, `invalid_${field.toLowerCase()}`, `${field} must be one of ${allowedValues.join(", ")}.`);
}

function parseTransparency(value: unknown) {
  const transparency = parseInteger(value, "Transparency");

  if (transparency < 1 || transparency > 100) {
    throw createHttpError(400, "invalid_transparency", "Transparency must be between 1 and 100.");
  }

  return transparency;
}

function validateImageUrl(shape: LunarTidesObjectRow["Shape"], imageUrl: string | null) {
  if (shape === "Image" && !imageUrl) {
    throw createHttpError(400, "missing_imageurl", "ImageUrl is required when Shape is Image.");
  }
}

export function validateObjectPayload(body: unknown): LunarTidesObjectRow {
  if (!body || typeof body !== "object") {
    throw createHttpError(400, "invalid_payload", "Object payload must be a JSON object.");
  }

  const candidate = body as Partial<Record<keyof LunarTidesObjectRow, unknown>>;
  const shape = parseEnum(candidate.Shape, "Shape", tidalObjectShapes);
  const object: LunarTidesObjectRow = {
    Name: parseString(candidate.Name, "Name") as string,
    ExtraText: parseString(candidate.ExtraText, "ExtraText", true),
    X: parseNumber(candidate.X, "X"),
    Y: parseNumber(candidate.Y, "Y"),
    Anchor: parseString(candidate.Anchor, "Anchor", true),
    InitialRotation: parseNumber(candidate.InitialRotation, "InitialRotation"),
    RotationRate: parseNumber(candidate.RotationRate, "RotationRate"),
    VisibleFrom: parseNumber(candidate.VisibleFrom, "VisibleFrom"),
    VisibleTo: parseNumber(candidate.VisibleTo, "VisibleTo"),
    LayerOrder: parseInteger(candidate.LayerOrder, "LayerOrder"),
    Dim1: parseNumber(candidate.Dim1, "Dim1"),
    Dim2: parseNumber(candidate.Dim2, "Dim2"),
    OrbitRadius: parseNumber(candidate.OrbitRadius, "OrbitRadius"),
    Shape: shape,
    Colour: parseString(candidate.Colour, "Colour", true),
    FillStyle: parseEnum(candidate.FillStyle, "FillStyle", fillStyles),
    StrokeStyle: parseEnum(candidate.StrokeStyle, "StrokeStyle", strokeStyles),
    Transparency: parseTransparency(candidate.Transparency),
    ImageUrl: parseString(candidate.ImageUrl, "ImageUrl", true),
    StrokeWidth: parseNumber(candidate.StrokeWidth, "StrokeWidth"),
    TextAlign: parseEnum(candidate.TextAlign, "TextAlign", textAlignments),
    LabelVisible: parseBoolean(candidate.LabelVisible, "LabelVisible"),
    LabelDx: parseNumber(candidate.LabelDx, "LabelDx"),
    LabelDy: parseNumber(candidate.LabelDy, "LabelDy")
  };

  validateImageUrl(object.Shape, object.ImageUrl);

  return object;
}

function getSupabaseAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceRoleKey) {
    throw createHttpError(
      500,
      "missing_supabase_env",
      "Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY before using the LunarTidesSim editor."
    );
  }

  return createClient(url, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false
    }
  });
}

export async function listObjects(): Promise<LunarTidesObjectRow[]> {
  const supabase = getSupabaseAdminClient();
  const { data, error } = await supabase.from(OBJECTS_TABLE_NAME).select("*").order("LayerOrder");

  if (error) {
    throw createHttpError(500, "supabase_select_failed", error.message);
  }

  return (data ?? []) as LunarTidesObjectRow[];
}

export async function listColours(): Promise<LunarTidesColour[]> {
  const supabase = getSupabaseAdminClient();
  const { data, error } = await supabase.from(COLOURS_TABLE_NAME).select("*").order("ColourName");

  if (error) {
    throw createHttpError(500, "supabase_colour_select_failed", error.message);
  }

  return (data ?? []) as LunarTidesColour[];
}

export async function upsertObject(object: LunarTidesObjectRow) {
  const supabase = getSupabaseAdminClient();
  const { data, error } = await supabase
    .from(OBJECTS_TABLE_NAME)
    .upsert(object, { onConflict: "Name" })
    .select()
    .single();

  if (error) {
    throw createHttpError(500, "supabase_upsert_failed", error.message);
  }

  return data as LunarTidesObjectRow;
}

export async function deleteObjectByName(name: string) {
  const supabase = getSupabaseAdminClient();
  const { error } = await supabase.from(OBJECTS_TABLE_NAME).delete().eq("Name", name);

  if (error) {
    throw createHttpError(500, "supabase_delete_failed", error.message);
  }
}

export async function seedDefaultObjects() {
  const supabase = getSupabaseAdminClient();
  const { error: colourError } = await supabase.from(COLOURS_TABLE_NAME).upsert(defaultColours, { onConflict: "ColourName" });

  if (colourError) {
    throw createHttpError(500, "supabase_colour_seed_failed", colourError.message);
  }

  const { data, error } = await supabase
    .from(OBJECTS_TABLE_NAME)
    .upsert(defaultObjects, { onConflict: "Name" })
    .select("*")
    .order("LayerOrder");

  if (error) {
    throw createHttpError(500, "supabase_seed_failed", error.message);
  }

  return {
    objects: (data ?? []) as LunarTidesObjectRow[],
    colours: defaultColours
  };
}

export function getStarterObjects() {
  return defaultObjects;
}

export function getStarterColours() {
  return defaultColours;
}
