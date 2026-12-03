// Pale Reach — flight: thrust-and-drift ship physics, scanning, fuel scooping,
// docking at the station, and what happens when a planet gets in the way.

import { FUEL, HULL, MISSION, SCOOP, SHIP } from './config.js';
import { addLog, completeScan, notify, placePlanet } from './world.js';
import { sfx } from './audio.js';

const TAU = Math.PI * 2;

export function distance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

/** Exhaust sparks behind the ship; drift made visible. */
function emitThrust(state, dt) {
  const ship = state.ship;
  const back = ship.angle + Math.PI;
  const rate = 90 * dt;
  state.thrustAcc = (state.thrustAcc ?? 0) + rate;
  while (state.thrustAcc >= 1) {
    state.thrustAcc -= 1;
    const spread = (Math.sin(state.time * 91 + state.particles.length * 37) * 0.5 + 0.5 - 0.5) * 0.35;
    const dir = back + spread;
    const speed = 130 + ((state.particles.length * 53) % 40);
    state.particles.push({
      x: ship.x + Math.cos(back) * 14, y: ship.y + Math.sin(back) * 14,
      vx: ship.vx + Math.cos(dir) * speed, vy: ship.vy + Math.sin(dir) * speed,
      life: 0, maxLife: 0.55, size: 2.6, colour: '#ffb35c',
    });
  }
}

/** Scoop sparks while skimming the gas giant. */
function emitScoop(state, planet, dt) {
  state.scoopAcc = (state.scoopAcc ?? 0) + 40 * dt;
  while (state.scoopAcc >= 1) {
    state.scoopAcc -= 1;
    const a = Math.atan2(state.ship.y - planet.y, state.ship.x - planet.x) + ((state.particles.length * 29) % 10 - 5) * 0.02;
    state.particles.push({
      x: planet.x + Math.cos(a) * planet.radius * 1.3, y: planet.y + Math.sin(a) * planet.radius * 1.3,
      vx: (state.ship.x - planet.x) * 0.4, vy: (state.ship.y - planet.y) * 0.4,
      life: 0, maxLife: 0.8, size: 3, colour: '#e3ccff',
    });
  }
}

export function updateParticles(state, dt) {
  for (const p of state.particles) { p.life += dt; p.x += p.vx * dt; p.y += p.vy * dt; }
  state.particles = state.particles.filter((p) => p.life < p.maxLife);
  if (state.particles.length > 420) state.particles.splice(0, state.particles.length - 420);
}

/** The planet the ship could act on now, and how: scan, land, or scoop. */
export function nearestPlanet(state) {
  let best = null; let bestD = Infinity;
  for (const planet of state.planets) {
    const d = distance(state.ship, planet) - planet.radius;
    if (d < bestD) { bestD = d; best = planet; }
  }
  return { planet: best, gap: bestD };
}

