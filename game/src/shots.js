// Pale Reach — the screenshot scenes behind ?shot=start|play|surface|map.
// Each stages a real game state (never a mock-up): the same world the player
// gets, arranged mid-expedition, so a capture is the game itself at its best.

import { addLog, completeScan } from './world.js';
import { buildSurface } from './surface.js';

function findByType(state, type) {
  return state.planets.find((p) => p.type === type) ?? state.planets[0];
}

/** Put the camera and ship somewhere photogenic for the title backdrop. */
function stageStart(state) {
  state.mode = 'title';
  const planet = findByType(state, 'verdant');
  // The world sits right of the title block, big in frame; the ship crosses it.
  state.camera.x = planet.x - 370;
  state.camera.y = planet.y + 100;
  state.ship.x = planet.x - planet.radius - 215;
  state.ship.y = planet.y - 175;
  state.ship.angle = -0.45;
  state.target = planet.index;
  state.notice = null;
}

/** Mid-expedition: the Kestrel scanning an ocean world, log already alive. */
function stagePlay(state) {
  state.mode = 'space';
  state.timeLeft = 231;
  const first = findByType(state, 'verdant');
  completeScan(state, first);
  state.samplesBanked = 3;
  state.tally.samples = 1;
  const ocean = findByType(state, 'ocean');
  state.ship.x = ocean.x + ocean.radius * 1.9;
  state.ship.y = ocean.y - ocean.radius * 1.1;
  state.ship.vx = -26;
  state.ship.vy = 12;
  state.ship.angle = Math.atan2(ocean.y - state.ship.y, ocean.x - state.ship.x);
  state.ship.thrusting = true;
  state.scan = { planet: ocean, progress: 0.62 };
  state.target = ocean.index;
  state.fuel = 64;
  state.hull = 88;
  state.samplesCarried = 2;
  state.score = 380;
  state.tally.scans = 1;
  addLog(state, `Sample gathered on ${first.name} — carried aboard the rover.`);
  addLog(state, `Docked at Reach Station — 3 samples banked (+300). Tanks refilled.`);
  addLog(state, `Scanning ${ocean.name} — signals rising from under the ice…`);
  state.notice = null;
  state.camera.x = state.ship.x - 150;
  state.camera.y = state.ship.y + 40;
  for (let i = 0; i < 14; i += 1) {
    state.particles.push({
      x: state.ship.x - 16 - i * 7, y: state.ship.y + 4 + Math.sin(i * 1.7) * 3,
      vx: -60, vy: 6, life: i * 0.03, maxLife: 0.55, size: 2.6, colour: '#ffb35c',
    });
  }
}

/** Down on an ember world: rover beside a sample site, one already gathered. */
function stageSurface(state) {
  state.timeLeft = 196;
  const ember = findByType(state, 'ember');
  completeScan(state, ember);
  state.mode = 'surface';
  state.surface = buildSurface(state, ember);
  const surface = state.surface;
  if (surface.sites.length > 1) {
    surface.rover.x = surface.sites[1].x - 64;
    const done = surface.sites[0];
    done.collected = true;
    const source = ember.sites.find((s) => s.id === done.id);
    if (source) source.collected = true;
  }
  state.samplesCarried = 1;
  state.tally.samples = 1;
  state.fuel = 57;
  state.score = 265;
  state.tally.scans = 1;
  addLog(state, `Rover down on ${ember.name}. Surface wind: negligible. Glass under the wheels.`);
  state.notice = null;
  state.camera.x = state.ship.x;
  state.camera.y = state.ship.y;
}

/** The star chart mid-expedition: three worlds scanned, a course to plot. */
function stageMap(state) {
  state.mode = 'map';
  state.modeBeforeMap = 'space';
  state.timeLeft = 158;
  const scanned = [findByType(state, 'verdant'), findByType(state, 'ocean'), findByType(state, 'frost')];
  for (const planet of scanned) completeScan(state, planet);
  const done = scanned[0];
  for (const site of done.sites) site.collected = true;
  done.surveyed = true;
  state.ship.x = 950;
  state.ship.y = -1350;
  state.ship.angle = 0.8;
  state.camera.x = state.ship.x;
  state.camera.y = state.ship.y;
  state.target = findByType(state, 'crystal').index;
  state.fuel = 58;
  state.samplesCarried = 2;
  state.samplesBanked = 4;
  state.score = 940;
  state.tally.scans = 3;
  state.tally.surveyBonuses = 1;
  addLog(state, `${done.name} fully surveyed (+150).`);
  addLog(state, 'Course plotted for the crystal world — it is a long burn.');
  state.notice = null;
}

/** Stage the named scene on a fresh game; unknown names stage the title. */
export function stageShot(name, state) {
  if (name === 'play') stagePlay(state);
  else if (name === 'surface') stageSurface(state);
  else if (name === 'map') stageMap(state);
  else stageStart(state);
  state.shot = name;
}
