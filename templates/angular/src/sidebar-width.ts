// The sidebar's width, which its edge sets from the `md` width: its bounds
// and its default. Pure: no DOM, no Angular.

export const SIDEBAR_DEFAULT_WIDTH = 256;
export const SIDEBAR_MIN_WIDTH = 200;
export const SIDEBAR_MAX_WIDTH = 480;
/** Of the window's width, at most. */
const MAX_SHARE = 0.4;
/** What an arrow key moves the sidebar's edge by. */
export const SIDEBAR_WIDTH_STEP = 16;

/** The sidebar's width, between its bounds for a window `room` pixels wide. */
export function clampSidebarWidth(width: number, room: number): number {
  const most = Math.max(
    SIDEBAR_MIN_WIDTH,
    Math.min(SIDEBAR_MAX_WIDTH, Math.floor(room * MAX_SHARE)),
  );
  return Math.round(Math.min(most, Math.max(SIDEBAR_MIN_WIDTH, width)));
}

/** A width as stored: a number between the bounds, else the default. */
export function readSidebarWidth(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value)
    ? Math.round(Math.min(SIDEBAR_MAX_WIDTH, Math.max(SIDEBAR_MIN_WIDTH, value)))
    : SIDEBAR_DEFAULT_WIDTH;
}
