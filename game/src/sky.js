// Moonwell sky: the dusk sky, the stars, the moon and the stone well. All
// of it is drawn procedurally — no images — and every colour is mixed from
// the dim amount, so the whole scene darkens together, never in a jump.

import { WELL, VIEW_W, VIEW_H, STAR_SEED, mulberry32, lerp, clamp } from './config.js';

// Dusk colours at dim 0, deep-night colours at dim 1. The palette stays
// low-contrast and readable all the way down.
const SKY_TOP = { bright: [58, 74, 138], dark: [10, 13, 34] };
const SKY_BOTTOM = { bright: [146, 118, 158], dark: [26, 24, 52] };
const HILL = { bright: [52, 58, 92], dark: [14, 15, 34] };
const STONE = { bright: [122, 112, 128], dark: [34, 32, 48] };
const STONE_LINE = { bright: [88, 80, 98], dark: [22, 21, 34] };

function mix(a, b, t) {
  return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
}

function css(rgb, alpha = 1) {
  return `rgba(${rgb[0] | 0},${rgb[1] | 0},${rgb[2] | 0},${alpha})`;
}

// One fixed sky of stars, so every session opens on the same night.
function makeStars() {
  const rand = mulberry32(STAR_SEED);
  const stars = [];
  for (let i = 0; i < 130; i++) {
    stars.push({
      x: rand() * VIEW_W,
      y: rand() * 430,
      r: 0.6 + rand() * 1.5,
      twinkle: rand() * Math.PI * 2,
      speed: 0.2 + rand() * 0.5,
    });
  }
  return stars;
}

const STARS = makeStars();

/** The sky gradient, the stars, and the dark hills along the bottom. */
export function drawSky(ctx, dim, timeSec) {
  const top = mix(SKY_TOP.bright, SKY_TOP.dark, dim);
  const bottom = mix(SKY_BOTTOM.bright, SKY_BOTTOM.dark, dim);
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  grad.addColorStop(0, css(top));
  grad.addColorStop(1, css(bottom));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  // Stars fade in as dusk deepens, then fade out again as the whole scene
  // dims toward sleep — never a sudden appearance or disappearance.
  const starAlpha = clamp(Math.sin(dim * Math.PI) * 1.15, 0, 1) * 0.9;
  if (starAlpha > 0.01) {
    for (const s of STARS) {
      const tw = 0.7 + 0.3 * Math.sin(timeSec * s.speed + s.twinkle);
      ctx.fillStyle = `rgba(235,238,255,${(starAlpha * tw).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Two low hills to ground the well.
  ctx.fillStyle = css(mix(HILL.bright, HILL.dark, dim));
  ctx.beginPath();
  ctx.moveTo(0, 640);
  ctx.quadraticCurveTo(320, 560, 640, 630);
  ctx.quadraticCurveTo(960, 690, VIEW_W, 610);
  ctx.lineTo(VIEW_W, VIEW_H);
  ctx.lineTo(0, VIEW_H);
  ctx.closePath();
  ctx.fill();
}

/**
 * The moon. It starts high above the well in the dusk and sinks toward the
 * well's mouth as the night dims, its glow fading with it.
 */
export function drawMoon(ctx, dim) {
  const moonY = lerp(150, WELL.y - 6, dim);
  const moonR = lerp(46, 34, dim);
  const glow = lerp(0.55, 0.12, dim);
  const light = lerp(1, DIM_LIGHT(dim), 1);

  const glowGrad = ctx.createRadialGradient(WELL.x, moonY, moonR * 0.4, WELL.x, moonY, moonR * 3.2);
  glowGrad.addColorStop(0, `rgba(255, 244, 214, ${glow.toFixed(3)})`);
  glowGrad.addColorStop(1, 'rgba(255, 244, 214, 0)');
  ctx.fillStyle = glowGrad;
  ctx.beginPath();
  ctx.arc(WELL.x, moonY, moonR * 3.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = `rgba(250, 240, 210, ${light.toFixed(3)})`;
  ctx.beginPath();
  ctx.arc(WELL.x, moonY, moonR, 0, Math.PI * 2);
  ctx.fill();

  // Two quiet craters, so the moon reads as a moon and not a lamp.
  ctx.fillStyle = `rgba(214, 198, 168, ${(0.5 * light).toFixed(3)})`;
  ctx.beginPath();
  ctx.arc(WELL.x - moonR * 0.3, moonY - moonR * 0.15, moonR * 0.16, 0, Math.PI * 2);
  ctx.arc(WELL.x + moonR * 0.25, moonY + moonR * 0.3, moonR * 0.12, 0, Math.PI * 2);
  ctx.fill();
}

function DIM_LIGHT(dim) {
  return 1 - dim * 0.55;
}

/** The stone well: three stacked rims the rings turn around. */
export function drawWell(ctx, dim) {
  const stone = mix(STONE.bright, STONE.dark, dim);
  const line = mix(STONE_LINE.bright, STONE_LINE.dark, dim);
  for (let i = 0; i < 3; i++) {
    const r = 78 - i * 9;
    ctx.strokeStyle = css(line, 0.9);
    ctx.lineWidth = 7 - i;
    ctx.beginPath();
    ctx.arc(WELL.x, WELL.y, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = css(stone, 0.55);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(WELL.x, WELL.y, r - 5, 0, Math.PI * 2);
    ctx.stroke();
  }
  // The well's dark mouth.
  ctx.fillStyle = `rgba(8, 8, 20, ${lerp(0.55, 0.9, dim).toFixed(3)})`;
  ctx.beginPath();
  ctx.arc(WELL.x, WELL.y, 58, 0, Math.PI * 2);
  ctx.fill();
}

/** The moonbeam: a soft shaft of light at twelve o'clock, the rings' goal. */
export function drawMoonbeam(ctx, dim, timeSec) {
  const shimmer = 0.10 + 0.04 * Math.sin(timeSec * 0.5);
  const alpha = shimmer * (1 - dim * 0.55);
  const grad = ctx.createLinearGradient(0, 0, 0, WELL.y - 40);
  grad.addColorStop(0, `rgba(255, 246, 220, ${alpha.toFixed(3)})`);
  grad.addColorStop(1, 'rgba(255, 246, 220, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(WELL.x - 14, 0);
  ctx.lineTo(WELL.x + 14, 0);
  ctx.lineTo(WELL.x + 5, WELL.y - 40);
  ctx.lineTo(WELL.x - 5, WELL.y - 40);
  ctx.closePath();
  ctx.fill();

  // A small bright notch at the top of the well rim, marking twelve o'clock.
  ctx.fillStyle = `rgba(255, 246, 220, ${(0.75 * (1 - dim * 0.4)).toFixed(3)})`;
  ctx.beginPath();
  ctx.arc(WELL.x, WELL.y - 252, 5, 0, Math.PI * 2);
  ctx.fill();
}
