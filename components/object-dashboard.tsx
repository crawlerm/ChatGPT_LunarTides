"use client";

import { ChangeEvent, useEffect, useMemo, useState } from "react";

import { TideDiagram } from "@/components/tide-diagram";
import { defaultColours, defaultObjects } from "@/lib/default-objects";
import { buildRendererOutput } from "@/lib/renderer";
import { getDateTime, getMasterRotationFromDateTime } from "@/lib/renderer";
import {
  fillStyles,
  strokeStyles,
  textAlignments,
  tidalObjectShapes,
  type LunarTidesColour,
  type LunarTidesObjectRow
} from "@/lib/lunartides-schema";
import type { ApiErrorPayload } from "@/lib/types";

const blankObject: LunarTidesObjectRow = {
  Name: "",
  ExtraText: null,
  X: 0,
  Y: 0,
  Anchor: "Canvas",
  InitialRotation: 0,
  RotationRate: 0,
  VisibleFrom: 0,
  VisibleTo: 360,
  LayerOrder: 50,
  Dim1: 60,
  Dim2: 60,
  OrbitRadius: 0,
  Shape: "Point",
  Colour: "White",
  FillStyle: "solid",
  StrokeStyle: "solid",
  Transparency: 100,
  ImageUrl: null,
  StrokeWidth: 1,
  TextAlign: "center",
  LabelVisible: true,
  LabelDx: 0,
  LabelDy: 0
};

async function readApiError(response: Response) {
  const payload = (await response.json()) as ApiErrorPayload;
  return payload.error.message;
}

function stringifyNullable(value: string | null) {
  return value ?? "";
}

type DashboardMode = "display" | "crud";
const MAX_MASTER_ROTATION = 28 * 360;

function clampMasterRotation(value: number) {
  if (!Number.isFinite(value)) {
    return 0;
  }

  return Math.min(Math.max(value, 0), MAX_MASTER_ROTATION);
}

