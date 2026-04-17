import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";

import { TideDiagram } from "@/components/tide-diagram";
import { defaultColours, defaultObjects } from "@/lib/default-objects";
import type { LunarTidesObjectRow } from "@/lib/lunartides-schema";

describe("TideDiagram", () => {
  it("renders literal \\n separators as multiple panel text lines", () => {
    const objects: LunarTidesObjectRow[] = [
      {
        Name: "Canvas",
        ExtraText: null,
        X: 0,
        Y: 0,
        Anchor: null,
        InitialRotation: 0,
        RotationRate: 0,
        VisibleFrom: 0,
        VisibleTo: 360,
        LayerOrder: 0,
        Dim1: 920,
        Dim2: 920,
        OrbitRadius: 0,
        Shape: "Point",
        Colour: "White",
        FillStyle: "none",
        StrokeStyle: "solid",
        Transparency: 100,
        ImageUrl: null,
        StrokeWidth: 0,
        TextAlign: "center",
        LabelVisible: false,
        LabelDx: 0,
        LabelDy: 0
      },
      {
        Name: "Panel",
        ExtraText: "Line one\\nLine two",
        X: 0,
        Y: 0,
        Anchor: "Canvas",
        InitialRotation: 0,
        RotationRate: 0,
        VisibleFrom: 0,
        VisibleTo: 360,
        LayerOrder: 1,
        Dim1: 240,
        Dim2: 100,
        OrbitRadius: 0,
        Shape: "Rectangle",
        Colour: "DarkBlue",
        FillStyle: "solid",
        StrokeStyle: "solid",
        Transparency: 100,
        ImageUrl: null,
        StrokeWidth: 1,
        TextAlign: "left",
        LabelVisible: false,
        LabelDx: 0,
        LabelDy: 0
      }
    ];

    render(<TideDiagram objects={objects} colours={defaultColours} masterRotation={0} />);

    expect(screen.getByText("Line one")).toBeInTheDocument();
    expect(screen.getByText("Line two")).toBeInTheDocument();
  });

  it("updates master rotation when the moon is dragged", () => {
    const handleMasterRotationChange = vi.fn();
    const { container } = render(
      <TideDiagram
        objects={defaultObjects}
        colours={defaultColours}
        masterRotation={0}
        onMasterRotationChange={handleMasterRotationChange}
      />
    );
    const svg = container.querySelector("svg");
    const moon = container.querySelector('[data-draggable-object="Moon"]');

    expect(svg).not.toBeNull();
    expect(moon).not.toBeNull();

    if (!svg || !moon) {
      throw new Error("Moon drag target was not rendered.");
    }

    Object.defineProperty(svg, "getBoundingClientRect", {
      value: () => ({
        width: 920,
        height: 920,
        left: 0,
        top: 0,
        right: 920,
        bottom: 920,
        x: 0,
        y: 0,
        toJSON: () => ({})
      })
    });

    Object.defineProperty(moon, "setPointerCapture", {
      value: vi.fn()
    });

    fireEvent.pointerDown(moon, {
      pointerId: 1,
      clientX: 870,
      clientY: 460
    });

    expect(handleMasterRotationChange).toHaveBeenCalled();
  });
});
