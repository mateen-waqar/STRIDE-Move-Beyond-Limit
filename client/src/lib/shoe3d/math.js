export const clamp = (x, min = 0, max = 1) => Math.min(max, Math.max(min, x));
export const mix = (a, b, t) => a + (b - a) * t;
export const smooth = (t) => t * t * (3 - 2 * t);
export const easeOut = (t) => 1 - (1 - clamp(t)) ** 4;
export const easeIn = (t) => clamp(t) ** 3;

/** Moves `a` towards `b` at the same speed whatever the frame rate. */
export const damp = (a, b, speed, dt) => mix(a, b, 1 - Math.exp(-speed * dt));
