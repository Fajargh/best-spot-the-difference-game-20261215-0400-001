'use strict';
/* Lantern Alley — Spot the Shift
   A spot-the-difference game in three hand-drawn (in code) scenes.
   Each scene is painted twice by the same painter; the right-hand
   painting applies a small list of quiet changes. Click either
   picture to ring a change on both. No assets, no network. */

const cv = document.getElementById('cv');
const ctx = cv.getContext('2d');
const W = 1280, H = 720;
const PANEL = { w: 568, h: 468, y: 168, lx: 36, rx: 676 };
const params = new URLSearchParams(location.search);

/* ------------------------------------------------------------------ */
/* Scenes. diffs: x/y in panel space (568x468), r = click radius.      */
/* The painter reads the same ids, so what you click is what changed.  */
/* ------------------------------------------------------------------ */
const LEVELS = [
  {
    name: 'Lantern Alley', sub: 'dusk market, first lamps lit',
    sky: ['#2c1e55', '#6d3560', '#c65f4e', '#f2a65a'],
    far: '#3a2760', mid: '#4a2c52', wall: ['#7a4356', '#8a4f4a', '#6e3d5c', '#95584a'],
    roof: '#40264a', ground: ['#5b3a4e', '#3c2740'], accent: '#ffb454', accent2: '#ff6b6b',
    sign: 'TEA', sign2: 'NOODLES', kind: 'alley',
    diffs: [
      { id: 'moon',    x: 478, y: 58,  r: 34, label: 'the moon filled in' },
      { id: 'lantern', x: 126, y: 101, r: 30, label: 'a lantern changed colour' },
      { id: 'window',  x: 68,  y: 245, r: 30, label: 'a window went dark' },
      { id: 'bird',    x: 392, y: 128, r: 30, label: 'a bird arrived on the roof' },
      { id: 'awning',  x: 262, y: 262, r: 38, label: 'the awning stripes changed' },
      { id: 'sign',    x: 338, y: 196, r: 32, label: 'the tea sign lost its star' },
      { id: 'cat',     x: 438, y: 372, r: 36, label: 'the cat slipped away' },
      { id: 'flowers', x: 66,  y: 402, r: 32, label: 'the flowers vanished' },
      { id: 'bucket',  x: 501, y: 424, r: 30, label: 'the bucket moved' },
    ],
  },
  {
    name: 'Harbour Dawn', sub: 'boats waking, gulls arguing',
    sky: ['#274b73', '#4d7fa8', '#e8a06a', '#ffd9a0'],
    far: '#2e4a6b', mid: '#37597a', wall: ['#5d7d94', '#7d8b96', '#4f728c', '#8a7f74'],
    roof: '#33475e', ground: ['#2e6b7a', '#1d4a5c'], accent: '#ffd27a', accent2: '#ff8a5c',
    sign: 'FISH', sign2: 'FERRY', kind: 'harbour',
    diffs: [
      { id: 'moon',    x: 478, y: 58,  r: 34, label: 'the sun grew a halo ring' },
      { id: 'lantern', x: 126, y: 101, r: 30, label: 'a harbour lamp changed colour' },
      { id: 'window',  x: 68,  y: 245, r: 30, label: 'a cottage window went dark' },
      { id: 'bird',    x: 392, y: 128, r: 30, label: 'a gull landed on the roof' },
      { id: 'awning',  x: 262, y: 262, r: 38, label: 'the sail stripes changed' },
      { id: 'sign',    x: 338, y: 196, r: 32, label: 'the fish sign lost its star' },
      { id: 'cat',     x: 438, y: 372, r: 36, label: 'the harbour cat slipped away' },
      { id: 'flowers', x: 66,  y: 402, r: 32, label: 'the buoy flowers vanished' },
      { id: 'bucket',  x: 501, y: 424, r: 30, label: 'the bucket moved along the quay' },
      { id: 'flag',    x: 210, y: 131, r: 28, label: 'the pennant changed colour' },
    ],
  },
  {
    name: 'Alpine Tea Garden', sub: 'snow on the roofs, steam in the cups',
    sky: ['#3a4a7d', '#7d86b8', '#e8b4a0', '#ffe3c2'],
    far: '#55639c', mid: '#6b6fa3', wall: ['#8a6a58', '#7d5f52', '#94755e', '#6e5a63'],
    roof: '#e8ecf4', ground: ['#dfe6f2', '#b9c4dd'], accent: '#ff9d5c', accent2: '#e85d75',
    sign: 'TEA', sign2: 'CAKES', kind: 'alpine',
    diffs: [
      { id: 'moon',    x: 478, y: 58,  r: 34, label: 'the moon filled in' },
      { id: 'lantern', x: 126, y: 101, r: 30, label: 'a paper lantern changed colour' },
      { id: 'window',  x: 68,  y: 245, r: 30, label: 'a window went dark' },
      { id: 'bird',    x: 392, y: 128, r: 30, label: 'a robin arrived on the roof' },
      { id: 'awning',  x: 262, y: 262, r: 38, label: 'the canopy stripes changed' },
      { id: 'sign',    x: 338, y: 196, r: 32, label: 'the tea sign lost its star' },
      { id: 'cat',     x: 438, y: 372, r: 36, label: 'the cat slipped away' },
      { id: 'flowers', x: 66,  y: 402, r: 32, label: 'the winter flowers vanished' },
      { id: 'bucket',  x: 501, y: 424, r: 30, label: 'the bucket moved' },
      { id: 'flag',    x: 210, y: 131, r: 28, label: 'the pennant changed colour' },
    ],
  },
];

/* ---------------- state ---------------- */
let levelIdx = 0;
let found = new Set();
let score = 0, misses = 0, hints = 3, elapsed = 0, penaltySec = 0;
let playing = true, won = false, startedAt = null, frozen = false;
let shake = 0, flash = null, hintPulse = null, ripples = [], sparks = [];
let lens = { x: 284, y: 234, panel: 0, shown: false };
let soundOn = true, audio = null;
let hover = null; // mouse position in panel space, mirrored on both pictures
const completed = new Set();

const $ = (id) => document.getElementById(id);
const level = () => LEVELS[levelIdx];
const remaining = () => level().diffs.length - found.size;

function setMsg(t) { $('msg').textContent = t; }

function syncHud() {
  $('score').textContent = score;
  $('misses').textContent = misses;
  $('hints').textContent = hints;
  $('remain').textContent = remaining();
  $('levelPill').innerHTML = 'Scene <b>' + (levelIdx + 1) + ' · ' + level().name + '</b>';
  $('hintBtn').disabled = hints <= 0 || won || remaining() === 0;
  document.querySelectorAll('#levels button').forEach((b, i) => {
    b.classList.toggle('on', i === levelIdx);
    b.textContent = (i + 1) + ' ' + LEVELS[i].name + (completed.has(i) ? ' ✓' : '');
  });
}

