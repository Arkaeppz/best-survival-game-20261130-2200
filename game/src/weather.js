// Weather and tide: rain squalls that douse open fires, and a tide that rises at night and
// in the rain until the low berry shore floods, cutting it off and slowing anyone wading there.

import { RAIN, TIDE } from './config.js';

/** Advance rain and tide one step. */
export function stepWeather(state, dt) {
  const rain = state.rain;
  if (!rain.active) {
    rain.next -= dt;
    if (rain.next <= 0) {
      rain.active = true;
      rain.t = RAIN.minSeconds + state.rng() * (RAIN.maxSeconds - RAIN.minSeconds);
      state.events.push('rainStart');
    }
  } else {
    rain.t -= dt;
    rain.intensity = Math.min(1, rain.intensity + dt * 0.5);
    if (rain.t <= 0) {
      rain.active = false;
      rain.intensity = 0;
      rain.next = RAIN.nextMin + state.rng() * (RAIN.nextMax - RAIN.nextMin);
      state.events.push('rainStop');
    }
  }
  if (!rain.active && rain.intensity > 0) rain.intensity = Math.max(0, rain.intensity - dt * 0.5);

  // The tide follows the dark: low by day, high at night, higher still in the rain.
  let base = 0.15;
  if (state.phase === 'dusk') base = 0.35;
  else if (state.phase === 'night') base = 0.75;
  else if (state.phase === 'dawn') base = 0.4;
  const target = Math.min(1, base + (rain.active ? 0.25 : 0));
  state.tide += (target - state.tide) * Math.min(1, dt * 0.2);
}

/** True while the berry shore is under water. */
export function shoreFlooded(state) {
  return state.tide > TIDE.floodLevel;
}

/** True when `y` is on ground the tide has covered. */
export function isFlooded(state, y) {
  return shoreFlooded(state) && y > TIDE.floodY;
}
