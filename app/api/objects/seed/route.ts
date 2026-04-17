import { NextResponse } from "next/server";

import { isHttpError, seedDefaultObjects } from "@/lib/object-store";

export async function POST() {
  try {
    const seeded = await seedDefaultObjects();
    return NextResponse.json(seeded);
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
