// The Forger's Vault — procedural paintings.
// Every gallery is painted from a seeded element list. The suspect copy is
// the same list with N planted forgeries (recolour, vanish, shift, resize,
// flip, restyle). Because both panels render from one element list, they
// match pixel-for-pixel except exactly at the planted forgeries.

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const W = 800, H = 600;
const pick = (rng, arr) => arr[Math.floor(rng() * arr.length)];
const range = (rng, lo, hi) => lo + rng() * (hi - lo);

// ---------- element builders (one per theme family) ----------

function skyBand(rng, top, mid, horizon) {
  return [{ kind: 'sky', top, mid, horizon }];
}
function clouds(rng, n, yMax, col) {
  const out = [];
  for (let i = 0; i < n; i++) out.push({ kind: 'cloud', x: range(rng, 30, 770), y: range(rng, 24, yMax), s: range(rng, 0.6, 1.5), col });
  return out;
}
function stars(rng, n) {
  const out = [];
  for (let i = 0; i < n; i++) out.push({ kind: 'star', x: range(rng, 8, 792), y: range(rng, 8, 260), s: range(rng, 1, 2.6) });
  return out;
}
function ridge(rng, yBase, amp, col, snow) {
  const pts = [];
  for (let x = 0; x <= W; x += 80) pts.push([x, yBase + Math.sin(x * 0.011 + rng() * 2) * amp + range(rng, -amp * 0.3, amp * 0.3)]);
  return [{ kind: 'ridge', pts, col, snow: !!snow }];
}
function trees(rng, n, yLo, yHi, cols) {
  const out = [];
  for (let i = 0; i < n; i++) out.push({ kind: 'tree', x: range(rng, 24, 776), y: range(rng, yLo, yHi), s: range(rng, 0.7, 1.6), col: pick(rng, cols), pine: rng() < 0.45 });
  return out;
}
function houses(rng, n, y, cols) {
  const out = [];
  let x = 30;
  for (let i = 0; i < n && x < 740; i++) {
    const w = range(rng, 58, 96), h = range(rng, 46, 78);
    out.push({ kind: 'house', x, y: y - h, w, h, col: pick(rng, cols), roof: pick(rng, ['#8c4a2f', '#6e3b52', '#3f5a6b', '#7a5c2e']), win: 2 + Math.floor(rng() * 3) });
    x += w + range(rng, 14, 40);
  }
  return out;
}
function boats(rng, n, yLo, yHi) {
  const out = [];
  for (let i = 0; i < n; i++) out.push({ kind: 'boat', x: range(rng, 60, 720), y: range(rng, yLo, yHi), s: range(rng, 0.7, 1.4), col: pick(rng, ['#c8553d', '#2a7f9e', '#e9c46a', '#7fb069', '#f4f1de']), flip: rng() < 0.5 });
  return out;
}
function birds(rng, n, yMax) {
  const out = [];
  for (let i = 0; i < n; i++) out.push({ kind: 'bird', x: range(rng, 40, 760), y: range(rng, 30, yMax), s: range(rng, 0.7, 1.3) });
  return out;
}
function flowers(rng, n, yLo, yHi) {
  const out = [];
  for (let i = 0; i < n; i++) out.push({ kind: 'flower', x: range(rng, 16, 784), y: range(rng, yLo, yHi), col: pick(rng, ['#e4572e', '#f2c96b', '#e88ca0', '#9b5de5', '#ffffff']), s: range(rng, 0.7, 1.3) });
  return out;
}
function people(rng, n, yLo, yHi) {
  const out = [];
  for (let i = 0; i < n; i++) out.push({ kind: 'person', x: range(rng, 40, 760), y: range(rng, yLo, yHi), col: pick(rng, ['#264653', '#9b2226', '#005f73', '#ee9b00', '#5f0f40']), s: range(rng, 0.8, 1.2) });
  return out;
}
function lanterns(rng, n, yLo, yHi) {
  const out = [];
  for (let i = 0; i < n; i++) out.push({ kind: 'lantern', x: range(rng, 30, 770), y: range(rng, yLo, yHi), col: pick(rng, ['#ffb703', '#fb8500', '#ff5964', '#ffe74c']), s: range(rng, 0.8, 1.3) });
  return out;
}
function fish(rng, n, yLo, yHi) {
  const out = [];
  for (let i = 0; i < n; i++) out.push({ kind: 'fish', x: range(rng, 40, 760), y: range(rng, yLo, yHi), col: pick(rng, ['#ff9f1c', '#2ec4b6', '#ff5964', '#ffe74c', '#c77dff']), s: range(rng, 0.7, 1.4), flip: rng() < 0.5 });
  return out;
}
function corals(rng, n, yLo, yHi) {
  const out = [];
  for (let i = 0; i < n; i++) out.push({ kind: 'coral', x: range(rng, 24, 776), y: range(rng, yLo, yHi), col: pick(rng, ['#ff70a6', '#ff9770', '#ffd670', '#70d6ff']), s: range(rng, 0.7, 1.5) });
  return out;
}
function books(rng, rows) {
  const out = [];
  for (let r = 0; r < rows; r++) {
    let x = 36;
    const y = 120 + r * 118;
    out.push({ kind: 'shelf', x: 24, y: y + 62, w: 752 });
    while (x < 720) {
      const w = range(rng, 18, 34);
      out.push({ kind: 'book', x, y: y + 62 - range(rng, 38, 56), w, h: range(rng, 38, 56), col: pick(rng, ['#9b2226', '#005f73', '#ee9b00', '#5f0f40', '#386641', '#6a4c93', '#bc6c25']) });
      x += w + range(rng, 2, 7);
    }
  }
  return out;
}
function rockets(rng, n) {
  const out = [];
  for (let i = 0; i < n; i++) out.push({ kind: 'rocket', x: range(rng, 60, 720), y: range(rng, 60, 420), s: range(rng, 0.7, 1.3), col: pick(rng, ['#e0e1dd', '#f2c96b', '#ff5964']) });
  return out;
}
function planets(rng, n) {
  const out = [];
  for (let i = 0; i < n; i++) out.push({ kind: 'planet', x: range(rng, 60, 720), y: range(rng, 50, 320), r: range(rng, 16, 44), col: pick(rng, ['#c77dff', '#ff9f1c', '#2ec4b6', '#ff5964']), ring: rng() < 0.4 });
  return out;
}

