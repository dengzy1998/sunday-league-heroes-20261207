// input-controls.js — one job: read keyboard + mouse into a single control state.
// No game logic here; match code only reads `controls`.

import { KEYS } from './match-config.js';

export function createControls(canvas) {
  const held = new Set();
  const pressed = new Set(); // edge-triggered, drained once per frame
  let mouse = { x: 0, y: 0, inside: false };
  let aimShotQueued = false;
  let lastPointer = { x: 0, y: 0 };

  function isCode(list, code) {
    return list.includes(code);
  }

  window.addEventListener('keydown', (event) => {
    if (event.code === 'Tab') event.preventDefault();
    if (event.code === 'Space') event.preventDefault();
    if (!event.repeat) {
      held.add(event.code);
      pressed.add(event.code);
    }
  });
  window.addEventListener('keyup', (event) => {
    held.delete(event.code);
  });
  window.addEventListener('blur', () => {
    held.clear();
  });

  canvas.addEventListener('mousemove', (event) => {
    const rect = canvas.getBoundingClientRect();
    mouse = {
      x: (event.clientX - rect.left) * (canvas.width / rect.width),
      y: (event.clientY - rect.top) * (canvas.height / rect.height),
      inside: true,
    };
    lastPointer = { x: mouse.x, y: mouse.y };
  });
  canvas.addEventListener('mouseleave', () => {
    mouse.inside = false;
  });
  canvas.addEventListener('mousedown', (event) => {
    if (event.button === 0) aimShotQueued = true;
    const rect = canvas.getBoundingClientRect();
    lastPointer = {
      x: (event.clientX - rect.left) * (canvas.width / rect.width),
      y: (event.clientY - rect.top) * (canvas.height / rect.height),
    };
  });

  return {
    // Continuous intents, read every frame.
    moveDirection() {
      const left = KEYS.left.some((c) => held.has(c));
      const right = KEYS.right.some((c) => held.has(c));
      return (right ? 1 : 0) - (left ? 1 : 0);
    },
    sprinting() {
      return KEYS.sprint.some((c) => held.has(c));
    },
    // Edge intents: true once, then cleared by endFrame().
    jumpPressed() {
      return KEYS.jump.some((c) => pressed.has(c));
    },
    kickPressed() {
      return KEYS.kick.some((c) => pressed.has(c)) || aimShotQueued;
    },
    switchPressed() {
      return KEYS.switchPlayer.some((c) => pressed.has(c));
    },
    pausePressed() {
      return KEYS.pause.some((c) => pressed.has(c));
    },
    rematchPressed() {
      return KEYS.rematch.some((c) => pressed.has(c));
    },
    // Aimed shot: mouse position at the moment of the click.
    aimTarget() {
      return mouse.inside ? { x: mouse.x, y: mouse.y } : null;
    },
    clickPoint() {
      return lastPointer;
    },
    mouseInside() {
      return mouse.inside;
    },
    endFrame() {
      pressed.clear();
      aimShotQueued = false;
    },
    // Test / demo hooks: inject synthetic input without a real keyboard.
    injectKey(code) {
      held.add(code);
      pressed.add(code);
    },
    releaseKey(code) {
      held.delete(code);
    },
    injectClick(x, y) {
      lastPointer = { x, y };
      aimShotQueued = true;
    },
  };
}
