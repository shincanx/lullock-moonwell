// Moonwell configuration: every number that shapes the session lives here,
// so the rest of the game only ever reads a calm, slow set of constants.

export const VIEW_W = 1280;
export const VIEW_H = 720;

// The well sits a little below the middle of the screen; the moon sinks
// toward it as the rings line up.
export const WELL = { x: 640, y: 400 };

// One ring per layer of the night. Each ring carries one small mark that
// must be turned up to the moonbeam at twelve o'clock.
export const RINGS = [
  { name: 'Tide', radius: 112, color: '#a8d8e8', mark: 'drop', startAngle: -138 },
  { name: 'Star', radius: 168, color: '#ecd9a0', mark: 'star', startAngle: 97 },
  { name: 'Cloud', radius: 224, color: '#cdbcee', mark: 'cloud', startAngle: 214 },
];

// How close a mark must be to the moonbeam (in degrees) to settle in.
export const ALIGN_TOLERANCE_DEG = 7;

// The rings never hurry: the fastest a ring may turn, and how quickly a
// flung ring loses its spin. A tired adult should never feel chased.
export const MAX_TURN_DEG_PER_SEC = 26;
export const SPIN_FRICTION_PER_SEC = 2.2;

// The scene dims from full dusk light to this much light at the end.
export const DIM_FLOOR = 0.30;

// How slowly the light follows the puzzle: a full step takes seconds.
export const DIM_LERP_PER_SEC = 0.22;

// The closing breathing cue: three slow breaths, four seconds in and
// six seconds out, exactly as a sleep coach would pace them.
export const BREATH_IN_SEC = 4;
export const BREATH_OUT_SEC = 6;
export const BREATH_COUNT = 3;

// A short hush after the last ring settles, before the breathing begins.
export const SETTLE_PAUSE_SEC = 1.6;

// The stars are placed by a fixed seed, so every session opens on the
// same quiet sky and screenshots are repeatable.
export const STAR_SEED = 20261130;

/** A tiny deterministic random generator (mulberry32). */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Smallest signed difference between two angles, in degrees (-180..180). */
export function angleDelta(fromDeg, toDeg) {
  let d = (toDeg - fromDeg) % 360;
  if (d > 180) d -= 360;
  if (d < -180) d += 360;
  return d;
}

export const degToRad = (deg) => (deg * Math.PI) / 180;
export const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
export const lerp = (a, b, t) => a + (b - a) * t;