// ---------- gallery definitions ----------
// forger: 0..3 — each forger's signature mutation style weights differ.
export const FORGERS = [
  { name: 'Madame Vermeer-Noir', style: 'swaps pigments — watch for wrong colours', bias: ['recolor', 'recolor', 'restyle'] },
  { name: 'The Vanishing Baron', style: 'makes details quietly disappear', bias: ['vanish', 'vanish', 'shift'] },
  { name: 'Professor Tilt', style: 'nudges and rescales everything he touches', bias: ['shift', 'resize', 'shift'] },
  { name: 'The Mirror Twin', style: 'flips motifs left-to-right', bias: ['flip', 'restyle', 'flip'] },
];

export const GALLERIES = [
  { id: 'harbor', title: 'Dawn Harbor', forger: 0, theme: 'harbor', seed: 1101 },
  { id: 'garden', title: 'The Rose Garden', forger: 1, theme: 'garden', seed: 2202 },
  { id: 'market', title: 'Lantern Market', forger: 2, theme: 'market', seed: 3303 },
  { id: 'alpine', title: 'Alpine Silence', forger: 3, theme: 'alpine', seed: 4404 },
  { id: 'library', title: 'The Grand Library', forger: 0, theme: 'library', seed: 5505 },
  { id: 'desert', title: 'Oasis at Noon', forger: 1, theme: 'desert', seed: 6606 },
  { id: 'reef', title: 'Coral Reef', forger: 2, theme: 'reef', seed: 7707 },
  { id: 'farm', title: 'Harvest Farm', forger: 3, theme: 'farm', seed: 8808 },
  { id: 'snow', title: 'Snowy Village', forger: 0, theme: 'snow', seed: 9909 },
  { id: 'nightcity', title: 'Neon Night City', forger: 1, theme: 'nightcity', seed: 10101 },
  { id: 'autumn', title: 'Autumn Park', forger: 2, theme: 'autumn', seed: 11111 },
  { id: 'orbit', title: 'Orbital Station', forger: 3, theme: 'orbit', seed: 12121 },
];

export const TIERS = [
  { name: 'Apprentice tier', diffs: 8, par: 120, hints: 3 },
  { name: 'Forger tier', diffs: 11, par: 150, hints: 3 },
  { name: 'Master tier', diffs: 14, par: 180, hints: 2 },
  { name: 'Grand Forger tier', diffs: 17, par: 210, hints: 2 },
];
export const tierOf = (i) => TIERS[Math.floor(i / 3)];
export const TOTAL_FORGERIES = GALLERIES.reduce((s, _, i) => s + tierOf(i).diffs, 0);

