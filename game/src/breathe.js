// Moonwell breathing cue: the session's close. Three slow breaths — four
// seconds in, six seconds out — while a soft circle swells and settles and
// the words change with the breath. Then a single quiet line, and the night
// is done. No score, no hurry, no replay demand.

import { BREATH_IN_SEC, BREATH_OUT_SEC, BREATH_COUNT, VIEW_W, VIEW_H, lerp, clamp } from './config.js';

export function createBreath() {
  return {
    active: false,
    done: false,
    breath: 0, // which breath, 0-based
    phase: 'in', // 'in' | 'out'
    t: 0, // seconds into the current phase
    // 0 at the bottom of a breath, 1 at the top of an inhale.
    swell: 0,
  };
}

export function startBreath(breath) {
  breath.active = true;
  breath.done = false;
  breath.breath = 0;
  breath.phase = 'in';
  breath.t = 0;
  breath.swell = 0;
}

/** Advance the breathing cue one frame. Returns true when it finishes. */
export function updateBreath(breath, dt) {
  if (!breath.active || breath.done) return breath.done;
  breath.t += dt;
  const phaseLen = breath.phase === 'in' ? BREATH_IN_SEC : BREATH_OUT_SEC;
  const p = clamp(breath.t / phaseLen, 0, 1);
  // Ease the swell so the circle never jumps: slow at both ends.
  const eased = p * p * (3 - 2 * p);
  breath.swell = breath.phase === 'in' ? eased : 1 - eased;
  if (breath.t >= phaseLen) {
    breath.t = 0;
    if (breath.phase === 'in') {
      breath.phase = 'out';
    } else {
      breath.breath += 1;
      if (breath.breath >= BREATH_COUNT) {
        breath.done = true;
        breath.active = false;
        breath.swell = 0;
      } else {
        breath.phase = 'in';
      }
    }
  }
  return breath.done;
}

function breathWords(breath) {
  if (breath.done) return { line: 'Sleep well.', sub: 'the moon is tucked in' };
  if (breath.phase === 'in') return { line: 'breathe in…', sub: `breath ${breath.breath + 1} of ${BREATH_COUNT}` };
  return { line: '…and breathe out', sub: `breath ${breath.breath + 1} of ${BREATH_COUNT}` };
}

/** Draw the breathing cue: a swelling circle, the words, the count. */
export function drawBreath(ctx, breath, dim) {
  const cx = VIEW_W / 2;
  const cy = VIEW_H / 2 - 10;
  const baseR = 84;
  const r = baseR + breath.swell * 58;

  // The veil deepens the room for the cue, so the circle is the whole scene.
  // (The main dim veil is not drawn over the cue — this one is the darkening.)
  ctx.fillStyle = `rgba(6, 7, 20, ${(0.12 * dim).toFixed(3)})`;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  const glow = ctx.createRadialGradient(cx, cy, r * 0.3, cx, cy, r * 1.9);
  glow.addColorStop(0, 'rgba(200, 214, 255, 0.30)');
  glow.addColorStop(1, 'rgba(200, 214, 255, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 1.9, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(232, 238, 255, 1)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = 'rgba(226, 232, 255, 0.30)';
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();

  // A small moon resting in the middle of the breath.
  ctx.fillStyle = 'rgba(250, 240, 210, 1)';
  ctx.beginPath();
  ctx.arc(cx, cy, 20 + breath.swell * 6, 0, Math.PI * 2);
  ctx.fill();

  const words = breathWords(breath);
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(240, 243, 255, 1)';
  ctx.font = '300 44px Georgia, "Times New Roman", serif';
  ctx.fillText(words.line, cx, cy + 178);
  ctx.fillStyle = 'rgba(205, 211, 238, 0.95)';
  ctx.font = 'italic 20px Georgia, "Times New Roman", serif';
  ctx.fillText(words.sub, cx, cy + 214);

  if (breath.done) {
    ctx.fillStyle = 'rgba(170, 176, 208, 0.6)';
    ctx.font = '16px Georgia, serif';
    ctx.fillText('press R to play again, or just close your eyes', cx, cy + 248);
  }
}
