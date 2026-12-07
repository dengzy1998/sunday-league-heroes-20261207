// match-config.js — every tunable number for Sunday League Heroes lives here.
// One job: constants. No logic, no DOM, no imports.

export const PITCH = {
  width: 1280,
  height: 720,
  groundY: 620, // top of the grass line where players stand
  goalHeight: 150,
  goalDepth: 46,
  goalPostWidth: 8,
  crossbarY: 620 - 150,
};

export const MATCH = {
  durationSeconds: 120, // 2-minute match
  goalsToWin: 3, // first to 3 ends the match early
  kickoffCountdownSeconds: 3,
  goalCelebrationSeconds: 2.2,
};

export const BALL = {
  radius: 17,
  gravity: 1500, // px / s^2 — shots arc visibly
  bounce: 0.62,
  groundFriction: 0.985,
  airDrag: 0.999,
  maxSpeed: 1150,
};

export const PLAYER = {
  width: 34,
  height: 62,
  runSpeed: 320,
  sprintSpeed: 430,
  jumpVelocity: 720,
  gravity: 1900,
  kickPower: 760,
  kickRange: 62,
  headerPower: 640,
  staminaMax: 100,
  sprintDrainPerSecond: 26,
  staminaRegenPerSecond: 15,
  staminaKickCost: 6,
};

export const TEAMS = {
  home: {
    name: 'Rovers',
    shortName: 'ROV',
    shirt: '#e33b2f',
    shorts: '#ffffff',
    socks: '#e33b2f',
    skinTones: ['#f2c89b', '#c98d5f', '#8a5a3b'],
  },
  away: {
    name: 'Athletic',
    shortName: 'ATH',
    shirt: '#2456c8',
    shorts: '#101828',
    socks: '#2456c8',
    skinTones: ['#f2c89b', '#c98d5f', '#8a5a3b'],
  },
};

export const PLAYERS = {
  home: [
    { name: 'Milo Park', number: 9, role: 'striker', startX: 430, startY: 0 },
    { name: 'Sam Okafor', number: 4, role: 'midfield', startX: 300, startY: 0 },
  ],
  away: [
    { name: 'Theo Lindt', number: 10, role: 'striker', startX: 850, startY: 0 },
    { name: 'Ravi Chen', number: 5, role: 'midfield', startX: 980, startY: 0 },
  ],
};

export const CROWD = {
  rows: 3,
  seatsPerRow: 46,
  excitementDecayPerSecond: 0.35,
};

export const KEYS = {
  left: ['ArrowLeft', 'KeyA'],
  right: ['ArrowRight', 'KeyD'],
  jump: ['ArrowUp', 'KeyW', 'Space'],
  kick: ['KeyX', 'KeyK', 'Enter'],
  sprint: ['ShiftLeft', 'ShiftRight'],
  switchPlayer: ['KeyC', 'Tab'],
  pause: ['KeyP', 'Escape'],
  rematch: ['KeyR'],
};