function buildElements(g) {
  const rng = mulberry32(g.seed);
  const E = [];
  switch (g.theme) {
    case 'harbor':
      E.push(...skyBand(rng, '#ffd9a0', '#ff9e7d', 330));
      E.push({ kind: 'sun', x: 640, y: 110, r: 44, col: '#ffdf6b' });
      E.push(...clouds(rng, 6, 150, '#fff3e0'), ...birds(rng, 7, 170));
      E.push({ kind: 'sea', y: 330, col: '#2a7f9e', col2: '#1d5f78' });
      E.push({ kind: 'lighthouse', x: 96, y: 330, s: 1.2 });
      E.push(...boats(rng, 8, 360, 540), ...people(rng, 4, 520, 570));
      break;
    case 'garden':
      E.push(...skyBand(rng, '#bfe8ff', '#e8f9ff', 300));
      E.push({ kind: 'sun', x: 110, y: 86, r: 38, col: '#ffe45e' });
      E.push(...clouds(rng, 5, 130, '#ffffff'), ...birds(rng, 5, 140));
      E.push({ kind: 'ground', y: 300, col: '#7fb069', col2: '#5d8a4c' });
      E.push(...trees(rng, 7, 330, 470, ['#386641', '#6a994e', '#a7c957']));
      E.push(...flowers(rng, 26, 430, 580), ...people(rng, 3, 480, 560));
      E.push({ kind: 'fountain', x: 400, y: 470, s: 1.2 });
      break;
    case 'market':
      E.push(...skyBand(rng, '#3b2d5c', '#7b4b94', 300));
      E.push({ kind: 'moon', x: 690, y: 84, r: 34 });
      E.push(...stars(rng, 40), ...lanterns(rng, 16, 60, 220));
      E.push({ kind: 'ground', y: 420, col: '#5c4033', col2: '#47301f' });
      E.push(...houses(rng, 5, 430, ['#8c5a3c', '#a26769', '#6d6875', '#b5838d']));
      E.push(...people(rng, 8, 470, 560), ...lanterns(rng, 8, 440, 520));
      break;
    case 'alpine':
      E.push(...skyBand(rng, '#a8d8ff', '#eaf6ff', 320));
      E.push({ kind: 'sun', x: 120, y: 80, r: 34, col: '#fff3b0' });
      E.push(...clouds(rng, 5, 120, '#ffffff'));
      E.push(...ridge(rng, 300, 70, '#5b7a99', true));
      E.push({ kind: 'ground', y: 430, col: '#eef6fb', col2: '#d7e8f2' });
      E.push(...trees(rng, 14, 440, 560, ['#2d6a4f', '#40916c', '#1b4332']));
      E.push(...houses(rng, 3, 520, ['#9c6644', '#7f5539', '#b08968']));
      break;
    case 'library':
      E.push({ kind: 'wall', col: '#4a2f1d', col2: '#38220f' });
      E.push(...books(rng, 4));
      E.push({ kind: 'lamp', x: 120, y: 96, s: 1.1 }, { kind: 'lamp', x: 680, y: 96, s: 1.1 });
      E.push({ kind: 'globe', x: 400, y: 540, s: 1.2 });
      E.push(...people(rng, 3, 520, 570));
      break;
    case 'desert':
      E.push(...skyBand(rng, '#ffe8b6', '#ffd166', 320));
      E.push({ kind: 'sun', x: 400, y: 96, r: 52, col: '#ffcf3f' });
      E.push(...birds(rng, 5, 150));
      E.push(...ridge(rng, 360, 40, '#e0a458', false));
      E.push({ kind: 'ground', y: 400, col: '#f0c475', col2: '#dda14e' });
      E.push({ kind: 'pond', x: 400, y: 500, w: 240, h: 52 });
      E.push(...trees(rng, 6, 430, 520, ['#588157', '#3a5a40']), ...people(rng, 4, 500, 560));
      break;
    case 'reef':
      E.push({ kind: 'water', col: '#0b5d7a', col2: '#073d54' });
      E.push(...fish(rng, 16, 60, 380), ...corals(rng, 12, 470, 570));
      E.push({ kind: 'turtle', x: 620, y: 180, s: 1.2 });
      E.push(...corals(rng, 5, 400, 470));
      break;
    case 'farm':
      E.push(...skyBand(rng, '#cdeffd', '#f2fbff', 300));
      E.push({ kind: 'sun', x: 700, y: 84, r: 38, col: '#ffe45e' });
      E.push(...clouds(rng, 5, 120, '#ffffff'), ...birds(rng, 6, 150));
      E.push({ kind: 'ground', y: 320, col: '#e9c46a', col2: '#d4a94e' });
      E.push({ kind: 'barn', x: 130, y: 420, s: 1.3 });
      E.push(...trees(rng, 5, 360, 470, ['#606c38', '#283618']), ...people(rng, 5, 480, 560), ...flowers(rng, 14, 500, 580));
      break;
    case 'snow':
      E.push(...skyBand(rng, '#cfe8ff', '#f4faff', 320));
      E.push({ kind: 'moon', x: 110, y: 80, r: 30 });
      E.push(...stars(rng, 30));
      E.push({ kind: 'ground', y: 380, col: '#ffffff', col2: '#e3eef7' });
      E.push(...houses(rng, 5, 440, ['#a26769', '#6d6875', '#8c5a3c', '#5f6caf']));
      E.push(...trees(rng, 13, 450, 560, ['#2d6a4f', '#40916c']), ...lanterns(rng, 10, 430, 520), ...people(rng, 4, 500, 560));
      E.push({ kind: 'snowman', x: 660, y: 520, s: 1.2 });
      break;
    case 'nightcity':
      E.push(...skyBand(rng, '#0d1b2e', '#1b2f4b', 340));
      E.push({ kind: 'moon', x: 700, y: 76, r: 32 });
      E.push(...stars(rng, 55));
      E.push({ kind: 'ground', y: 480, col: '#16233a', col2: '#101a2c' });
      E.push(...houses(rng, 6, 470, ['#22304a', '#2b3a55', '#1a2639', '#31435f']));
      E.push(...lanterns(rng, 16, 380, 520), ...people(rng, 8, 500, 560), ...birds(rng, 4, 200));
      break;
    case 'autumn':
      E.push(...skyBand(rng, '#ffd9a0', '#fff1d6', 300));
      E.push({ kind: 'sun', x: 150, y: 90, r: 36, col: '#ffb703' });
      E.push(...clouds(rng, 5, 120, '#fff7e6'), ...birds(rng, 6, 150));
      E.push({ kind: 'ground', y: 330, col: '#c97b3d', col2: '#a85f2a' });
      E.push(...trees(rng, 10, 360, 500, ['#e4572e', '#f2a541', '#bc4749', '#d9a441']));
      E.push(...flowers(rng, 16, 500, 580), ...people(rng, 4, 490, 560));
      break;
    case 'orbit':
      E.push({ kind: 'space', col: '#05070f', col2: '#0d1226' });
      E.push(...stars(rng, 90), ...planets(rng, 8), ...rockets(rng, 8));
      E.push({ kind: 'station', x: 400, y: 300, s: 1.3 });
      E.push(...planets(rng, 5), ...rockets(rng, 4));
      break;
    default:
      E.push(...skyBand(rng, '#bfe8ff', '#ffffff', 320));
  }
  return E;
}