/** Advance the spaceflight simulation one step. input: {turn, thrust, brake, scan, land}. */
export function updateFlight(state, input, dt) {
  const ship = state.ship;
  for (const planet of state.planets) placePlanet(planet, state.time);

  ship.thrusting = Boolean(input.thrust && state.fuel > 0);
  ship.braking = Boolean(input.brake && state.fuel > 0);
  ship.angle += (input.turn ?? 0) * SHIP.turnRate * dt;

  if (ship.thrusting) {
    ship.vx += Math.cos(ship.angle) * SHIP.thrustAccel * dt;
    ship.vy += Math.sin(ship.angle) * SHIP.thrustAccel * dt;
    state.fuel = Math.max(0, state.fuel - FUEL.thrustPerSecond * dt);
    emitThrust(state, dt);
    sfx.thrust(true);
  } else {
    sfx.thrust(false);
  }
  if (ship.braking) {
    const damp = Math.max(0, 1 - (SHIP.brakeAccel / Math.max(1, Math.hypot(ship.vx, ship.vy))) * dt);
    ship.vx *= damp; ship.vy *= damp;
    state.fuel = Math.max(0, state.fuel - FUEL.brakePerSecond * dt);
  }

  const speed = Math.hypot(ship.vx, ship.vy);
  const drag = SHIP.drag + Math.max(0, speed - SHIP.maxSoftSpeed) * 0.0012;
  const keep = Math.exp(-drag * dt);
  ship.vx *= keep; ship.vy *= keep;
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;

  // Keep the ship inside the charted system.
  const fromStar = Math.hypot(ship.x, ship.y);
  if (fromStar > 6200) { ship.x *= 6200 / fromStar; ship.y *= 6200 / fromStar; ship.vx *= -0.4; ship.vy *= -0.4; notify(state, 'Edge of the charted system — turned back.'); }

  const { planet, gap } = nearestPlanet(state);

  // Collisions: slow is a kiss, fast is a dent.
  if (planet && gap < 6) {
    const impact = Math.hypot(ship.vx, ship.vy);
    const nx = (ship.x - planet.x) / Math.max(1, distance(ship, planet));
    const ny = (ship.y - planet.y) / Math.max(1, distance(ship, planet));
    ship.x = planet.x + nx * (planet.radius + 7);
    ship.y = planet.y + ny * (planet.radius + 7);
    const dot = ship.vx * nx + ship.vy * ny;
    if (dot < 0) { ship.vx -= 1.6 * dot * nx; ship.vy -= 1.6 * dot * ny; ship.vx *= 0.6; ship.vy *= 0.6; }
    if (impact > HULL.safeImpactSpeed) {
      const damage = Math.min(30, (impact - HULL.safeImpactSpeed) / 9);
      state.hull = Math.max(0, state.hull - damage);
      addLog(state, `Hard contact with ${planet.name} — hull at ${Math.round(state.hull)}%.`);
      sfx.bump();
      if (state.hull <= 0) return 'destroyed';
    }
  }

  // Scanning: hold the key inside scan range and the ring fills.
  const scanRange = planet ? planet.radius * 2.7 : 0;
  if (planet && !planet.scanned && gap < scanRange && input.scan) {
    if (!state.scan || state.scan.planet !== planet) state.scan = { planet, progress: 0 };
    state.scan.progress += dt / MISSION.scanSeconds;
    if (state.scan.progress >= 1) {
      state.scan = null;
      completeScan(state, planet);
      sfx.discovery();
    }
  } else if (state.scan) {
    state.scan.progress = Math.max(0, state.scan.progress - dt * 1.5);
    if (state.scan.progress === 0) state.scan = null;
  }

  // Scooping fuel from the gas giant's band.
  state.scooping = false;
  for (const p of state.planets) {
    if (p.type !== 'gasgiant') continue;
    const d = distance(state.ship, p);
    if (d > p.radius * SCOOP.innerFactor && d < p.radius * SCOOP.outerFactor && state.fuel < FUEL.max) {
      state.fuel = Math.min(FUEL.max, state.fuel + FUEL.scoopPerSecond * dt);
      state.scooping = true;
      emitScoop(state, p, dt);
      if (!state.scoopLogged) { state.scoopLogged = true; addLog(state, `Skimming ${p.name} — hydrogen scooped, tanks rising.`); sfx.scoop(); }
    }
  }

  // Docking: slow, close, and the station takes the samples off your hands.
  const dockGap = distance(ship, state.station) - 46;
  state.docked = dockGap < 30 && Math.hypot(ship.vx, ship.vy) < 45;
  if (state.docked && !state.wasDocked) {
    if (state.samplesCarried > 0) {
      const gained = state.samplesCarried * MISSION.sampleScore;
      state.score += gained;
      state.samplesBanked += state.samplesCarried;
      addLog(state, `Docked at Reach Station — ${state.samplesCarried} samples banked (+${gained}). Tanks refilled.`);
      state.samplesCarried = 0;
      sfx.bank();
    } else {
      addLog(state, 'Docked at Reach Station — tanks refilled.');
      sfx.bank();
    }
  }
  if (state.docked) state.fuel = Math.min(FUEL.max, state.fuel + 30 * dt);
  state.wasDocked = state.docked;

  // Landing is offered by main when the approach is right; report it here.
  state.landable = planet && planet.canLand && planet.scanned && gap < planet.radius * 0.5 + 26 && Math.hypot(ship.vx, ship.vy) < 80
    ? planet : null;

  updateParticles(state, dt);
  state.camera.x += (ship.x - state.camera.x) * Math.min(1, dt * 4.5);
  state.camera.y += (ship.y - state.camera.y) * Math.min(1, dt * 4.5);
  return null;
}

/** Context hint line for the flight screen, given where the ship is. */
export function flightHint(state) {
  if (state.docked) return 'Docked — ENTER completes the expedition · fly off to keep surveying';
  if (state.landable) return `In orbit over ${state.landable.name} — L lands the rover`;
  if (state.scooping) return 'Scooping hydrogen — fuel rising';
  const { planet, gap } = nearestPlanet(state);
  if (planet && !planet.scanned && gap < planet.radius * 2.7) return `In scan range of ${planet.name} — hold E to scan`;
  if (planet && planet.scanned && planet.canLand && gap < planet.radius * 0.5 + 60) return `Slow below 80 u/s to make orbit over ${planet.name}`;
  return 'W thrust · A/D turn · S brake · E scan · L land · M star chart';
}

export { TAU };
