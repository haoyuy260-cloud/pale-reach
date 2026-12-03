// Pale Reach — boot and the frame loop: read the URL (seed, screenshot scene),
// own the mode transitions (title → space ⇄ surface, the star chart, the end),
// run the mission clock, and hand each frame to the renderer.

import { MISSION } from './config.js';
import { Input } from './input.js';
import { flightHint, updateFlight } from './flight.js';
import { buildSurface, surfaceHint, updateSurface } from './surface.js';
import { addLog, createGame, notify } from './world.js';
import { drawGame } from './render.js';
import { stageShot } from './shots.js';
import { sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);

let state = createGame(Number.isInteger(seedParam) ? seedParam : (Date.now() % 2147483647));
if (shotName) stageShot(shotName, state);

const input = new Input(canvas);
// A read handle for automated play-tests; in play it changes nothing.
window.__paleReach = { get state() { return state; } };
window.addEventListener('keydown', () => sfx.unlock());
canvas.addEventListener('mousedown', () => sfx.unlock());

function endExpedition(reason) {
  if (state.ended) return;
  state.ended = true;
  sfx.thrust(false);
  if (reason === 'docked') {
    state.tally.timeBonus = Math.floor(state.timeLeft);
    state.score += state.tally.timeBonus;
    state.endTitle = 'EXPEDITION COMPLETE';
    addLog(state, `Expedition closed at the station — time bonus +${state.tally.timeBonus}.`);
  } else if (reason === 'window') {
    const carried = Math.floor(state.samplesCarried * MISSION.sampleScore * MISSION.carriedPenalty);
    state.score += carried;
    state.endTitle = 'THE WINDOW CLOSES';
    addLog(state, `The orbital window closed with ${state.samplesCarried} samples aboard (counted at half: +${carried}).`);
  } else {
    state.endTitle = 'THE KESTREL IS LOST';
    addLog(state, 'Hull failure. The log is recovered; the ship is not.');
  }
  state.mode = 'end';
}

function landOn(planet) {
  state.surface = buildSurface(state, planet);
  state.mode = 'surface';
  addLog(state, `Rover down on ${planet.name} — ${planet.sites.filter((s) => !s.collected).length} sites to work.`);
  notify(state, planet.name);
  sfx.land();
}

function launchToOrbit() {
  const planet = state.surface.planet;
  state.surface = null;
  state.mode = 'space';
  state.ship.x = planet.x + planet.radius + 46;
  state.ship.y = planet.y;
  state.ship.vx = 42;
  state.ship.vy = 0;
  state.ship.angle = 0;
  addLog(state, `Rover recovered — back in orbit over ${planet.name}.`);
}

function handleSpaceClick(click) {
  const wx = click.x + state.camera.x - canvas.width / 2;
  const wy = click.y + state.camera.y - canvas.height / 2;
  let best = null; let bestD = 70;
  for (const planet of state.planets) {
    const d = Math.hypot(planet.x - wx, planet.y - wy) - planet.radius;
    if (d < bestD) { bestD = d; best = planet.index; }
  }
  if (Math.hypot(state.station.x - wx, state.station.y - wy) < 60) best = -1;
  if (best !== null) { state.target = best; sfx.click(); }
}

function handleMapClick(click) {
  const cx = 430; const cy = 420; const scale = 0.058;
  for (const planet of state.planets) {
    const x = cx + planet.x * scale;
    const y = cy + planet.y * scale;
    if (Math.hypot(x - click.x, y - click.y) < 26) { state.target = planet.index; sfx.click(); return; }
  }
  state.planets.forEach((planet, i) => {
    const y = 128 + i * 34;
    if (click.x > 790 && click.x < 1230 && click.y > y - 21 && click.y < y + 9) { state.target = planet.index; sfx.click(); }
  });
  if (Math.hypot(cx + state.station.x * scale - click.x, cy + state.station.y * scale - click.y) < 22) state.target = -1;
}

let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  try {
    tick(dt);
  } finally {
    // Whatever a frame did, a press is spent: a stale tap must never re-fire.
    input.endFrame();
  }
}

function tick(dt) {
  state.time += dt;

  if (state.shot) {
    // A staged screenshot scene: only the cosmetic clocks run.
    if (state.mode === 'space') {
      if (state.ship.thrusting) {
        const back = state.ship.angle + Math.PI;
        state.particles.push({
          x: state.ship.x + Math.cos(back) * 14, y: state.ship.y + Math.sin(back) * 14,
          vx: state.ship.vx + Math.cos(back) * 140, vy: state.ship.vy + Math.sin(back) * 140,
          life: 0, maxLife: 0.55, size: 2.6, colour: '#ffb35c',
        });
      }
      for (const p of state.particles) { p.life += dt; p.x += p.vx * dt; p.y += p.vy * dt; }
      state.particles = state.particles.filter((p) => p.life < p.maxLife);
    }
    drawGame(ctx, state, null);
    input.endFrame();
    return;
  }

  let hint = null;
  const click = input.takeClick();

  if (state.mode === 'title') {
    for (const planet of state.planets) {
      planet.x = Math.cos(planet.angle + planet.orbitSpeed * state.time) * planet.orbitR;
      planet.y = Math.sin(planet.angle + planet.orbitSpeed * state.time) * planet.orbitR;
    }
    state.camera.x += (state.ship.x - state.camera.x) * Math.min(1, dt * 0.7);
    state.camera.y += (state.ship.y - state.camera.y) * Math.min(1, dt * 0.7);
    if (input.tapped('Enter') || click) { state.mode = 'space'; sfx.click(); }
  } else if (state.mode === 'space') {
    const action = input.flight();
    if (input.tapped('KeyM')) { state.modeBeforeMap = 'space'; state.mode = 'map'; }
    else if (action.land && state.landable) landOn(state.landable);
    else if (input.tapped('Enter') && state.docked) endExpedition('docked');
    else {
      if (click) handleSpaceClick(click);
      if (updateFlight(state, action, dt) === 'destroyed') endExpedition('destroyed');
      if (state.scan && Math.floor(state.time * 2) !== Math.floor((state.time - dt) * 2)) sfx.scanPing();
      hint = flightHint(state);
    }
  } else if (state.mode === 'surface') {
    if (input.tapped('KeyM')) { state.modeBeforeMap = 'surface'; state.mode = 'map'; }
    else if (updateSurface(state, input.surface(), dt) === 'launch') launchToOrbit();
    else hint = surfaceHint(state);
  } else if (state.mode === 'map') {
    if (click) handleMapClick(click);
    if (input.tapped('KeyM', 'Escape')) state.mode = state.modeBeforeMap;
  } else if (state.mode === 'end') {
    if (input.tapped('Enter') || click) {
      state = createGame((Date.now() % 2147483647) + 1);
      state.mode = 'space';
    }
  }

  if (state.mode === 'space' || state.mode === 'surface' || state.mode === 'map') {
    state.timeLeft -= dt;
    if (state.fuel < 25 && !state.lowFuelWarned && state.mode !== 'map') {
      state.lowFuelWarned = true;
      addLog(state, 'Fuel under a quarter — the station, a crystal, or the giant’s band.');
      sfx.alarm();
    }
    if (state.fuel > 30) state.lowFuelWarned = false;
    if (state.timeLeft <= 0) { state.timeLeft = 0; endExpedition('window'); }
    if (state.notice && state.time > state.notice.until) state.notice = null;
  }

  drawGame(ctx, state, hint);
}
requestAnimationFrame(frame);