// Elements a forger can tamper with, with a hit centre and radius.
function tamperable(el) {
  const skip = ['sky', 'sea', 'ground', 'wall', 'water', 'space', 'ridge', 'shelf', 'star'];
  return !skip.includes(el.kind);
}
const KIND_RADIUS = { barn: 80, station: 78, lighthouse: 52, fountain: 42, turtle: 42, snowman: 28, globe: 32, rocket: 32, boat: 38, tree: 36, sun: 42, moon: 36, lamp: 24 };
function centreOf(el) {
  if (el.kind === 'book') return { x: el.x + el.w / 2, y: el.y + el.h / 2, r: 30 };
  if (el.kind === 'house') return { x: el.x + el.w / 2, y: el.y + el.h / 2, r: 48 };
  if (el.kind === 'planet') return { x: el.x, y: el.y, r: el.r + 16 };
  if (el.kind === 'pond') return { x: el.x, y: el.y, r: 52 };
  const base = KIND_RADIUS[el.kind] || 30;
  return { x: el.x, y: el.y, r: base * (el.s || 1) + 10 };
}

const ALT_COLORS = ['#e4572e', '#2ec4b6', '#f2c96b', '#9b5de5', '#ff5964', '#7fb069', '#4cc9f0', '#ffffff'];
// Kinds whose drawing actually reads `col`, and kinds a mirror visibly changes.
const RECOLORABLE = new Set(['sun', 'cloud', 'tree', 'house', 'boat', 'flower', 'person', 'lantern', 'fish', 'coral', 'book', 'rocket', 'planet', 'bird', 'star']);
const MIRRORABLE = new Set(['boat', 'fish', 'tree', 'planet', 'rocket', 'turtle', 'lighthouse', 'station']);
function recolor(m, el, rng) {
  let c = pick(rng, ALT_COLORS);
  if (c === el.col) c = ALT_COLORS[(ALT_COLORS.indexOf(c) + 3) % ALT_COLORS.length];
  m.col = c;
}
function resize(m, el, rng) {
  const f = rng() < 0.5 ? 0.55 : 1.55;
  m.s = (el.s || 1) * f;
  if (el.r) m.r = el.r * (f < 1 ? 0.6 : 1.55);
  if (el.w) m.w = el.w * (f < 1 ? 0.55 : 1.4);
  if (el.h) m.h = el.h * (f < 1 ? 0.6 : 1.3);
}
function mutate(el, type, rng) {
  const m = { ...el };
  // Every mutation must be visible for the element it lands on; fall back to
  // a resize/shift when the rolled type would paint identically.
  if ((type === 'recolor' || type === 'restyle') && !RECOLORABLE.has(el.kind) && el.pine === undefined && el.ring === undefined) type = 'resize';
  if (type === 'flip' && !MIRRORABLE.has(el.kind) && el.pine === undefined && el.ring === undefined) type = RECOLORABLE.has(el.kind) ? 'recolor' : 'shift';
  switch (type) {
    case 'recolor': recolor(m, el, rng); break;
    case 'vanish': m.vanished = true; break;
    case 'shift': m.x = el.x + (rng() < 0.5 ? -1 : 1) * range(rng, 26, 42); m.y = el.y + range(rng, -10, 10); break;
    case 'resize': resize(m, el, rng); break;
    case 'flip':
      m.flip = !el.flip; m.mirror = !el.mirror;
      if (el.pine !== undefined) m.pine = !el.pine;
      if (el.ring !== undefined) m.ring = !el.ring;
      break;
    case 'restyle':
      if (el.pine !== undefined) m.pine = !el.pine;
      else if (el.ring !== undefined) m.ring = !el.ring;
      else recolor(m, el, rng);
      m.s = (el.s || 1) * 1.3;
      if (el.w) m.w = el.w * 1.3;
      break;
    default: recolor(m, el, rng);
  }
  return m;
}

