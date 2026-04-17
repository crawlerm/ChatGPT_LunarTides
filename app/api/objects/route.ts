import { NextResponse } from "next/server";

import { isHttpError, listColours, listObjects, upsertObject, validateObjectPayload } from "@/lib/object-store";

export async function GET() {
  try {
    const [objects, colours] = await Promise.all([listObjects(), listColours()]);
    return NextResponse.json({ objects, colours });
  } catch (error) {
    return toErrorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    const object = validateObjectPayload(await request.json());
    const savedObject = await upsertObject(object);

    return NextResponse.json({ object: savedObject });
  } catch (error) {
    return toErrorResponse(error);
  }
}

function toErrorResponse(error: unknown) {
  if (isHttpError(error)) {
    return NextResponse.json(
      {
        error: {
          code: error.code,
          message: error.message
        }
      },
      { status: error.status }
    );
  }

  return NextResponse.json(
    {
      error: {
        code: "unexpected_error",
        message: "An unexpected current hit the object service."
      }
    },
    { status: 500 }
  );
}
