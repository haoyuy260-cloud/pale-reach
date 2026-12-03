// Pale Reach — all drawing: the space view (starfield, planets, ship, station),
// the surface view, the star chart, title and results screens, and the HUD with
// the expedition log. Canvas 2D only; every colour comes from config.js.

import { PLANET_TYPES, UI, VIEW } from './config.js';
import { Rng } from './random.js';
import { SURFACE_WIDTH, terrainY } from './surface.js';

const TAU = Math.PI * 2;

// ---------- small helpers ----------

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = UI.panel;
  ctx.strokeStyle = UI.panelEdge;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 8);
  ctx.fill(); ctx.stroke();
  ctx.strokeStyle = UI.accent;
  ctx.beginPath();
  ctx.moveTo(x + 8, y); ctx.lineTo(x + 30, y);
  ctx.moveTo(x + 8, y + h); ctx.lineTo(x + 30, y + h);
  ctx.stroke();
}

function text(ctx, value, x, y, size = 13, colour = UI.ink, align = 'left', weight = 600) {
  ctx.fillStyle = colour;
  ctx.font = `${weight} ${size}px "Avenir Next", "Segoe UI", system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(value, x, y);
}

function wrap(ctx, value, maxWidth = 318, size = 12.5) {
  ctx.font = `500 ${size}px "Avenir Next", "Segoe UI", system-ui, sans-serif`;
  const words = value.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && line) { lines.push(line); line = word; }
    else line = trial;
  }
  if (line) lines.push(line);
  return lines;
}

function bar(ctx, x, y, w, frac, colour, label, value) {
  text(ctx, label, x, y - 4, 10.5, UI.dim, 'left', 700);
  text(ctx, value, x + w, y - 4, 10.5, UI.ink, 'right', 700);
  ctx.fillStyle = 'rgba(255,255,255,0.10)';
  ctx.beginPath(); ctx.roundRect(x, y, w, 9, 4); ctx.fill();
  ctx.fillStyle = colour;
  ctx.beginPath(); ctx.roundRect(x, y, Math.max(0, w * Math.min(1, frac)), 9, 4); ctx.fill();
}

function toScreen(state, wx, wy) {
  return { x: wx - state.camera.x + VIEW.width / 2, y: wy - state.camera.y + VIEW.height / 2 };
}

// ---------- backdrop ----------

function starLayers(state) {
  if (state.starLayers) return state.starLayers;
  const rng = new Rng(state.seed * 7 + 11);
  const layers = [];
  for (const [count, parallax, size] of [[150, 0.22, 1.1], [110, 0.45, 1.5], [70, 0.75, 2.1]]) {
    const stars = [];
    for (let i = 0; i < count; i += 1) stars.push({ x: rng.range(0, 2200), y: rng.range(0, 2200), r: rng.range(0.5, size), tw: rng.range(0, TAU) });
    layers.push({ stars, parallax });
  }
  const nebula = [];
  const hues = ['27,58,107', '58,27,94', '13,74,74', '74,27,46', '20,40,90'];
  for (let i = 0; i < 6; i += 1) nebula.push({ x: rng.range(-4200, 4200), y: rng.range(-4200, 4200), r: rng.range(480, 1050), hue: hues[i % hues.length], a: rng.range(0.05, 0.1) });
  state.starLayers = { layers, nebula };
  return state.starLayers;
}

function drawBackdrop(ctx, state) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  grad.addColorStop(0, '#050b16');
  grad.addColorStop(0.55, '#04070f');
  grad.addColorStop(1, '#030509');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const { layers, nebula } = starLayers(state);
  for (const blob of nebula) {
    const p = toScreen(state, blob.x, blob.y);
    if (p.x < -blob.r || p.x > VIEW.width + blob.r || p.y < -blob.r || p.y > VIEW.height + blob.r) continue;
    const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, blob.r);
    g.addColorStop(0, `rgba(${blob.hue},${blob.a})`);
    g.addColorStop(1, `rgba(${blob.hue},0)`);
    ctx.fillStyle = g;
    ctx.fillRect(p.x - blob.r, p.y - blob.r, blob.r * 2, blob.r * 2);
  }
  for (const layer of layers) {
    const ox = -state.camera.x * layer.parallax;
    const oy = -state.camera.y * layer.parallax;
    for (const star of layer.stars) {
      let x = (star.x + ox) % 2200; if (x < 0) x += 2200;
      let y = (star.y + oy) % 2200; if (y < 0) y += 2200;
      if (x > VIEW.width || y > VIEW.height) continue;
      const tw = 0.65 + 0.35 * Math.sin(state.time * 1.7 + star.tw);
      ctx.fillStyle = `rgba(220,238,255,${0.75 * tw})`;
      ctx.beginPath(); ctx.arc(x, y, star.r, 0, TAU); ctx.fill();
    }
  }
}

function drawSun(ctx, state) {
  const p = toScreen(state, 0, 0);
  if (p.x < -360 || p.x > VIEW.width + 360 || p.y < -360 || p.y > VIEW.height + 360) return;
  const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, 330);
  g.addColorStop(0, 'rgba(255,244,196,0.9)');
  g.addColorStop(0.14, 'rgba(255,217,138,0.5)');
  g.addColorStop(0.5, 'rgba(255,170,80,0.12)');
  g.addColorStop(1, 'rgba(255,170,80,0)');
  ctx.fillStyle = g;
  ctx.fillRect(p.x - 330, p.y - 330, 660, 660);
  ctx.fillStyle = '#fff6d8';
  ctx.beginPath(); ctx.arc(p.x, p.y, 40, 0, TAU); ctx.fill();
  text(ctx, state.starName, p.x, p.y + 62, 12, UI.dim, 'center', 700);
}

// ---------- bodies ----------

function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.max(0, Math.min(255, (n >> 16) + amt));
  const g = Math.max(0, Math.min(255, ((n >> 8) & 0xff) + amt));
  const b = Math.max(0, Math.min(255, (n & 0xff) + amt));
  return `rgb(${r},${g},${b})`;
}

export function drawPlanetBody(ctx, planet, sx, sy, state) {
  const type = PLANET_TYPES[planet.type];
  const r = planet.radius;
  // Atmosphere.
  const glow = ctx.createRadialGradient(sx, sy, r * 0.9, sx, sy, r * 1.45);
  glow.addColorStop(0, 'rgba(0,0,0,0)');
  glow.addColorStop(0.78, 'rgba(0,0,0,0)');
  glow.addColorStop(0.92, `${type.glow}44`);
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sx - r * 1.5, sy - r * 1.5, r * 3, r * 3);
  if (planet.type === 'gasgiant') {
    ctx.strokeStyle = 'rgba(227,204,255,0.30)';
    ctx.lineWidth = 7;
    ctx.beginPath(); ctx.ellipse(sx, sy, r * 1.55, r * 0.4, -0.32, 0, TAU); ctx.stroke();
    ctx.strokeStyle = 'rgba(227,204,255,0.14)';
    ctx.lineWidth = 13;
    ctx.beginPath(); ctx.ellipse(sx, sy, r * 1.72, r * 0.46, -0.32, 0, TAU); ctx.stroke();
  }
  // Sphere lit from the star's direction.
  const light = Math.atan2(0 - planet.y, 0 - planet.x);
  const lx = sx + Math.cos(light) * r * 0.45;
  const ly = sy + Math.sin(light) * r * 0.45;
  const body = ctx.createRadialGradient(lx, ly, r * 0.1, sx, sy, r * 1.05);
  body.addColorStop(0, type.light);
  body.addColorStop(0.45, type.mid);
  body.addColorStop(1, type.deep);
  ctx.save();
  ctx.beginPath(); ctx.arc(sx, sy, r, 0, TAU); ctx.clip();
  ctx.fillStyle = body;
  ctx.fillRect(sx - r, sy - r, r * 2, r * 2);
  ctx.translate(sx, sy);
  ctx.rotate(planet.rotPhase + state.time * 0.01);
  const f = planet.features;
  for (const c of f.continents) { ctx.fillStyle = 'rgba(255,255,255,0.13)'; ctx.beginPath(); ctx.arc(c.x, c.y, c.r, 0, TAU); ctx.fill(); }
  for (const b of f.bands) { ctx.fillStyle = `rgba(${b.shade > 0 ? '255,255,255' : '0,0,0'},${Math.abs(b.shade)})`; ctx.fillRect(-r, b.y - b.h / 2, r * 2, b.h); }
  for (const s of f.spots) {
    if (planet.type === 'gasgiant') { ctx.fillStyle = 'rgba(255,150,120,0.5)'; ctx.beginPath(); ctx.ellipse(s.x, s.y, s.r, s.r * 0.62, 0, 0, TAU); ctx.fill(); }
    else { ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.beginPath(); ctx.moveTo(s.x, s.y - s.r); ctx.lineTo(s.x + s.r * 0.7, s.y + s.r); ctx.lineTo(s.x - s.r * 0.7, s.y + s.r); ctx.closePath(); ctx.fill(); }
  }
  ctx.strokeStyle = 'rgba(255,120,60,0.75)';
  ctx.lineWidth = 1.6;
  for (const crack of f.cracks) {
    ctx.beginPath();
    crack.forEach((pt, i) => (i === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
    ctx.stroke();
  }
  for (const c of f.craters) {
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.beginPath(); ctx.arc(c.x, c.y, c.r, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(c.x, c.y, c.r, Math.PI * 1.05, Math.PI * 1.75); ctx.stroke();
  }
  ctx.restore();
  // Night side.
  const night = ctx.createRadialGradient(sx - Math.cos(light) * r * 0.7, sy - Math.sin(light) * r * 0.7, r * 0.2, sx, sy, r * 1.25);
  night.addColorStop(0, 'rgba(2,6,14,0.52)');
  night.addColorStop(0.55, 'rgba(2,6,14,0.18)');
  night.addColorStop(1, 'rgba(2,6,14,0)');
  ctx.fillStyle = night;
  ctx.beginPath(); ctx.arc(sx, sy, r, 0, TAU); ctx.fill();
  ctx.strokeStyle = `${type.glow}88`;
  ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.arc(sx, sy, r, 0, TAU); ctx.stroke();
}

function drawStation(ctx, state) {
  const p = toScreen(state, state.station.x, state.station.y);
  if (p.x < -140 || p.x > VIEW.width + 140 || p.y < -140 || p.y > VIEW.height + 140) return;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(state.time * 0.12);
  ctx.strokeStyle = '#9fd8ef';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(0, 0, 30, 0, TAU); ctx.stroke();
  for (let i = 0; i < 4; i += 1) {
    ctx.rotate(Math.PI / 2);
    ctx.fillStyle = '#6fb7d9';
    ctx.fillRect(28, -3.5, 20, 7);
  }
  ctx.restore();
  ctx.fillStyle = '#dff4ff';
  ctx.beginPath(); ctx.arc(p.x, p.y, 7, 0, TAU); ctx.fill();
  if (Math.sin(state.time * 3) > 0) { ctx.fillStyle = '#ff7a6b'; ctx.beginPath(); ctx.arc(p.x, p.y - 34, 2.6, 0, TAU); ctx.fill(); }
  text(ctx, 'REACH STATION', p.x, p.y + 62, 11, UI.dim, 'center', 700);
}

export function drawShip(ctx, state, sx, sy) {
  const ship = state.ship;
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(ship.angle);
  if (ship.thrusting) {
    const flicker = 15 + Math.sin(state.time * 43) * 4 + Math.sin(state.time * 71) * 3;
    const flame = ctx.createLinearGradient(-11, 0, -11 - flicker, 0);
    flame.addColorStop(0, 'rgba(255,240,200,0.95)');
    flame.addColorStop(0.35, 'rgba(255,160,60,0.8)');
    flame.addColorStop(1, 'rgba(255,90,40,0)');
    ctx.fillStyle = flame;
    ctx.beginPath();
    ctx.moveTo(-10, -4.6); ctx.lineTo(-11 - flicker, 0); ctx.lineTo(-10, 4.6); ctx.closePath(); ctx.fill();
  }
  // A dart silhouette: nose, swept fins, bright canopy — recognisable at a glance.
  ctx.beginPath();
  ctx.moveTo(17, 0); ctx.lineTo(2, -5); ctx.lineTo(-8, -12); ctx.lineTo(-6, -4);
  ctx.lineTo(-10, 0); ctx.lineTo(-6, 4); ctx.lineTo(-8, 12); ctx.lineTo(2, 5);
  ctx.closePath();
  const hullGrad = ctx.createLinearGradient(0, -10, 0, 10);
  hullGrad.addColorStop(0, '#e8f4fb');
  hullGrad.addColorStop(0.5, '#9fc6dd');
  hullGrad.addColorStop(1, '#5d87a3');
  ctx.fillStyle = hullGrad;
  ctx.fill();
  ctx.strokeStyle = 'rgba(10,30,48,0.65)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = '#ffd98a';
  ctx.beginPath(); ctx.ellipse(6, 0, 4.6, 2.6, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#ff8a3c';
  ctx.fillRect(-9.5, -1.6, 3, 3.2);
  ctx.restore();
}

// ---------- HUD ----------

export function drawResources(ctx, state) {
  panel(ctx, 16, 16, 258, 128);
  text(ctx, 'SV KESTREL — SURVEY', 30, 38, 11, UI.accent, 'left', 800);
  const fuelColour = state.fuel < 25 ? (Math.sin(state.time * 6) > 0 ? UI.bad : UI.warn) : UI.accent;
  bar(ctx, 30, 58, 230, state.fuel / 100, fuelColour, 'FUEL', `${Math.round(state.fuel)} / 100`);
  bar(ctx, 30, 84, 230, state.hull / 100, state.hull < 35 ? UI.bad : UI.good, 'HULL', `${Math.round(state.hull)}%`);
  text(ctx, `SAMPLES  ${state.samplesCarried} aboard · ${state.samplesBanked} banked`, 30, 116, 12, UI.ink, 'left', 700);
  text(ctx, `SCORE ${state.score}`, 30, 134, 12, UI.gold, 'left', 800);
  const mm = Math.floor(Math.max(0, state.timeLeft) / 60);
  const ss = String(Math.floor(Math.max(0, state.timeLeft) % 60)).padStart(2, '0');
  text(ctx, `WINDOW ${mm}:${ss}`, 260, 134, 12, state.timeLeft < 60 ? UI.bad : UI.dim, 'right', 800);
}

export function drawLog(ctx, state, x = VIEW.width - 396, y = 16, maxEntries = 6) {
  const entries = state.log.slice(-maxEntries);
  const wrapped = [];
  for (const entry of entries) {
    const lines = wrap(ctx, entry.text, 318);
    lines.forEach((line, i) => wrapped.push({ stamp: i === 0 ? entry.stamp : '', line }));
  }
  const shown = wrapped.slice(-9);
  const h = 40 + shown.length * 16.5;
  panel(ctx, x, y, 380, h);
  text(ctx, 'EXPEDITION LOG', x + 14, y + 24, 11, UI.accent, 'left', 800);
  shown.forEach((row, i) => {
    const ly = y + 46 + i * 16.5;
    if (row.stamp) text(ctx, row.stamp, x + 14, ly, 11, UI.dim, 'left', 700);
    text(ctx, row.line, x + 52, ly, 12.5, UI.ink, 'left', 500);
  });
  return h;
}

function drawNotice(ctx, state) {
  if (!state.notice || state.time > state.notice.until) return;
  const remain = state.notice.until - state.time;
  const alpha = Math.min(1, remain / 0.6);
  ctx.save();
  ctx.globalAlpha = alpha;
  const w = ctx.measureText(state.notice.text).width;
  text(ctx, state.notice.text, VIEW.width / 2, 168, 25, UI.gold, 'center', 800);
  void w;
  ctx.restore();
}

function drawHint(ctx, hint) {
  ctx.font = '600 13.5px "Avenir Next", "Segoe UI", system-ui, sans-serif';
  const w = ctx.measureText(hint).width + 36;
  panel(ctx, (VIEW.width - w) / 2, VIEW.height - 46, w, 32);
  text(ctx, hint, VIEW.width / 2, VIEW.height - 25, 13.5, UI.ink, 'center', 600);
}

function drawNav(ctx, state) {
  const target = state.target === -1 ? { x: state.station.x, y: state.station.y, name: 'Reach Station' } : state.planets[state.target];
  if (!target) return;
  const p = toScreen(state, target.x, target.y);
  const dist = Math.round(Math.hypot(target.x - state.ship.x, target.y - state.ship.y));
  const onScreen = p.x > 30 && p.x < VIEW.width - 30 && p.y > 30 && p.y < VIEW.height - 30;
  if (onScreen) {
    const r = (target.radius ?? 34) + 14;
    ctx.strokeStyle = UI.gold;
    ctx.lineWidth = 1.6;
    for (const [cx, cy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const x = p.x + cx * r;
      const y = p.y + cy * r;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y - cy * 12);
      ctx.moveTo(x, y);
      ctx.lineTo(x - cx * 12, y);
      ctx.stroke();
    }
    text(ctx, `${target.name} · ${dist}`, p.x, p.y - r - 10, 12, UI.gold, 'center', 700);
  } else {
    const angle = Math.atan2(p.y - VIEW.height / 2, p.x - VIEW.width / 2);
    const ex = VIEW.width / 2 + Math.cos(angle) * (VIEW.width / 2 - 44);
    const ey = VIEW.height / 2 + Math.sin(angle) * (VIEW.height / 2 - 44);
    ctx.save();
    ctx.translate(ex, ey);
    ctx.rotate(angle);
    ctx.fillStyle = UI.gold;
    ctx.beginPath(); ctx.moveTo(11, 0); ctx.lineTo(-7, -6); ctx.lineTo(-7, 6); ctx.closePath(); ctx.fill();
    ctx.restore();
    text(ctx, `${target.name} · ${dist}`, ex, ey + 24, 11.5, UI.gold, 'center', 700);
  }
}

// ---------- space view ----------

/** The world itself — backdrop, sun, planets, station, ship — with no chrome. */
export function drawWorld(ctx, state) {
  drawBackdrop(ctx, state);
  drawSun(ctx, state);
  for (const planet of state.planets) {
    const p = toScreen(state, planet.x, planet.y);
    const r = planet.radius;
    if (p.x < -r * 2 || p.x > VIEW.width + r * 2 || p.y < -r * 2 || p.y > VIEW.height + r * 2) continue;
    drawPlanetBody(ctx, planet, p.x, p.y, state);
    text(ctx, planet.name, p.x, p.y + r + 20, 12, planet.scanned ? UI.ink : UI.dim, 'center', 700);
    if (planet.scanned && planet.canLand) {
      const left = planet.sites.filter((s) => !s.collected).length;
      text(ctx, planet.surveyed ? 'SURVEYED ✓' : `${left} sites`, p.x, p.y + r + 36, 10.5, planet.surveyed ? UI.good : UI.accent, 'center', 700);
    }
    if (planet.scanned && !planet.canLand) text(ctx, 'scoop zone', p.x, p.y + r + 36, 10.5, UI.accent, 'center', 700);
    // Survey site pips ring a scanned world.
    if (planet.scanned && planet.canLand) {
      planet.sites.forEach((site, i) => {
        const a = (i / planet.sites.length) * TAU + planet.rotPhase;
        const px = p.x + Math.cos(a) * r * 0.82;
        const py = p.y + Math.sin(a) * r * 0.82;
        ctx.fillStyle = site.collected ? 'rgba(140,160,170,0.5)' : '#ffd98a';
        ctx.beginPath(); ctx.arc(px, py, 3.2, 0, TAU); ctx.fill();
      });
    }
    // Scan range and progress.
    if (state.scan && state.scan.planet === planet) {
      ctx.strokeStyle = 'rgba(127,216,255,0.35)';
      ctx.setLineDash([6, 7]);
      ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(p.x, p.y, planet.radius * 2.7, 0, TAU); ctx.stroke();
      ctx.setLineDash([]);
      ctx.strokeStyle = UI.accent;
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(p.x, p.y, r + 12, -Math.PI / 2, -Math.PI / 2 + state.scan.progress * TAU); ctx.stroke();
      const pulse = (state.time * 0.7) % 1;
      ctx.strokeStyle = `rgba(127,216,255,${0.5 * (1 - pulse)})`;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(p.x, p.y, r + 12 + pulse * (planet.radius * 1.6), 0, TAU); ctx.stroke();
    }
  }
  drawStation(ctx, state);
  for (const particle of state.particles) {
    const p = toScreen(state, particle.x, particle.y);
    const life = 1 - particle.life / particle.maxLife;
    ctx.globalAlpha = life * 0.85;
    ctx.fillStyle = particle.colour;
    ctx.beginPath(); ctx.arc(p.x, p.y, particle.size * life + 0.4, 0, TAU); ctx.fill();
  }
  ctx.globalAlpha = 1;
  const sp = toScreen(state, state.ship.x, state.ship.y);
  // A faint velocity vector: the drift, drawn.
  ctx.strokeStyle = 'rgba(220,238,251,0.30)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(sp.x, sp.y);
  ctx.lineTo(sp.x + state.ship.vx * 0.35, sp.y + state.ship.vy * 0.35);
  ctx.stroke();
  drawShip(ctx, state, sp.x, sp.y);
  if (state.scooping) text(ctx, 'SCOOPING H₂ — FUEL RISING', sp.x, sp.y - 30, 12, '#e3ccff', 'center', 800);
  if (state.docked) text(ctx, 'DOCKED', sp.x, sp.y - 30, 12, UI.good, 'center', 800);
}

/** The world plus its chrome: navigation, resources, the log, notices, hints. */
export function drawSpace(ctx, state, hint) {
  drawWorld(ctx, state);
  drawNav(ctx, state);
  drawResources(ctx, state);
  drawLog(ctx, state);
  drawNotice(ctx, state);
  if (hint) drawHint(ctx, hint);
}

// ---------- surface view ----------

function surfaceDecos(surface) {
  if (surface.decos) return surface.decos;
  const rng = new Rng(surface.planet.surfaceSeed + 5);
  const speckles = [];
  for (let i = 0; i < 260; i += 1) speckles.push({ x: rng.range(0, SURFACE_WIDTH), o: rng.range(-26, 44), r: rng.range(0.8, 2.6), a: rng.range(0.05, 0.22) });
  const stars = [];
  for (let i = 0; i < 120; i += 1) stars.push({ x: rng.range(0, 1600), y: rng.range(0, 420), r: rng.range(0.5, 1.6) });
  const spires = [];
  for (let i = 0; i < 9; i += 1) spires.push({ x: rng.range(80, SURFACE_WIDTH - 80), h: rng.range(26, 74), w: rng.range(10, 22) });
  const lava = [];
  for (let i = 0; i < 3; i += 1) lava.push({ x: rng.range(300, SURFACE_WIDTH - 300), w: rng.range(50, 110) });
  surface.decos = { speckles, stars, spires, lava };
  return surface.decos;
}

function drawSiteMarker(ctx, site, x, y, state, accent) {
  const collected = site.collected;
  ctx.save();
  ctx.translate(x, y);
  const pulse = collected ? 0 : 0.6 + 0.4 * Math.sin(state.time * 3 + site.id * 2);
  if (!collected) {
    ctx.strokeStyle = `rgba(255,217,138,${0.25 * pulse})`;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -120); ctx.stroke();
  }
  if (site.kind === 'sample') {
    ctx.fillStyle = collected ? 'rgba(150,160,170,0.4)' : accent;
    for (const [dx, h] of [[-7, 20], [0, 30], [7, 15]]) {
      ctx.beginPath(); ctx.moveTo(dx - 5, 0); ctx.lineTo(dx, -h); ctx.lineTo(dx + 5, 0); ctx.closePath(); ctx.fill();
    }
  } else if (site.kind === 'artifact') {
    ctx.fillStyle = collected ? 'rgba(150,160,170,0.4)' : '#2c3550';
    ctx.fillRect(-7, -44, 14, 44);
    ctx.strokeStyle = collected ? 'rgba(150,160,170,0.4)' : '#ffd98a';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(-7, -44, 14, 44);
    if (!collected) { ctx.fillStyle = `rgba(255,217,138,${pulse})`; ctx.beginPath(); ctx.arc(0, -24, 3.4, 0, TAU); ctx.fill(); }
  } else {
    ctx.fillStyle = collected ? 'rgba(150,160,170,0.4)' : '#ffb35c';
    ctx.beginPath(); ctx.moveTo(-6, 0); ctx.lineTo(0, -26); ctx.lineTo(6, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,240,200,0.85)';
    ctx.beginPath(); ctx.moveTo(-2.5, 0); ctx.lineTo(0, -15); ctx.lineTo(2.5, 0); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

export function drawSurfaceView(ctx, state, hint) {
  const surface = state.surface;
  const planet = surface.planet;
  const type = PLANET_TYPES[planet.type];
  const horizon = 566;
  const camX = Math.max(0, Math.min(SURFACE_WIDTH - VIEW.width, surface.rover.x - VIEW.width / 2));
  const groundY = (x) => horizon + terrainY(surface, x);
  const sky = ctx.createLinearGradient(0, 0, 0, horizon);
  sky.addColorStop(0, type.sky[0]);
  sky.addColorStop(1, type.sky[1]);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const decos = surfaceDecos(surface);
  ctx.fillStyle = 'rgba(230,242,255,0.8)';
  for (const star of decos.stars) {
    const x = (star.x - camX * 0.15) % VIEW.width;
    ctx.globalAlpha = 0.35 + 0.3 * Math.sin(state.time + star.x);
    ctx.beginPath(); ctx.arc(x < 0 ? x + VIEW.width : x, star.y, star.r, 0, TAU); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // A companion world hangs in the sky, drifting slowly against the drive.
  const moonX = (((500 - camX * 0.05) % 1240) + 1240) % 1240 + 20;
  const moonGlow = ctx.createRadialGradient(moonX, 118, 10, moonX, 118, 120);
  moonGlow.addColorStop(0, 'rgba(220,235,250,0.20)');
  moonGlow.addColorStop(1, 'rgba(220,235,250,0)');
  ctx.fillStyle = moonGlow;
  ctx.fillRect(moonX - 120, 0, 240, 240);
  ctx.fillStyle = 'rgba(220,235,250,0.9)';
  ctx.beginPath(); ctx.arc(moonX, 118, 34, 0, TAU); ctx.fill();
  ctx.fillStyle = 'rgba(150,170,195,0.55)';
  ctx.beginPath(); ctx.arc(moonX - 13, 106, 9, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.arc(moonX + 12, 130, 6, 0, TAU); ctx.fill();
  // A low sun-glow on the horizon, behind the ridge.
  const horizonGlow = ctx.createRadialGradient(190, horizon + 20, 10, 190, horizon + 20, 340);
  horizonGlow.addColorStop(0, `${type.accent}30`);
  horizonGlow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = horizonGlow;
  ctx.fillRect(0, horizon - 320, 720, 380);
  // Far ridge.
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.beginPath();
  ctx.moveTo(0, horizon + 30);
  for (let sx = 0; sx <= VIEW.width; sx += 40) {
    const wx = (sx + camX * 0.45) % SURFACE_WIDTH;
    ctx.lineTo(sx, horizon + 26 + terrainY(surface, wx) * 0.45);
  }
  ctx.lineTo(VIEW.width, VIEW.height); ctx.lineTo(0, VIEW.height); ctx.closePath(); ctx.fill();
  // Ground.
  const ground = ctx.createLinearGradient(0, horizon - 60, 0, VIEW.height);
  ground.addColorStop(0, type.ground[0]);
  ground.addColorStop(1, type.ground[1]);
  ctx.fillStyle = ground;
  ctx.beginPath();
  ctx.moveTo(0, VIEW.height);
  for (let sx = 0; sx <= VIEW.width; sx += 10) ctx.lineTo(sx, groundY(sx + camX));
  ctx.lineTo(VIEW.width, VIEW.height);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = `${type.accent}55`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let sx = 0; sx <= VIEW.width; sx += 10) { const y = groundY(sx + camX); sx === 0 ? ctx.moveTo(sx, y) : ctx.lineTo(sx, y); }
  ctx.stroke();
  for (const dot of decos.speckles) {
    const sx = dot.x - camX;
    if (sx < -10 || sx > VIEW.width + 10) continue;
    ctx.fillStyle = `rgba(255,255,255,${dot.a})`;
    ctx.beginPath(); ctx.arc(sx, groundY(dot.x) + 8 + dot.o, dot.r, 0, TAU); ctx.fill();
  }
  // Rock spires and, on ember worlds, pools of lava: the surface as a place.
  for (const spire of decos.spires) {
    const sx = spire.x - camX;
    if (sx < -40 || sx > VIEW.width + 40) continue;
    const base = groundY(spire.x) + 4;
    ctx.fillStyle = 'rgba(8,6,10,0.55)';
    ctx.beginPath();
    ctx.moveTo(sx - spire.w / 2, base);
    ctx.lineTo(sx - spire.w * 0.16, base - spire.h);
    ctx.lineTo(sx + spire.w * 0.22, base - spire.h * 0.82);
    ctx.lineTo(sx + spire.w / 2, base);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = `${type.accent}40`;
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(sx - spire.w * 0.16, base - spire.h); ctx.lineTo(sx - spire.w / 2 + 2, base); ctx.stroke();
  }
  if (planet.type === 'ember') {
    for (const pool of decos.lava) {
      const sx = pool.x - camX;
      if (sx < -140 || sx > VIEW.width + 140) continue;
      const gy = groundY(pool.x) + 6;
      const glow = ctx.createRadialGradient(sx, gy, 2, sx, gy, pool.w);
      glow.addColorStop(0, 'rgba(255,150,60,0.55)');
      glow.addColorStop(0.5, 'rgba(230,80,30,0.25)');
      glow.addColorStop(1, 'rgba(230,80,30,0)');
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.ellipse(sx, gy, pool.w, pool.w * 0.22, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(255,190,90,0.85)';
      ctx.beginPath(); ctx.ellipse(sx, gy, pool.w * 0.42, pool.w * 0.09, 0, 0, TAU); ctx.fill();
    }
  }
  // Sites.
  for (const site of surface.sites) {
    const sx = site.x - camX;
    if (sx < -60 || sx > VIEW.width + 60) continue;
    drawSiteMarker(ctx, site, sx, groundY(site.x), state, type.accent);
    if (!site.collected && Math.abs(site.x - surface.rover.x) < 130) {
      const label = site.kind === 'sample' ? 'SAMPLE SITE' : site.kind === 'artifact' ? 'ANOMALY' : 'FUEL CRYSTAL';
      text(ctx, label, sx, groundY(site.x) - 58, 11, UI.gold, 'center', 800);
    }
  }
  // The lander, where the rover started.
  const lx = surface.landerX - camX;
  if (lx > -80 && lx < VIEW.width + 80) {
    const ly = groundY(surface.landerX);
    ctx.strokeStyle = '#9fc6dd';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(lx - 12, ly - 22); ctx.lineTo(lx - 20, ly);
    ctx.moveTo(lx + 12, ly - 22); ctx.lineTo(lx + 20, ly);
    ctx.stroke();
    ctx.fillStyle = '#c8dde9';
    ctx.beginPath(); ctx.roundRect(lx - 15, ly - 44, 30, 24, 4); ctx.fill();
    ctx.fillStyle = '#ffd98a';
    ctx.fillRect(lx - 8, ly - 38, 16, 8);
    if (Math.sin(state.time * 3) > 0) { ctx.fillStyle = '#ff7a6b'; ctx.beginPath(); ctx.arc(lx, ly - 50, 2.6, 0, TAU); ctx.fill(); }
  }
  // The rover.
  const rover = surface.rover;
  const rx = rover.x - camX;
  const ry = groundY(rover.x);
  ctx.save();
  ctx.translate(rx, ry - 12);
  ctx.scale(1.3, 1.3);
  ctx.rotate(rover.tilt);
  ctx.fillStyle = '#22303e';
  for (const wx of [-13, 0, 13]) {
    ctx.beginPath(); ctx.arc(wx, 6, 6.4, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#8fb4cc';
    ctx.lineWidth = 1.4;
    const a = rover.x * 0.08 + wx;
    ctx.beginPath(); ctx.moveTo(wx, 6); ctx.lineTo(wx + Math.cos(a) * 5, 6 + Math.sin(a) * 5); ctx.stroke();
  }
  const bodyGrad = ctx.createLinearGradient(0, -16, 0, 4);
  bodyGrad.addColorStop(0, '#f0e6cf');
  bodyGrad.addColorStop(1, '#b09a72');
  ctx.fillStyle = bodyGrad;
  ctx.beginPath(); ctx.roundRect(-19, -15, 38, 16, 4); ctx.fill();
  ctx.fillStyle = '#7fd8ff';
  ctx.fillRect(-16, -12, 12, 6);
  ctx.strokeStyle = '#e8ddc2';
  ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(8, -15); ctx.lineTo(14, -30); ctx.stroke();
  ctx.fillStyle = '#33414f';
  ctx.fillRect(11, -36, 9, 8);
  ctx.fillStyle = '#ffd98a';
  ctx.fillRect(13.4, -33.4, 4, 3);
  ctx.restore();
  // Collection progress.
  if (surface.collect) {
    const site = surface.collect.site;
    const sx = site.x - camX;
    const sy = groundY(site.x) - 84;
    ctx.strokeStyle = UI.gold;
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(sx, sy, 13, -Math.PI / 2, -Math.PI / 2 + surface.collect.progress * TAU); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.25)';
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.arc(sx, sy, 13, 0, TAU); ctx.stroke();
  }
  // Header + shared HUD.
  panel(ctx, VIEW.width / 2 - 210, 16, 420, 44);
  const left = planet.sites.filter((s) => !s.collected).length;
  text(ctx, `${planet.name} — ${planet.typeLabel} · ${left} sites remaining`, VIEW.width / 2, 44, 14.5, UI.ink, 'center', 700);
  drawResources(ctx, state);
  drawLog(ctx, state);
  drawNotice(ctx, state);
  if (hint) drawHint(ctx, hint);
}

// ---------- star chart ----------

export function drawMap(ctx, state) {
  drawBackdrop(ctx, state);
  ctx.fillStyle = 'rgba(3,7,13,0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  panel(ctx, 36, 30, VIEW.width - 72, VIEW.height - 60);
  text(ctx, `STAR CHART — THE ${state.starName.toUpperCase()} SYSTEM`, 64, 68, 17, UI.ink, 'left', 800);
  text(ctx, 'Dashed ring: the distance your remaining fuel can fly. Click a world to set course.', 64, 90, 12.5, UI.dim, 'left', 500);
  ctx.save();
  ctx.beginPath(); ctx.rect(38, 32, VIEW.width - 76, VIEW.height - 64); ctx.clip();
  const cx = 430; const cy = 420; const scale = 0.058;
  // Fuel range ring around the ship.
  const range = (state.fuel / 2.1) * 200 * scale;
  ctx.strokeStyle = 'rgba(127,216,255,0.4)';
  ctx.setLineDash([5, 6]);
  ctx.beginPath(); ctx.arc(cx + state.ship.x * scale, cy + state.ship.y * scale, range, 0, TAU); ctx.stroke();
  ctx.setLineDash([]);
  for (const planet of state.planets) {
    ctx.strokeStyle = 'rgba(160,200,230,0.14)';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(cx, cy, planet.orbitR * scale, 0, TAU); ctx.stroke();
  }
  const sunGrad = ctx.createRadialGradient(cx, cy, 0, cx, cy, 30);
  sunGrad.addColorStop(0, '#fff6d8');
  sunGrad.addColorStop(1, 'rgba(255,190,90,0)');
  ctx.fillStyle = sunGrad;
  ctx.fillRect(cx - 30, cy - 30, 60, 60);
  for (const planet of state.planets) {
    const x = cx + planet.x * scale;
    const y = cy + planet.y * scale;
    const type = PLANET_TYPES[planet.type];
    ctx.fillStyle = type.mid;
    ctx.beginPath(); ctx.arc(x, y, Math.max(4.5, planet.radius * scale * 1.5), 0, TAU); ctx.fill();
    if (state.target === planet.index) {
      ctx.strokeStyle = UI.gold;
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(x, y, Math.max(4.5, planet.radius * scale * 1.5) + 6, 0, TAU); ctx.stroke();
    }
    text(ctx, planet.name, x, y - Math.max(4.5, planet.radius * scale * 1.5) - 8, 10.5, UI.dim, 'center', 600);
  }
  // Station and ship.
  ctx.fillStyle = '#9fd8ef';
  ctx.fillRect(cx + state.station.x * scale - 4, cy + state.station.y * scale - 4, 8, 8);
  const sxp = cx + state.ship.x * scale;
  const syp = cy + state.ship.y * scale;
  ctx.save();
  ctx.translate(sxp, syp);
  ctx.rotate(state.ship.angle);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.moveTo(8, 0); ctx.lineTo(-6, -4.6); ctx.lineTo(-6, 4.6); ctx.closePath(); ctx.fill();
  ctx.restore();
  // The survey ledger: every world, its state, its distance.
  const lx = 800; let ly = 128;
  text(ctx, 'SURVEY LEDGER', lx, ly - 14, 12, UI.accent, 'left', 800);
  for (const planet of state.planets) {
    const dist = Math.round(Math.hypot(planet.x - state.ship.x, planet.y - state.ship.y));
    const status = planet.surveyed ? 'SURVEYED ✓' : planet.scanned ? `${planet.sites.filter((s) => !s.collected).length} sites open` : 'unscanned';
    const colour = planet.surveyed ? UI.good : planet.scanned ? UI.accent : UI.dim;
    if (state.target === planet.index) { ctx.fillStyle = 'rgba(255,217,138,0.10)'; ctx.fillRect(lx - 10, ly - 15, 420, 30); }
    ctx.fillStyle = PLANET_TYPES[planet.type].mid;
    ctx.beginPath(); ctx.arc(lx + 6, ly - 4, 5.5, 0, TAU); ctx.fill();
    text(ctx, planet.name, lx + 20, ly, 13, UI.ink, 'left', 700);
    text(ctx, status, lx + 190, ly, 12, colour, 'left', 600);
    text(ctx, `${dist} u`, lx + 330, ly, 12, UI.dim, 'left', 600);
    ly += 34;
  }
  ly += 12;
  text(ctx, 'Reach Station — dock to refuel and bank samples', lx, ly, 12.5, UI.dim, 'left', 500);
  text(ctx, `Fuel ${Math.round(state.fuel)} · Samples aboard ${state.samplesCarried} · Score ${state.score}`, lx, ly + 22, 12.5, UI.ink, 'left', 700);
  ctx.restore();
  drawHint(ctx, 'Click a world to set course · M or ESC closes the chart');
}

// ---------- title and results ----------

export function drawTitle(ctx, state) {
  drawWorld(ctx, state);
  ctx.fillStyle = 'rgba(3,6,12,0.38)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  text(ctx, 'P A L E   R E A C H', VIEW.width / 2, 218, 64, '#eaf6ff', 'center', 800);
  text(ctx, `a survey of the ${state.starName} system · eight worlds, one ship, six minutes of sky`, VIEW.width / 2, 256, 16, UI.accent, 'center', 500);
  panel(ctx, VIEW.width / 2 - 265, 300, 530, 208);
  const lines = [
    'Pilot the survey ship Kestrel. Scan each world from orbit,',
    'land the rover, and gather what the scan marked — samples,',
    'artifacts, fuel crystals. Bank samples at Reach Station',
    'before the orbital window closes.',
    '',
    'W / ↑ thrust · A D turn · S brake · hold E to scan & collect',
    'L land / launch · M star chart · ENTER begin',
  ];
  lines.forEach((line, i) => text(ctx, line, VIEW.width / 2, 336 + i * 23, 14, i >= 5 ? UI.dim : UI.ink, 'center', i >= 5 ? 600 : 500));
  if (Math.sin(state.time * 2.4) > -0.2) text(ctx, '— PRESS ENTER OR CLICK TO LAUNCH —', VIEW.width / 2, 566, 16, UI.gold, 'center', 800);
  text(ctx, 'An original game of thrust, drift and discovery. Every world is dealt fresh from a seed.', VIEW.width / 2, 742, 12, UI.dim, 'center', 500);
}

function gradeFor(score) {
  if (score >= 2200) return 'MASTER SURVEYOR';
  if (score >= 1500) return 'SURVEYOR, FIRST CLASS';
  if (score >= 900) return 'SURVEYOR';
  if (score >= 450) return 'JUNIOR SURVEYOR';
  return 'CADET';
}

export function drawEnd(ctx, state) {
  drawBackdrop(ctx, state);
  panel(ctx, VIEW.width / 2 - 330, 92, 660, 560);
  text(ctx, state.endTitle, VIEW.width / 2, 152, 30, UI.ink, 'center', 800);
  text(ctx, gradeFor(state.score), VIEW.width / 2, 184, 14, UI.gold, 'center', 800);
  text(ctx, `${state.score}`, VIEW.width / 2, 246, 52, UI.accent, 'center', 800);
  text(ctx, 'FINAL SCORE', VIEW.width / 2, 268, 11, UI.dim, 'center', 700);
  const rows = [
    [`Worlds scanned`, `${state.tally.scans} / ${state.planets.length}`],
    [`Samples banked`, `${state.samplesBanked}`],
    [`Artifacts recovered`, `${state.tally.artifacts}`],
    [`Worlds fully surveyed`, `${state.tally.surveyBonuses}`],
    [`Time bonus`, `${state.tally.timeBonus}`],
  ];
  rows.forEach(([label, value], i) => {
    const y = 306 + i * 26;
    text(ctx, label, VIEW.width / 2 - 250, y, 14, UI.dim, 'left', 600);
    text(ctx, value, VIEW.width / 2 + 250, y, 14, UI.ink, 'right', 700);
  });
  text(ctx, 'THE LOG, IN FULL', VIEW.width / 2, 462, 11, UI.accent, 'center', 800);
  const tail = state.log.slice(-6);
  tail.forEach((entry, i) => {
    const lines = wrap(ctx, `${entry.stamp}  ${entry.text}`, 560, 12);
    lines.slice(0, 1).forEach((line) => text(ctx, line, VIEW.width / 2, 486 + i * 20, 12, UI.ink, 'center', 500));
  });
  if (Math.sin(state.time * 2.4) > -0.2) text(ctx, 'ENTER — FLY A NEW EXPEDITION', VIEW.width / 2, 624, 14, UI.gold, 'center', 800);
}

/** The frame dispatcher main calls every tick. */
export function drawGame(ctx, state, hint) {
  if (state.mode === 'title') { drawTitle(ctx, state); return; }
  if (state.mode === 'end') { drawEnd(ctx, state); return; }
  if (state.mode === 'map') { drawMap(ctx, state); return; }
  if (state.mode === 'surface') { drawSurfaceView(ctx, state, hint); return; }
  drawSpace(ctx, state, hint);
}
