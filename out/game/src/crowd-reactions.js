// crowd-reactions.js — one job: the stands. Seeded crowd dots that bounce when
// excited, plus goal confetti and floating "GOAL!" particles.

import { CROWD, PITCH } from './match-config.js';
import { makeSeededRandom, rangeRandom } from './seeded-random.js';

export function createCrowd(seed) {
  const random = makeSeededRandom(seed);
  const fans = [];
  const palette = ['#f4d35e', '#ee964b', '#f95738', '#7fb069', '#4cc9f0', '#e07a5f', '#ffffff', '#ffd166'];
  for (let row = 0; row < CROWD.rows; row += 1) {
    for (let seat = 0; seat < CROWD.seatsPerRow; seat += 1) {
      fans.push({
        x: 40 + seat * ((PITCH.width - 80) / CROWD.seatsPerRow),
        y: 96 + row * 34,
        color: palette[Math.floor(random() * palette.length)],
        bouncePhase: random() * Math.PI * 2,
        bounceSpeed: rangeRandom(random, 6, 11),
        size: rangeRandom(random, 5, 8),
      });
    }
  }
  return {
    fans,
    excitement: 0, // 0 calm .. 1 roaring
    particles: [], // confetti + floating text
  };
}

export function crowdCheer(crowd, strength) {
  crowd.excitement = Math.min(1, crowd.excitement + strength);
}

export function crowdGoalBurst(crowd, x, y) {
  crowdCheer(crowd, 1);
  const random = makeSeededRandom((x * 31 + y * 17 + 20261207) >>> 0);
  const colors = ['#f4d35e', '#e33b2f', '#2456c8', '#ffffff', '#7fb069'];
  for (let i = 0; i < 90; i += 1) {
    crowd.particles.push({
      kind: 'confetti',
      x,
      y,
      vx: rangeRandom(random, -260, 260),
      vy: rangeRandom(random, -420, -60),
      color: colors[i % colors.length],
      life: rangeRandom(random, 1.2, 2.4),
      maxLife: 2.4,
      size: rangeRandom(random, 3, 7),
    });
  }
  // (The big GOAL! flash text is drawn by the renderer; the burst is confetti only.)
}

export function stepCrowd(crowd, dt, time) {
  crowd.excitement = Math.max(0, crowd.excitement - CROWD.excitementDecayPerSecond * dt);
  for (const p of crowd.particles) {
    p.life -= dt;
    if (p.kind === 'confetti') {
      p.vy += 500 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
  }
  crowd.particles = crowd.particles.filter((p) => p.life > 0);
  crowd.time = time;
}
