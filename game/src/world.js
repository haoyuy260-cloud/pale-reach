// Pale Reach — star-system generation and the expedition's shared state.
// A seed deals eight planets (one of each type) onto widening orbits, gives each
// landable world a set of survey sites, and writes the flavour the log will use.

import { FUEL, HULL, MISSION, PLANET_TYPES, TYPE_DEAL } from './config.js';
import { PLANET_NAMES, ROMAN, Rng, STAR_NAMES } from './random.js';

const SITE_KINDS = ['sample', 'sample', 'sample', 'artifact', 'fuel'];

// What a finished scan reports, per planet type: the discovery that lands.
const SCAN_TEXT = {
  ocean: [
    'a subsurface ocean, black water moving under two kilometres of ice',
    'thermal vents breathing heat into a lightless sea',
    'tidal flexing — the whole crust sighs twice a day',
  ],
  verdant: [
    'canopy unbroken to the horizon, breathing in weather systems',
    'photosynthesis in three colours, none of them quite green',
    'a forest that hums at 40 hertz when the wind turns',
  ],
  ember: [
    'lava rivers that fork, join and fork again like slow lightning',
    'glass plains where old flows cooled mid-stride',
    'a crust thin enough to hear the mantle through',
  ],
  frost: [
    'geysers of nitrogen ice falling back as snow',
    'a glacier older than the star’s last quiet age',
    'frozen waves, caught the moment the cold arrived',
  ],
  dune: [
    'dunes three hundred metres tall, marching a metre a year',
    'glass spherules in the sand — something burned here, once',
    'wind-carved arches big enough to fly a shuttle through',
  ],
  crystal: [
    'crystal spires that ring when the solar wind rises',
    'a lattice cave system, grown not carved',
    'prisms splitting the starlight into standing rainbows',
  ],
  barren: [
    'craters inside craters inside craters, four ages deep',
    'a plain of regolith undisturbed for a billion years',
    'the shadow of a mountain that erosion took away',
  ],
  gasgiant: [
    'a storm wider than most worlds, turning for centuries',
    'banded winds running at eleven hundred kilometres an hour',
    'a shepherd moon kneading the ring plane into waves',
  ],
};

// What a collected artifact turns out to be.
const ARTIFACT_TEXT = [
  'a worked stone that does not match any local geology',
  'a seed vault, patient and still viable',
  'a beacon dead for ten thousand years, warm to the touch',
  'a perfect sphere of metal that hums when lifted',
  'fossilised machinery — or machinery-shaped fossils',
  'a star chart carved for a sky that no longer exists',
];

/** Decorations drawn on a planet's face, fixed at generation so the world is stable. */
function makeFeatures(rng, type, radius) {
  const features = { craters: [], continents: [], cracks: [], bands: [], spots: [] };
  const inside = () => {
    const a = rng.range(0, Math.PI * 2);
    const d = Math.sqrt(rng.next()) * radius * 0.72;
    return { x: Math.cos(a) * d, y: Math.sin(a) * d };
  };
  if (type === 'barren' || type === 'frost') {
    for (let i = 0; i < 9; i += 1) features.craters.push({ ...inside(), r: rng.range(4, radius * 0.2) });
  }
  if (type === 'ocean' || type === 'verdant') {
    for (let i = 0; i < 7; i += 1) features.continents.push({ ...inside(), r: rng.range(radius * 0.16, radius * 0.34) });
  }
  if (type === 'ember') {
    for (let i = 0; i < 6; i += 1) {
      const start = inside();
      const points = [{ x: start.x, y: start.y }];
      let x = start.x; let y = start.y;
      for (let s = 0; s < 4; s += 1) { x += rng.range(-radius * 0.3, radius * 0.3); y += rng.range(-radius * 0.3, radius * 0.3); points.push({ x, y }); }
      features.cracks.push(points);
    }
  }
  if (type === 'gasgiant' || type === 'dune') {
    const count = type === 'gasgiant' ? 7 : 5;
    for (let i = 0; i < count; i += 1) features.bands.push({ y: -radius + ((i + 0.5) * 2 * radius) / count, h: (2 * radius) / count * rng.range(0.5, 0.9), shade: rng.range(-0.16, 0.16) });
    if (type === 'gasgiant') features.spots.push({ x: radius * 0.3, y: radius * 0.28, r: radius * 0.22 });
  }
  if (type === 'crystal') {
    for (let i = 0; i < 8; i += 1) features.spots.push({ ...inside(), r: rng.range(3, radius * 0.12) });
  }
  return features;
}

