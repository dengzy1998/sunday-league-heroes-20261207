// match-state.js — one job: the match clock, score, phases (countdown, play,
// goal celebration, full time) and kickoff resets. No drawing, no input.

import { MATCH, PITCH, PLAYERS, TEAMS } from './match-config.js';
import { createBall, resetBallToCentre, stepBall, checkGoal } from './ball-physics.js';
import { createPlayer, resetPlayerToStart } from './player-movement.js';

export const PHASE = {
  TITLE: 'title',
  COUNTDOWN: 'countdown',
  PLAY: 'play',
  GOAL: 'goal',
  FULL_TIME: 'full-time',
};

export function createMatch() {
  const ball = createBall();
  const home = PLAYERS.home.map((def, i) => createPlayer(def, 'home', TEAMS.home.skinTones[i]));
  const away = PLAYERS.away.map((def, i) => createPlayer(def, 'away', TEAMS.away.skinTones[i]));
  return {
    phase: PHASE.TITLE,
    phaseTime: 0,
    clock: MATCH.durationSeconds,
    score: { home: 0, away: 0 },
    ball,
    home,
    away,
    controlledIndex: 0, // which home player the human drives
    lastScorer: null,
    goalMessage: '',
    events: [], // { time, text } — goal log for the full-time screen
    winner: null,
    paused: false,
  };
}

export function allPlayers(match) {
  return [...match.home, ...match.away];
}

export function controlledPlayer(match) {
  return match.home[match.controlledIndex];
}

export function switchControlledPlayer(match) {
  match.controlledIndex = (match.controlledIndex + 1) % match.home.length;
}

export function startMatch(match) {
  match.phase = PHASE.COUNTDOWN;
  match.phaseTime = 0;
  match.clock = MATCH.durationSeconds;
  match.score = { home: 0, away: 0 };
  match.events = [];
  match.winner = null;
  match.lastScorer = null;
  match.controlledIndex = 0;
  resetBallToCentre(match.ball);
  match.home.forEach((p, i) => resetPlayerToStart(p, PLAYERS.home[i]));
  match.away.forEach((p, i) => resetPlayerToStart(p, PLAYERS.away[i]));
}

function resetAfterGoal(match) {
  resetBallToCentre(match.ball);
  match.home.forEach((p, i) => resetPlayerToStart(p, PLAYERS.home[i]));
  match.away.forEach((p, i) => resetPlayerToStart(p, PLAYERS.away[i]));
}

function clockText(seconds) {
  const total = Math.max(0, Math.ceil(seconds));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function matchClockText(match) {
  return clockText(match.clock);
}

function endMatch(match) {
  match.phase = PHASE.FULL_TIME;
  match.phaseTime = 0;
  if (match.score.home > match.score.away) match.winner = 'home';
  else if (match.score.away > match.score.home) match.winner = 'away';
  else match.winner = 'draw';
}

// Advance the phase machine. Ball stepping happens in the caller during PLAY;
// this only moves the clock and switches phases on goal / time-up.
export function stepMatchClock(match, dt, onGoal) {
  match.phaseTime += dt;
  if (match.phase === PHASE.COUNTDOWN) {
    if (match.phaseTime >= MATCH.kickoffCountdownSeconds) {
      match.phase = PHASE.PLAY;
      match.phaseTime = 0;
    }
    return;
  }
  if (match.phase === PHASE.PLAY) {
    match.clock -= dt;
    const scorer = checkGoal(match.ball);
    if (scorer) {
      match.score[scorer] += 1;
      const scorerTeam = scorer === 'home' ? TEAMS.home : TEAMS.away;
      match.lastScorer = scorer;
      match.goalMessage = `GOAL! ${scorerTeam.name} ${match.score.home}–${match.score.away}`;
      match.events.push({
        time: clockText(match.clock),
        text: `${scorerTeam.name} score — ${match.score.home}–${match.score.away}`,
      });
      match.phase = PHASE.GOAL;
      match.phaseTime = 0;
      if (onGoal) onGoal(scorer);
      return;
    }
    if (match.clock <= 0) {
      match.clock = 0;
      endMatch(match);
      return;
    }
    if (match.score.home >= MATCH.goalsToWin || match.score.away >= MATCH.goalsToWin) {
      endMatch(match);
    }
    return;
  }
  if (match.phase === PHASE.GOAL) {
    if (match.phaseTime >= MATCH.goalCelebrationSeconds) {
      if (match.score.home >= MATCH.goalsToWin || match.score.away >= MATCH.goalsToWin) {
        endMatch(match);
      } else {
        resetAfterGoal(match);
        match.phase = PHASE.PLAY;
        match.phaseTime = 0;
      }
    }
    return;
  }
}
