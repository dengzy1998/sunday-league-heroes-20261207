// autopilot-driver.js — one job: drive the game without a human, deterministically.
// Used for screenshots and for the ?demo=1 attract mode. A scripted sequence of
// control intents, keyed to time since kick-off, with a seeded RNG: two runs with
// the same seed produce the same frames. The game loop calls tick() every frame
// and intent() while playing.

import { makeSeededRandom } from './seeded-random.js';

export function parseDemoParams(search) {
  const params = new URLSearchParams(search);
  return {
    enabled: params.get('demo') === '1',
    seed: Number(params.get('seed') || 7),
    // Freeze the frame at this many seconds after kick-off for a screenshot.
    freezeAt: Number(params.get('freeze') || 0),
    // Which scripted scene to play: 'kickoff' | 'shot' | 'goal' | 'fulltime'
    scene: params.get('scene') || 'kickoff',
    // Force a goal this many seconds after kick-off (for celebration shots).
    goalAt: Number(params.get('goalAt') || 0),
  };
}

// Scripted intents: each entry is [startTime, endTime, {move, jump, kick, aim}]
// Times are seconds since kick-off (phase PLAY).
const SCENES = {
  kickoff: [
    [0.0, 1.2, { move: 1 }],
    [1.2, 1.6, { move: 1, kick: true }],
    [1.6, 3.0, { move: 1 }],
    [3.0, 4.2, { move: -1 }],
    [4.2, 5.0, { move: 1, jump: true }],
    [5.0, 8.0, { move: 1 }],
  ],
  shot: [
    [0.0, 0.8, { move: 1, sprint: true }],
    [0.8, 1.1, { move: 1, kick: true }],
    [1.1, 2.0, { move: 1 }],
    [2.0, 2.4, { move: 1, jump: true, kick: true }],
    [2.4, 4.0, { move: 1 }],
    [4.0, 6.0, { move: -1 }],
  ],
  goal: [
    [0.0, 0.6, { move: 1, sprint: true }],
    [0.6, 0.9, { move: 1, kick: true, aim: 'goal' }],
    [0.9, 3.0, { move: 1 }],
    [3.0, 6.0, { move: 0 }],
  ],
  fulltime: [
    [0.0, 2.0, { move: 1 }],
    [2.0, 2.4, { move: 1, kick: true }],
    [2.4, 5.0, { move: -1 }],
    [5.0, 8.0, { move: 1, jump: true }],
  ],
};

export function createAutopilot(demo) {
  const random = makeSeededRandom(demo.seed);
  const script = SCENES[demo.scene] || SCENES.kickoff;
  let playTime = 0;
  let frozen = false;
  let goalForced = false;
  return {
    get frozen() {
      return frozen;
    },
    // Called every frame by the game loop, before stepping the match.
    tick(dt, match) {
      if (!demo.enabled || frozen) return;
      if (match.phase === 'play' || match.phase === 'goal' || match.phase === 'full-time') playTime += dt;
      if (demo.goalAt > 0 && !goalForced && match.phase === 'play' && playTime >= demo.goalAt) {
        goalForced = true;
        // Drop the ball inside the right-hand goal mouth; the next clock
        // step registers the goal and starts the celebration.
        match.ball.x = 1280 - 46 + 12;
        match.ball.y = 620 - 50;
        match.ball.vx = 0;
        match.ball.vy = 0;
        match.ball.lastTouch = 'home';
      }
      if (demo.freezeAt > 0 && playTime >= demo.freezeAt) frozen = true;
    },
    // Returns the intent for this frame, or null when the script is done.
    intent() {
      if (!demo.enabled || frozen) return { move: 0 };
      for (const [start, end, intent] of script) {
        if (playTime >= start && playTime < end) {
          return { ...intent, jitter: random() };
        }
      }
      return { move: 0 };
    },
    // Demo scenes that end the match fast: shorten the clock for 'fulltime'.
    clockOverride() {
      if (demo.scene === 'fulltime') return 8;
      return null;
    },
  };
}