export function ObjectDashboard() {
  const [objects, setObjects] = useState<LunarTidesObjectRow[]>(defaultObjects);
  const [colours, setColours] = useState<LunarTidesColour[]>(defaultColours);
  const [form, setForm] = useState<LunarTidesObjectRow>(defaultObjects[0]);
  const [mode, setMode] = useState<DashboardMode>("display");
  const [isAboutOpen, setIsAboutOpen] = useState(false);
  const [masterRotation, setMasterRotation] = useState(0);
  const [dateTime, setDateTime] = useState(getDateTime(0));
  const [status, setStatus] = useState("Loading LunarTidesSim objects...");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  useEffect(() => {
    void loadObjects();
  }, []);

  const mergedObjects = useMemo(() => {
    const merged = [...objects];
    const existingIndex = merged.findIndex((object) => object.Name === form.Name);

    if (form.Name) {
      if (existingIndex >= 0) {
        merged[existingIndex] = form;
      } else {
        merged.push(form);
      }
    }

    return merged.sort((a, b) => a.LayerOrder - b.LayerOrder || a.Name.localeCompare(b.Name));
  }, [form, objects]);

  const anchorOptions = useMemo(
    () => Array.from(new Set(["Canvas", ...objects.map((object) => object.Name)])),
    [objects]
  );
  const canvasObject = useMemo(
    () => mergedObjects.find((object) => object.Name === "Canvas") ?? defaultObjects[0],
    [mergedObjects]
  );
  const rendererOutput = useMemo(
    () => buildRendererOutput(mergedObjects, colours, masterRotation),
    [colours, masterRotation, mergedObjects]
  );
  const activeObject = useMemo(
    () => mergedObjects.find((object) => object.Name === form.Name) ?? form,
    [form, mergedObjects]
  );

  async function loadObjects() {
    try {
      const response = await fetch("/api/objects", { cache: "no-store" });

      if (!response.ok) {
        throw new Error(await readApiError(response));
      }

      const payload = (await response.json()) as { objects: LunarTidesObjectRow[]; colours?: LunarTidesColour[] };
      const nextColours = payload.colours && payload.colours.length > 0 ? payload.colours : defaultColours;

      if (payload.objects.length > 0) {
        setObjects(payload.objects.sort((a, b) => a.LayerOrder - b.LayerOrder || a.Name.localeCompare(b.Name)));
        setColours(nextColours);
        setForm(payload.objects[0]);
        setStatus(`Loaded ${payload.objects.length} schema objects from Supabase.`);
        return;
      }

      setObjects([]);
      setColours(nextColours);
      setForm(defaultObjects[0]);
      setStatus("The LunarTidesSim table is empty. Seed the starter schema to begin.");
    } catch (error) {
      setObjects(defaultObjects);
      setColours(defaultColours);
      setForm(defaultObjects[0]);
      setErrorMessage(error instanceof Error ? error.message : "Could not load objects.");
      setStatus("Supabase is not connected yet. Showing local LunarTidesSim starter rows.");
    }
  }

  async function handleSave() {
    setIsBusy(true);
    setErrorMessage(null);

    try {
      const response = await fetch("/api/objects", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(form)
      });

      if (!response.ok) {
        throw new Error(await readApiError(response));
      }

      const payload = (await response.json()) as { object: LunarTidesObjectRow };
      const next = [...objects.filter((object) => object.Name !== payload.object.Name), payload.object].sort(
        (a, b) => a.LayerOrder - b.LayerOrder || a.Name.localeCompare(b.Name)
      );

      setObjects(next);
      setForm(payload.object);
      setStatus(`Saved ${payload.object.Name} to LunarTidesSim.`);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Could not save object.");
    } finally {
      setIsBusy(false);
    }
  }

  async function handleDelete() {
    if (!form.Name) {
      return;
    }

    setIsBusy(true);
    setErrorMessage(null);

    try {
      const response = await fetch(`/api/objects/${encodeURIComponent(form.Name)}`, { method: "DELETE" });

      if (!response.ok) {
        throw new Error(await readApiError(response));
      }

      const nextObjects = objects.filter((object) => object.Name !== form.Name);
      setObjects(nextObjects);
      setForm(nextObjects[0] ?? blankObject);
      setStatus(`Deleted ${form.Name} from LunarTidesSim.`);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Could not delete object.");
    } finally {
      setIsBusy(false);
    }
  }

  async function handleSeed() {
    setIsBusy(true);
    setErrorMessage(null);

    try {
      const response = await fetch("/api/objects/seed", { method: "POST" });

      if (!response.ok) {
        throw new Error(await readApiError(response));
      }

      const payload = (await response.json()) as { objects: LunarTidesObjectRow[]; colours?: LunarTidesColour[] };
      setObjects(payload.objects.sort((a, b) => a.LayerOrder - b.LayerOrder || a.Name.localeCompare(b.Name)));
      setColours(payload.colours && payload.colours.length > 0 ? payload.colours : defaultColours);
      setForm(payload.objects[0] ?? defaultObjects[0]);
      setStatus("Seeded the generalized LunarTidesSim schema in Supabase.");
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Could not seed objects.");
    } finally {
      setIsBusy(false);
    }
  }

  function updateField<Key extends keyof LunarTidesObjectRow>(field: Key, value: LunarTidesObjectRow[Key]) {
    setForm((current) => ({
      ...current,
      [field]: value
    }));
  }

  function selectObject(name: string) {
    const object = mergedObjects.find((entry) => entry.Name === name);

    if (object) {
      setForm(object);
      setErrorMessage(null);
    }
  }

  function handleMasterRotationChange(value: number) {
    const nextValue = clampMasterRotation(value);
    setMasterRotation(nextValue);
    setDateTime(getDateTime(nextValue));
  }

  function handleDateTimeChange(value: string) {
    setDateTime(value);
    setMasterRotation(clampMasterRotation(getMasterRotationFromDateTime(value)));
  }

  const controlsPanel = (
    <section className="controls card">
      <div className="section-heading">
        <p className="eyebrow">Master Controls</p>
        <h2>Time and rotation</h2>
      </div>
      <p className="controls__note">Drag Sun or Moon to adjust rotation.</p>
      <div className="controls__grid">
        <label>
          <span>MasterRotation (degrees)</span>
          <input
            type="number"
            min="0"
            max={MAX_MASTER_ROTATION}
            value={Math.round(masterRotation)}
            onChange={(event) => handleMasterRotationChange(Number(event.target.value))}
          />
        </label>
        <label>
          <span>LunarCycleDay &amp; Time</span>
          <input value={dateTime} onChange={(event) => handleDateTimeChange(event.target.value)} />
        </label>
        <label className="controls__slider">
          <span>{`DisplayRotation (0-${MAX_MASTER_ROTATION}°)`}</span>
          <input
            type="range"
            min="0"
            max={MAX_MASTER_ROTATION}
            step="1"
            value={masterRotation}
            onChange={(event) => handleMasterRotationChange(Number(event.target.value))}
          />
        </label>
      </div>
      <div className="controls__footer">
        <span className="controls__copyright">© BobC 2026</span>
      </div>
    </section>
  );

  return (
    <main className="shell">
      <div className="shell__backdrop shell__backdrop--one" />
      <div className="shell__backdrop shell__backdrop--two" />

      <section className="hero card">
        <div className="hero__topbar">
          <div className="hero__identity">
            <p className="eyebrow">LunarTidesSim</p>
            <h1>Simplified Tidal System - Priming and Lagging</h1>
            <p className="hero__description">
              Live rotation controls, direct solar and lunar dragging, and a separate CRUD workspace for object editing.
            </p>
          </div>
          <button
            type="button"
            className="button hero__mode-toggle"
            onClick={() => setMode((current) => (current === "display" ? "crud" : "display"))}
          >
            {mode === "crud" ? "Display Mode" : "CRUD mode"}
          </button>
          {mode === "display" ? (
            <button type="button" className="button button--ghost" onClick={() => setIsAboutOpen(true)}>
              About
            </button>
          ) : null}
        </div>
        {mode === "crud" ? (
          <HeroMeta mode={mode} masterRotation={masterRotation} dateTime={dateTime} status={status} />
        ) : null}
      </section>

      {mode === "display" ? (
        <div className="workspace workspace--display">
          <TideDiagram
            objects={mergedObjects}
            colours={colours}
            masterRotation={masterRotation}
            mode="display"
            onMasterRotationChange={handleMasterRotationChange}
          />
          {controlsPanel}
        </div>
      ) : (
        <div className="workspace workspace--crud">
          {controlsPanel}
          <section className="editor card">
          <div className="section-heading">
            <p className="eyebrow">Object Manager</p>
            <h2>CRUD LunarTidesSim rows</h2>
          </div>

          <div className="toolbar">
            <button type="button" className="button button--ghost" onClick={() => setForm(blankObject)}>
              New object
            </button>
            <button type="button" className="button button--ghost" onClick={handleSeed} disabled={isBusy}>
              Seed defaults
            </button>
            <button type="button" className="button" onClick={handleSave} disabled={isBusy}>
              {isBusy ? "Working..." : "Save object"}
            </button>
            <button type="button" className="button button--danger" onClick={handleDelete} disabled={isBusy || !form.Name}>
              Delete object
            </button>
          </div>

          <div className="suggestions">
            {mergedObjects.map((object) => (
              <button key={object.Name} type="button" className="starter" onClick={() => selectObject(object.Name)}>
                {object.Name}
              </button>
            ))}
          </div>

          <div className="object-grid">
            <label>
              <span>Name</span>
              <input aria-label="Name" value={form.Name} onChange={(event) => updateField("Name", event.target.value)} />
            </label>
            <label>
              <span>Anchor</span>
              <select
                aria-label="Anchor"
                value={form.Anchor ?? ""}
                onChange={(event) => updateField("Anchor", event.target.value || null)}
              >
                <option value="">Canvas origin</option>
                {anchorOptions.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span>Shape</span>
              <select
                aria-label="Shape"
                value={form.Shape}
                onChange={(event) => updateField("Shape", event.target.value as LunarTidesObjectRow["Shape"])}
              >
                {tidalObjectShapes.map((shape) => (
                  <option key={shape} value={shape}>
                    {shape}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span>Colour</span>
              <select
                aria-label="Colour"
                value={form.Colour ?? ""}
                onChange={(event) => updateField("Colour", event.target.value || null)}
              >
                <option value="">None</option>
                {colours.map((colour) => (
                  <option key={colour.ColourName} value={colour.ColourName}>
                    {colour.ColourName}
                  </option>
                ))}
              </select>
            </label>
            <label className="object-grid__wide">
              <span>ExtraText</span>
              <textarea
                aria-label="ExtraText"
                value={stringifyNullable(form.ExtraText)}
                onChange={(event) => updateField("ExtraText", event.target.value || null)}
              />
            </label>
            <label className="object-grid__wide">
              <span>ImageUrl</span>
              <input
                aria-label="ImageUrl"
                value={stringifyNullable(form.ImageUrl)}
                onChange={(event) => updateField("ImageUrl", event.target.value || null)}
              />
            </label>
            <NumberField form={form} field="X" updateField={updateField} />
            <NumberField form={form} field="Y" updateField={updateField} />
            <NumberField form={form} field="InitialRotation" updateField={updateField} />
            <NumberField form={form} field="RotationRate" updateField={updateField} />
            <NumberField form={form} field="VisibleFrom" updateField={updateField} />
            <NumberField form={form} field="VisibleTo" updateField={updateField} />
            <NumberField form={form} field="LayerOrder" integer updateField={updateField} />
            <NumberField form={form} field="Dim1" updateField={updateField} />
            <NumberField form={form} field="Dim2" updateField={updateField} />
            <NumberField form={form} field="OrbitRadius" updateField={updateField} />
            <NumberField form={form} field="Transparency" integer updateField={updateField} />
            <NumberField form={form} field="StrokeWidth" updateField={updateField} />
            <NumberField form={form} field="LabelDx" updateField={updateField} />
            <NumberField form={form} field="LabelDy" updateField={updateField} />
            <label>
              <span>FillStyle</span>
              <select
                aria-label="FillStyle"
                value={form.FillStyle}
                onChange={(event) => updateField("FillStyle", event.target.value as LunarTidesObjectRow["FillStyle"])}
              >
                {fillStyles.map((style) => (
                  <option key={style} value={style}>
                    {style}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span>StrokeStyle</span>
              <select
                aria-label="StrokeStyle"
                value={form.StrokeStyle}
                onChange={(event) => updateField("StrokeStyle", event.target.value as LunarTidesObjectRow["StrokeStyle"])}
              >
                {strokeStyles.map((style) => (
                  <option key={style} value={style}>
                    {style}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span>TextAlign</span>
              <select
                aria-label="TextAlign"
                value={form.TextAlign}
                onChange={(event) => updateField("TextAlign", event.target.value as LunarTidesObjectRow["TextAlign"])}
              >
                {textAlignments.map((alignment) => (
                  <option key={alignment} value={alignment}>
                    {alignment}
                  </option>
                ))}
              </select>
            </label>
            <label className="checkbox-field">
              <span>LabelVisible</span>
              <input
                aria-label="LabelVisible"
                type="checkbox"
                checked={form.LabelVisible}
                onChange={(event) => updateField("LabelVisible", event.target.checked)}
              />
            </label>
          </div>

          {errorMessage ? <p className="error-banner">{errorMessage}</p> : null}

          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Shape</th>
                  <th>Anchor</th>
                  <th>Layer</th>
                  <th>Orbit</th>
                  <th>Rotation</th>
                  <th>Visible</th>
                  <th>Colour</th>
                </tr>
              </thead>
              <tbody>
                {objects
                  .slice()
                  .sort((a, b) => a.LayerOrder - b.LayerOrder || a.Name.localeCompare(b.Name))
                  .map((object) => (
                    <tr key={object.Name} onClick={() => selectObject(object.Name)}>
                      <td>{object.Name}</td>
                      <td>{object.Shape}</td>
                      <td>{object.Anchor ?? "Canvas"}</td>
                      <td>{object.LayerOrder}</td>
                      <td>{object.OrbitRadius}</td>
                      <td>{`${object.InitialRotation}/${object.RotationRate}`}</td>
                      <td>{`${object.VisibleFrom}-${object.VisibleTo}`}</td>
                      <td>{object.Colour ?? "None"}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
          </section>

          <div className="summary-stack">
            <SummaryPanel
              canvasObject={canvasObject}
              mode={mode}
              objectCount={mergedObjects.length}
              selectedObject={activeObject}
              status={status}
              visibleCount={rendererOutput.drawables.length}
            />
            <TideDiagram
              objects={mergedObjects}
              colours={colours}
              masterRotation={masterRotation}
              mode="crud"
              onMasterRotationChange={handleMasterRotationChange}
            />
          </div>
        </div>
      )}

      {isAboutOpen ? (
        <div className="modal-backdrop" role="presentation" onClick={() => setIsAboutOpen(false)}>
          <section
            className="modal card"
            role="dialog"
            aria-modal="true"
            aria-labelledby="about-dialog-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="modal__topbar">
              <div className="hero__identity">
                <p className="eyebrow">About</p>
                <h2 id="about-dialog-title">Display and edit the tidal scene schema.</h2>
                <p className="hero__description">
                  Canvas-driven preview, live rotation controls, and a separate CRUD workspace for object editing.
                </p>
              </div>
              <button type="button" className="button" onClick={() => setIsAboutOpen(false)}>
                Dismiss
              </button>
            </div>

            <HeroMeta mode={mode} masterRotation={masterRotation} dateTime={dateTime} status={status} />

            <SummaryPanel
              canvasObject={canvasObject}
              mode="display"
              objectCount={mergedObjects.length}
              selectedObject={activeObject}
              status={status}
              visibleCount={rendererOutput.drawables.length}
            />
          </section>
        </div>
      ) : null}
    </main>
  );
}

function HeroMeta({
  dateTime,
  masterRotation,
  mode,
  status
}: {
  dateTime: string;
  masterRotation: number;
  mode: DashboardMode;
  status: string;
}) {
  return (
    <div className="hero__meta">
      <div>
        <span className="hero__label">Persistence</span>
        <strong>Supabase tables: LunarTidesSim + Colours</strong>
      </div>
      <div>
        <span className="hero__label">State</span>
        <strong>{`MasterRotation ${masterRotation.toFixed(0)}° | ${dateTime}`}</strong>
      </div>
      <div>
        <span className="hero__label">Mode</span>
        <strong>{mode === "display" ? "Canvas display" : "CRUD workspace"}</strong>
      </div>
      <div>
        <span className="hero__label">Status</span>
        <strong>{status}</strong>
      </div>
    </div>
  );
}

function SummaryPanel({
  canvasObject,
  mode,
  objectCount,
  selectedObject,
  status,
  visibleCount
}: {
  canvasObject: LunarTidesObjectRow;
  mode: DashboardMode;
  objectCount: number;
  selectedObject: LunarTidesObjectRow;
  status: string;
  visibleCount: number;
}) {
  return (
    <aside className="summary card">
      <div className="section-heading">
        <p className="eyebrow">{mode === "display" ? "Scene Summary" : "Selection Summary"}</p>
        <h2>{mode === "display" ? "Canvas and visibility" : "Current object and canvas"}</h2>
      </div>

      <div className="summary__stats">
        <div>
          <span>Canvas</span>
          <strong>{`${Math.round(canvasObject.Dim1)} × ${Math.round(canvasObject.Dim2)}`}</strong>
        </div>
        <div>
          <span>Objects</span>
          <strong>{objectCount}</strong>
        </div>
        <div>
          <span>Visible</span>
          <strong>{visibleCount}</strong>
        </div>
      </div>

      <div className="summary__panel">
        <p className="summary__label">Selected object</p>
        <h3>{selectedObject.Name || "New object"}</h3>
        <p className="summary__copy">
          {selectedObject.Shape} on {selectedObject.Anchor ?? "Canvas"} with position {selectedObject.X}, {selectedObject.Y}
          {selectedObject.OrbitRadius ? ` and orbit radius ${selectedObject.OrbitRadius}` : ""}.
        </p>
      </div>

      <div className="summary__facts">
        <div>
          <span>Dimensions</span>
          <strong>{`${selectedObject.Dim1} × ${selectedObject.Dim2}`}</strong>
        </div>
        <div>
          <span>Rotation</span>
          <strong>{`${selectedObject.InitialRotation} / ${selectedObject.RotationRate}`}</strong>
        </div>
        <div>
          <span>Visibility</span>
          <strong>{`${selectedObject.VisibleFrom}° to ${selectedObject.VisibleTo}°`}</strong>
        </div>
        <div>
          <span>Layer</span>
          <strong>{selectedObject.LayerOrder}</strong>
        </div>
      </div>

      <p className="summary__status">{status}</p>
    </aside>
  );
}

function NumberField({
  field,
  form,
  integer,
  updateField
}: {
  field:
    | "X"
    | "Y"
    | "InitialRotation"
    | "RotationRate"
    | "VisibleFrom"
    | "VisibleTo"
    | "LayerOrder"
    | "Dim1"
    | "Dim2"
    | "OrbitRadius"
    | "Transparency"
    | "StrokeWidth"
    | "LabelDx"
    | "LabelDy";
  form: LunarTidesObjectRow;
  integer?: boolean;
  updateField: <Key extends keyof LunarTidesObjectRow>(field: Key, value: LunarTidesObjectRow[Key]) => void;
}) {
  const [draftValue, setDraftValue] = useState(String(form[field]));

  useEffect(() => {
    setDraftValue(String(form[field]));
  }, [field, form]);

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const nextDraft = event.target.value;
    setDraftValue(nextDraft);

    if (nextDraft === "" || nextDraft === "-" || nextDraft === "." || nextDraft === "-.") {
      return;
    }

    const value = integer ? Number.parseInt(nextDraft, 10) : Number(nextDraft);

    if (Number.isNaN(value)) {
      return;
    }

    updateField(field, value as LunarTidesObjectRow[typeof field]);
  }

  function handleBlur() {
    if (draftValue === "" || draftValue === "-" || draftValue === "." || draftValue === "-.") {
      setDraftValue(String(form[field]));
    }
  }

  return (
    <label>
      <span>{field}</span>
      <input
        aria-label={field}
        type="number"
        step={integer ? "1" : "0.1"}
        value={draftValue}
        onChange={handleChange}
        onBlur={handleBlur}
      />
    </label>
  );
}