export function buildLevel(index) {
  const g = GALLERIES[index];
  const tier = tierOf(index);
  const elements = buildElements(g);
  const rng = mulberry32(g.seed * 7 + 13);
  const pool = elements.map((el, i) => ({ el, i })).filter(({ el }) => tamperable(el));
  // deterministic shuffle
  for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
  const forger = FORGERS[g.forger];
  const diffs = [];
  const used = [];
  const chosen = new Set();
  for (const minGap of [62, 44, 30]) {
    for (const { el, i } of pool) {
      if (diffs.length >= tier.diffs) break;
      if (chosen.has(i)) continue;
      const c = centreOf(el);
      if (used.some((u) => Math.hypot(u.x - c.x, u.y - c.y) < minGap)) continue;
      const type = rng() < 0.62 ? pick(rng, forger.bias) : pick(rng, ['recolor', 'vanish', 'shift', 'resize', 'flip', 'restyle']);
      diffs.push({ id: `d${diffs.length + 1}`, elIndex: i, type, x: c.x, y: c.y, r: Math.max(30, c.r) });
      used.push(c);
      chosen.add(i);
    }
    if (diffs.length >= tier.diffs) break;
  }
  const forged = elements.map((el) => ({ ...el }));
  for (const d of diffs) forged[d.elIndex] = mutate(elements[d.elIndex], d.type, rng);
  return { gallery: g, tier, elements, forged, diffs };
}

// ---------- painting ----------

function drawEl(ctx, el) {
  if (el.vanished) return;
  const s = el.s || 1;
  if (el.mirror && ['turtle', 'lighthouse', 'station', 'rocket', 'planet'].includes(el.kind)) {
    ctx.save();
    ctx.translate(2 * el.x, 0);
    ctx.scale(-1, 1);
    drawElInner(ctx, el, s);
    ctx.restore();
    return;
  }
  drawElInner(ctx, el, s);
}

