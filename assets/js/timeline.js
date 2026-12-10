// All animation state is a pure function of scroll progress: scrolling backwards restores every step.
export const clamp = (value, min = 0, max = 1) =>
  Math.min(max, Math.max(min, value));
export const mix = (a, b, t) => a + (b - a) * t;
// Exponential easing follows elapsed time, including missed frames on slower GPUs.
export const followProgress = (current, target, elapsedMs) =>
  mix(current, target, 1 - Math.exp(-Math.max(0, elapsedMs) / 32));
export const smooth = (start, end, value) => {
  const t = clamp((value - start) / (end - start));
  return t * t * (3 - 2 * t);
};
export const chapterStops = [0, 0.255, 0.47, 0.66, 0.99];
export function chapterAt(progress) {
  return progress < 0.16
    ? 0
    : progress < 0.365
      ? 1
      : progress < 0.555
        ? 2
        : progress < 0.785
          ? 3
          : 4;
}
const views = [
  // progress, orbit angle, distance, elevation, target x, target y, target z, field of view
  [0, 0.67, 14.8, 0.67, -0.2, 0.2, 0, 35],
  [0.115, 1.1, 14.8, 0.67, -0.2, 0.2, 0, 35],
  [0.21, 1.72, 10.5, 0.72, -2, 0.5, -0.2, 35],
  [0.31, 1.9, 10.2, 0.72, -2, 0.5, -0.2, 35],
  [0.39, 2.65, 16.4, 0.79, 0.2, 0.2, 0, 35],
  [0.5, 3.5, 14.8, 0.76, 0.1, 0.2, 0, 35],
  [0.61, 5.55, 10.4, 0.73, -2, 0.6, -0.7, 35],
  [0.71, 5.75, 10.2, 0.7, -2, 0.6, -0.7, 35],
  [0.8, Math.PI * 2 + 0.67, 14.8, 0.67, -0.2, 0.2, 0, 35],
  [0.84, Math.PI * 2 + 0.67, 14.8, 0.67, -0.2, 0.2, 0, 35],
];
// Shape-preserving Hermite tangents keep the camera moving through keyframes
// without overshooting close-up positions or the pause before the walkthrough.
const slopes = views.map((view, i) => view.map((_, axis) => {
  if (axis === 0) return 0;
  const secant = (a, b) => (b[axis] - a[axis]) / (b[0] - a[0]);
  if (i === 0) return secant(view, views[1]);
  if (i === views.length - 1) return 0;
  const previous = views[i - 1], next = views[i + 1];
  const left = secant(previous, view), right = secant(view, next);
  if (left * right <= 0) return 0;
  const h0 = view[0] - previous[0], h1 = next[0] - view[0];
  const w0 = 2 * h1 + h0, w1 = h1 + 2 * h0;
  return (w0 + w1) / (w0 / left + w1 / right);
}));
export function timelineAt(progress) {
  const p = clamp(Number.isFinite(progress) ? progress : 0);
  let segment = 0;
  while (segment < views.length - 2 && p > views[segment + 1][0]) segment++;
  const a = views[segment], b = views[segment + 1];
  const width = b[0] - a[0];
  const t = clamp((p - a[0]) / width), t2 = t * t, t3 = t2 * t;
  const v = a.map((value, axis) =>
    (2 * t3 - 3 * t2 + 1) * value +
    (t3 - 2 * t2 + t) * width * slopes[segment][axis] +
    (-2 * t3 + 3 * t2) * b[axis] +
    (t3 - t2) * width * slopes[segment + 1][axis]);
  return {
    progress: p,
    chapter: chapterAt(p),
    yaw: v[1],
    distance: v[2],
    elevation: v[3],
    target: v.slice(4, 7),
    fov: v[7],
    furniture: smooth(0.185, 0.275, p),
    separation: smooth(0.345, 0.395, p) * (1 - smooth(0.425, 0.515, p)),
    finish: smooth(0.565, 0.67, p),
    walk: smooth(0.845, 0.99, p),
    framing: smooth(0.125, 0.195, p) * (1 - smooth(0.78, 0.85, p)),
  };
}
