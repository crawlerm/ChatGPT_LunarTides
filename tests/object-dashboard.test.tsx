import React from "react";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { ObjectDashboard } from "@/components/object-dashboard";

describe("ObjectDashboard", () => {
  const originalFetch = global.fetch;

  afterEach(() => {
    global.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  it("loads objects and saves edits through the CRUD API", async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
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
          }),
          { status: 200 }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            object: {
              Name: "Earth",
              ExtraText: null,
              X: -25,
              Y: 0,
              Anchor: "Canvas",
              InitialRotation: 0,
              RotationRate: 0,
              VisibleFrom: 0,
              VisibleTo: 360,
              LayerOrder: 40,
              Dim1: 150,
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
          }),
          { status: 200 }
        )
      );

    global.fetch = fetchMock as typeof fetch;

    render(<ObjectDashboard />);

    await user.click(screen.getByRole("button", { name: /CRUD mode/i }));

    await waitFor(() => {
      expect(screen.getByLabelText("Name")).toHaveValue("Earth");
    });

    const dim1Input = screen.getByLabelText("Dim1");
    await user.clear(dim1Input);
    await user.type(dim1Input, "150");
    const xInput = screen.getByLabelText("X");
    await user.clear(xInput);
    await user.type(xInput, "-25");
    await user.click(screen.getByRole("button", { name: /Save object/i }));

    await waitFor(() => {
      expect(screen.getAllByText(/Saved Earth to LunarTidesSim/i).length).toBeGreaterThan(0);
    });

    expect(fetchMock).toHaveBeenLastCalledWith(
      "/api/objects",
      expect.objectContaining({
        method: "POST",
        body: expect.stringContaining('"Dim1":150')
      })
    );
    expect(fetchMock).toHaveBeenLastCalledWith(
      "/api/objects",
      expect.objectContaining({
        body: expect.stringContaining('"X":-25')
      })
    );
  });

  it("seeds default objects when requested", async () => {
    const user = userEvent.setup();
    global.fetch = vi.fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ objects: [], colours: [] }), { status: 200 })
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            objects: [
              {
                Name: "Sun",
                ExtraText: null,
                X: 0,
                Y: 0,
                Anchor: "Canvas",
                InitialRotation: 184,
                RotationRate: 0,
                VisibleFrom: 0,
                VisibleTo: 360,
                LayerOrder: 30,
                Dim1: 108,
                Dim2: 108,
                OrbitRadius: 290,
                Shape: "Circle",
                Colour: "Orange",
                FillStyle: "solid",
                StrokeStyle: "solid",
                Transparency: 100,
                ImageUrl: null,
                StrokeWidth: 2,
                TextAlign: "center",
                LabelVisible: true,
                LabelDx: 0,
                LabelDy: 78
              }
            ],
            colours: [{ ColourName: "Orange", ColourCode: "#FFA500" }]
          }),
          { status: 200 }
        )
      ) as typeof fetch;

    render(<ObjectDashboard />);

    await waitFor(() => {
      expect(screen.getByRole("button", { name: /CRUD mode/i })).toBeInTheDocument();
    });

    await user.click(screen.getByRole("button", { name: /CRUD mode/i }));
    await user.click(screen.getByRole("button", { name: /Seed defaults/i }));

    await waitFor(() => {
      expect(screen.getAllByText(/Seeded the generalized LunarTidesSim schema/i).length).toBeGreaterThan(0);
    });
  });

  it("switches between display and crud modes", async () => {
    const user = userEvent.setup();
    global.fetch = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ objects: [], colours: [] }), { status: 200 })
    ) as typeof fetch;

    render(<ObjectDashboard />);

    expect(screen.getByRole("button", { name: /CRUD mode/i })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Save object/i })).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /CRUD mode/i }));

    expect(screen.getByRole("button", { name: /Display Mode/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Save object/i })).toBeInTheDocument();
  });

  it("opens and dismisses the about popup in display mode", async () => {
    const user = userEvent.setup();
    global.fetch = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ objects: [], colours: [] }), { status: 200 })
    ) as typeof fetch;

    render(<ObjectDashboard />);

    await user.click(screen.getByRole("button", { name: /About/i }));

    const dialog = screen.getByRole("dialog");
    expect(dialog).toBeInTheDocument();
    expect(within(dialog).getByRole("button", { name: /Dismiss/i })).toBeInTheDocument();
    expect(within(dialog).getByText(/Display and edit the tidal scene schema/i)).toBeInTheDocument();

    await user.click(within(dialog).getByRole("button", { name: /Dismiss/i }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
