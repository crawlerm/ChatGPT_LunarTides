import { NextResponse } from "next/server";

import { deleteObjectByName, isHttpError } from "@/lib/object-store";

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ name: string }> }
) {
  try {
    const { name } = await context.params;
    await deleteObjectByName(decodeURIComponent(name));

    return NextResponse.json({ ok: true });
  } catch (error) {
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
}
