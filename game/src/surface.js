// Pale Reach — the surface: procedural terrain per planet and the rover that
// drives it, collecting the survey sites a scan marked from orbit.

import { FUEL, MISSION } from './config.js';
import { Rng } from './random.js';
import { addLog, artifactText, notify } from './world.js';
import { sfx } from './audio.js';

export const SURFACE_WIDTH = 2800;
const STEP = 20;                 // terrain sample spacing
const ROVER = { accel: 300, maxSpeed: 165, friction: 5.2 };

/** Build the terrain and rover for a landing on `planet`. */
export function buildSurface(state, planet) {
  const rng = new Rng(planet.surfaceSeed);
  const waves = [];
  for (let i = 0; i < 4; i += 1) waves.push({ freq: rng.range(0.0016, 0.005) * (i + 1), amp: rng.range(14, 46) / (i * 0.7 + 1), phase: rng.range(0, Math.PI * 2) });
  const heights = [];
  const count = Math.floor(SURFACE_WIDTH / STEP) + 1;
  for (let i = 0; i < count; i += 1) {
    const x = i * STEP;
    let y = 0;
    for (const w of waves) y += Math.sin(x * w.freq + w.phase) * w.amp;
    heights.push(y);
  }
  // Flatten a landing pad near the touchdown point so arrivals start level.
  for (let i = 0; i < count; i += 1) {
    const x = i * STEP;
    if (x > 40 && x < 340) heights[i] *= 0.12;
  }
  const sites = planet.sites.map((site) => ({ ...site, x: 260 + site.at * (SURFACE_WIDTH - 520) }));
  return {
    planet,
    heights,
    sites,
    rover: { x: 150, vx: 0, face: 1, tilt: 0 },
    landerX: 150,
    collect: null,               // { site, progress } while gathering
  };
}

/** Ground height at world x (positive grows downward from the baseline). */
export function terrainY(surface, x) {
  const clamped = Math.max(0, Math.min(SURFACE_WIDTH, x));
  const i = Math.floor(clamped / STEP);
  const frac = (clamped - i * STEP) / STEP;
  const a = surface.heights[i];
  const b = surface.heights[Math.min(surface.heights.length - 1, i + 1)];
  return a + (b - a) * frac;
}

/** What finishing a site gives the expedition. */
function collectSite(state, surface, site) {
  site.collected = true;
  const planet = surface.planet;
  const source = planet.sites.find((s) => s.id === site.id);
  if (source) source.collected = true;
  if (site.kind === 'sample') {
    state.samplesCarried += 1;
    state.tally.samples += 1;
    addLog(state, `Sample gathered on ${planet.name} — carried aboard the rover.`);
    notify(state, 'Sample secured');
  } else if (site.kind === 'artifact') {
    state.artifacts += 1;
    state.tally.artifacts += 1;
    state.score += MISSION.artifactScore;
    addLog(state, `Artifact on ${planet.name}: ${artifactText(state, planet)} (+${MISSION.artifactScore}).`);
    notify(state, 'Artifact recovered!');
  } else {
    state.fuel = Math.min(FUEL.max, state.fuel + FUEL.crystalValue);
    addLog(state, `Fuel crystal refined on ${planet.name} — tanks +${FUEL.crystalValue}.`);
    notify(state, 'Fuel crystal refined');
  }
  sfx.collect();
  if (planet.sites.every((s) => s.collected) && !planet.surveyed) {
    planet.surveyed = true;
    state.tally.surveyBonuses += 1;
    state.score += MISSION.surveyBonus;
    addLog(state, `${planet.name} fully surveyed (+${MISSION.surveyBonus}).`);
    notify(state, `${planet.name} fully surveyed`);
    sfx.discovery();
  }
}

/** Advance the rover one step. Returns 'launch' when the player lifts off. */
export function updateSurface(state, input, dt) {
  const surface = state.surface;
  const rover = surface.rover;
  if (input.launch) { sfx.land(); return 'launch'; }

  const drive = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  if (drive !== 0) {
    rover.vx += drive * ROVER.accel * dt;
    rover.face = drive;
  }
  rover.vx -= rover.vx * ROVER.friction * dt * (drive === 0 ? 1 : 0.25);
  rover.vx = Math.max(-ROVER.maxSpeed, Math.min(ROVER.maxSpeed, rover.vx));
  rover.x = Math.max(30, Math.min(SURFACE_WIDTH - 30, rover.x + rover.vx * dt));
  const slope = (terrainY(surface, rover.x + 14) - terrainY(surface, rover.x - 14)) / 28;
  rover.tilt += (Math.atan(slope) * 0.7 - rover.tilt) * Math.min(1, dt * 8);

  // Collecting: hold the key beside a site while the sampler runs.
  let near = null;
  for (const site of surface.sites) {
    if (!site.collected && Math.abs(site.x - rover.x) < 48) { near = site; break; }
  }
  if (near && input.collect) {
    if (!surface.collect || surface.collect.site !== near) surface.collect = { site: near, progress: 0 };
    surface.collect.progress += dt / MISSION.collectSeconds;
    if (surface.collect.progress >= 1) {
      collectSite(state, surface, near);
      surface.collect = null;
    }
  } else if (surface.collect) {
    surface.collect.progress = Math.max(0, surface.collect.progress - dt * 2);
    if (surface.collect.progress === 0) surface.collect = null;
  }
  surface.nearSite = near;
  return null;
}

/** Context hint line for the surface screen. */
export function surfaceHint(state) {
  const surface = state.surface;
  if (surface.collect) return 'Sampling… hold E';
  if (surface.nearSite) {
    const kind = surface.nearSite.kind === 'sample' ? 'sample site' : surface.nearSite.kind === 'artifact' ? 'anomaly' : 'fuel crystal';
    return `At a ${kind} — hold E to collect`;
  }
  return 'A/D drive the rover · E collect · L launch back to orbit';
}
