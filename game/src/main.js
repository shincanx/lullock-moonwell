// Moonwell entry: the session loop. One slow rotating puzzle — turn three
// rings to line their marks up with the moonbeam; each settled ring dims
// the room and quiets the hum a step; when all three settle, the moon sinks
// and three slow breaths close the session. No score, no timer, no fail.

import {
  VIEW_W,
  VIEW_H,
  DIM_LERP_PER_SEC,
  SETTLE_PAUSE_SEC,
  clamp,
} from './config.js';
import { createRings, updateRings, lockedCount, allLocked } from './rings.js';
import { SoftAudio } from './audio.js';
import { createBreath, startBreath, updateBreath } from './breathe.js';
import { attachInput } from './input.js';
import { drawScene } from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const state = {
  // play -> settle -> breathe -> done
  phase: 'play',
  rings: createRings(),
  // 0 is full dusk light, 1 is the dimmest the room gets.
  dim: 0,
  time: 0,
  settleT: 0,
  breath: createBreath(),
  audio: new SoftAudio(),
  input: null,
  // A screenshot preset freezes the session at one readable moment.
  frozen: false,
};

function restart() {
  state.phase = 'play';
  state.rings = createRings();
  state.dim = 0;
  state.settleT = 0;
  state.breath = createBreath();
  state.audio.setDim(0);
}
state.restart = restart;

state.input = attachInput(canvas, state);

/** Screenshot presets (?shot=start|mid|dim|breathe): one fixed, readable frame each. */
function applyShotPreset(shot) {
  state.frozen = true;
  if (shot === 'mid') {
    const [tide, star, cloud] = state.rings;
    tide.locked = true;
    tide.angle = 0;
    tide.settle = 1;
    star.angle = 52;
    cloud.angle = -84;
    state.dim = 0.34;
  } else if (shot === 'dim') {
    for (const ring of state.rings) {
      ring.locked = true;
      ring.angle = 0;
      ring.settle = 1;
    }
    state.dim = 0.95;
    state.phase = 'settle';
    state.settleT = 0.6;
  } else if (shot === 'breathe') {
    for (const ring of state.rings) {
      ring.locked = true;
      ring.angle = 0;
      ring.settle = 1;
    }
    state.dim = 1;
    state.phase = 'breathe';
    state.breath.active = true;
    state.breath.breath = 0;
    state.breath.phase = 'in';
    state.breath.t = 2.0;
    state.breath.swell = 0.5;
  }
  // 'start' (and anything else) keeps the opening frame as it is.
}

const params = new URLSearchParams(window.location.search);
if (params.has('shot')) applyShotPreset(params.get('shot'));

// A small handle for local testing and debugging (used by the shot rig's
// playtest, never by the game itself).
window.__lullock = state;

let last = performance.now();

function frame(now) {
  const dt = clamp((now - last) / 1000, 0, 0.05);
  last = now;
  if (!state.frozen) {
    state.time += dt;

    if (state.phase === 'play') {
      state.input.applyKeys(dt);
      updateRings(state.rings, dt, () => state.audio.chime());
      if (allLocked(state.rings)) {
        state.phase = 'settle';
        state.settleT = 0;
      }
    } else if (state.phase === 'settle') {
      state.settleT += dt;
      if (state.settleT >= SETTLE_PAUSE_SEC) {
        state.phase = 'breathe';
        startBreath(state.breath);
      }
    } else if (state.phase === 'breathe') {
      if (updateBreath(state.breath, dt)) state.phase = 'done';
      state.audio.setBreathSwell(state.breath.swell);
    }

    // The light follows the puzzle slowly: no sudden dimming, ever.
    const target = lockedCount(state.rings) / 3;
    state.dim += (target - state.dim) * Math.min(1, DIM_LERP_PER_SEC * dt * 4);
    state.dim = clamp(state.dim, 0, 1);
    state.audio.setDim(state.dim);
  }
  drawScene(ctx, state, state.frozen ? 8.0 : state.time);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
