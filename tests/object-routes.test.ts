import { DELETE } from "@/app/api/objects/[name]/route";
import { GET, POST } from "@/app/api/objects/route";

vi.mock("@/lib/object-store", () => ({
  isHttpError: (error: unknown) =>
    error instanceof Error && typeof (error as { status?: unknown }).status === "number",
  listColours: vi.fn(),
  listObjects: vi.fn(),
  upsertObject: vi.fn(),
  validateObjectPayload: vi.fn(),
  deleteObjectByName: vi.fn()
}));

import {
  deleteObjectByName,
  listColours,
  listObjects,
  upsertObject,
  validateObjectPayload
} from "@/lib/object-store";

describe("/api/objects routes", () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it("returns Supabase objects from GET", async () => {
    vi.mocked(listObjects).mockResolvedValue([
      {
        Name: "Earth",
        ExtraText: null,
        X: 0,
        Y: 0,
        Anchor: "Canvas",
        InitialRotation: 0,
        RotationRate: 0,
        VisibleFrom: 0,
        VisibleTo: 360,
        LayerOrder: 40,
        Dim1: 146,
        Dim2: 146,
        OrbitRadius: 0,
        Shape: "Image",
        Colour: "Blue",
        FillStyle: "solid",
        StrokeStyle: "solid",
        Transparency: 100,
        ImageUrl: "/earth-north-pole.svg",
        StrokeWidth: 1,
        TextAlign: "center",
        LabelVisible: true,
        LabelDx: 0,
        LabelDy: 92
      }
    ]);
    vi.mocked(listColours).mockResolvedValue([{ ColourName: "Blue", ColourCode: "#0000FF" }]);

    const response = await GET();

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({
      objects: [
        {
          Name: "Earth",
          ExtraText: null,
          X: 0,
          Y: 0,
          Anchor: "Canvas",
          InitialRotation: 0,
          RotationRate: 0,
          VisibleFrom: 0,
          VisibleTo: 360,
          LayerOrder: 40,
          Dim1: 146,
          Dim2: 146,
          OrbitRadius: 0,
          Shape: "Image",
          Colour: "Blue",
          FillStyle: "solid",
          StrokeStyle: "solid",
          Transparency: 100,
          ImageUrl: "/earth-north-pole.svg",
          StrokeWidth: 1,
          TextAlign: "center",
          LabelVisible: true,
          LabelDx: 0,
          LabelDy: 92
        }
      ],
      colours: [{ ColourName: "Blue", ColourCode: "#0000FF" }]
    });
  });

  it("upserts an object from POST", async () => {
    const object = {
      Name: "Moon",
      ExtraText: null,
      X: 0,
      Y: 0,
      Anchor: "Earth",
      InitialRotation: 0,
      RotationRate: 1,
      VisibleFrom: 0,
      VisibleTo: 360,
      LayerOrder: 50,
      Dim1: 64,
      Dim2: 64,
      OrbitRadius: 220,
      Shape: "Circle" as const,
      Colour: "White",
      FillStyle: "solid" as const,
      StrokeStyle: "solid" as const,
      Transparency: 100,
      ImageUrl: null,
      StrokeWidth: 2,
      TextAlign: "center" as const,
      LabelVisible: true,
      LabelDx: 0,
      LabelDy: 52
    };

    vi.mocked(validateObjectPayload).mockReturnValue(object);
    vi.mocked(upsertObject).mockResolvedValue(object);

    const response = await POST(
      new Request("http://localhost/api/objects", {
        method: "POST",
        body: JSON.stringify(object)
      })
    );

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ object });
  });

  it("deletes an object by name", async () => {
    vi.mocked(deleteObjectByName).mockResolvedValue(undefined);

    const response = await DELETE(new Request("http://localhost"), {
      params: Promise.resolve({ name: "MoonBulge" })
    });

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ ok: true });
    expect(deleteObjectByName).toHaveBeenCalledWith("MoonBulge");
  });
});
