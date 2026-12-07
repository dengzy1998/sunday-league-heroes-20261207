// game-loop.js — one job: the frame loop. Reads input, steps the match, the
// ball, the players and the crowd, plays sounds, and hands state to the renderer.

import { PITCH } from './match-config.js';
import { createMatch, startMatch, stepMatchClock, controlledPlayer, switchControlledPlayer, PHASE } from './match-state.js';
import { stepBall } from './ball-physics.js';
import { movePlayer, jumpPlayer, tryKick, tickCooldowns, driveAiPlayer } from './player-movement.js';
import { createCrowd, stepCrowd, crowdGoalBurst, crowdCheer } from './crowd-reactions.js';
import { renderFrame } from './pitch-renderer.js';
import { createSoundEffects } from './sound-effects.js';
import { createControls } from './input-controls.js';
import { parseDemoParams, createAutopilot } from './autopilot-driver.js';

export function startGame(canvas) {
  const ctx = canvas.getContext('2d');
  const match = createMatch();
  const crowd = createCrowd(20261207);
  const sounds = createSoundEffects();
  const controls = createControls(canvas);
  const demo = parseDemoParams(window.location.search);
  const autopilot = createAutopilot(demo);

  let time = 0;
  let lastTimestamp = 0;
  let ballWasAirborne = false;
  let demoStarted = false;

  function onGoal(scorer) {
    const gx = scorer === 'home' ? PITCH.width - 120 : 120;
    crowdGoalBurst(crowd, gx, PITCH.groundY - 120);
    sounds.goalCheer();
    sounds.whistle(1);
  }

  function stepHumanPlayer(dt) {
    const player = controlledPlayer(match);
    const intent = demo.enabled ? autopilot.intent() : null;
    let direction;
    let sprint;
    let jump = false;
    let kick = false;
    let aim = null;
    if (intent) {
      direction = intent.move || 0;
      sprint = !!intent.sprint;
      jump = !!intent.jump;
      kick = !!intent.kick;
      if (intent.aim === 'goal') aim = { x: PITCH.width - 60, y: PITCH.crossbarY + 70 };
    } else {
      direction = controls.moveDirection();
      sprint = controls.sprinting();
      jump = controls.jumpPressed();
      kick = controls.kickPressed();
      const target = controls.aimTarget();
      if (target && kick) aim = target;
    }
    movePlayer(player, direction, sprint, dt);
    if (jump) {
      if (jumpPlayer(player)) sounds.click();
    }
    if (kick) {
      const kind = tryKick(player, match.ball, aim);
      if (kind === 'kick') sounds.kick();
      else if (kind === 'header') sounds.header();
    }
    tickCooldowns(player, dt);
  }

  function stepFrame(timestamp) {
    // Demo mode runs on a fixed 1/60 s step so a frozen frame is identical
    // on every run; live play uses real frame time, clamped for safety.
    const dt = demo.enabled
      ? 1 / 60
      : Math.min(0.05, (timestamp - lastTimestamp) / 1000 || 0.016);
    lastTimestamp = timestamp;
    // Frozen demo frame: render the exact same frame every time, so two
    // screenshot runs are byte-identical.
    if (autopilot.frozen) {
      renderFrame(ctx, match, crowd, time);
      controls.endFrame();
      requestAnimationFrame(stepFrame);
      return;
    }
    time += dt;

    // Title screen: any kick / click / Enter starts the match.
    if (match.phase === PHASE.TITLE) {
      if (controls.kickPressed() || controls.rematchPressed()) {
        sounds.unlock();
        sounds.click();
        startMatch(match);
        sounds.whistle(1);
      }
      renderFrame(ctx, match, crowd, time);
      controls.endFrame();
      requestAnimationFrame(stepFrame);
      return;
    }

    if (controls.pausePressed() && (match.phase === PHASE.PLAY || match.phase === PHASE.COUNTDOWN)) {
      match.paused = !match.paused;
    }

    if (!match.paused && !autopilot.frozen) {
      autopilot.tick(dt, match);
      const demoClock = autopilot.clockOverride();
      if (demoClock !== null && match.clock > demoClock && match.phase === PHASE.PLAY) {
        match.clock = demoClock;
      }

      stepMatchClock(match, dt, onGoal);

      if (match.phase === PHASE.PLAY || match.phase === PHASE.GOAL) {
        // Human-controlled home player.
        if (match.phase === PHASE.PLAY) stepHumanPlayer(dt);
        // Teammate AI.
        const teammate = match.home[1 - match.controlledIndex];
        driveAiPlayer(teammate, match.ball, match.home, match.away, dt);
        // Opponent AI.
        for (const opp of match.away) {
          driveAiPlayer(opp, match.ball, match.away, match.home, dt);
        }
        stepBall(match.ball, dt);
        const airborne = match.ball.y < PITCH.groundY - BALL_RADIUS_MARGIN;
        if (!airborne && ballWasAirborne && Math.abs(match.ball.vy) > 200) sounds.bounce();
        ballWasAirborne = airborne;
        // Crowd gets excited when the ball nears either goal.
        const nearGoal = match.ball.x < 220 || match.ball.x > PITCH.width - 220;
        if (nearGoal && Math.abs(match.ball.vx) > 300) crowdCheer(crowd, dt * 0.8);
      }

      stepCrowd(crowd, dt, time);

      if (controls.switchPressed()) {
        switchControlledPlayer(match);
        sounds.click();
      }
      if (controls.rematchPressed() && match.phase === PHASE.FULL_TIME) {
        startMatch(match);
        sounds.whistle(1);
      }
    }

    renderFrame(ctx, match, crowd, time);
    controls.endFrame();
    requestAnimationFrame(stepFrame);
  }

  // Demo mode: skip the title screen straight into the match.
  if (demo.enabled && !demoStarted) {
    demoStarted = true;
    startMatch(match);
  }

  requestAnimationFrame(stepFrame);
  return { match, crowd, controls, sounds, demo };
}

// Ball counts as airborne once it is this far above the ground (for the bounce sound).
const BALL_RADIUS_MARGIN = 40;