function drawElInner(ctx, el, s) {
  switch (el.kind) {
    case 'sky': {
      const gr = ctx.createLinearGradient(0, 0, 0, el.horizon);
      gr.addColorStop(0, el.top); gr.addColorStop(1, el.mid);
      ctx.fillStyle = gr; ctx.fillRect(0, 0, W, el.horizon); break;
    }
    case 'sea': case 'ground': case 'wall': case 'water': case 'space': {
      const y = el.y || 0;
      const gr = ctx.createLinearGradient(0, y, 0, H);
      gr.addColorStop(0, el.col); gr.addColorStop(1, el.col2 || el.col);
      ctx.fillStyle = gr; ctx.fillRect(0, y, W, H - y);
      if (el.kind === 'sea' || el.kind === 'water') {
        ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 2;
        for (let i = 0; i < 9; i++) { const wy = y + 18 + i * 26; ctx.beginPath(); ctx.moveTo(10 + (i % 3) * 40, wy); ctx.lineTo(210 + (i % 3) * 40, wy); ctx.stroke(); }
      }
      break;
    }
    case 'sun': ctx.fillStyle = el.col; ctx.beginPath(); ctx.arc(el.x, el.y, el.r, 0, 7); ctx.fill(); break;
    case 'moon':
      ctx.fillStyle = '#f7ead1'; ctx.beginPath(); ctx.arc(el.x, el.y, el.r, 0, 7); ctx.fill();
      ctx.fillStyle = 'rgba(13,27,46,0.9)'; ctx.beginPath(); ctx.arc(el.x + el.r * 0.45, el.y - el.r * 0.2, el.r * 0.82, 0, 7); ctx.fill(); break;
    case 'star': ctx.fillStyle = el.col || '#fff8dc'; ctx.beginPath(); ctx.arc(el.x, el.y, Math.max(1.6, el.s), 0, 7); ctx.fill(); break;
    case 'cloud':
      ctx.fillStyle = el.col; ctx.globalAlpha = 0.92;
      for (const [dx, dy, r] of [[0, 0, 22], [20, 4, 16], [-20, 5, 15], [6, -8, 15]]) { ctx.beginPath(); ctx.arc(el.x + dx * s, el.y + dy * s, r * s, 0, 7); ctx.fill(); }
      ctx.globalAlpha = 1; break;
    case 'ridge':
      ctx.fillStyle = el.col; ctx.beginPath(); ctx.moveTo(0, H);
      for (const [x, y] of el.pts) ctx.lineTo(x, y);
      ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
      if (el.snow) { ctx.fillStyle = '#ffffff'; for (const [x, y] of el.pts) { ctx.beginPath(); ctx.moveTo(x - 16, y + 14); ctx.lineTo(x, y); ctx.lineTo(x + 16, y + 14); ctx.closePath(); ctx.fill(); } }
      break;
    case 'tree':
      ctx.fillStyle = '#6b4226'; ctx.fillRect(el.x - 3 * s, el.y, 6 * s, 26 * s);
      ctx.fillStyle = el.col;
      if (el.pine) { for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(el.x - (22 - i * 5) * s, el.y - i * 14 * s); ctx.lineTo(el.x, el.y - (30 + i * 14) * s); ctx.lineTo(el.x + (22 - i * 5) * s, el.y - i * 14 * s); ctx.closePath(); ctx.fill(); } }
      else { ctx.beginPath(); ctx.arc(el.x, el.y - 16 * s, 22 * s, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(el.x - 14 * s, el.y - 6 * s, 14 * s, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(el.x + 14 * s, el.y - 6 * s, 14 * s, 0, 7); ctx.fill(); }
      break;
    case 'house':
      ctx.fillStyle = el.col; ctx.fillRect(el.x, el.y, el.w, el.h);
      ctx.fillStyle = el.roof; ctx.beginPath(); ctx.moveTo(el.x - 5, el.y); ctx.lineTo(el.x + el.w / 2, el.y - 24); ctx.lineTo(el.x + el.w + 5, el.y); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffe9a8';
      for (let i = 0; i < el.win; i++) ctx.fillRect(el.x + 8 + i * (el.w - 20) / Math.max(1, el.win - 1 || 1), el.y + 12, 9, 12);
      ctx.fillStyle = '#3a2a1a'; ctx.fillRect(el.x + el.w / 2 - 6, el.y + el.h - 20, 12, 20); break;
    case 'boat':
      ctx.save(); ctx.translate(el.x, el.y); ctx.scale((el.flip ? -1 : 1) * s, s);
      ctx.fillStyle = el.col; ctx.beginPath(); ctx.moveTo(-34, 0); ctx.lineTo(34, 0); ctx.lineTo(22, 14); ctx.lineTo(-22, 14); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#5a3d16'; ctx.fillRect(-2, -30, 4, 30);
      ctx.fillStyle = '#fff7e6'; ctx.beginPath(); ctx.moveTo(2, -30); ctx.lineTo(2, -4); ctx.lineTo(22, -4); ctx.closePath(); ctx.fill();
      ctx.restore(); break;
    case 'bird':
      ctx.strokeStyle = el.col || '#33302e'; ctx.lineWidth = 2.4 * s; ctx.beginPath();
      ctx.moveTo(el.x - 11 * s, el.y); ctx.quadraticCurveTo(el.x - 4 * s, el.y - 7 * s, el.x, el.y);
      ctx.quadraticCurveTo(el.x + 4 * s, el.y - 7 * s, el.x + 11 * s, el.y); ctx.stroke(); break;
    case 'flower':
      ctx.strokeStyle = '#386641'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(el.x, el.y + 12 * s); ctx.lineTo(el.x, el.y); ctx.stroke();
      ctx.fillStyle = el.col;
      for (let i = 0; i < 5; i++) { const a = i * 1.256; ctx.beginPath(); ctx.arc(el.x + Math.cos(a) * 5 * s, el.y + Math.sin(a) * 5 * s, 4.4 * s, 0, 7); ctx.fill(); }
      ctx.fillStyle = '#fff3b0'; ctx.beginPath(); ctx.arc(el.x, el.y, 3 * s, 0, 7); ctx.fill(); break;
    case 'person':
      ctx.fillStyle = el.col; ctx.beginPath(); ctx.arc(el.x, el.y - 20 * s, 7 * s, 0, 7); ctx.fill();
      ctx.fillRect(el.x - 6 * s, el.y - 13 * s, 12 * s, 20 * s);
      ctx.fillRect(el.x - 6 * s, el.y + 7 * s, 5 * s, 14 * s); ctx.fillRect(el.x + 1 * s, el.y + 7 * s, 5 * s, 14 * s); break;
    case 'lantern':
      ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(el.x, el.y - 16 * s); ctx.lineTo(el.x, el.y - 8 * s); ctx.stroke();
      ctx.fillStyle = el.col; ctx.beginPath(); ctx.ellipse(el.x, el.y, 9 * s, 12 * s, 0, 0, 7); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.beginPath(); ctx.ellipse(el.x - 3 * s, el.y - 3 * s, 3 * s, 5 * s, 0, 0, 7); ctx.fill(); break;
    case 'fish':
      ctx.save(); ctx.translate(el.x, el.y); ctx.scale((el.flip ? -1 : 1) * s, s);
      ctx.fillStyle = el.col; ctx.beginPath(); ctx.ellipse(0, 0, 18, 9, 0, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-16, 0); ctx.lineTo(-27, -8); ctx.lineTo(-27, 8); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#073d54'; ctx.beginPath(); ctx.arc(9, -2, 2.2, 0, 7); ctx.fill(); ctx.restore(); break;
    case 'coral':
      ctx.strokeStyle = el.col; ctx.lineWidth = 5 * s; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(el.x, el.y); ctx.lineTo(el.x, el.y - 22 * s);
      ctx.moveTo(el.x, el.y - 10 * s); ctx.lineTo(el.x - 12 * s, el.y - 22 * s);
      ctx.moveTo(el.x, el.y - 14 * s); ctx.lineTo(el.x + 12 * s, el.y - 26 * s); ctx.stroke(); break;
    case 'shelf': ctx.fillStyle = '#2c1a0b'; ctx.fillRect(el.x, el.y, el.w, 9); break;
    case 'book':
      ctx.fillStyle = el.col; ctx.fillRect(el.x, el.y, el.w, el.h);
      ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(el.x + 3, el.y + 5, el.w - 6, 3); break;
    case 'lamp':
      ctx.strokeStyle = '#d9a441'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(el.x, el.y - 40); ctx.lineTo(el.x, el.y); ctx.stroke();
      ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.moveTo(el.x - 16 * s, el.y + 12 * s); ctx.lineTo(el.x, el.y - 8 * s); ctx.lineTo(el.x + 16 * s, el.y + 12 * s); ctx.closePath(); ctx.fill(); break;
    case 'globe':
      ctx.fillStyle = '#2a7f9e'; ctx.beginPath(); ctx.arc(el.x, el.y - 26 * s, 24 * s, 0, 7); ctx.fill();
      ctx.fillStyle = '#7fb069'; ctx.beginPath(); ctx.arc(el.x - 8 * s, el.y - 32 * s, 9 * s, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(el.x + 10 * s, el.y - 18 * s, 7 * s, 0, 7); ctx.fill();
      ctx.strokeStyle = '#d9a441'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(el.x, el.y - 2 * s); ctx.lineTo(el.x, el.y + 12 * s); ctx.stroke(); break;
    case 'lighthouse':
      ctx.fillStyle = '#f4f1de'; ctx.fillRect(el.x - 12 * s, el.y - 84 * s, 24 * s, 84 * s);
      ctx.fillStyle = '#c8553d'; ctx.fillRect(el.x - 12 * s, el.y - 66 * s, 24 * s, 13 * s); ctx.fillRect(el.x - 12 * s, el.y - 36 * s, 24 * s, 13 * s);
      ctx.fillStyle = '#ffe45e'; ctx.fillRect(el.x - 8 * s, el.y - 98 * s, 16 * s, 14 * s);
      ctx.fillStyle = '#33302e'; ctx.beginPath(); ctx.moveTo(el.x - 12 * s, el.y - 98 * s); ctx.lineTo(el.x, el.y - 112 * s); ctx.lineTo(el.x + 12 * s, el.y - 98 * s); ctx.closePath(); ctx.fill(); break;
    case 'fountain':
      ctx.fillStyle = '#9db4c0'; ctx.beginPath(); ctx.ellipse(el.x, el.y, 44 * s, 13 * s, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#7fc8e8'; ctx.beginPath(); ctx.ellipse(el.x, el.y - 3 * s, 36 * s, 9 * s, 0, 0, 7); ctx.fill();
      ctx.strokeStyle = '#bfe8ff'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(el.x, el.y - 34 * s); ctx.quadraticCurveTo(el.x - 18 * s, el.y - 14 * s, el.x - 26 * s, el.y - 4 * s); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(el.x, el.y - 34 * s); ctx.quadraticCurveTo(el.x + 18 * s, el.y - 14 * s, el.x + 26 * s, el.y - 4 * s); ctx.stroke();
      ctx.fillStyle = '#9db4c0'; ctx.fillRect(el.x - 4 * s, el.y - 36 * s, 8 * s, 34 * s); break;
    case 'pond':
      ctx.fillStyle = '#4cc9f0'; ctx.beginPath(); ctx.ellipse(el.x, el.y, el.w / 2, el.h / 2, 0, 0, 7); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.beginPath(); ctx.ellipse(el.x - 30, el.y - 6, 40, 7, 0, 0, 7); ctx.fill(); break;
    case 'barn':
      ctx.fillStyle = '#a63d40'; ctx.fillRect(el.x - 46 * s, el.y - 52 * s, 92 * s, 52 * s);
      ctx.fillStyle = '#6e2b2e'; ctx.beginPath(); ctx.moveTo(el.x - 54 * s, el.y - 52 * s); ctx.lineTo(el.x, el.y - 86 * s); ctx.lineTo(el.x + 54 * s, el.y - 52 * s); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#f4f1de'; ctx.lineWidth = 3; ctx.strokeRect(el.x - 14 * s, el.y - 34 * s, 28 * s, 34 * s);
      ctx.beginPath(); ctx.moveTo(el.x - 14 * s, el.y - 34 * s); ctx.lineTo(el.x + 14 * s, el.y); ctx.moveTo(el.x + 14 * s, el.y - 34 * s); ctx.lineTo(el.x - 14 * s, el.y); ctx.stroke(); break;
    case 'snowman':
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(el.x, el.y, 20 * s, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(el.x, el.y - 30 * s, 14 * s, 0, 7); ctx.fill();
      ctx.fillStyle = '#e4572e'; ctx.beginPath(); ctx.moveTo(el.x, el.y - 30 * s); ctx.lineTo(el.x + 16 * s, el.y - 27 * s); ctx.lineTo(el.x, el.y - 25 * s); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#33302e'; ctx.beginPath(); ctx.arc(el.x - 5 * s, el.y - 34 * s, 2, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(el.x + 5 * s, el.y - 34 * s, 2, 0, 7); ctx.fill();
      ctx.fillStyle = '#9b2226'; ctx.fillRect(el.x - 12 * s, el.y - 20 * s, 24 * s, 6 * s); break;
    case 'turtle':
      ctx.fillStyle = '#588157'; ctx.beginPath(); ctx.ellipse(el.x, el.y, 34 * s, 20 * s, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#a3b18a'; ctx.beginPath(); ctx.arc(el.x + 36 * s, el.y - 4 * s, 9 * s, 0, 7); ctx.fill();
      ctx.fillStyle = '#3a5a40'; ctx.beginPath(); ctx.ellipse(el.x - 6 * s, el.y, 14 * s, 10 * s, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#588157'; ctx.beginPath(); ctx.ellipse(el.x - 24 * s, el.y + 16 * s, 10 * s, 5 * s, 0.6, 0, 7); ctx.fill(); ctx.beginPath(); ctx.ellipse(el.x + 20 * s, el.y + 16 * s, 10 * s, 5 * s, -0.6, 0, 7); ctx.fill(); break;
    case 'rocket':
      ctx.save(); ctx.translate(el.x, el.y); ctx.rotate(0.5); ctx.scale(s, s);
      ctx.fillStyle = el.col; ctx.beginPath(); ctx.ellipse(0, 0, 11, 26, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#ff5964'; ctx.beginPath(); ctx.moveTo(-11, 14); ctx.lineTo(-20, 28); ctx.lineTo(-6, 24); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(11, 14); ctx.lineTo(20, 28); ctx.lineTo(6, 24); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#4cc9f0'; ctx.beginPath(); ctx.arc(0, -8, 5.5, 0, 7); ctx.fill();
      ctx.fillStyle = '#ffb703'; ctx.beginPath(); ctx.moveTo(-6, 26); ctx.lineTo(0, 42); ctx.lineTo(6, 26); ctx.closePath(); ctx.fill();
      ctx.restore(); break;
    case 'planet':
      ctx.fillStyle = el.col; ctx.beginPath(); ctx.arc(el.x, el.y, el.r, 0, 7); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.beginPath(); ctx.arc(el.x - el.r * 0.3, el.y - el.r * 0.3, el.r * 0.35, 0, 7); ctx.fill();
      if (el.ring) { ctx.strokeStyle = '#f2c96b'; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(el.x, el.y, el.r * 1.7, el.r * 0.45, -0.25, 0, 7); ctx.stroke(); }
      break;
    case 'station':
      ctx.fillStyle = '#cfd8dc'; ctx.fillRect(el.x - 60 * s, el.y - 14 * s, 120 * s, 28 * s);
      ctx.fillStyle = '#4cc9f0'; ctx.fillRect(el.x - 120 * s, el.y - 22 * s, 52 * s, 44 * s); ctx.fillRect(el.x + 68 * s, el.y - 22 * s, 52 * s, 44 * s);
      ctx.fillStyle = '#ffe45e'; ctx.beginPath(); ctx.arc(el.x, el.y, 12 * s, 0, 7); ctx.fill();
      ctx.strokeStyle = '#90a4ae'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(el.x, el.y - 14 * s); ctx.lineTo(el.x, el.y - 40 * s); ctx.stroke();
      ctx.fillStyle = '#ff5964'; ctx.beginPath(); ctx.arc(el.x, el.y - 44 * s, 5 * s, 0, 7); ctx.fill(); break;
    default: break;
  }
}

export function paintScene(ctx, elements) {
  ctx.clearRect(0, 0, W, H);
  for (const el of elements) drawEl(ctx, el);
  // subtle canvas grain, identical on both panels (seeded by position only)
  ctx.fillStyle = 'rgba(0,0,0,0.05)';
  for (let i = 0; i < 260; i++) {
    const x = ((i * 137) % 800), y = ((i * 89) % 600);
    ctx.fillRect(x, y, 2, 2);
  }
}

// Audit helper used by the screenshot runner: render both panels offscreen
// and confirm pixels change only inside the planted diff circles.
export function auditLevel(index) {
  const lvl = buildLevel(index);
  const mk = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; };
  const a = mk(), b = mk();
  paintScene(a.getContext('2d'), lvl.elements);
  paintScene(b.getContext('2d'), lvl.forged);
  const da = a.getContext('2d').getImageData(0, 0, W, H).data;
  const db = b.getContext('2d').getImageData(0, 0, W, H).data;
  let outside = 0;
  const perDiff = lvl.diffs.map((d) => ({ id: d.id, changed: 0, sx: 0, sy: 0 }));
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const o = (y * W + x) * 4;
    if (da[o] === db[o] && da[o + 1] === db[o + 1] && da[o + 2] === db[o + 2]) continue;
    let hit = -1, best = Infinity;
    for (let i = 0; i < lvl.diffs.length; i++) {
      const d = lvl.diffs[i];
      const dist = Math.hypot(x - d.x, y - d.y);
      if (dist <= d.r + 64 && dist < best) { best = dist; hit = i; }
    }
    if (hit < 0) outside++;
    else { perDiff[hit].changed++; perDiff[hit].sx += x; perDiff[hit].sy += y; }
  }
  return {
    level: lvl.gallery.id, outside,
    perDiff: perDiff.map((p) => ({ id: p.id, changed: p.changed, cx: p.changed ? Math.round(p.sx / p.changed) : -1, cy: p.changed ? Math.round(p.sy / p.changed) : -1 })),
  };
}
