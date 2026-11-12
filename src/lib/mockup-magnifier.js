export const initialMagnifierState = { enabled: true, hovering: false, manual: false };

export function magnifierState(state, action) {
  if (action === "toggle") return state.enabled
    ? { enabled: false, hovering: false, manual: false }
    : { enabled: true, hovering: false, manual: true };
  if (action === "disable") return { enabled: false, hovering: false, manual: false };
  if (action === "leave") return { ...state, hovering: false };
  if (action === "mouse-leave") return { ...state, hovering: false, manual: false };
  if (!state.enabled) return state;
  if (action === "hover") return state.hovering ? state : { ...state, hovering: true };
  if (action === "manual") return state.manual ? state : { ...state, manual: true };
  return state;
}

export function magnifierGeometry({ width, height, lensSize, border = 2, x, y }) {
  if (width <= 0 || height <= 0 || lensSize <= 0) return null;
  const px = Math.max(0, Math.min(width, x));
  const py = Math.max(0, Math.min(height, y));
  const radius = lensSize / 2;
  // The artwork starts inside the lens border; using the outside radius here
  // shifts the magnified detail away from the pointer.
  const insideRadius = Math.max(0, radius - border);
  return {
    x: px / width, y: py / height,
    left: Math.max(Math.min(radius, width / 2), Math.min(width - radius, px)),
    top: Math.max(Math.min(radius, height / 2), Math.min(height - radius, py)),
    artX: insideRadius - px * 2.5, artY: insideRadius - py * 2.5,
  };
}
