// main.js — entry point. One job: wire the canvas, the game loop and the
// mute button together, and expose a tiny debug handle for play-testing.

import { startGame } from './game-loop.js';

const canvas = document.getElementById('game-canvas');
const game = startGame(canvas);

// Mute toggle (also unlocks audio on first interaction).
const muteButton = document.getElementById('mute-btn');
muteButton.addEventListener('click', () => {
  const muted = game.sounds.toggleMute();
  muteButton.textContent = muted ? 'Sound: off' : 'Sound: on';
});

// Click anywhere on the title screen also starts the match; click during
// full time starts a rematch. The loop's keyboard path handles the rest.
canvas.addEventListener('mousedown', () => {
  game.sounds.unlock();
});

// Debug / test handle: window.__sundayLeague exposes the live match so a
// play-tester (or a headless check) can read score, clock and phase.
window.__sundayLeague = {
  match: game.match,
  crowd: game.crowd,
  demo: game.demo,
};
