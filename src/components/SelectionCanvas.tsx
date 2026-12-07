import { useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import {
  isDrawable,
  moveRegion,
  normalizeRect,
  regionColor,
  resizeRegion,
  sameRegions,
  type Handle,
  type Point,
} from "../lib/geometry";
import type { Region, WorkspaceImage } from "../types";
import "./SelectionCanvas.css";

type SelectionCanvasProps = {
  image: WorkspaceImage;
  regions: Region[];
  selectedId: string | null;
  zoom: number;
  onSelect: (id: string | null) => void;
  onCommit: (regions: Region[], selectId?: string | null) => void;
};

type DragState =
  | { kind: "draw"; x0: number; y0: number }
  | { kind: "move"; id: string; origin: Region; x0: number; y0: number }
  | { kind: "resize"; id: string; origin: Region; handle: Handle };

const HANDLES: Handle[] = ["nw", "ne", "sw", "se"];

export function SelectionCanvas({
  image,
  regions,
  selectedId,
  zoom,
  onSelect,
  onCommit,
}: SelectionCanvasProps) {
  const overlayRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<DragState | null>(null);
  const previewRef = useRef<Region[] | null>(null);
  const draftRef = useRef<{ x: number; y: number; width: number; height: number } | null>(null);
  const [preview, setPreview] = useState<Region[] | null>(null);
  const [draft, setDraft] = useState<{ x: number; y: number; width: number; height: number } | null>(
    null,
  );

  const shown = preview ?? regions;

  function pointFromEvent(event: PointerEvent<HTMLElement>): Point | null {
    const overlay = overlayRef.current;
    if (!overlay) return null;
    const rect = overlay.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return null;
    return {
      x: clamp01((event.clientX - rect.left) / rect.width),
      y: clamp01((event.clientY - rect.top) / rect.height),
    };
  }

  function onPointerDown(event: PointerEvent<HTMLDivElement>) {
    if (event.button !== 0) return;
    const point = pointFromEvent(event);
    const overlay = overlayRef.current;
    if (!point || !overlay) return;

    overlay.setPointerCapture(event.pointerId);
    overlay.focus({ preventScroll: true });
    const target = event.target instanceof HTMLElement ? event.target : null;
    const handle = target?.dataset.handle as Handle | undefined;
    const regionId = target?.closest<HTMLElement>("[data-region-id]")?.dataset.regionId;

    if (handle && regionId) {
      const origin = regions.find((region) => region.id === regionId);
      if (!origin) return;
      onSelect(regionId);
      dragRef.current = { kind: "resize", id: regionId, origin, handle };
      return;
    }

    if (regionId) {
      const origin = regions.find((region) => region.id === regionId);
      if (!origin) return;
      onSelect(regionId);
      dragRef.current = { kind: "move", id: regionId, origin, x0: point.x, y0: point.y };
      return;
    }

    onSelect(null);
    dragRef.current = { kind: "draw", x0: point.x, y0: point.y };
    setDraft({ x: point.x, y: point.y, width: 0, height: 0 });
  }

  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    const drag = dragRef.current;
    const point = pointFromEvent(event);
    if (!drag || !point) return;

    if (drag.kind === "draw") {
      const rect = normalizeRect(drag.x0, drag.y0, point.x, point.y);
      draftRef.current = rect;
      setDraft(rect);
      return;
    }

    const next =
      drag.kind === "move"
        ? regions.map((region) =>
            region.id === drag.id ? moveRegion(drag.origin, point.x - drag.x0, point.y - drag.y0) : region,
          )
        : regions.map((region) =>
            region.id === drag.id ? resizeRegion(drag.origin, drag.handle, point) : region,
          );
    previewRef.current = next;
    setPreview(next);
  }

  function onPointerUp() {
    const drag = dragRef.current;
    const rect = draftRef.current;
    const next = previewRef.current;
    dragRef.current = null;
    draftRef.current = null;
    previewRef.current = null;
    setDraft(null);
    setPreview(null);

    if (!drag) return;

    if (drag.kind === "draw") {
      if (!rect || !isDrawable(rect.width, rect.height)) return;
      const region: Region = {
        id: crypto.randomUUID(),
        ...rect,
        instruction: "",
        operation: "restyle",
      };
      onCommit([...regions, region], region.id);
      return;
    }

    if (!next || sameRegions(next, regions)) return;
    onCommit(next, drag.id);
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (!selectedId) return;
    const step = event.shiftKey ? 0.05 : 0.01;
    let dx = 0;
    let dy = 0;
    if (event.key === "ArrowLeft") dx = -step;
    else if (event.key === "ArrowRight") dx = step;
    else if (event.key === "ArrowUp") dy = -step;
    else if (event.key === "ArrowDown") dy = step;
    else return;

    event.preventDefault();
    const next = regions.map((region) =>
      region.id === selectedId ? moveRegion(region, dx, dy) : region,
    );
    onCommit(next, selectedId);
  }

  return (
    <div className="canvas-panel">
      <div className="canvas-scroll">
        <div className="canvas-frame" style={{ width: `${zoom * 100}%` }}>
          <img src={image.url} alt={`Reference image: ${image.name}`} draggable={false} />
          <div
            ref={overlayRef}
            className="canvas-overlay"
            role="application"
            tabIndex={0}
            aria-label="Image canvas. Drag on empty space to mark a region. Drag a mark to move it."
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
            onKeyDown={onKeyDown}
          >
            {shown.map((region, index) => {
              const selected = region.id === selectedId;
              return (
                <div
                  key={region.id}
                  className={selected ? "region is-selected" : "region"}
                  data-region-id={region.id}
                  style={markStyle(region, regionColor(index))}
                  title={region.instruction.trim() || `Region ${index + 1}, no description yet`}
                >
                  <span className="region-index">{index + 1}</span>
                  {selected &&
                    HANDLES.map((handle) => (
                      <span
                        key={handle}
                        className={`handle handle-${handle}`}
                        data-handle={handle}
                        data-region-id={region.id}
                      />
                    ))}
                </div>
              );
            })}
            {draft && (
              <div
                className="region is-draft"
                style={{
                  left: `${draft.x * 100}%`,
                  top: `${draft.y * 100}%`,
                  width: `${draft.width * 100}%`,
                  height: `${draft.height * 100}%`,
                }}
              />
            )}
          </div>
        </div>
      </div>
      <p className="canvas-hint">
        {regions.length === 0
          ? "Drag on the picture to mark a region. Try the sky, the tree, or the house."
          : "Drag a mark to move it, or a corner to resize it. Arrow keys nudge the selected mark. Shift moves farther."}
      </p>
    </div>
  );
}

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

function markStyle(region: Region, color: string): CSSProperties {
  return {
    left: `${region.x * 100}%`,
    top: `${region.y * 100}%`,
    width: `${region.width * 100}%`,
    height: `${region.height * 100}%`,
    ["--mark" as string]: color,
  };
}
