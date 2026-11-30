// Moonwell rings: the puzzle itself. Three rings turn around the well, each
// carrying one small mark. Turn a mark up to the moonbeam at twelve o'clock
// and the ring settles with a soft chime; settle all three and the moon sinks
// into the well. Nothing here hurries: every turn is capped and damped.

import {
  RINGS,
  ALIGN_TOLERANCE_DEG,
  MAX_TURN_DEG_PER_SEC,
  SPIN_FRICTION_PER_SEC,
  angleDelta,
  clamp,
} from './config.js';

export function createRings() {
  return RINGS.map((def) => ({
    name: def.name,
    radius: def.radius,
    color: def.color,
    mark: def.mark,
    // The angle the mark sits at now, in degrees; 0 is the moonbeam.
    angle: def.startAngle,
    // The angle a drag is steering the ring toward, or null when free.
    targetAngle: null,
    // Degrees per second while the ring is spinning.
    velocity: 0,
    locked: false,
    // 0..1 while the ring is settling into its lock.
    settle: 0,
  }));
}

/** How many rings have settled. */
export function lockedCount(rings) {
  return rings.filter((r) => r.locked).length;
}

/** True once every ring has settled. */
export function allLocked(rings) {
  return rings.every((r) => r.locked);
}

/**
 * Steer one ring. A drag sets a target angle; the ring turns toward it at
 * no more than the gentle cap, so even a wild drag stays slow.
 */
export function steerRing(ring, targetAngle, dt) {
  if (ring.locked) return;
  const delta = angleDelta(ring.angle, targetAngle);
  const step = clamp(delta, -MAX_TURN_DEG_PER_SEC * dt, MAX_TURN_DEG_PER_SEC * dt);
  ring.angle += step;
  ring.velocity = step / Math.max(dt, 0.001);
}

/** Nudge a ring with the keyboard: a slow, steady turn. */
export function nudgeRing(ring, direction, dt) {
  if (ring.locked) return;
  ring.angle += direction * MAX_TURN_DEG_PER_SEC * 0.55 * dt;
  ring.velocity = direction * MAX_TURN_DEG_PER_SEC * 0.55;
}

/**
 * Advance the rings one frame. A ring with a target keeps turning toward it;
 * a flung ring keeps a little spin that friction eats away. A ring whose
 * mark drifts within tolerance of the moonbeam settles and locks.
 * Returns the ring that just locked, if any.
 */
export function updateRings(rings, dt, onLock) {
  let newlyLocked = null;
  for (const ring of rings) {
    if (ring.locked) {
      if (ring.settle < 1) ring.settle = Math.min(1, ring.settle + dt * 1.4);
      continue;
    }
    if (ring.targetAngle !== null) {
      steerRing(ring, ring.targetAngle, dt);
    } else if (ring.velocity !== 0) {
      ring.angle += ring.velocity * dt;
      const decay = Math.exp(-SPIN_FRICTION_PER_SEC * dt);
      ring.velocity *= decay;
      if (Math.abs(ring.velocity) < 0.5) ring.velocity = 0;
    }
    ring.angle = ((ring.angle + 180) % 360 + 360) % 360 - 180;
    if (Math.abs(angleDelta(ring.angle, 0)) <= ALIGN_TOLERANCE_DEG) {
      ring.locked = true;
      ring.angle = 0;
      ring.velocity = 0;
      ring.targetAngle = null;
      newlyLocked = ring;
      if (onLock) onLock(ring);
    }
  }
  return newlyLocked;
}

/** The ring whose band a point (px, py) falls on, or null. */
export function ringAtPoint(rings, cx, cy, px, py) {
  const dx = px - cx;
  const dy = py - cy;
  const dist = Math.hypot(dx, dy);
  let best = null;
  let bestGap = Infinity;
  for (const ring of rings) {
    const gap = Math.abs(dist - ring.radius);
    if (gap < 26 && gap < bestGap) {
      best = ring;
      bestGap = gap;
    }
  }
  return best;
}

/** The angle, in degrees, of a point around the well's center. */
export function pointerAngle(cx, cy, px, py) {
  return (Math.atan2(py - cy, px - cx) * 180) / Math.PI + 90;
}