function startLevel(i, keepScore) {
  levelIdx = i;
  found = new Set(); misses = 0; hints = 3; elapsed = 0; penaltySec = 0;
  if (!keepScore) score = 0;
  playing = true; won = false; startedAt = null; frozen = false;
  shake = 0; flash = null; hintPulse = null; ripples = []; sparks = [];
  lens = { x: 284, y: 234, panel: 0, shown: false };
  setMsg(level().name + ' — ' + level().sub + '. Find ' + level().diffs.length + ' quiet changes.');
  syncHud();
}

/* ---------------- tiny drawing helpers ---------------- */
function rr(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}
function circ(c, x, y, r) { c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); }
function ell(c, x, y, rx, ry) { c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); }
function line(c, x1, y1, x2, y2) { c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); }
// deterministic pseudo-random from a seed, so both panels match exactly
function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

/* ---------------- the scene painter ----------------
   variant 0 = original, 1 = shifted. `chg(id)` is true only in the
   shifted painting, and only for differences this scene actually has. */
function paintScene(c, L, variant, t) {
  const has = (id) => L.diffs.some((d) => d.id === id);
  const chg = (id) => variant === 1 && has(id);
  const R = rng(1234 + levelIdx * 777);
  const PW = PANEL.w, PH = PANEL.h;

  c.save();
  rr(c, 0, 0, PW, PH, 14); c.clip();

  /* sky */
  const sky = c.createLinearGradient(0, 0, 0, PH * 0.72);
  sky.addColorStop(0, L.sky[0]); sky.addColorStop(0.45, L.sky[1]);
  sky.addColorStop(0.78, L.sky[2]); sky.addColorStop(1, L.sky[3]);
  c.fillStyle = sky; c.fillRect(0, 0, PW, PH);

  /* stars (fade near horizon) */
  for (let i = 0; i < 70; i++) {
    const x = R() * PW, y = R() * 190, r = R() * 1.5 + 0.4;
    c.globalAlpha = Math.max(0, 0.85 - y / 230) * (L.kind === 'harbour' ? 0.35 : 1);
    c.fillStyle = '#fff6dd'; circ(c, x, y, r); c.fill();
  }
  c.globalAlpha = 1;

  /* moon / sun — difference: crescent vs full (halo at the harbour) */
  const mx = 478, my = 58;
  const glow = c.createRadialGradient(mx, my, 4, mx, my, 74);
  glow.addColorStop(0, 'rgba(255,230,170,0.55)'); glow.addColorStop(1, 'rgba(255,230,170,0)');
  c.fillStyle = glow; circ(c, mx, my, 74); c.fill();
  if (L.kind === 'harbour') {
    c.fillStyle = '#ffdf9e'; circ(c, mx, my, 27); c.fill();
    c.fillStyle = '#fff3cf'; circ(c, mx, my, 21); c.fill();
    if (chg('moon')) {
      c.strokeStyle = 'rgba(255,240,200,0.9)'; c.lineWidth = 4;
      circ(c, mx, my, 38); c.stroke();
      c.strokeStyle = 'rgba(255,240,200,0.45)'; c.lineWidth = 2;
      circ(c, mx, my, 47); c.stroke();
    }
  } else {
    c.fillStyle = '#ffeec2'; circ(c, mx, my, 26); c.fill();
    c.fillStyle = 'rgba(214,178,110,0.5)';
    circ(c, mx - 8, my + 6, 5); c.fill(); circ(c, mx + 9, my - 9, 4); c.fill();
    if (!chg('moon')) { // crescent: bite taken out of the original
      c.fillStyle = L.sky[1]; circ(c, mx + 15, my - 7, 22); c.fill();
    }
  }

  /* clouds */
  c.fillStyle = 'rgba(255,235,215,0.20)';
  const cloud = (x, y, s) => {
    ell(c, x, y, 44 * s, 13 * s); c.fill();
    ell(c, x + 30 * s, y + 3 * s, 32 * s, 10 * s); c.fill();
    ell(c, x - 32 * s, y + 4 * s, 28 * s, 9 * s); c.fill();
  };
  cloud(110, 52, 1); cloud(300, 34, 0.75); cloud(430, 96, 0.6);

  /* far silhouettes: rooftops / headland / peaks */
  c.fillStyle = L.far;
  c.beginPath(); c.moveTo(0, 210);
  const peaks = L.kind === 'alpine'
    ? [[0, 150], [70, 92], [130, 150], [205, 78], [275, 148], [350, 100], [425, 152], [500, 96], [568, 150]]
    : [[0, 178], [60, 140], [120, 172], [190, 128], [260, 168], [335, 138], [410, 174], [485, 132], [568, 170]];
  peaks.forEach(([x, y]) => c.lineTo(x, y));
  c.lineTo(PW, 230); c.lineTo(0, 230); c.closePath(); c.fill();
  if (L.kind === 'alpine') { // snow caps
    c.fillStyle = 'rgba(255,255,255,0.85)';
    [[70, 92], [205, 78], [500, 96]].forEach(([x, y]) => {
      c.beginPath(); c.moveTo(x - 17, y + 20); c.lineTo(x, y); c.lineTo(x + 17, y + 20);
      c.lineTo(x + 6, y + 13); c.lineTo(x, y + 19); c.lineTo(x - 7, y + 12); c.closePath(); c.fill();
    });
  }

  /* buildings row */
  const houses = [
    { x: 8,   w: 108, h: 196, wall: 0 },
    { x: 122, w: 96,  h: 164, wall: 1 },
    { x: 224, w: 118, h: 210, wall: 2 },
    { x: 348, w: 100, h: 176, wall: 3 },
    { x: 454, w: 106, h: 200, wall: 1 },
  ];
  const baseY = 356;
  houses.forEach((hs, hi) => {
    const top = baseY - hs.h;
    c.fillStyle = L.wall[hs.wall]; c.fillRect(hs.x, top, hs.w, hs.h);
    c.fillStyle = 'rgba(0,0,0,0.16)'; c.fillRect(hs.x + hs.w - 14, top, 14, hs.h);
    /* roof */
    c.fillStyle = L.roof;
    c.beginPath();
    c.moveTo(hs.x - 8, top + 4); c.lineTo(hs.x + hs.w / 2, top - 34); c.lineTo(hs.x + hs.w + 8, top + 4);
    c.closePath(); c.fill();
    if (L.kind === 'alpine') {
      c.fillStyle = 'rgba(255,255,255,0.9)';
      c.beginPath();
      c.moveTo(hs.x + hs.w / 2 - 20, top - 21); c.lineTo(hs.x + hs.w / 2, top - 34);
      c.lineTo(hs.x + hs.w / 2 + 20, top - 21); c.lineTo(hs.x + hs.w / 2 + 8, top - 16);
      c.lineTo(hs.x + hs.w / 2 - 6, top - 18); c.closePath(); c.fill();
    }
    /* chimney + smoke */
    if (hi === 1 || hi === 3) {
      c.fillStyle = L.roof; c.fillRect(hs.x + hs.w - 30, top - 40, 13, 30);
      c.fillStyle = 'rgba(255,240,220,0.35)';
      for (let i = 0; i < 3; i++) { circ(c, hs.x + hs.w - 22 + i * 7, top - 50 - i * 13, 6 + i * 3); c.fill(); }
    }
    /* windows */
    const cols = Math.floor((hs.w - 24) / 34), rows = Math.floor((hs.h - 70) / 46);
    for (let rI = 0; rI < rows; rI++) {
      for (let cI = 0; cI < cols; cI++) {
        const wx = hs.x + 16 + cI * 34, wy = top + 26 + rI * 46;
        const isDiffWindow = hi === 0 && rI === 1 && cI === 1; // ~ (92,218)
        const lit = isDiffWindow ? !chg('window') : R() > 0.32;
        c.fillStyle = '#2c1e33'; rr(c, wx - 2, wy - 2, 24, 30, 3); c.fill();
        c.fillStyle = lit ? '#ffd98f' : '#43344f';
        rr(c, wx, wy, 20, 26, 2); c.fill();
        if (lit) {
          c.fillStyle = 'rgba(255,180,90,0.85)';
          c.fillRect(wx, wy + 12, 20, 2); c.fillRect(wx + 9, wy, 2, 26);
          c.fillStyle = 'rgba(120,60,30,0.55)';
          c.beginPath(); c.moveTo(wx, wy); c.lineTo(wx + 8, wy); c.lineTo(wx, wy + 14); c.closePath(); c.fill();
        }
      }
    }
    /* door */
    c.fillStyle = 'rgba(30,18,36,0.85)';
    rr(c, hs.x + hs.w / 2 - 13, baseY - 52, 26, 52, 10); c.fill();
    c.fillStyle = L.accent; circ(c, hs.x + hs.w / 2 + 7, baseY - 26, 2.6); c.fill();
  });

  /* bird on the roof — difference: only in the shifted picture */
  if (chg('bird')) drawBird(c, 392, 128, L.kind === 'alpine' ? '#e85d75' : '#f2ede2');
  drawBird(c, 66, 136, 'rgba(40,26,52,0.85)'); // a regular, both pictures

  /* pennant — difference: colour (scenes 2–3) */
  c.strokeStyle = 'rgba(255,240,210,0.7)'; c.lineWidth = 2;
  line(c, 196, 118, 196, 176);
  c.fillStyle = chg('flag') ? '#4fc4a8' : L.accent2;
  c.beginPath(); c.moveTo(196, 120); c.lineTo(228, 130); c.lineTo(196, 142); c.closePath(); c.fill();

  /* lantern strings */
  const stringLights = (y0, sag, n, seed) => {
    const r2 = rng(seed);
    c.strokeStyle = 'rgba(30,18,40,0.75)'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(-6, y0);
    c.quadraticCurveTo(PW / 2, y0 + sag * 2, PW + 6, y0 - 8); c.stroke();
    const cols = ['#ffb454', '#ff6b6b', '#ffd98f', '#ff8fab', '#7fd8c9'];
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n;
      const x = -6 + (PW + 12) * u;
      const y = (1 - u) * (1 - u) * y0 + 2 * (1 - u) * u * (y0 + sag * 2) + u * u * (y0 - 8);
      let col = cols[Math.floor(r2() * cols.length)];
      const isDiffLantern = Math.abs(x - 126) < 26 && y0 < 90;
      if (isDiffLantern) col = chg('lantern') ? '#2fd4c4' : '#ff5a5a';
      drawLantern(c, x, y + 16, isDiffLantern ? 15 : 11 + r2() * 3, col);
    }
  };
  stringLights(64, 30, 11, 42);
  stringLights(118, 24, 9, 99);

  /* ground / water / snow */
  const gnd = c.createLinearGradient(0, baseY, 0, PH);
  gnd.addColorStop(0, L.ground[0]); gnd.addColorStop(1, L.ground[1]);
  c.fillStyle = gnd; c.fillRect(0, baseY, PW, PH - baseY);
  if (L.kind === 'harbour') {
    c.strokeStyle = 'rgba(190,235,245,0.5)'; c.lineWidth = 2;
    for (let i = 0; i < 26; i++) {
      const x = R() * PW, y = baseY + 14 + R() * 92, len = 14 + R() * 30;
      line(c, x, y, x + len, y);
    }
    c.fillStyle = 'rgba(255,205,130,0.35)';
    for (let i = 0; i < 12; i++) c.fillRect(452 + R() * 52, baseY + 8 + i * 8, 18 + R() * 26, 3);
  } else {
    /* cobblestones / snowy path */
    for (let row = 0; row < 4; row++) {
      const y = baseY + 16 + row * 26;
      for (let x = 6 + (row % 2) * 22; x < PW; x += 46) {
        c.fillStyle = L.kind === 'alpine' ? 'rgba(255,255,255,0.55)' : 'rgba(255,220,190,0.13)';
        ell(c, x + 18, y, 19, 8); c.fill();
        c.strokeStyle = L.kind === 'alpine' ? 'rgba(140,155,190,0.5)' : 'rgba(20,12,28,0.35)';
        c.lineWidth = 1.4; ell(c, x + 18, y, 19, 8); c.stroke();
      }
    }
    if (L.kind === 'alpine') {
      c.fillStyle = 'rgba(255,255,255,0.8)';
      for (let i = 0; i < 60; i++) { circ(c, R() * PW, R() * PH, R() * 2 + 0.6); c.fill(); }
    }
  }

  /* market stall / boat / tea canopy — awning difference */
  drawStall(c, L, chg('awning'));

  /* hanging sign — difference: the star */
  drawSign(c, L, chg('sign'));

  /* crates, barrels, sacks */
  drawCrate(c, 392, 384, 46); drawCrate(c, 404, 344, 38); drawCrate(c, 452, 392, 34);
  drawBarrel(c, 118, 398); drawBarrel(c, 152, 406);
  c.fillStyle = '#a87c50'; ell(c, 330, 424, 26, 17); c.fill();
  c.fillStyle = '#8a6238'; ell(c, 330, 412, 12, 7); c.fill();

  /* cat on the crates — difference: present vs slipped away */
  if (!chg('cat')) drawCat(c, 438, 372);

  /* flower pots — difference: blooms vs bare */
  drawPot(c, 66, 402, !chg('flowers'), L.accent2);
  drawPot(c, 196, 428, true, '#ff8fab');
  drawPot(c, 300, 436, true, '#ffd98f');

  /* bucket — difference: it moved */
  drawBucket(c, chg('bucket') ? 516 : 486, 424);

  /* foreground silhouettes: plant leaves bottom corners */
  c.fillStyle = 'rgba(22,14,34,0.55)';
  const leaf = (x, y, a, s) => {
    c.save(); c.translate(x, y); c.rotate(a);
    c.beginPath(); c.moveTo(0, 0);
    c.quadraticCurveTo(16 * s, -26 * s, 4 * s, -58 * s);
    c.quadraticCurveTo(-12 * s, -26 * s, 0, 0); c.fill(); c.restore();
  };
  leaf(10, PH, -0.5, 1.1); leaf(26, PH, -0.15, 0.9); leaf(2, PH, -0.85, 0.8);
  leaf(PW - 8, PH, 0.5, 1.05); leaf(PW - 26, PH, 0.15, 0.85);

  /* warm vignette */
  const vg = c.createRadialGradient(PW / 2, PH / 2, PH * 0.42, PW / 2, PH / 2, PH * 0.95);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(16,8,26,0.34)');
  c.fillStyle = vg; c.fillRect(0, 0, PW, PH);

  c.restore();
}

