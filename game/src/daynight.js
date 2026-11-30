// The day-night rhythm: daylight, dusk, night, dawn, and back again. Night is when the
// Hollow come, so the phase decides what is safe; the day counter rises at each dawn.

import { CYCLE, DAY } from './config.js';

/** Advance the clock one step; returns 'dawn' on the step a new day begins, else null. */
export function stepDayNight(state, dt) {
  state.phaseT += dt;
  const order = ['day', 'dusk', 'night', 'dawn'];
  const lengths = [DAY.day, DAY.dusk, DAY.night, DAY.dawn];
  const index = order.indexOf(state.phase);
  if (state.phaseT >= lengths[index]) {
    state.phaseT -= lengths[index];
    const next = order[(index + 1) % order.length];
    state.phase = next;
    if (next === 'day') {
      state.day += 1;
      state.stats.daysSurvived = state.day - 1;
      return 'dawn';
    }
  }
  return null;
}

/** 0 at noon, 1 at the dead of night: how dark the world is drawn. */
export function darkness(state) {
  const { phase, phaseT } = state;
  if (phase === 'day') return 0;
  if (phase === 'dusk') return (phaseT / DAY.dusk) * 0.82;
  if (phase === 'night') return 0.82;
  return 0.82 * (1 - phaseT / DAY.dawn);
}

/** Seconds left in this phase, for the HUD's sun-and-moon bar. */
export function phaseProgress(state) {
  const lengths = { day: DAY.day, dusk: DAY.dusk, night: DAY.night, dawn: DAY.dawn };
  return state.phaseT / lengths[state.phase];
}

/** Fraction of the whole cycle that has passed, for the HUD's day dial. */
export function cycleProgress(state) {
  const starts = { day: 0, dusk: DAY.day, night: DAY.day + DAY.dusk, dawn: DAY.day + DAY.dusk + DAY.night };
  return (starts[state.phase] + state.phaseT) / CYCLE;
}

/** True while the sun is up enough to gather without fear. */
export function isDaylight(state) {
  return state.phase === 'day' || state.phase === 'dawn';
}
