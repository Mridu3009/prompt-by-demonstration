import type { Region } from "../types";

export type Point = { x: number; y: number };

export type Handle = "nw" | "ne" | "sw" | "se";

/** Smallest mark we keep, as a fraction of the image. Smaller drags are treated as clicks. */
const MIN_SIZE = 0.015;

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function normalizeRect(x0: number, y0: number, x1: number, y1: number) {
  return {
    x: Math.min(x0, x1),
    y: Math.min(y0, y1),
    width: Math.abs(x1 - x0),
    height: Math.abs(y1 - y0),
  };
}

export function isDrawable(width: number, height: number): boolean {
  return width >= MIN_SIZE && height >= MIN_SIZE;
}

export function moveRegion(origin: Region, dx: number, dy: number): Region {
  return {
    ...origin,
    x: clamp(origin.x + dx, 0, 1 - origin.width),
    y: clamp(origin.y + dy, 0, 1 - origin.height),
  };
}

export function resizeRegion(origin: Region, handle: Handle, point: Point): Region {
  let left = origin.x;
  let top = origin.y;
  let right = origin.x + origin.width;
  let bottom = origin.y + origin.height;

  if (handle === "nw" || handle === "sw") left = clamp(point.x, 0, right - MIN_SIZE);
  if (handle === "ne" || handle === "se") right = clamp(point.x, left + MIN_SIZE, 1);
  if (handle === "nw" || handle === "ne") top = clamp(point.y, 0, bottom - MIN_SIZE);
  if (handle === "sw" || handle === "se") bottom = clamp(point.y, top + MIN_SIZE, 1);

  return {
    ...origin,
    x: left,
    y: top,
    width: right - left,
    height: bottom - top,
  };
}

/** Nudge a duplicated mark so it does not sit exactly on top of the original. */
export function offsetCopy(region: Region): { x: number; y: number } {
  const fitsRight = region.x + 0.04 <= 1 - region.width;
  const fitsDown = region.y + 0.04 <= 1 - region.height;
  return {
    x: clamp(region.x + (fitsRight ? 0.04 : -0.04), 0, 1 - region.width),
    y: clamp(region.y + (fitsDown ? 0.04 : -0.04), 0, 1 - region.height),
  };
}

export function sameRegions(a: Region[], b: Region[]): boolean {
  if (a.length !== b.length) return false;
  return a.every((region, index) => {
    const other = b[index];
    return (
      region.id === other.id &&
      region.x === other.x &&
      region.y === other.y &&
      region.width === other.width &&
      region.height === other.height &&
      region.instruction === other.instruction &&
      region.operation === other.operation
    );
  });
}

export const REGION_COLORS = ["#c4491d", "#1f6f64", "#2c5f9e", "#8a5a12", "#7a3e6d", "#3d6b3a"];

export function regionColor(index: number): string {
  return REGION_COLORS[index % REGION_COLORS.length];
}