function drawLantern(c, x, y, r, col) {
  const g = c.createRadialGradient(x, y, 1, x, y, r * 2.6);
  g.addColorStop(0, col + 'cc'); g.addColorStop(0.35, col + '44'); g.addColorStop(1, col + '00');
  c.fillStyle = g; circ(c, x, y, r * 2.6); c.fill();
  c.strokeStyle = 'rgba(30,18,40,0.8)'; c.lineWidth = 1.6;
  line(c, x, y - r - 9, x, y - r + 2);
  c.fillStyle = col; ell(c, x, y, r * 0.82, r); c.fill();
  c.strokeStyle = 'rgba(90,30,20,0.45)'; c.lineWidth = 1.2;
  [-0.45, 0, 0.45].forEach((k) => { ell(c, x, y, Math.abs(r * 0.82 * (1 - Math.abs(k))) + 1, r); c.stroke(); });
  c.fillStyle = '#5a3423';
  c.fillRect(x - r * 0.42, y - r - 3, r * 0.84, 5);
  c.fillRect(x - r * 0.42, y + r - 2, r * 0.84, 5);
  c.strokeStyle = col; c.lineWidth = 2; line(c, x, y + r + 3, x, y + r + 11);
}

function drawBird(c, x, y, col) {
  c.fillStyle = col;
  ell(c, x, y, 13, 9); c.fill();                    // body
  circ(c, x + 11, y - 7, 6.5); c.fill();            // head
  c.fillStyle = '#ffb454';
  c.beginPath(); c.moveTo(x + 16, y - 8); c.lineTo(x + 24, y - 5); c.lineTo(x + 16, y - 3);
  c.closePath(); c.fill();                          // beak
  c.fillStyle = col;
  c.beginPath(); c.moveTo(x - 11, y - 2); c.lineTo(x - 26, y - 10); c.lineTo(x - 22, y + 3);
  c.lineTo(x - 11, y + 4); c.closePath(); c.fill(); // tail
  c.fillStyle = 'rgba(0,0,0,0.22)'; ell(c, x - 1, y - 1, 8, 5); c.fill(); // wing
  c.fillStyle = '#241636'; circ(c, x + 13, y - 8, 1.6); c.fill();         // eye
  c.strokeStyle = 'rgba(30,18,40,0.8)'; c.lineWidth = 1.6;
  line(c, x + 2, y + 8, x + 2, y + 14); line(c, x + 8, y + 8, x + 8, y + 14);
}

