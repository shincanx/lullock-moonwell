// Moonwell rendering: one draw of the whole scene, in order — sky, beam,
// well, rings with their marks, moon, then the quiet words around the edge.
// A dim veil lies over everything at the end, so the scene darkens as one
// piece. The text is drawn on the canvas so the screenshots read at a glance.

import { WELL, VIEW_W, VIEW_H, degToRad, lerp } from './config.js';
import { drawSky, drawMoon, drawWell, drawMoonbeam } from './sky.js';
import { drawBreath } from './breathe.js';

/** The small mark each ring carries, drawn at the ring's angle. */
function drawMark(ctx, ring) {
  const a = degToRad(ring.angle - 90);
  const x = WELL.x + Math.cos(a) * ring.radius;
  const y = WELL.y + Math.sin(a) * ring.radius;
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = ring.color;
  ctx.strokeStyle = 'rgba(10, 12, 30, 0.55)';
  ctx.lineWidth = 1.5;
  if (ring.mark === 'drop') {
    ctx.beginPath();
    ctx.moveTo(0, -11);
    ctx.quadraticCurveTo(9, 2, 0, 10);
    ctx.quadraticCurveTo(-9, 2, 0, -11);
    ctx.fill();
    ctx.stroke();
  } else if (ring.mark === 'star') {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? 12 : 5;
      const ang = (i * Math.PI) / 5 - Math.PI / 2;
      const px = Math.cos(ang) * r;
      const py = Math.sin(ang) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    // Cloud: three soft bumps.
    ctx.beginPath();
    ctx.arc(-8, 2, 6, 0, Math.PI * 2);
    ctx.arc(0, -4, 8, 0, Math.PI * 2);
    ctx.arc(8, 2, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

function drawRings(ctx, rings, selectedRing, dim, timeSec) {
  for (const ring of rings) {
    const lockedGlow = ring.locked ? 0.9 : 0.55;
    const isSelected = ring === selectedRing;
    // A settled ring glows a little warmer and stops shimmering.
    const shimmer = ring.locked ? 0 : 0.08 * Math.sin(timeSec * 0.7 + ring.radius);
    ctx.strokeStyle = ring.color;
    ctx.globalAlpha = (lockedGlow + shimmer) * (1 - dim * 0.25);
    ctx.lineWidth = ring.locked ? 3.5 : isSelected ? 3 : 2;
    ctx.beginPath();
    ctx.arc(WELL.x, WELL.y, ring.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
    drawMark(ctx, ring);
  }
}

function drawWords(ctx, state) {
  const dim = state.dim;
  ctx.textAlign = 'center';
  ctx.fillStyle = `rgba(232, 236, 255, ${(0.92 - dim * 0.35).toFixed(3)})`;
  ctx.font = '300 40px Georgia, "Times New Roman", serif';
  ctx.fillText('Lullock — Moonwell', VIEW_W / 2, 64);

  ctx.fillStyle = `rgba(196, 202, 230, ${(0.8 - dim * 0.3).toFixed(3)})`;
  ctx.font = 'italic 19px Georgia, "Times New Roman", serif';
  ctx.fillText('turn the rings · line each mark up with the moonbeam', VIEW_W / 2, 96);

  // The night's progress: three small dots, one per settled ring, and a
  // single line saying how dark the room has grown. No numbers, no score.
  const locked = state.rings.filter((r) => r.locked).length;
  for (let i = 0; i < 3; i++) {
    const x = VIEW_W / 2 - 28 + i * 28;
    const y = 676;
    ctx.beginPath();
    ctx.arc(x, y, 6, 0, Math.PI * 2);
    if (i < locked) {
      ctx.fillStyle = 'rgba(250, 240, 210, 0.9)';
      ctx.fill();
    } else {
      ctx.strokeStyle = 'rgba(200, 206, 235, 0.6)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  }
  const nightWords = ['dusk', 'the evening deepens', 'nearly night', 'night has come'][locked];
  ctx.fillStyle = `rgba(190, 196, 225, ${(0.75 - dim * 0.25).toFixed(3)})`;
  ctx.font = '16px Georgia, serif';
  ctx.fillText(nightWords, VIEW_W / 2, 648);

  // Which ring the keys will turn, for the keyboard player.
  const sel = state.input ? state.input.selectedRing() : null;
  if (sel && state.phase === 'play' && !sel.locked) {
    ctx.fillStyle = 'rgba(170, 176, 208, 0.55)';
    ctx.font = '14px Georgia, serif';
    ctx.fillText(`keys turn the ${sel.name} ring · drag any ring, or press 1 2 3`, VIEW_W / 2, 706);
  }
}

/** Draw one frame of the session. */
export function drawScene(ctx, state, timeSec) {
  const dim = state.dim;
  drawSky(ctx, dim, timeSec);
  drawMoonbeam(ctx, dim, timeSec);
  drawWell(ctx, dim);
  const selected = state.input ? state.input.selectedRing() : null;
  drawRings(ctx, state.rings, state.phase === 'play' ? selected : null, dim, timeSec);
  const inCue = state.phase === 'breathe' || state.phase === 'done';
  // During the breathing cue the small moon inside the breath circle is the
  // moon; the sky moon would double it, so it is not drawn.
  if (!inCue) drawMoon(ctx, dim);
  if (inCue) {
    drawBreath(ctx, state.breath, dim);
  } else {
    drawWords(ctx, state);
  }
  // The dim veil: the whole scene darkens together, smoothly, with no jump.
  // The breathing cue carries its own veil, so it is never veiled twice.
  if (!inCue) {
    const veil = lerp(0, 0.62, dim);
    if (veil > 0.005) {
      ctx.fillStyle = `rgba(4, 5, 16, ${veil.toFixed(3)})`;
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    }
  }
}
