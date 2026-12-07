// ball-physics.js — one job: the ball. Gravity arcs, ground bounce, goal-post
// bounce, and kick/header impulses. Pure step function, no rendering.

import { BALL, PITCH } from './match-config.js';

export function createBall() {
  return {
    x: PITCH.width / 2,
    y: PITCH.groundY - BALL.radius - 60,
    vx: 0,
    vy: 0,
    spin: 0,
    lastTouch: null, // 'home' | 'away' | null
    restFrames: 0,
  };
}

export function resetBallToCentre(ball) {
  ball.x = PITCH.width / 2;
  ball.y = PITCH.groundY - BALL.radius - 60;
  ball.vx = 0;
  ball.vy = 0;
  ball.spin = 0;
  ball.lastTouch = null;
}

export function kickBall(ball, fromX, fromY, power, angle, team) {
  ball.vx = Math.cos(angle) * power;
  ball.vy = Math.sin(angle) * power;
  ball.lastTouch = team;
  ball.spin = (ball.x < fromX ? -1 : 1) * power * 0.0012;
}

function clampSpeed(ball) {
  const speed = Math.hypot(ball.vx, ball.vy);
  if (speed > BALL.maxSpeed) {
    ball.vx = (ball.vx / speed) * BALL.maxSpeed;
    ball.vy = (ball.vy / speed) * BALL.maxSpeed;
  }
}

function bounceOffPosts(ball) {
  const postL = PITCH.goalDepth;
  const postR = PITCH.width - PITCH.goalDepth;
  const top = PITCH.crossbarY;
  const r = BALL.radius;
  // Crossbar + posts of the left goal.
  if (ball.x - r < postL + PITCH.goalPostWidth && ball.x > postL - 4 && ball.y - r < top + 6 && ball.y + r > top - 10) {
    if (ball.vy > 0 && ball.y < top) ball.vy = -Math.abs(ball.vy) * 0.7;
    else if (ball.vx < 0) ball.vx = Math.abs(ball.vx) * 0.7;
  }
  // Crossbar + posts of the right goal.
  if (ball.x + r > postR - PITCH.goalPostWidth && ball.x < postR + 4 && ball.y - r < top + 6 && ball.y + r > top - 10) {
    if (ball.vy > 0 && ball.y < top) ball.vy = -Math.abs(ball.vy) * 0.7;
    else if (ball.vx > 0) ball.vx = -Math.abs(ball.vx) * 0.7;
  }
}

export function stepBall(ball, dt) {
  ball.vy += BALL.gravity * dt;
  ball.vx *= Math.pow(BALL.airDrag, dt * 60);
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  ball.spin *= 0.995;
  clampSpeed(ball);

  const r = BALL.radius;
  const floor = PITCH.groundY - r;
  if (ball.y > floor) {
    ball.y = floor;
    if (Math.abs(ball.vy) > 90) ball.vy = -ball.vy * BALL.bounce;
    else {
      ball.vy = 0;
      ball.vx *= BALL.groundFriction;
      if (Math.abs(ball.vx) < 6) ball.vx = 0;
    }
  }
  // Side walls above the goal mouths: the ball stays in play off the boards.
  if (ball.x < r + 2) {
    ball.x = r + 2;
    ball.vx = Math.abs(ball.vx) * 0.7;
  }
  if (ball.x > PITCH.width - r - 2) {
    ball.x = PITCH.width - r - 2;
    ball.vx = -Math.abs(ball.vx) * 0.7;
  }
  // Ceiling: keep the ball on screen.
  if (ball.y < r) {
    ball.y = r;
    ball.vy = Math.abs(ball.vy) * 0.6;
  }
  bounceOffPosts(ball);

  if (Math.abs(ball.vx) < 1 && Math.abs(ball.vy) < 1) ball.restFrames += 1;
  else ball.restFrames = 0;
}

// A goal is scored when the whole ball crosses the goal line below the bar.
export function checkGoal(ball) {
  const r = BALL.radius;
  const top = PITCH.crossbarY;
  const insideMouth = ball.y + r > top && ball.y - r < PITCH.groundY;
  if (!insideMouth) return null;
  if (ball.x - r <= PITCH.goalDepth - 6) return 'away'; // left goal is home's goal: away scores
  if (ball.x + r >= PITCH.width - PITCH.goalDepth + 6) return 'home';
  return null;
}