function drawStall(c, L, awningChanged) {
  const x = 196, y = 300, w = 150;
  /* posts + counter */
  c.fillStyle = '#4a2e22';
  c.fillRect(x + 6, y - 44, 7, 104); c.fillRect(x + w - 13, y - 44, 7, 104);
  c.fillStyle = '#6e452a'; rr(c, x - 4, y + 34, w + 8, 34, 4); c.fill();
  c.fillStyle = '#57351f'; c.fillRect(x - 4, y + 34, w + 8, 7);
  /* goods: jars, fruit piles, bread */
  const jarCols = ['#e85d75', '#ffb454', '#7fd8c9', '#c9a0e8', '#ffd98f'];
  jarCols.forEach((col, i) => {
    const jx = x + 16 + i * 27;
    c.fillStyle = col; rr(c, jx, y + 8, 18, 26, 5); c.fill();
    c.fillStyle = 'rgba(255,255,255,0.35)'; rr(c, jx + 3, y + 11, 5, 18, 2); c.fill();
    c.fillStyle = '#4a2e22'; c.fillRect(jx + 2, y + 3, 14, 6);
  });
  for (let i = 0; i < 5; i++) {
    c.fillStyle = i % 2 ? '#ff9d5c' : '#e85d75';
    circ(c, x + 22 + i * 13, y + 2 - (i % 2) * 6, 7); c.fill();
  }
  /* awning / sail / canopy — difference: stripe colours swap */
  const colsA = awningChanged ? ['#2f8f83', '#fdf3dd'] : [L.accent2, '#fdf3dd'];
  const ax = x - 14, ay = y - 62, aw = w + 28, ah = 34, stripes = 7;
  for (let i = 0; i < stripes; i++) {
    c.fillStyle = colsA[i % 2];
    const sx = ax + (aw / stripes) * i;
    c.beginPath();
    c.moveTo(sx, ay + 12); c.lineTo(sx + aw / stripes, ay + 12);
    c.lineTo(sx + aw / stripes - 4, ay + ah); c.lineTo(sx + 4, ay + ah);
    c.closePath(); c.fill();
    c.beginPath(); // scalloped hem
    c.arc(sx + aw / stripes / 2, ay + ah, aw / stripes / 2 - 1, 0, Math.PI);
    c.fill();
  }
  c.fillStyle = 'rgba(0,0,0,0.18)'; c.fillRect(ax, ay + ah - 3, aw, 3);
  if (L.kind === 'harbour') { // mast above the sail-stall
    c.strokeStyle = '#4a2e22'; c.lineWidth = 4; line(c, x + w / 2, ay + 10, x + w / 2, ay - 46);
  }
}

function drawSign(c, L, starGone) {
  const x = 312, y = 172;
  c.strokeStyle = 'rgba(30,18,40,0.85)'; c.lineWidth = 3;
  line(c, x + 8, y - 16, x + 8, y); line(c, x + 44, y - 16, x + 44, y);
  c.fillStyle = '#3c2740'; rr(c, x, y, 52, 46, 6); c.fill();
  c.strokeStyle = L.accent; c.lineWidth = 2; rr(c, x + 3, y + 3, 46, 40, 4); c.stroke();
  c.fillStyle = '#ffe9bd';
  c.font = 'bold 15px Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText(L.sign, x + 26, y + 16);
  if (!starGone) { // the little star under the word
    c.fillStyle = L.accent;
    c.save(); c.translate(x + 26, y + 34); c.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + i * Math.PI / 5, rad = i % 2 ? 3.4 : 7.5;
      const px = Math.cos(a) * rad, py = Math.sin(a) * rad;
      i ? c.lineTo(px, py) : c.moveTo(px, py);
    }
    c.closePath(); c.fill(); c.restore();
  } else {
    c.fillStyle = 'rgba(255,233,189,0.5)';
    c.font = 'italic 10px Georgia, serif';
    c.fillText('· · ·', x + 26, y + 34);
  }
  /* second small sign, same in both */
  c.fillStyle = '#2e4a5c'; rr(c, 462, 238, 76, 30, 5); c.fill();
  c.strokeStyle = 'rgba(255,220,160,0.7)'; c.lineWidth = 1.6; rr(c, 465, 241, 70, 24, 4); c.stroke();
  c.fillStyle = '#ffe9bd'; c.font = 'bold 12px Georgia, serif';
  c.fillText(L.sign2, 500, 254);
}