/** One planet: orbit, face, survey sites and its surface seed. */
function makePlanet(rng, index, typeKey, name) {
  const orbitR = 640 + index * 545 + rng.range(-70, 70);
  const radius = typeKey === 'gasgiant' ? rng.range(132, 152) : rng.range(48, 92);
  const planet = {
    index,
    name,
    type: typeKey,
    typeLabel: PLANET_TYPES[typeKey].label,
    canLand: PLANET_TYPES[typeKey].canLand,
    orbitR,
    angle: rng.range(0, Math.PI * 2),
    orbitSpeed: (rng.range(0.004, 0.009) * (index % 2 === 0 ? 1 : 1)) / (1 + index * 0.22),
    radius,
    x: 0, y: 0,
    rotPhase: rng.range(0, Math.PI * 2),
    scanned: false,
    surveyed: false,
    scanText: '',
    features: makeFeatures(rng, typeKey, radius),
    surfaceSeed: rng.int(1, 2 ** 31 - 1),
    sites: [],
  };
  if (planet.canLand) {
    const count = rng.int(2, 4);
    for (let i = 0; i < count; i += 1) {
      planet.sites.push({
        id: i,
        kind: SITE_KINDS[rng.int(0, SITE_KINDS.length - 1)],
        at: (i + 0.5) / count + rng.range(-0.09, 0.09), // fraction along the surface
        collected: false,
      });
    }
  }
  placePlanet(planet, 0);
  return planet;
}

export function placePlanet(planet, time) {
  const a = planet.angle + planet.orbitSpeed * time;
  planet.x = Math.cos(a) * planet.orbitR;
  planet.y = Math.sin(a) * planet.orbitR;
}

/** A fresh expedition: state every module reads and writes. */
export function createGame(seed) {
  const rng = new Rng(seed);
  const names = rng.shuffled(PLANET_NAMES);
  const types = rng.shuffled(TYPE_DEAL);
  const planets = types.map((typeKey, i) => makePlanet(rng, i, typeKey, `${names[i]} ${ROMAN[i]}`));
  const stationAngle = rng.range(0, Math.PI * 2);
  const state = {
    seed,
    starName: rng.pick(STAR_NAMES),
    mode: 'title',           // title | space | surface | map | end
    modeBeforeMap: 'space',
    time: 0,
    timeLeft: MISSION.windowSeconds,
    ship: { x: Math.cos(stationAngle) * 430, y: Math.sin(stationAngle) * 430, vx: 0, vy: 0, angle: stationAngle + Math.PI / 2, thrusting: false, braking: false },
    station: { x: Math.cos(stationAngle) * 430, y: Math.sin(stationAngle) * 430, angle: stationAngle },
    camera: { x: 0, y: 0 },
    planets,
    target: 0,               // planet index, or -1 for the station
    fuel: FUEL.max,
    hull: HULL.max,
    samplesCarried: 0,
    samplesBanked: 0,
    artifacts: 0,
    score: 0,
    tally: { scans: 0, samples: 0, artifacts: 0, surveyBonuses: 0, timeBonus: 0 },
    scan: null,              // { planet, progress } while a scan runs
    docked: false,
    surface: null,           // built by surface.js on landing
    particles: [],
    log: [],
    notice: null,            // { text, until } centre-screen message
    ended: false,
    endTitle: '',
    shot: null,              // screenshot scene name, when staged
    lowFuelWarned: false,
  };
  state.camera.x = state.ship.x;
  state.camera.y = state.ship.y;
  addLog(state, `SV Kestrel away. ${planets.length} worlds around ${state.starName} wait to be surveyed.`);
  addLog(state, 'Bank samples at Reach Station. The orbital window closes in 6:00.');
  return state;
}

/** Append a line to the expedition log, stamped with the mission clock. */
export function addLog(state, text) {
  const used = MISSION.windowSeconds - state.timeLeft;
  const mm = String(Math.floor(used / 60)).padStart(2, '0');
  const ss = String(Math.floor(used % 60)).padStart(2, '0');
  state.log.push({ stamp: `${mm}:${ss}`, text });
  if (state.log.length > 40) state.log.shift();
}

/** A short centre-screen notice (a discovery, a warning). */
export function notify(state, text, seconds = 3.2) {
  state.notice = { text, until: state.time + seconds };
}

/** Run a planet's scan to completion: reveal, flavour, score. */
export function completeScan(state, planet) {
  const rng = new Rng(state.seed * 31 + planet.index * 977 + 7);
  planet.scanned = true;
  planet.scanText = rng.pick(SCAN_TEXT[planet.type]);
  state.tally.scans += 1;
  state.score += MISSION.scanScore;
  const siteWord = planet.canLand ? ` ${planet.sites.length} survey sites marked.` : ' No landing possible — atmosphere only.';
  addLog(state, `${planet.name} (${planet.typeLabel}): ${planet.scanText}.${siteWord}`);
  notify(state, `Scan complete — ${planet.name}`);
}

/** The flavour line for an artifact found on a planet. */
export function artifactText(state, planet) {
  const rng = new Rng(state.seed * 17 + planet.index * 131 + state.artifacts * 13 + 3);
  return rng.pick(ARTIFACT_TEXT);
}
