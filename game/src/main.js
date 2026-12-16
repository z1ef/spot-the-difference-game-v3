// The Forger's Vault — game logic.
// Signature mechanic: the synced double loupe. One lens per panel, locked to
// the same painting coordinates, magnifying 2.4x so a forgery can be compared
// brushstroke-to-brushstroke. Hold Space (or the Blink button) to flash the
// suspect copy into the original and back — forgeries flicker.
import { GALLERIES, FORGERS, TIERS, tierOf, TOTAL_FORGERIES, buildLevel, paintScene, auditLevel } from './scenes.js';

const $ = (id) => document.getElementById(id);
const els = {
  left: $('canvas-left'), right: $('canvas-right'),
  loupeL: $('loupe-left'), loupeR: $('loupe-right'),
  level: $('stat-level'), found: $('stat-found'), left_: $('stat-left'),
  score: $('stat-score'), combo: $('stat-combo'), time: $('stat-time'),
  par: $('stat-par'), mistakes: $('stat-mistakes'),
  forgerName: $('forger-name'), forgerStyle: $('forger-style'), tier: $('tier-badge'),
  overlay: $('overlay'), oTitle: $('overlay-title'), oBody: $('overlay-body'), oStars: $('overlay-stars'),
  btnPrimary: $('btn-primary'), btnSecondary: $('btn-secondary'),
  hintCount: $('hint-count'), hintLine: $('hint-line'), footBest: $('foot-best'),
  stage: $('stage'),
};
const ctxL = els.left.getContext('2d');
const ctxR = els.right.getContext('2d');
const loupeCtxL = els.loupeL.querySelector('canvas').getContext('2d');
const loupeCtxR = els.loupeR.querySelector('canvas').getContext('2d');
const LOUPE_ZOOM = 2.4, LOUPE_PX = 150, LOUPE_SRC = 220 / LOUPE_ZOOM;

const params = new URLSearchParams(location.search);
const SHOT = params.get('shot');

const store = {
  get unlocked() { return Math.min(GALLERIES.length, 1 + Number(localStorage.getItem('fv-unlocked') || 0)); },
  set unlocked(v) { localStorage.setItem('fv-unlocked', String(v)); },
  stars(i) { return Number(localStorage.getItem(`fv-stars-${i}`) || 0); },
  setStars(i, v) { if (v > this.stars(i)) localStorage.setItem(`fv-stars-${i}`, String(v)); },
  best(i) { return Number(localStorage.getItem(`fv-best-${i}`) || 0); },
  setBest(i, v) { if (v > this.best(i)) localStorage.setItem(`fv-best-${i}`, String(v)); },
};

let S = null; // session state
let soundOn = true;
let audio = null;
function beep(freq, dur = 0.09, type = 'sine', gain = 0.06) {
  if (!soundOn) return;
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    const o = audio.createOscillator(), g = audio.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(gain, audio.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + dur);
    o.connect(g).connect(audio.destination); o.start(); o.stop(audio.currentTime + dur);
  } catch { /* sound is optional */ }
}
const fmt = (sec) => `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, '0')}`;

function newSession(index) {
  const lvl = buildLevel(index);
  return {
    index, lvl,
    found: new Set(), mistakes: 0, hintsLeft: lvl.tier.hints, hintsUsed: 0,
    score: 0, combo: 1, comboTimer: 0, elapsed: 0, running: false, paused: false,
    loupeOn: true, loupePos: { x: 400, y: 300 }, blink: false,
    hintPulse: null, ring: { x: 400, y: 300, panel: 1 }, over: false,
    lastTick: performance.now(),
  };
}