function drawCrate(c, x, y, s) {
  c.fillStyle = '#8a6238'; c.fillRect(x, y, s, s * 0.82);
  c.fillStyle = '#a87c50'; c.fillRect(x + 3, y + 3, s - 6, s * 0.82 - 6);
  c.strokeStyle = '#6e4a26'; c.lineWidth = 3;
  c.strokeRect(x + 2, y + 2, s - 4, s * 0.82 - 4);
  line(c, x + 2, y + 2, x + s - 2, y + s * 0.82 - 2);
  line(c, x + s - 2, y + 2, x + 2, y + s * 0.82 - 2);
}
function drawBarrel(c, x, y) {
  c.fillStyle = '#7a5230'; ell(c, x, y, 19, 26); c.fill();
  c.fillStyle = '#96683c'; ell(c, x - 4, y, 12, 24); c.fill();
  c.strokeStyle = '#3c2740'; c.lineWidth = 3;
  [-14, 0, 14].forEach((dy) => { c.beginPath(); c.ellipse(x, y + dy, 18.5, 6, 0, 0, Math.PI); c.stroke(); });
  c.fillStyle = '#a87c50'; ell(c, x, y - 25, 15, 5); c.fill();
}
function drawCat(c, x, y) {
  c.fillStyle = '#2c2038';
  ell(c, x, y + 8, 21, 14); c.fill();                 // loaf body
  circ(c, x + 15, y - 6, 11); c.fill();               // head
  c.beginPath();                                       // ears
  c.moveTo(x + 6, y - 13); c.lineTo(x + 8, y - 23); c.lineTo(x + 14, y - 15);
  c.moveTo(x + 17, y - 15); c.lineTo(x + 23, y - 23); c.lineTo(x + 25, y - 12);
  c.closePath(); c.fill();
  c.strokeStyle = '#2c2038'; c.lineWidth = 6; c.lineCap = 'round';
  c.beginPath(); c.moveTo(x - 19, y + 10);
  c.quadraticCurveTo(x - 36, y + 4, x - 32, y - 14); c.stroke(); // tail
  c.strokeStyle = 'rgba(255,220,170,0.75)'; c.lineWidth = 1.6;
  line(c, x + 20, y - 4, x + 30, y - 6); line(c, x + 20, y - 1, x + 30, y + 1); // whiskers
  c.fillStyle = '#ffd98f';
  ell(c, x + 11, y - 7, 2.2, 3); c.fill(); ell(c, x + 19, y - 7, 2.2, 3); c.fill(); // eyes
  c.fillStyle = '#ff8fab'; circ(c, x + 15, y - 2, 1.8); c.fill();                  // nose
}
function drawPot(c, x, y, blooms, col) {
  c.fillStyle = '#2e6b4f';
  for (let i = -2; i <= 2; i++) {
    c.save(); c.translate(x, y - 8); c.rotate(i * 0.42);
    c.beginPath(); c.moveTo(0, 0);
    c.quadraticCurveTo(7, -18, 2, -34);
    c.quadraticCurveTo(-6, -16, 0, 0); c.fill(); c.restore();
  }
  if (blooms) {
    const spots = [[-14, -30], [0, -40], [14, -30], [-7, -22], [8, -20]];
    spots.forEach(([dx, dy]) => {
      c.fillStyle = col;
      for (let p = 0; p < 5; p++) {
        const a = p * Math.PI * 2 / 5;
        circ(c, x + dx + Math.cos(a) * 5, y + dy + Math.sin(a) * 5, 4.6); c.fill();
      }
      c.fillStyle = '#fff3cf'; circ(c, x + dx, y + dy, 3.2); c.fill();
    });
  }
  c.fillStyle = '#b35a3c';
  c.beginPath(); c.moveTo(x - 17, y - 6); c.lineTo(x + 17, y - 6);
  c.lineTo(x + 12, y + 22); c.lineTo(x - 12, y + 22); c.closePath(); c.fill();
  c.fillStyle = '#c96a48'; c.fillRect(x - 19, y - 12, 38, 8);
}
function drawBucket(c, x, y) {
  c.fillStyle = '#5d7d94';
  c.beginPath(); c.moveTo(x - 15, y - 14); c.lineTo(x + 15, y - 14);
  c.lineTo(x + 11, y + 16); c.lineTo(x - 11, y + 16); c.closePath(); c.fill();
  c.fillStyle = '#7d9db4'; c.fillRect(x - 15, y - 14, 8, 29);
  c.strokeStyle = '#33475e'; c.lineWidth = 2.4;
  c.beginPath(); c.arc(x, y - 14, 14, Math.PI, 0); c.stroke();
  c.fillStyle = '#bfe6f2'; ell(c, x, y - 14, 14, 3.6); c.fill();
}

/* ---------------- board rendering ---------------- */
function panelOrigin(i) { return { x: i === 0 ? PANEL.lx : PANEL.rx, y: PANEL.y }; }

