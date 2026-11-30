// Moonwell input: mouse drag and keyboard, both slow on purpose. Dragging
// a ring turns it toward the pointer; the arrow keys turn the chosen ring
// at a gentle fixed pace; 1, 2 and 3 choose a ring, Tab cycles through them.

import { WELL, MAX_TURN_DEG_PER_SEC } from './config.js';
import { ringAtPoint, pointerAngle, nudgeRing } from './rings.js';

export function attachInput(canvas, state) {
  const input = {
    dragRing: null,
    dragOffset: 0,
    selected: 0,
    keysHeld: new Set(),
  };

  function canvasPoint(e) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  }

  canvas.addEventListener('pointerdown', (e) => {
    state.audio.ensure();
    const p = canvasPoint(e);
    const ring = ringAtPoint(state.rings, WELL.x, WELL.y, p.x, p.y);
    if (ring && !ring.locked) {
      input.dragRing = ring;
      input.selected = state.rings.indexOf(ring);
      const ang = pointerAngle(WELL.x, WELL.y, p.x, p.y);
      input.dragOffset = ang - ring.angle;
      ring.targetAngle = ring.angle;
      canvas.setPointerCapture(e.pointerId);
    }
  });

  canvas.addEventListener('pointermove', (e) => {
    if (!input.dragRing) return;
    const p = canvasPoint(e);
    const ang = pointerAngle(WELL.x, WELL.y, p.x, p.y);
    input.dragRing.targetAngle = ang - input.dragOffset;
  });

  function endDrag(e) {
    if (input.dragRing) {
      // Let go with a little of the drag's spin, so the ring coasts to rest.
      input.dragRing.targetAngle = null;
      input.dragRing = null;
    }
    if (e && e.pointerId !== undefined && canvas.hasPointerCapture(e.pointerId)) {
      canvas.releasePointerCapture(e.pointerId);
    }
  }
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      input.selected = (input.selected + 1) % state.rings.length;
      return;
    }
    if (e.key === '1' || e.key === '2' || e.key === '3') {
      input.selected = Number(e.key) - 1;
      state.audio.ensure();
      return;
    }
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      state.audio.ensure();
      input.keysHeld.add(e.key);
      return;
    }
    if (e.key === 'r' || e.key === 'R') {
      if (state.phase === 'done') state.restart();
    }
  });

  window.addEventListener('keyup', (e) => {
    input.keysHeld.delete(e.key);
  });

  // The keyboard turn, applied once a frame from main.js.
  input.applyKeys = (dt) => {
    if (state.phase !== 'play') return;
    const ring = state.rings[input.selected];
    if (!ring || ring.locked) return;
    if (input.keysHeld.has('ArrowLeft')) nudgeRing(ring, -1, dt);
    if (input.keysHeld.has('ArrowRight')) nudgeRing(ring, 1, dt);
  };

  input.selectedRing = () => state.rings[input.selected];

  return input;
}
