// Pale Reach — tuning constants, the planet-type table and the shared colour palette.
// Everything the other modules need to agree on (sizes, rates, colours) lives here.

// The canvas is a fixed 1280x800 stage; the page scales it to the window.
export const VIEW = { width: 1280, height: 800 };

// Ship handling: thrust-and-drift flight. Drag is deliberately tiny so a burn
// keeps paying off — drifting is the feel the game is built around.
export const SHIP = {
  radius: 11,
  turnRate: 2.7,          // rad / s
  thrustAccel: 300,       // units / s^2
  brakeAccel: 260,        // units / s^2 of deceleration while braking
  drag: 0.055,            // velocity retained per second is exp(-drag)
  maxSoftSpeed: 430,      // past this, drag grows so runs stay readable
};

// Fuel is the resource that turns the map into a set of decisions.
export const FUEL = {
  max: 100,
  thrustPerSecond: 2.1,
  brakePerSecond: 0.9,
  scoopPerSecond: 7,      // harvested while skimming the gas giant's band
  crystalValue: 22,       // one fuel crystal from a planet's surface
};

export const HULL = { max: 100, safeImpactSpeed: 150 };

export const MISSION = {
  windowSeconds: 360,     // the orbital window: one expedition, about six minutes
  scanSeconds: 2.2,       // hold-to-scan time over a planet
  collectSeconds: 1.2,    // hold-to-collect time at a surface site
  scanScore: 25,
  sampleScore: 100,
  artifactScore: 250,
  surveyBonus: 150,       // every site on a planet collected
  carriedPenalty: 0.5,    // unbanked samples count half if the window closes
};

export const SCOOP = { innerFactor: 1.12, outerFactor: 1.65 };

// Planet types: palette, whether a rover can land, and how the surface reads.
// deep/mid/light shade the sphere; glow is the atmosphere rim; sky/ground dress the surface.
export const PLANET_TYPES = {
  ocean: {
    label: 'Ocean world', canLand: true,
    deep: '#0b3556', mid: '#14608f', light: '#4fb2d9', glow: '#57c7ef',
    sky: ['#0a2e4a', '#2d7ba6'], ground: ['#123c5c', '#0a2438'], accent: '#8fe3ff',
  },
  verdant: {
    label: 'Verdant world', canLand: true,
    deep: '#0d4023', mid: '#1d7a3f', light: '#63c96e', glow: '#7fe08a',
    sky: ['#0d3a2e', '#3f9e63'], ground: ['#14532d', '#0a2e1a'], accent: '#b8ffc4',
  },
  ember: {
    label: 'Ember world', canLand: true,
    deep: '#2b0f0c', mid: '#6e2417', light: '#c6502e', glow: '#ff8a3c',
    sky: ['#2a0d08', '#7a2d14'], ground: ['#38160d', '#1c0a06'], accent: '#ffb37a',
  },
  frost: {
    label: 'Frost world', canLand: true,
    deep: '#274b63', mid: '#5d8ca8', light: '#cfe9f5', glow: '#bfe9ff',
    sky: ['#16324a', '#5d8ca8'], ground: ['#9db8c9', '#5d7d94'], accent: '#ffffff',
  },
  dune: {
    label: 'Dune world', canLand: true,
    deep: '#5e3f16', mid: '#a97c2f', light: '#e3b964', glow: '#ffd98a',
    sky: ['#4a2f10', '#c99a4a'], ground: ['#8a5f24', '#54380f'], accent: '#ffe9b0',
  },
  crystal: {
    label: 'Crystal world', canLand: true,
    deep: '#2a1450', mid: '#5b2ea6', light: '#a678ff', glow: '#c9a2ff',
    sky: ['#1c0b38', '#5b2ea6'], ground: ['#33186b', '#1a0b36'], accent: '#e3ccff',
  },
  barren: {
    label: 'Barren world', canLand: true,
    deep: '#33322f', mid: '#5d5b54', light: '#a09c90', glow: '#cfcaba',
    sky: ['#23231f', '#5d5b54'], ground: ['#4a4841', '#2a2925'], accent: '#e8e4d5',
  },
  gasgiant: {
    label: 'Gas giant', canLand: false,
    deep: '#4a2a5e', mid: '#8a5aa8', light: '#d9b3e8', glow: '#e3ccff',
    sky: ['#2a1450', '#8a5aa8'], ground: ['#4a2a5e', '#2a1450'], accent: '#f0dcff',
  },
};

// The fixed order planets are dealt types in: one of each, shuffled by the seed.
export const TYPE_DEAL = ['ocean', 'verdant', 'ember', 'frost', 'dune', 'crystal', 'barren', 'gasgiant'];

// Interface colours: deep-space panels, survey cyan, warning amber.
export const UI = {
  panel: 'rgba(7, 17, 29, 0.82)',
  panelEdge: 'rgba(127, 216, 255, 0.38)',
  ink: '#dceefb',
  dim: '#8fb4cc',
  accent: '#7fd8ff',
  good: '#7fe08a',
  warn: '#ffb35c',
  bad: '#ff7a6b',
  gold: '#ffd98a',
};