function drawBoard(now) {
  ctx.clearRect(0, 0, W, H);
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#2a1c44'); bg.addColorStop(1, '#1c1230');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
  /* faint bunting across the top of the board */
  const cols = ['#ffb454', '#ff6b6b', '#7fd8c9', '#ff8fab', '#ffd98f'];
  for (let s = 0; s < 2; s++) {
    ctx.strokeStyle = 'rgba(255,220,170,0.25)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(-10, 6 + s * 4);
    ctx.quadraticCurveTo(W / 2, 64 + s * 6, W + 10, 2 + s * 4); ctx.stroke();
    for (let i = 0; i < 26; i++) {
      const u = (i + 0.5) / 26;
      const x = -10 + (W + 20) * u;
      const y = (1 - u) * (1 - u) * (6 + s * 4) + 2 * (1 - u) * u * (64 + s * 6) + u * u * (2 + s * 4);
      ctx.fillStyle = cols[(i + s * 2) % cols.length] + 'aa';
      ctx.beginPath(); ctx.moveTo(x - 9, y); ctx.lineTo(x + 9, y); ctx.lineTo(x, y + 16);
      ctx.closePath(); ctx.fill();
    }
  }

  /* title strip inside the board */
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffe9bd'; ctx.font = 'bold 34px Georgia, serif';
  ctx.fillText(level().name, 36, 62);
  ctx.fillStyle = '#cdbb96'; ctx.font = 'italic 19px Georgia, serif';
  ctx.fillText(level().sub, 38, 96);

  /* remaining counter, big and unmissable */
  const rem = remaining();
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(255,160,60,0.14)';
  rr(ctx, W / 2 - 150, 30, 300, 92, 16); ctx.fill();
  ctx.strokeStyle = '#ffb454'; ctx.lineWidth = 2; rr(ctx, W / 2 - 150, 30, 300, 92, 16); ctx.stroke();
  ctx.fillStyle = '#ffcf87'; ctx.font = 'bold 52px Georgia, serif';
  ctx.fillText(String(rem), W / 2 - 78, 78);
  ctx.textAlign = 'left'; ctx.fillStyle = '#ffe9bd'; ctx.font = '20px Georgia, serif';
  ctx.fillText(rem === 1 ? 'difference' : 'differences', W / 2 - 38, 64);
  ctx.fillText('still to find', W / 2 - 38, 92);

  /* found pips */
  const total = level().diffs.length;
  const pipW = 26, startX = W / 2 - (total * pipW) / 2;
  for (let i = 0; i < total; i++) {
    const x = startX + i * pipW + pipW / 2;
    if (i < found.size) {
      ctx.fillStyle = '#4fc4a8'; circ(ctx, x, 142, 9); ctx.fill();
      ctx.strokeStyle = '#173d33'; ctx.lineWidth = 2.4;
      line(ctx, x - 4.5, 142, x - 1, 146); line(ctx, x - 1, 146, x + 5, 137);
    } else {
      ctx.strokeStyle = 'rgba(255,220,170,0.55)'; ctx.lineWidth = 2;
      circ(ctx, x, 142, 9); ctx.stroke();
      ctx.fillStyle = 'rgba(255,220,170,0.5)'; ctx.font = '13px Georgia, serif'; ctx.textAlign = 'center';
      ctx.fillText('?', x, 143);
    }
  }

  /* score / time / mistakes, right side */
  ctx.textAlign = 'right'; ctx.fillStyle = '#ffe9bd'; ctx.font = 'bold 26px Georgia, serif';
  ctx.fillText('Score ' + score, W - 36, 56);
  ctx.font = '19px Georgia, serif'; ctx.fillStyle = '#cdbb96';
  ctx.fillText('Time ' + fmtTime(elapsed + penaltySec) + '   ·   Mistakes ' + misses + '   ·   Hints ' + hints, W - 36, 90);
  ctx.fillStyle = '#a99574'; ctx.font = 'italic 16px Georgia, serif';
  ctx.fillText('click either picture to ring a change', W - 36, 118);

  /* panels */
  const shakeX = shake > 0 ? Math.sin(now / 28) * 7 * shake : 0;
  for (let i = 0; i < 2; i++) {
    const o = panelOrigin(i);
    ctx.save();
    ctx.translate(o.x + shakeX, o.y);
    ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = 24; ctx.shadowOffsetY = 10;
    ctx.fillStyle = '#120b20'; rr(ctx, 0, 0, PANEL.w, PANEL.h, 14); ctx.fill();
    ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
    paintScene(ctx, level(), i, now);
    ctx.strokeStyle = 'rgba(255,205,130,0.65)'; ctx.lineWidth = 2.4;
    rr(ctx, 1, 1, PANEL.w - 2, PANEL.h - 2, 14); ctx.stroke();
    /* caption chip */
    ctx.fillStyle = 'rgba(18,11,32,0.78)'; rr(ctx, 12, 12, i === 0 ? 118 : 132, 30, 15); ctx.fill();
    ctx.strokeStyle = 'rgba(255,205,130,0.5)'; ctx.lineWidth = 1.4;
    rr(ctx, 12, 12, i === 0 ? 118 : 132, 30, 15); ctx.stroke();
    ctx.fillStyle = '#ffe9bd'; ctx.font = 'bold 16px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText(i === 0 ? 'ORIGINAL' : 'SHIFTED', 12 + (i === 0 ? 59 : 66), 28);
    ctx.restore();

    /* markers on found differences, both panels */
    level().diffs.forEach((d) => {
      if (!found.has(d.id)) return;
      const pulse = 1 + Math.sin(now / 320) * 0.045;
      ctx.save(); ctx.translate(o.x + shakeX + d.x, o.y + d.y);
      ctx.strokeStyle = 'rgba(20,40,30,0.85)'; ctx.lineWidth = 7;
      circ(ctx, 0, 0, d.r * pulse); ctx.stroke();
      ctx.strokeStyle = '#3fe0b0'; ctx.lineWidth = 4;
      circ(ctx, 0, 0, d.r * pulse); ctx.stroke();
      ctx.fillStyle = '#3fe0b0'; circ(ctx, d.r * pulse * 0.72, -d.r * pulse * 0.72, 10); ctx.fill();
      ctx.strokeStyle = '#0e2e24'; ctx.lineWidth = 2.6;
      line(ctx, d.r * pulse * 0.72 - 4.5, -d.r * pulse * 0.72, d.r * pulse * 0.72 - 1, -d.r * pulse * 0.72 + 4);
      line(ctx, d.r * pulse * 0.72 - 1, -d.r * pulse * 0.72 + 4, d.r * pulse * 0.72 + 5, -d.r * pulse * 0.72 - 4);
      ctx.restore();
    });
  }

  /* hint pulse */
  if (hintPulse && now - hintPulse.at < 2200) {
    const k = (now - hintPulse.at) / 2200;
    for (let i = 0; i < 2; i++) {
      const o = panelOrigin(i);
      ctx.save(); ctx.translate(o.x + hintPulse.x, o.y + hintPulse.y);
      ctx.strokeStyle = 'rgba(255,210,90,' + (1 - k) + ')'; ctx.lineWidth = 4;
      circ(ctx, 0, 0, 18 + k * 52); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,240,200,' + (0.9 - k * 0.6) + ')';
      circ(ctx, 0, 0, 12 + Math.sin(now / 140) * 3); ctx.stroke();
      ctx.restore();
    }
  }

  /* wrong-click flash */
  if (flash && now - flash.at < 650) {
    const k = (now - flash.at) / 650;
    const o = panelOrigin(flash.panel);
    ctx.save(); ctx.translate(o.x + flash.x, o.y + flash.y);
    ctx.strokeStyle = 'rgba(255,90,90,' + (1 - k) + ')'; ctx.lineWidth = 4;
    const s = 13;
    line(ctx, -s, -s, s, s); line(ctx, s, -s, -s, s);
    circ(ctx, 0, 0, 20 + k * 16); ctx.stroke();
    ctx.restore();
  }

  /* ripples + sparks */
  ripples = ripples.filter((r) => now - r.at < 700);
  ripples.forEach((r) => {
    const k = (now - r.at) / 700;
    for (let i = 0; i < 2; i++) {
      const o = panelOrigin(i);
      ctx.strokeStyle = 'rgba(63,224,176,' + (1 - k) + ')'; ctx.lineWidth = 3;
      circ(ctx, o.x + r.x, o.y + r.y, 10 + k * 46); ctx.stroke();
    }
  });
  sparks = sparks.filter((s) => now - s.at < 900);
  sparks.forEach((s) => {
    const dt = (now - s.at) / 1000;
    ctx.fillStyle = s.col;
    circ(ctx, s.x + s.vx * dt, s.y + s.vy * dt + 130 * dt * dt, 3.2); ctx.fill();
  });

  /* keyboard lens */
  if (lens.shown && !won) {
    for (let i = 0; i < 2; i++) {
      const o = panelOrigin(i);
      ctx.save(); ctx.translate(o.x + lens.x, o.y + lens.y);
      ctx.strokeStyle = i === lens.panel ? '#ffd27a' : 'rgba(255,210,122,0.4)';
      ctx.lineWidth = i === lens.panel ? 3 : 2;
      circ(ctx, 0, 0, 24); ctx.stroke();
      line(ctx, -34, 0, -26, 0); line(ctx, 26, 0, 34, 0);
      line(ctx, 0, -34, 0, -26); line(ctx, 0, 26, 0, 34);
      ctx.fillStyle = '#ffd27a'; circ(ctx, 0, 0, 2.6); ctx.fill();
      ctx.restore();
    }
  }

  /* drifting fireflies over the board, and a soft hover ring that
     mirrors itself into the other picture so eyes can compare spots */
  const fr = rng(2026);
  for (let i = 0; i < 26; i++) {
    const bx = fr() * W, by = 130 + fr() * (H - 170), ph = fr() * 6.28;
    const fx = bx + Math.sin(now / 1600 + ph) * 22;
    const fy = by + Math.cos(now / 2100 + ph * 1.7) * 13;
    const tw = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(now / 480 + ph * 3));
    ctx.fillStyle = 'rgba(255,214,130,' + tw + ')';
    circ(ctx, fx, fy, 2.1); ctx.fill();
    ctx.fillStyle = 'rgba(255,190,90,' + tw * 0.22 + ')';
    circ(ctx, fx, fy, 6.5); ctx.fill();
  }
  if (hover && !won) {
    for (let i = 0; i < 2; i++) {
      const o = panelOrigin(i);
      ctx.save(); ctx.translate(o.x + hover.x, o.y + hover.y);
      ctx.strokeStyle = i === hover.panel ? 'rgba(255,233,189,0.85)' : 'rgba(255,233,189,0.35)';
      ctx.lineWidth = 2; ctx.setLineDash([5, 5]);
      circ(ctx, 0, 0, 21); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(255,233,189,0.9)'; circ(ctx, 0, 0, 2); ctx.fill();
      ctx.restore();
    }
  }

  /* footer strip */
  ctx.textAlign = 'left'; ctx.fillStyle = '#a99574'; ctx.font = 'italic 16px Georgia, serif';
  ctx.fillText('Scene ' + (levelIdx + 1) + ' of 3 · ' + found.size + ' of ' + total + ' found', 36, H - 26);
  ctx.textAlign = 'right';
  ctx.fillText('wrong guess −25 pts · hint −60 pts', W - 36, H - 26);

  if (won) drawWin(now);
}