function render() {
  if (!S) return;
  paintScene(ctxL, S.lvl.elements);
  paintScene(ctxR, S.blink ? S.lvl.elements : S.lvl.forged);
  drawMarkers(ctxL); drawMarkers(ctxR);
  if (S.hintPulse) {
    const t = (performance.now() - S.hintPulse.at) / 1600;
    if (t < 1) {
      for (const ctx of [ctxL, ctxR]) {
        ctx.strokeStyle = `rgba(242,201,107,${1 - t})`; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.arc(S.hintPulse.x, S.hintPulse.y, 20 + t * 46, 0, 7); ctx.stroke();
      }
    } else S.hintPulse = null;
  }
  // keyboard ring
  const ringCtx = S.ring.panel === 0 ? ctxL : ctxR;
  ringCtx.strokeStyle = 'rgba(255,255,255,0.85)'; ringCtx.lineWidth = 2.5;
  ringCtx.setLineDash([7, 5]);
  ringCtx.beginPath(); ringCtx.arc(S.ring.x, S.ring.y, 22, 0, 7); ringCtx.stroke();
  ringCtx.setLineDash([]);
  updateLoupes();
}

function drawMarkers(ctx) {
  for (const d of S.lvl.diffs) {
    if (!S.found.has(d.id)) continue;
    ctx.strokeStyle = '#e4572e'; ctx.lineWidth = 4.5;
    ctx.beginPath(); ctx.arc(d.x, d.y, Math.min(d.r, 46), 0, 7); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(d.x, d.y, Math.min(d.r, 46) + 4, 0, 7); ctx.stroke();
    ctx.fillStyle = '#e4572e';
    ctx.beginPath(); ctx.arc(d.x, d.y - Math.min(d.r, 46), 9, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = 'bold 11px Georgia'; ctx.textAlign = 'center';
    ctx.fillText('✓', d.x, d.y - Math.min(d.r, 46) + 4);
  }
}

function updateLoupes() {
  const show = S.loupeOn && !S.over;
  for (const [wrap, lctx, src] of [[els.loupeL, loupeCtxL, els.left], [els.loupeR, loupeCtxR, els.right]]) {
    wrap.hidden = !show;
    if (!show) continue;
    const { x, y } = S.loupePos;
    const parent = wrap.parentElement.getBoundingClientRect();
    const scale = parent.width / 800;
    wrap.style.left = `${x * scale - LOUPE_PX / 2}px`;
    wrap.style.top = `${y * scale - LOUPE_PX / 2}px`;
    lctx.clearRect(0, 0, 220, 220);
    lctx.drawImage(src, x - LOUPE_SRC / 2, y - LOUPE_SRC / 2, LOUPE_SRC, LOUPE_SRC, 0, 0, 220, 220);
    lctx.strokeStyle = 'rgba(228,87,46,0.9)'; lctx.lineWidth = 3;
    lctx.beginPath(); lctx.moveTo(110, 96); lctx.lineTo(110, 124); lctx.moveTo(96, 110); lctx.lineTo(124, 110); lctx.stroke();
  }
}

function syncHud() {
  const { lvl } = S;
  els.level.textContent = `${S.index + 1} · ${lvl.gallery.title}`;
  els.found.textContent = `${S.found.size} / ${lvl.diffs.length}`;
  els.left_.textContent = String(lvl.diffs.length - S.found.size);
  els.score.textContent = String(S.score);
  els.combo.textContent = `×${S.combo}`;
  els.time.textContent = fmt(S.elapsed);
  els.time.className = S.elapsed > lvl.tier.par ? 'hot' : (S.elapsed > lvl.tier.par * 0.7 ? '' : 'good');
  els.par.textContent = fmt(lvl.tier.par);
  els.mistakes.textContent = String(S.mistakes);
  els.hintCount.textContent = String(S.hintsLeft);
  const f = FORGERS[lvl.gallery.forger];
  els.forgerName.textContent = f.name;
  els.forgerStyle.textContent = `— ${f.style}`;
  els.tier.textContent = lvl.tier.name;
}

function popText(canvas, x, y, text) {
  const wrap = canvas.parentElement;
  const rect = wrap.getBoundingClientRect();
  const el = document.createElement('span');
  el.className = 'pop'; el.textContent = text;
  el.style.left = `${(x / 800) * rect.width}px`;
  el.style.top = `${(y / 600) * rect.height}px`;
  wrap.appendChild(el);
  setTimeout(() => el.remove(), 1050);
}

function accuse(x, y, canvas) {
  if (!S.running || S.paused || S.over) return;
  const hit = S.lvl.diffs.find((d) => !S.found.has(d.id) && Math.hypot(x - d.x, y - d.y) <= d.r + 14);
  if (hit) {
    S.found.add(hit.id);
    S.combo = Math.min(5, S.combo + (S.comboTimer > 0 ? 1 : 0));
    S.comboTimer = 6;
    const pts = 100 * S.combo;
    S.score += pts;
    beep(660 + S.combo * 60, 0.1, 'triangle');
    popText(canvas, hit.x, hit.y, `+${pts}`);
    els.hintLine.textContent = `Forgery ${S.found.size} of ${S.lvl.diffs.length} exposed — ${hit.type === 'vanish' ? 'a detail was made to vanish' : hit.type === 'recolor' ? 'the pigment is wrong' : hit.type === 'shift' ? 'the motif was nudged out of place' : hit.type === 'resize' ? 'the motif was rescaled' : hit.type === 'flip' ? 'the motif was mirrored' : 'the motif was restyled'}.`;
    if (S.found.size === S.lvl.diffs.length) finishLevel();
  } else {
    const near = S.lvl.diffs.some((d) => !S.found.has(d.id) && Math.hypot(x - d.x, y - d.y) <= d.r + 70);
    if (near) { S.hintPulse = { x, y, at: performance.now() }; } // warm ring where you accused
    S.mistakes++;
    S.combo = 1; S.comboTimer = 0;
    S.score = Math.max(0, S.score - 40);
    beep(180, 0.14, 'sawtooth', 0.04);
    canvas.parentElement.classList.remove('shake');
    void canvas.parentElement.offsetWidth;
    canvas.parentElement.classList.add('shake');
    popText(canvas, x, y, near ? 'So close…' : '−40');
    els.hintLine.textContent = near ? 'Warm — a forgery is near that spot. Bring the loupe closer.' : 'A false accusation. The vault deducts 40 points.';
  }
  syncHud(); render();
}

function starsFor() {
  const { tier } = S.lvl;
  let stars = 1;
  if (S.elapsed <= tier.par && S.mistakes <= 4) stars = 2;
  if (S.elapsed <= tier.par * 0.7 && S.mistakes <= 2 && S.hintsUsed === 0) stars = 3;
  return stars;
}

function finishLevel() {
  S.over = true; S.running = false;
  const timeBonus = Math.max(0, Math.round((S.lvl.tier.par - S.elapsed) * 2));
  S.score += timeBonus;
  const stars = starsFor();
  store.setStars(S.index, stars);
  store.setBest(S.index, S.score);
  if (S.index + 1 < GALLERIES.length) store.unlocked = Math.max(store.unlocked, S.index + 2);
  beep(523, 0.12, 'triangle'); setTimeout(() => beep(659, 0.12, 'triangle'), 110); setTimeout(() => beep(784, 0.18, 'triangle'), 220);
  syncHud(); render();
  const last = S.index === GALLERIES.length - 1;
  showOverlay(
    last ? 'The Vault Is Clean' : `Gallery ${S.index + 1} Cleared`,
    '★'.repeat(stars) + '☆'.repeat(3 - stars),
    `<p>All ${S.lvl.diffs.length} forgeries by <strong>${FORGERS[S.lvl.gallery.forger].name}</strong> exposed in “${S.lvl.gallery.title}”.</p>
     <table>
       <tr><td>Time</td><td>${fmt(S.elapsed)} (par ${fmt(S.lvl.tier.par)})</td></tr>
       <tr><td>False accusations</td><td>${S.mistakes}</td></tr>
       <tr><td>Expert consultations</td><td>${S.hintsUsed}</td></tr>
       <tr><td>Time bonus</td><td>+${timeBonus}</td></tr>
       <tr><td><strong>Score</strong></td><td><strong>${S.score}</strong></td></tr>
     </table>
     ${last ? vaultSummary() : `<p>${GALLERIES.length - S.index - 1} galleries remain. The forgers grow bolder…</p>`}`,
    last ? 'Reopen the Vault' : `Open Gallery ${S.index + 2}`,
    () => startLevel(last ? 0 : S.index + 1),
  );
}

function vaultSummary() {
  const totalStars = GALLERIES.reduce((s, _, i) => s + store.stars(i), 0);
  const totalBest = GALLERIES.reduce((s, _, i) => s + store.best(i), 0);
  return `<p><strong>Case closed:</strong> ${TOTAL_FORGERIES} forgeries across 12 galleries, ${totalStars} of 36 stars earned, combined best score ${totalBest}. All four forgers are behind bars — until the next exhibition.</p>`;
}

function showOverlay(title, stars, bodyHtml, primaryLabel, onPrimary, secondaryLabel, onSecondary) {
  els.oTitle.textContent = title;
  els.oStars.textContent = stars || '';
  els.oBody.innerHTML = bodyHtml;
  els.btnPrimary.textContent = primaryLabel;
  els.btnPrimary.onclick = () => { els.overlay.hidden = true; onPrimary && onPrimary(); };
  if (secondaryLabel) {
    els.btnSecondary.hidden = false;
    els.btnSecondary.textContent = secondaryLabel;
    els.btnSecondary.onclick = () => { onSecondary && onSecondary(); };
  } else els.btnSecondary.hidden = true;
  els.overlay.hidden = false;
}

function showGalleries() {
  const rows = GALLERIES.map((g, i) => {
    const locked = i + 1 > store.unlocked;
    const stars = '★'.repeat(store.stars(i)) + '☆'.repeat(3 - store.stars(i));
    return `<button class="btn gallery-btn" data-level="${i}" ${locked ? 'disabled' : ''}>
      <strong>${i + 1}. ${g.title}</strong><br>${tierOf(i).diffs} forgeries · ${FORGERS[g.forger].name}<br>
      <span class="g-stars">${locked ? '🔒 sealed' : stars}</span>${store.best(i) ? ` · best ${store.best(i)}` : ''}
    </button>`;
  }).join('');
  showOverlay('The 12 Galleries', '', `<p>Four forgers, four tiers, ${TOTAL_FORGERIES} forgeries in total. Clear a gallery to unseal the next.</p><div class="gallery-grid">${rows}</div>`,
    'Back to the painting', () => { if (S && !S.over) S.running = true; });
  els.oBody.querySelectorAll('[data-level]').forEach((b) => b.addEventListener('click', () => {
    els.overlay.hidden = true;
    startLevel(Number(b.dataset.level));
  }));
}

function showCaseFile() {
  const forgerRows = FORGERS.map((f, i) => `<tr><td><strong>${f.name}</strong></td><td>${f.style}</td><td>Galleries ${GALLERIES.map((g, gi) => g.forger === i ? gi + 1 : null).filter(Boolean).join(', ')}</td></tr>`).join('');
  const tierRows = TIERS.map((t) => `<tr><td>${t.name}</td><td>${t.diffs} forgeries</td><td>par ${fmt(t.par)}</td><td>${t.hints} hints</td></tr>`).join('');
  showOverlay('Case File — How to Play', '', `
    <p>You are the vault's chief authenticator. Each gallery holds an original painting and a suspect copy planted with forgeries. Find every forgery before the clock shames you.</p>
    <p><strong>The loupe is your signature tool:</strong> move it over either painting and both lenses track the same spot at 2.4× magnification. Click (or move the dashed ring with arrow keys and press Enter) to accuse. Hold <strong>Space</strong> to blink-compare — forgeries flicker. Tab switches the ring between panels. <strong>H</strong> consults the expert, <strong>P</strong> pauses.</p>
    <p>Correct accusations build a combo multiplier (up to ×5); false ones cost 40 points. Beat par for a time bonus and up to 3 stars per gallery.</p>
    <table>${forgerRows}</table>
    <table>${tierRows}</table>`,
    S && !S.over ? 'Back to the painting' : 'Open Gallery 1',
    () => { if (S && !S.over) { S.running = true; } else startLevel(0); });
}

function startLevel(index) {
  S = newSession(index);
  S.running = true;
  els.overlay.hidden = true;
  els.hintLine.textContent = `Gallery ${index + 1}: “${S.lvl.gallery.title}”. ${FORGERS[S.lvl.gallery.forger].name} is suspected — ${FORGERS[S.lvl.gallery.forger].style}. ${S.lvl.diffs.length} forgeries hide in the suspect copy.`;
  syncHud(); render();
  els.stage.focus({ preventScroll: true });
}

function useHint() {
  if (!S.running || S.paused || S.over || S.hintsLeft <= 0) return;
  const remaining = S.lvl.diffs.filter((d) => !S.found.has(d.id));
  if (!remaining.length) return;
  S.hintsLeft--; S.hintsUsed++;
  S.score = Math.max(0, S.score - 60);
  const d = remaining[0];
  S.hintPulse = { x: d.x, y: d.y, at: performance.now() };
  S.loupePos = { x: d.x, y: d.y };
  beep(880, 0.1, 'sine');
  els.hintLine.textContent = 'The expert circles a suspicious passage (−60). Accuse it to claim the points.';
  syncHud(); render();
}

// ---------- input ----------

function canvasPos(canvas, ev) {
  const r = canvas.getBoundingClientRect();
  return { x: ((ev.clientX - r.left) / r.width) * 800, y: ((ev.clientY - r.top) / r.height) * 600 };
}
for (const [canvas, panel] of [[els.left, 0], [els.right, 1]]) {
  canvas.addEventListener('pointermove', (ev) => {
    if (!S) return;
    S.loupePos = canvasPos(canvas, ev);
    S.ring = { ...S.loupePos, panel };
    render();
  });
  canvas.addEventListener('pointerdown', (ev) => {
    const p = canvasPos(canvas, ev);
    accuse(p.x, p.y, canvas);
  });
  canvas.addEventListener('pointerleave', () => { if (S) { els.loupeL.hidden = true; els.loupeR.hidden = true; } });
}

els.stage.addEventListener('keydown', (ev) => {
  if (!S) return;
  const step = ev.shiftKey ? 30 : 12;
  if (ev.key === 'ArrowLeft') { S.ring.x = Math.max(8, S.ring.x - step); ev.preventDefault(); }
  else if (ev.key === 'ArrowRight') { S.ring.x = Math.min(792, S.ring.x + step); ev.preventDefault(); }
  else if (ev.key === 'ArrowUp') { S.ring.y = Math.max(8, S.ring.y - step); ev.preventDefault(); }
  else if (ev.key === 'ArrowDown') { S.ring.y = Math.min(592, S.ring.y + step); ev.preventDefault(); }
  else if (ev.key === 'Tab') { S.ring.panel = 1 - S.ring.panel; ev.preventDefault(); }
  else if (ev.key === 'Enter') { accuse(S.ring.x, S.ring.y, S.ring.panel === 0 ? els.left : els.right); ev.preventDefault(); }
  else if (ev.key === ' ') { S.blink = true; ev.preventDefault(); }
  else if (ev.key.toLowerCase() === 'h') { useHint(); return; }
  else if (ev.key.toLowerCase() === 'p') { togglePause(); return; }
  else return;
  S.loupePos = { x: S.ring.x, y: S.ring.y };
  render();
});
document.addEventListener('keyup', (ev) => {
  if (ev.key === ' ' && S) { S.blink = false; render(); }
});

function togglePause() {
  if (!S || S.over) return;
  S.paused = !S.paused;
  $('btn-pause').textContent = S.paused ? 'Resume' : 'Pause';
  els.hintLine.textContent = S.paused ? 'Investigation paused. The forgers wait…' : 'Investigation resumed.';
}

$('btn-hint').addEventListener('click', useHint);
$('btn-pause').addEventListener('click', togglePause);
$('btn-restart').addEventListener('click', () => startLevel(S.index));
$('btn-galleries').addEventListener('click', () => { if (S) S.running = false; showGalleries(); });
$('btn-how').addEventListener('click', () => { if (S) S.running = false; showCaseFile(); });
$('btn-loupe').addEventListener('click', (ev) => {
  S.loupeOn = !S.loupeOn;
  ev.currentTarget.textContent = `Loupe: ${S.loupeOn ? 'on' : 'off'}`;
  ev.currentTarget.setAttribute('aria-pressed', String(S.loupeOn));
  render();
});
const blinkBtn = $('btn-blink');
blinkBtn.addEventListener('pointerdown', () => { S.blink = true; render(); });
blinkBtn.addEventListener('pointerup', () => { S.blink = false; render(); });
blinkBtn.addEventListener('pointerleave', () => { if (S && S.blink) { S.blink = false; render(); } });
$('btn-sound').addEventListener('click', (ev) => {
  soundOn = !soundOn;
  ev.currentTarget.textContent = `Sound: ${soundOn ? 'on' : 'off'}`;
  ev.currentTarget.setAttribute('aria-pressed', String(soundOn));
});

// ---------- clock ----------

function tick(now) {
  if (S && S.running && !S.paused && !S.over) {
    const dt = (now - S.lastTick) / 1000;
    S.elapsed += dt;
    if (S.comboTimer > 0) { S.comboTimer -= dt; if (S.comboTimer <= 0) S.combo = 1; }
    if (S.hintPulse) render();
    syncHud();
  }
  if (S) S.lastTick = now;
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);

// ---------- boot / shot mode ----------

function boot() {
  S = newSession(0);
  syncHud(); render();
  els.footBest.textContent = `Best total: ${GALLERIES.reduce((s, _, i) => s + store.best(i), 0)}`;
  if (SHOT) { applyShot(SHOT); return; }
  showOverlay("The Forger's Vault", '',
    `<p>Four master forgers have seeded <strong>12 galleries</strong> with <strong>${TOTAL_FORGERIES} forgeries</strong>. You are the chief authenticator: compare each original against its suspect copy, loupe in hand, and expose every fake.</p>
     <p>Four tiers await — Apprentice, Forger, Master, Grand Forger — with up to 17 forgeries per painting. Earn 3 stars per gallery, 36 in all.</p>`,
    'Open Gallery 1', () => startLevel(0),
    'Choose a gallery', () => showGalleries());
}

function applyShot(name) {
  // Deterministic screenshot staging: real game states, frozen clock.
  const stage = (index, foundCount, loupeAt, elapsed, score, combo) => {
    S = newSession(index);
    S.running = true; S.elapsed = elapsed; S.score = score; S.combo = combo;
    for (let i = 0; i < foundCount; i++) S.found.add(S.lvl.diffs[i].id);
    const d = S.lvl.diffs[Math.min(loupeAt, S.lvl.diffs.length - 1)];
    S.loupePos = { x: d.x, y: d.y };
    S.ring = { x: d.x, y: d.y, panel: 1 };
    S.lastTick = performance.now();
    syncHud(); render();
  };
  if (name === 'cover') stage(0, 3, 4, 47, 850, 3);
  else if (name === 'loupe') stage(4, 5, 6, 96, 1420, 4);
  else if (name === 'night') stage(9, 6, 8, 131, 1980, 3);
  else if (name === 'win') {
    stage(11, 17, 0, 168, 0, 1);
    S.score = 3120; S.found = new Set(S.lvl.diffs.map((d) => d.id));
    finishLevel();
  } else stage(0, 0, 0, 0, 0, 1);
  S.running = false; // freeze the clock for the render
}

window.__game = {
  GALLERIES, FORGERS, TIERS, TOTAL_FORGERIES,
  LEVELS: GALLERIES.map((g, i) => ({ id: g.id, title: g.title, diffs: buildLevel(i).diffs })),
  auditLevel, startLevel,
  get state() { return S; },
};

boot();