function drawWin(now) {
  ctx.fillStyle = 'rgba(16,9,30,0.66)'; ctx.fillRect(0, 0, W, H);
  /* confetti lanterns */
  const cols = ['#ffb454', '#ff6b6b', '#7fd8c9', '#ff8fab', '#ffd98f', '#3fe0b0'];
  const R = rng(7);
  for (let i = 0; i < 90; i++) {
    const x = R() * W, speed = 26 + R() * 60, y = ((R() * H + now / 1000 * speed) % (H + 30)) - 15;
    ctx.fillStyle = cols[i % cols.length];
    ctx.save(); ctx.translate(x, y); ctx.rotate(R() * 6 + now / 900);
    ctx.fillRect(-5, -3, 10, 6); ctx.restore();
  }
  const bw = 620, bh = 330, bx = (W - bw) / 2, by = (H - bh) / 2;
  ctx.fillStyle = '#241738'; rr(ctx, bx, by, bw, bh, 22); ctx.fill();
  ctx.strokeStyle = '#ffb454'; ctx.lineWidth = 3; rr(ctx, bx, by, bw, bh, 22); ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffcf87'; ctx.font = 'bold 46px Georgia, serif';
  ctx.fillText('Every shift spotted!', W / 2, by + 74);
  ctx.fillStyle = '#ffe9bd'; ctx.font = '21px Georgia, serif';
  ctx.fillText(level().name + ' complete — all ' + level().diffs.length + ' differences ringed.', W / 2, by + 118);
  ctx.font = 'bold 30px Georgia, serif'; ctx.fillStyle = '#3fe0b0';
  ctx.fillText('Score ' + score, W / 2, by + 172);
  ctx.font = '19px Georgia, serif'; ctx.fillStyle = '#cdbb96';
  ctx.fillText('Time ' + fmtTime(elapsed + penaltySec) + '  ·  Mistakes ' + misses + '  ·  Hints used ' + (3 - hints), W / 2, by + 208);
  const stars = misses === 0 && hints === 3 ? '★★★  flawless eyes' : misses <= 2 ? '★★☆  sharp eyes' : '★☆☆  found them all';
  ctx.fillStyle = '#ffd27a'; ctx.font = '26px Georgia, serif';
  ctx.fillText(stars, W / 2, by + 252);
  ctx.fillStyle = '#a99574'; ctx.font = 'italic 17px Georgia, serif';
  ctx.fillText(levelIdx < 2 ? 'Press N or click a scene below for the next picture · R to replay' : 'All three scenes done — press 1 to play again', W / 2, by + 294);
}

function fmtTime(sec) {
  sec = Math.max(0, Math.floor(sec));
  return Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0');
}

/* ---------------- sound (WebAudio, generated) ---------------- */
function tone(freq, dur, type, gain, when) {
  if (!soundOn) return;
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    const t0 = audio.currentTime + (when || 0);
    const o = audio.createOscillator(), g = audio.createGain();
    o.type = type || 'sine'; o.frequency.value = freq;
    g.gain.setValueAtTime(gain || 0.12, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g).connect(audio.destination);
    o.start(t0); o.stop(t0 + dur + 0.02);
  } catch (e) { /* sound is optional */ }
}
const sfx = {
  found() { tone(660, 0.16, 'sine', 0.14); tone(880, 0.22, 'sine', 0.12, 0.09); tone(1320, 0.3, 'triangle', 0.08, 0.18); },
  wrong() { tone(160, 0.22, 'sawtooth', 0.06); tone(120, 0.26, 'sawtooth', 0.05, 0.08); },
  hint() { tone(1046, 0.18, 'triangle', 0.1); tone(1568, 0.24, 'triangle', 0.07, 0.1); },
  win() { [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.34, 'triangle', 0.12, i * 0.13)); },
};

/* ---------------- play ---------------- */
function mark(panel, x, y) {
  if (won || frozen) return;
  if (!startedAt) startedAt = performance.now();
  const now = performance.now();
  const hit = level().diffs.find((d) =>
    !found.has(d.id) && Math.hypot(d.x - x, d.y - y) <= Math.max(d.r, 30));
  if (hit) {
    found.add(hit.id);
    const gained = 100 + Math.max(0, 40 - Math.floor(elapsed / 6));
    score += gained;
    ripples.push({ x: hit.x, y: hit.y, at: now });
    const o = panelOrigin(panel);
    const cols = ['#ffb454', '#3fe0b0', '#ff8fab', '#ffd98f'];
    for (let i = 0; i < 22; i++) {
      const a = Math.random() * Math.PI * 2, v = 60 + Math.random() * 150;
      sparks.push({ x: o.x + hit.x, y: o.y + hit.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 70, at: now, col: cols[i % 4] });
    }
    sfx.found();
    if (remaining() === 0) {
      won = true; playing = false; completed.add(levelIdx);
      score += Math.max(0, 300 - Math.floor(elapsed + penaltySec) * 2);
      sfx.win();
      setMsg('Scene complete! ' + (levelIdx < 2 ? 'Press N for the next scene.' : 'All three scenes complete.'));
    } else {
      setMsg('Found — ' + hit.label + '. +' + gained + ' · ' + remaining() + ' to go.');
    }
  } else {
    const already = level().diffs.some((d) => found.has(d.id) && Math.hypot(d.x - x, d.y - y) <= Math.max(d.r, 30));
    if (already) { setMsg('That one is already ringed — keep looking.'); return; }
    misses++; score = Math.max(0, score - 25); penaltySec += 5;
    shake = 1; flash = { panel, x, y, at: now };
    sfx.wrong();
    setMsg('Nothing shifted there. −25 points, +5 seconds.');
  }
  syncHud();
}

function useHint() {
  if (won || hints <= 0 || remaining() === 0) return;
  const left = level().diffs.filter((d) => !found.has(d.id));
  const d = left[Math.floor(Math.random() * left.length)];
  hints--; score = Math.max(0, score - 60);
  hintPulse = { x: d.x, y: d.y, at: performance.now() };
  lens = { x: d.x, y: d.y, panel: 0, shown: true };
  sfx.hint();
  setMsg('A lantern glows near one change… (−60)');
  syncHud();
}

cv.addEventListener('pointerdown', (e) => {
  const rect = cv.getBoundingClientRect();
  const x = (e.clientX - rect.left) * (W / rect.width);
  const y = (e.clientY - rect.top) * (H / rect.height);
  for (let i = 0; i < 2; i++) {
    const o = panelOrigin(i);
    if (x >= o.x && x <= o.x + PANEL.w && y >= o.y && y <= o.y + PANEL.h) {
      lens = { x: x - o.x, y: y - o.y, panel: i, shown: false };
      mark(i, x - o.x, y - o.y);
      return;
    }
  }
});

cv.addEventListener('pointermove', (e) => {
  const rect = cv.getBoundingClientRect();
  const x = (e.clientX - rect.left) * (W / rect.width);
  const y = (e.clientY - rect.top) * (H / rect.height);
  hover = null;
  for (let i = 0; i < 2; i++) {
    const o = panelOrigin(i);
    if (x >= o.x && x <= o.x + PANEL.w && y >= o.y && y <= o.y + PANEL.h) {
      hover = { x: x - o.x, y: y - o.y, panel: i };
    }
  }
});
cv.addEventListener('pointerleave', () => { hover = null; });

document.addEventListener('keydown', (e) => {
  const k = e.key;
  if (k === 'h' || k === 'H') { useHint(); return; }
  if (k === 'r' || k === 'R') { startLevel(levelIdx, true); return; }
  if (k === 'n' || k === 'N') { if (levelIdx < 2) startLevel(levelIdx + 1, true); return; }
  if (k >= '1' && k <= '3') { startLevel(Number(k) - 1, true); return; }
  if (k === 'Tab') { e.preventDefault(); lens.panel = 1 - lens.panel; lens.shown = true; return; }
  const step = e.shiftKey ? 4 : 16;
  if (k.startsWith('Arrow')) {
    e.preventDefault(); lens.shown = true;
    if (k === 'ArrowLeft') lens.x -= step;
    if (k === 'ArrowRight') lens.x += step;
    if (k === 'ArrowUp') lens.y -= step;
    if (k === 'ArrowDown') lens.y += step;
    lens.x = Math.max(8, Math.min(PANEL.w - 8, lens.x));
    lens.y = Math.max(8, Math.min(PANEL.h - 8, lens.y));
  }
  if (k === 'Enter' || k === ' ') {
    e.preventDefault(); lens.shown = true;
    mark(lens.panel, lens.x, lens.y);
  }
});

/* level buttons */
const levelsEl = $('levels');
LEVELS.forEach((L, i) => {
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'ghost';
  b.addEventListener('click', () => startLevel(i, true));
  levelsEl.appendChild(b);
});
$('hintBtn').addEventListener('click', useHint);
$('restartBtn').addEventListener('click', () => startLevel(levelIdx, true));
$('soundBtn').addEventListener('click', () => {
  soundOn = !soundOn;
  $('soundBtn').textContent = 'Sound: ' + (soundOn ? 'on' : 'off');
  if (soundOn) sfx.hint();
});

/* ---------------- screenshot / demo states ----------------
   ?shot=cover|harbour|alpine|win stages a real mid-game board so the
   screenshots are honest renders of play, markers and counter included. */
function stageShot(kind) {
  frozen = true;
  const preset = {
    cover:   { level: 0, foundIds: ['lantern', 'cat', 'awning'], score: 340, misses: 1, hints: 3, time: 74 },
    harbour: { level: 1, foundIds: ['moon', 'sign', 'flowers'], score: 310, misses: 2, hints: 2, time: 96 },
    alpine:  { level: 2, foundIds: ['window', 'bird', 'bucket', 'flag'], score: 455, misses: 1, hints: 3, time: 121 },
    win:     { level: 0, foundIds: null, score: 1180, misses: 2, hints: 2, time: 168 },
  }[kind];
  if (!preset) return;
  levelIdx = preset.level;
  found = new Set(preset.foundIds || level().diffs.map((d) => d.id));
  score = preset.score; misses = preset.misses; hints = preset.hints;
  elapsed = preset.time; penaltySec = preset.misses * 5;
  if (kind === 'win') { won = true; playing = false; completed.add(0); }
  lens = { x: 392, y: 128, panel: 1, shown: false };
  setMsg(kind === 'win' ? 'Scene complete!' : 'Found a few — ' + remaining() + ' differences still hiding.');
  syncHud();
}

/* ---------------- main loop ---------------- */
let lastTick = performance.now();
function frame(now) {
  const dt = (now - lastTick) / 1000; lastTick = now;
  if (playing && startedAt && !frozen) {
    elapsed += dt;
    $('clock').textContent = fmtTime(elapsed + penaltySec);
  }
  if (shake > 0) shake = Math.max(0, shake - dt * 2.6);
  drawBoard(now);
  requestAnimationFrame(frame);
}

startLevel(0, false);
if (params.get('shot')) stageShot(params.get('shot'));
else if (params.get('level')) startLevel(Math.min(2, Math.max(0, Number(params.get('level')) - 1)), false);
$('clock').textContent = fmtTime(elapsed + penaltySec);
requestAnimationFrame(frame);
