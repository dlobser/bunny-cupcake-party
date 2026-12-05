'use strict';
// The secret moon. Reached by the rocket in the top-right corner of the yard.
// Sarah wears a space helmet, picks glowing moon flowers (they grow back), feeds
// them to friendly dinosaurs, or brings 3 to the witches' cauldron. Each brew
// casts a different 10-second spell (flying broom, fireworks, giant Sarah, pony,
// kitten, rainbows everywhere). The witches dance when she's near. One random
// animal friend can ride along in the rocket. The rocket takes her back to Earth
// exactly where she left off.

const MOON = { W: 1800, H: 1300, cx: 900, cy: 650, rx: 820, ry: 580 };
const MOON_ROCKET = { x: 360, y: 640 };
const WITCH_HOUSE = { x: 1360, y: 360 };   // front-bottom centre of the cottage
const CAULDRON = { x: 1230, y: 480 };
const CRATERS = [
  { x: 660, y: 400, rx: 95, ry: 55 }, { x: 930, y: 760, rx: 85, ry: 50 },
  { x: 1500, y: 940, rx: 100, ry: 58 }, { x: 520, y: 960, rx: 72, ry: 42 }, { x: 1120, y: 1040, rx: 60, ry: 36 },
];
const MOON_FLOWER_COLORS = ['#7ef9ff', '#ff9cf0', '#c9a6ff', '#fff59a'];
const DINO_DEFS = {
  bronto: { home: { x: 1080, y: 880 }, r: 100, h: 165, mouth: [84, -146], sound: 'hoot', speed: 40 },
  trex: { home: { x: 640, y: 1060 }, r: 76, h: 120, mouth: [52, -92], sound: 'rawr', speed: 48 },
  trike: { home: { x: 1480, y: 700 }, r: 76, h: 80, mouth: [62, -36], sound: 'rawr', speed: 44 },
};
const DINO_COL = { bronto: ['#86d1a7', '#c9efd6', '#62b487'], trex: ['#f6a35b', '#ffd9b0', '#e0853a'], trike: ['#b49ae9', '#e3d6ff', '#9278d6'] };
const WITCH_DEFS = [
  { home: { x: 1120, y: 525 }, dress: '#7b4fc9', hair: '#ff8a3d', hat: '#4a2f7a' },
  { home: { x: 1340, y: 545 }, dress: '#2fa39a', hair: '#3a2a22', hat: '#1f5f5a' },
  { home: { x: 1230, y: 600 }, dress: '#d94f9a', hair: '#ffd23f', hat: '#7a1f55' },
];

// The witches' spells, one per brew. The first brew is always the broom; after that they come in a shuffled order.
const SPELLS = ['broom', 'fireworks', 'giant', 'horse', 'cat', 'rainbow'];
const SPELL_DUR = 10;
const RAINBOW_SPOTS = [
  { x: 640, y: 560, r: 90 }, { x: 1010, y: 470, r: 110 }, { x: 1560, y: 560, r: 80 }, { x: 800, y: 940, r: 95 },
  { x: 1280, y: 880, r: 105 }, { x: 560, y: 790, r: 70 }, { x: 1120, y: 660, r: 75 }, { x: 1530, y: 1060, r: 70 }, { x: 900, y: 300, r: 70 },
];
const FW_COLORS = ['#ff5c8a', '#ffd23f', '#7ef9ff', '#9dffb0', '#c9a6ff', '#ff9f43', '#ffffff'];

const inMoonEllipse = (x, y, k = 1) => ((x - MOON.cx) / MOON.rx) ** 2 + ((y - MOON.cy) / MOON.ry) ** 2 < k * k;

const MOON_FLOWER_SPOTS = (() => {
  const r = mulberry32(77), out = [];
  for (let i = 0; i < 800 && out.length < 18; i++) {
    const x = MOON.cx + (r() - 0.5) * MOON.rx * 1.8, y = MOON.cy + (r() - 0.5) * MOON.ry * 1.8;
    if (!inMoonEllipse(x, y, 0.82)) continue;
    if (CRATERS.some(c => ((x - c.x) / (c.rx + 30)) ** 2 + ((y - c.y) / (c.ry + 30)) ** 2 < 1)) continue;
    if (Math.hypot(x - CAULDRON.x, y - CAULDRON.y) < 110 || Math.hypot(x - MOON_ROCKET.x, y - MOON_ROCKET.y) < 130) continue;
    if (x > WITCH_HOUSE.x - 110 && x < WITCH_HOUSE.x + 110 && y > WITCH_HOUSE.y - 90 && y < WITCH_HOUSE.y + 40) continue;
    if (out.some(o => Math.hypot(o.x - x, o.y - y) < 110)) continue;
    out.push({ x, y });
  }
  return out;
})();

const MOON_TWINKLES = (() => {
  const r = mulberry32(31), out = [];
  while (out.length < 40) {
    const x = r() * MOON.W, y = r() * MOON.H;
    if (!inMoonEllipse(x, y, 1.06)) out.push({ x, y, p: r() * 6 });
  }
  return out;
})();

function moonObstacles() {
  const o = [{ t: 'notEllipse', x: MOON.cx, y: MOON.cy, rx: MOON.rx - 30, ry: MOON.ry - 30 }];
  for (const c of CRATERS) o.push({ t: 'ellipse', x: c.x, y: c.y, rx: c.rx - 12, ry: c.ry - 12 });
  o.push({ t: 'rect', x: WITCH_HOUSE.x - 85, y: WITCH_HOUSE.y - 50, w: 170, h: 50 });
  o.push({ t: 'circle', x: CAULDRON.x, y: CAULDRON.y - 6, r: 30 });
  o.push({ t: 'circle', x: MOON_ROCKET.x, y: MOON_ROCKET.y - 14, r: 30 });
  return o;
}

function makeMoon() {
  return {
    basket: [], brewing: false, dancing: false, hint: null, hintCD: 0,
    spell: null, spellOut: null, spellQ: [], spellsCast: 0, lastSpell: null, fw: [], fwT: 0, flash: null, stompPh: 0, meowT: 3,
    rocket: { lift: 0, shake: 0, door: 0, flame: false },
    flowers: MOON_FLOWER_SPOTS.map((s, i) => ({ x: s.x, y: s.y, g: 1, ci: i % 4 })),
    dinos: Object.keys(DINO_DEFS).map(k => {
      const d = DINO_DEFS[k];
      return { kind: k, def: d, x: d.home.x, y: d.home.y, facing: k === 'trike' ? -1 : 1, walk: 0, moving: false, tx: null, wait: rand(0, 3), happyT: 0, cd: 0, lift: 0, t: rand(0, 10),
        size: 1, sizeFrom: 1, growT: -9, col: null, hue: null };
    }),
    witches: WITCH_DEFS.map((w, i) => ({ ...w, x: w.home.x, y: w.home.y, facing: i % 2 ? -1 : 1, t: rand(0, 10), dance: 0, lift: 0, party: 0, flipT: 0 })),
  };
}

const earthMusic = () => (G.phase === 'party' ? 'party' : G.phase === 'bedtime' ? 'night' : 'day');
function keepOnMoon(p) {
  const ex = (p.x - MOON.cx) / (MOON.rx - 46), ey = (p.y - MOON.cy) / (MOON.ry - 46), k = Math.hypot(ex, ey);
  if (k > 1) { p.x = MOON.cx + (p.x - MOON.cx) / k; p.y = MOON.cy + (p.y - MOON.cy) / k; }
}

// ------------------------------------------------------------------ planets
function drawEarthPlanet(c, x, y, r, t = 0) {
  c.save();
  const gl = c.createRadialGradient(x, y, r * 0.9, x, y, r * 1.35);
  gl.addColorStop(0, 'rgba(120,200,255,0.45)'); gl.addColorStop(1, 'rgba(120,200,255,0)');
  c.fillStyle = gl; c.beginPath(); c.arc(x, y, r * 1.35, 0, TAU); c.fill();
  c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = '#4fa8ef'; c.fill();
  c.save(); c.clip();
  const off = (t * 0.12 % 1) * r * 2.4;
  const wrap = v => ((((v + 1.2 * r) % (2.4 * r)) + 2.4 * r) % (2.4 * r)) - 1.2 * r;
  c.fillStyle = '#6cc66f';
  for (const [cx, cy, rr] of [[-0.45, -0.3, 0.34], [-0.25, -0.1, 0.3], [0.35, 0.25, 0.32], [0.5, 0.05, 0.22], [-0.1, 0.55, 0.22], [0.7, -0.5, 0.2]]) {
    c.beginPath(); c.arc(x + wrap(cx * r + off), y + cy * r, rr * r, 0, TAU); c.fill();
  }
  c.fillStyle = 'rgba(255,255,255,0.75)';
  for (const [cx, cy, rw] of [[-0.2, -0.6, 0.35], [0.3, -0.2, 0.25], [-0.5, 0.35, 0.3], [0.45, 0.6, 0.28]]) {
    c.beginPath(); c.ellipse(x + wrap(cx * r + off * 1.4), y + cy * r, rw * r, 0.07 * r, 0, 0, TAU); c.fill();
  }
  const sh = c.createRadialGradient(x - r * 0.4, y - r * 0.4, r * 0.2, x, y, r * 1.1);
  sh.addColorStop(0, 'rgba(255,255,255,0.15)'); sh.addColorStop(1, 'rgba(10,20,60,0.45)');
  c.fillStyle = sh; c.fillRect(x - r, y - r, r * 2, r * 2);
  c.restore();
  c.strokeStyle = OL; c.lineWidth = Math.max(2, r * 0.035);
  c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke();
  c.restore();
}

function drawMoonPlanet(c, x, y, r) {
  c.save();
  const gl = c.createRadialGradient(x, y, r * 0.9, x, y, r * 1.3);
  gl.addColorStop(0, 'rgba(255,250,220,0.35)'); gl.addColorStop(1, 'rgba(255,250,220,0)');
  c.fillStyle = gl; c.beginPath(); c.arc(x, y, r * 1.3, 0, TAU); c.fill();
  c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = '#e4e1ef'; c.fill();
  c.save(); c.clip();
  c.fillStyle = '#c9c4dc';
  for (const [cx, cy, rr] of [[-0.35, -0.3, 0.2], [0.3, 0.1, 0.26], [-0.1, 0.45, 0.14], [0.45, -0.45, 0.12], [-0.55, 0.25, 0.1]]) {
    c.beginPath(); c.arc(x + cx * r, y + cy * r, rr * r, 0, TAU); c.fill();
  }
  const sh = c.createRadialGradient(x - r * 0.4, y - r * 0.4, r * 0.2, x, y, r * 1.1);
  sh.addColorStop(0, 'rgba(255,255,255,0.2)'); sh.addColorStop(1, 'rgba(60,50,110,0.4)');
  c.fillStyle = sh; c.fillRect(x - r, y - r, r * 2, r * 2);
  c.restore();
  c.strokeStyle = OL; c.lineWidth = Math.max(2, r * 0.03);
  c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke();
  c.restore();
}

function drawRingPlanet(c, x, y, r) {
  c.save();
  c.strokeStyle = '#ffd59a'; c.lineWidth = 7;
  c.beginPath(); c.ellipse(x, y, r * 1.8, r * 0.45, -0.3, Math.PI, TAU); c.stroke();
  setLine(c, 3); ci(c, x, y, r, '#ff9f6b');
  c.fillStyle = 'rgba(255,255,255,0.25)'; c.beginPath(); c.ellipse(x - r * 0.1, y - r * 0.2, r * 0.8, r * 0.18, -0.3, 0, TAU); c.fill();
  c.strokeStyle = '#ffd59a'; c.lineWidth = 7;
  c.beginPath(); c.ellipse(x, y, r * 1.8, r * 0.45, -0.3, 0, Math.PI); c.stroke();
  c.restore();
}

// ------------------------------------------------------------------ moon ground
let moonGround = null, moonGroundScale = 0;
function getMoonGround() {
  const gs = groundScale || 1;
  if (!moonGround || moonGroundScale !== gs) { moonGroundScale = gs; moonGround = renderMoonGround(gs); }
  return moonGround;
}
function renderMoonGround(gs) {
  const cv = document.createElement('canvas');
  cv.width = Math.ceil(MOON.W * gs); cv.height = Math.ceil(MOON.H * gs);
  const c = cv.getContext('2d');
  c.scale(gs, gs);
  const r = mulberry32(21);
  const sky = c.createLinearGradient(0, 0, MOON.W, MOON.H);
  sky.addColorStop(0, '#120f33'); sky.addColorStop(1, '#2a1650');
  c.fillStyle = sky; c.fillRect(0, 0, MOON.W, MOON.H);
  for (let i = 0; i < 6; i++) {
    const x = r() * MOON.W, y = r() * MOON.H, rr = 150 + r() * 250;
    const g = c.createRadialGradient(x, y, 0, x, y, rr);
    g.addColorStop(0, r() < 0.5 ? 'rgba(255,120,220,0.14)' : 'rgba(110,170,255,0.14)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g; c.fillRect(x - rr, y - rr, rr * 2, rr * 2);
  }
  for (let i = 0; i < 420; i++) {
    const x = r() * MOON.W, y = r() * MOON.H, s = r() < 0.9 ? 0.8 + r() * 1.4 : 2.2 + r() * 1.6;
    c.fillStyle = `rgba(255,255,255,${0.45 + r() * 0.55})`;
    c.beginPath(); c.arc(x, y, s, 0, TAU); c.fill();
  }
  drawEarthPlanet(c, 150, 130, 85, 0);
  drawRingPlanet(c, 1690, 1205, 50);

  // the moon's surface
  const glow = c.createRadialGradient(MOON.cx, MOON.cy, MOON.ry * 0.9, MOON.cx, MOON.cy, MOON.rx * 1.1);
  glow.addColorStop(0, 'rgba(255,255,240,0.18)'); glow.addColorStop(1, 'rgba(255,255,240,0)');
  c.fillStyle = glow; c.fillRect(0, 0, MOON.W, MOON.H);
  c.fillStyle = '#dedbea'; c.strokeStyle = OL; c.lineWidth = 4;
  c.beginPath(); c.ellipse(MOON.cx, MOON.cy, MOON.rx, MOON.ry, 0, 0, TAU); c.fill(); c.stroke();
  c.save();
  c.beginPath(); c.ellipse(MOON.cx, MOON.cy, MOON.rx, MOON.ry, 0, 0, TAU); c.clip();
  const shade = c.createRadialGradient(MOON.cx - 260, MOON.cy - 220, 100, MOON.cx, MOON.cy, 950);
  shade.addColorStop(0, 'rgba(255,255,255,0.18)'); shade.addColorStop(1, 'rgba(90,80,140,0.25)');
  c.fillStyle = shade; c.fillRect(0, 0, MOON.W, MOON.H);
  for (let i = 0; i < 40; i++) {
    c.fillStyle = 'rgba(170,165,200,0.22)';
    c.beginPath(); c.ellipse(MOON.cx + (r() - 0.5) * 1500, MOON.cy + (r() - 0.5) * 1050, 40 + r() * 110, 25 + r() * 60, r() * 3, 0, TAU); c.fill();
  }
  let placed = 0;
  for (let i = 0; i < 400 && placed < 70; i++) {   // little decorative craters
    const x = MOON.cx + (r() - 0.5) * 1600, y = MOON.cy + (r() - 0.5) * 1100, s = 7 + r() * 16;
    if (!inMoonEllipse(x, y, 0.92) || CRATERS.some(k => Math.hypot(x - k.x, y - k.y) < k.rx + 30)) continue;
    c.fillStyle = '#c8c3dc'; c.beginPath(); c.ellipse(x, y, s, s * 0.6, 0, 0, TAU); c.fill();
    c.strokeStyle = '#efedf7'; c.lineWidth = 2; c.beginPath(); c.ellipse(x, y, s, s * 0.6, 0, 0.2, Math.PI - 0.2); c.stroke();
    placed++;
  }
  c.restore();
  for (const k of CRATERS) {
    c.fillStyle = '#efedf7'; c.beginPath(); c.ellipse(k.x, k.y + 3, k.rx + 10, k.ry + 8, 0, 0, TAU); c.fill();
    c.fillStyle = '#b5afca'; c.strokeStyle = OL; c.lineWidth = 3;
    c.beginPath(); c.ellipse(k.x, k.y, k.rx, k.ry, 0, 0, TAU); c.fill(); c.stroke();
    c.fillStyle = '#a19abb'; c.beginPath(); c.ellipse(k.x, k.y - k.ry * 0.25, k.rx * 0.82, k.ry * 0.6, 0, 0, TAU); c.fill();
  }
  // landing pad
  c.fillStyle = '#9aa3b5'; c.strokeStyle = OL; c.lineWidth = 3;
  c.beginPath(); c.ellipse(MOON_ROCKET.x, MOON_ROCKET.y + 4, 70, 26, 0, 0, TAU); c.fill(); c.stroke();
  c.strokeStyle = '#ffd23f'; c.lineWidth = 4; c.setLineDash([12, 10]);
  c.beginPath(); c.ellipse(MOON_ROCKET.x, MOON_ROCKET.y + 4, 54, 18, 0, 0, TAU); c.stroke();
  c.setLineDash([]);
  return cv;
}

// ------------------------------------------------------------------ rocket
function drawRocket(c, x, y, o, t) {
  c.save();
  if (o.pad) {
    setLine(c, 3); el(c, x, y + 4, 62, 20, '#9aa3b5'); el(c, x, y + 4, 44, 13, '#7d8799', 0, false);
    for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; ci(c, x + Math.cos(a) * 53, y + 4 + Math.sin(a) * 16, 3, '#ffd23f', false); }
  }
  const lift = o.lift || 0;
  if (!o.noShadow) shadow(c, x, y + 2, 40 * clamp(1 - lift / 600, 0.2, 1));
  const sx = o.shake ? (Math.random() - 0.5) * o.shake * 4 : 0;
  c.translate(x + sx, y - lift);
  setLine(c, 3);
  if (o.flame) {
    const fl = 1 + Math.sin(t * 40) * 0.15 + Math.random() * 0.1;
    c.fillStyle = '#ffb02e'; c.beginPath(); c.moveTo(-17, -8); c.quadraticCurveTo(-12, 40 * fl, 0, 66 * fl); c.quadraticCurveTo(12, 40 * fl, 17, -8); c.closePath(); c.fill();
    c.fillStyle = '#fff3a0'; c.beginPath(); c.moveTo(-9, -8); c.quadraticCurveTo(-6, 22 * fl, 0, 38 * fl); c.quadraticCurveTo(6, 22 * fl, 9, -8); c.closePath(); c.fill();
  }
  c.fillStyle = '#ef4b4b';
  c.beginPath(); c.moveTo(-28, -76); c.lineTo(-54, -16); c.lineTo(-48, 4); c.lineTo(-28, -18); c.closePath(); c.fill(); c.stroke();
  c.beginPath(); c.moveTo(28, -76); c.lineTo(54, -16); c.lineTo(48, 4); c.lineTo(28, -18); c.closePath(); c.fill(); c.stroke();
  const body = () => {
    c.beginPath(); c.moveTo(-30, -14); c.lineTo(-30, -140); c.quadraticCurveTo(-30, -186, 0, -218);
    c.quadraticCurveTo(30, -186, 30, -140); c.lineTo(30, -14); c.quadraticCurveTo(0, -4, -30, -14); c.closePath();
  };
  body(); c.fillStyle = '#f4f6fa'; c.fill();
  c.save(); body(); c.clip();
  c.fillStyle = '#ef4b4b'; c.fillRect(-40, -240, 80, 78); c.fillRect(-40, -62, 80, 12);
  c.fillStyle = 'rgba(255,255,255,0.5)'; c.fillRect(-24, -200, 8, 180);
  c.restore();
  body(); c.stroke();
  // round window, with Sarah's face when she's inside
  c.fillStyle = '#9fd8ff'; c.beginPath(); c.arc(0, -122, 19, 0, TAU); c.fill();
  if (o.pilot) {
    c.save(); c.beginPath(); c.arc(0, -122, 19, 0, TAU); c.clip();
    c.translate(0, -110); c.scale(0.55, 0.55);
    const P = BUNNIES.sarah;
    drawEar(c, -9, -14, -0.25, P); drawEar(c, 9, -14, 0.25, P); setLine(c, 3);
    drawBunnyHead(c, P, 0, 0, { t, eyes: 'happy' });
    c.restore();
  } else {
    c.strokeStyle = 'rgba(255,255,255,0.9)'; c.lineWidth = 3; c.beginPath(); c.arc(0, -122, 12, 3.6, 4.6); c.stroke();
  }
  c.strokeStyle = '#aab4c3'; c.lineWidth = 6; c.beginPath(); c.arc(0, -122, 21, 0, TAU); c.stroke();
  setLine(c, 2.5); c.beginPath(); c.arc(0, -122, 24, 0, TAU); c.stroke();
  // a little porthole up top for the friend who came along
  if (o.pal) {
    c.fillStyle = '#9fd8ff'; c.beginPath(); c.arc(0, -177, 12, 0, TAU); c.fill();
    c.save(); c.beginPath(); c.arc(0, -177, 12, 0, TAU); c.clip();
    c.drawImage(getIcon(o.pal), -15, -194, 30, 30);
    c.restore();
    c.strokeStyle = '#aab4c3'; c.lineWidth = 4; c.beginPath(); c.arc(0, -177, 13.5, 0, TAU); c.stroke();
    setLine(c, 2.5); c.beginPath(); c.arc(0, -177, 15.5, 0, TAU); c.stroke();
  }
  // door
  setLine(c, 3);
  if (o.door > 0.5) { c.fillStyle = '#3a3340'; c.beginPath(); c.roundRect(-14, -78, 28, 54, 9); c.fill(); c.stroke(); }
  else { c.fillStyle = '#d8dde6'; c.beginPath(); c.roundRect(-14, -78, 28, 54, 9); c.fill(); c.stroke(); ci(c, 8, -50, 2.5, '#7d8799', false); }
  c.fillStyle = '#ef4b4b'; c.beginPath(); c.roundRect(-5, -20, 10, 26, 4); c.fill(); c.stroke();
  c.restore();
}

// ------------------------------------------------------------------ moon flowers, dinos, witches
function drawMoonFlower(c, f, t) {
  const g = clamp(f.g, 0, 1);
  c.save(); c.translate(f.x, f.y);
  if (g < 0.15) { c.fillStyle = '#5fd39a'; c.beginPath(); c.ellipse(0, -2, 4, 2.5, 0, 0, TAU); c.fill(); c.restore(); return; }
  const rb = rainbowK();
  const s = 0.35 + g * 0.65, col = rb > 0.5 ? `hsl(${(t * 120 + f.x * 0.4) % 360},95%,72%)` : MOON_FLOWER_COLORS[f.ci];
  c.scale(s, s);
  if (g >= 1) {
    const pulse = 0.8 + Math.sin(t * 3 + f.x) * 0.2;
    const gl = c.createRadialGradient(0, -24, 2, 0, -24, 30);
    gl.addColorStop(0, 'rgba(255,255,255,0.7)'); gl.addColorStop(0.4, col); gl.addColorStop(1, 'rgba(255,255,255,0)');
    c.save(); c.globalAlpha *= 0.45 * pulse; c.fillStyle = gl; c.beginPath(); c.arc(0, -24, 30, 0, TAU); c.fill(); c.restore();
  }
  limb(c, [0, 0, 0, -20], 2.5, '#5fd39a');
  setLine(c, 1.8);
  el(c, -6, -8, 6, 3, '#5fd39a', -0.5); el(c, 6, -10, 6, 3, '#5fd39a', 0.5);
  if (g >= 0.5) {
    const sway = Math.sin(t * 2 + f.y) * 0.1;
    for (let i = 0; i < 6; i++) { const a = (i * TAU) / 6 + sway; el(c, Math.cos(a) * 8, -24 + Math.sin(a) * 8, 6, 4, i % 2 ? col : '#ffffff', a); }
  }
  ci(c, 0, -24, 4.5, '#fff7c2');
  c.restore();
}

const DINO_DRAW = {
  bronto(c, C, B, S, sw, t, happy) {
    for (const [lx, s] of [[-26, -sw], [26, sw]]) limb(c, [lx, -42, lx + s * 4, -5], 12, S);
    c.fillStyle = C;
    c.beginPath(); c.moveTo(-40, -66); c.quadraticCurveTo(-90, -60, -112, -30 + Math.sin(t * 2) * 4); c.quadraticCurveTo(-80, -38, -42, -40); c.closePath(); c.fill(); c.stroke();
    el(c, 0, -58, 56, 32, C);
    el(c, 0, -40, 42, 10, B, 0, false);
    ci(c, -18, -72, 7, S, false); ci(c, 8, -80, 6, S, false); ci(c, 26, -66, 5, S, false);
    for (const [lx, s] of [[-34, sw], [18, -sw]]) { limb(c, [lx, -44, lx + s * 4, -5], 13, C); setLine(c, 3); el(c, lx + s * 4, -4, 9, 5, C); }
    const nb = Math.sin(t * 1.3) * 4;
    limb(c, [34, -70, 52, -100, 60 + nb, -128, 64 + nb, -142], 17, C);
    setLine(c, 3);
    el(c, 72 + nb, -148, 19, 13, C);
    eyeDot(c, 74 + nb, -153, 2.8, happy ? 'happy' : null);
    smile(c, 82 + nb, -144, 4.5);
    el(c, 66 + nb, -143, 4, 2.5, 'rgba(255,130,150,0.5)', 0, false);
    ci(c, 88 + nb, -150, 1.6, OL, false);
  },
  trex(c, C, B, S, sw, t, happy) {
    c.fillStyle = C;
    c.beginPath(); c.moveTo(-18, -66); c.quadraticCurveTo(-60, -60, -86, -34 + Math.sin(t * 2.4) * 4); c.quadraticCurveTo(-56, -42, -16, -40); c.closePath(); c.fill(); c.stroke();
    limb(c, [8, -46, 10 - sw * 4, -6], 13, S); setLine(c, 3); el(c, 12 - sw * 4, -4, 12, 5, S);
    el(c, 2, -62, 30, 27, C, -0.35);
    el(c, 10, -56, 15, 18, B, -0.35, false);
    limb(c, [-6, -46, -8 + sw * 4, -6], 14, C); setLine(c, 3); el(c, -4 + sw * 4, -4, 13, 5.5, C);
    limb(c, [22, -66, 32, -58, 35, -62], 4, C);
    const hb = Math.sin(t * 2) * 2;
    c.save(); c.translate(26, -96 + hb); setLine(c, 3);
    c.fillStyle = C; c.beginPath(); c.roundRect(-16, -22, 50, 36, 15); c.fill(); c.stroke();
    c.beginPath(); c.moveTo(4, 4); c.quadraticCurveTo(18, 14, 32, 2); c.lineWidth = 2.6; c.strokeStyle = OL; c.stroke();
    eyeDot(c, 4, -8, 3.2, happy ? 'happy' : null);
    ci(c, 28, -10, 1.8, OL, false);
    el(c, -3, 2, 5, 3, 'rgba(255,130,150,0.5)', 0, false);
    ci(c, -6, -20, 3, S, false); ci(c, 4, -22, 3, S, false);
    c.restore();
  },
  trike(c, C, B, S, sw, t, happy) {
    for (const [lx, s] of [[-20, -sw], [20, sw]]) limb(c, [lx, -24, lx + s * 3, -4], 10, S);
    c.fillStyle = C;
    c.beginPath(); c.moveTo(-34, -40); c.quadraticCurveTo(-60, -34, -72, -16); c.quadraticCurveTo(-48, -22, -34, -24); c.closePath(); c.fill(); c.stroke();
    el(c, -2, -36, 40, 22, C);
    el(c, -4, -24, 30, 7, B, 0, false);
    for (const [lx, s] of [[-28, sw], [12, -sw]]) { limb(c, [lx, -26, lx + s * 3, -4], 11, C); setLine(c, 3); el(c, lx + s * 3, -3, 8, 4, C); }
    const hb = Math.sin(t * 1.8) * 2;
    c.save(); c.translate(38, -40 + hb);
    blobs(c, [[-4, -12, 16], [6, -20, 12], [-12, -22, 10], [10, -6, 10]], '#d7c6ff', 5);
    setLine(c, 2.5);
    tri(c, 2, -16, 9, -16, 16, -38, '#fff6dd'); tri(c, 12, -12, 18, -12, 28, -32, '#fff6dd');
    setLine(c, 3);
    el(c, 12, -2, 18, 13, C);
    setLine(c, 2.5); tri(c, 25, -8, 30, -7, 33, -18, '#fff6dd');
    eyeDot(c, 12, -6, 2.8, happy ? 'happy' : null);
    smile(c, 22, 4, 4);
    c.restore();
  },
};

// dinos grow a little with every moon flower (up to 1.8x), with a bouncy grow
const DINO_MAX = 1.8;
function dinoScale(d) { return lerp(d.sizeFrom, d.size, easeOutBack(clamp((G.t - d.growT) / 0.6, 0, 1))); }
function newDinoColor(d) {
  const h = d.hue == null ? rand(0, 360) : (d.hue + rand(70, 290)) % 360;   // always clearly different from the last one
  d.hue = h;
  d.col = [`hsl(${h | 0},70%,68%)`, `hsl(${h | 0},85%,88%)`, `hsl(${(h + 25) % 360 | 0},62%,55%)`];
}

function drawDino(c, d, t) {
  const sw = d.moving ? Math.sin(d.walk) : 0, s = dinoScale(d);
  c.save(); c.translate(d.x, d.y);
  shadow(c, 0, 0, (d.kind === 'bronto' ? 72 : 50) * s);
  c.translate(0, -(d.lift || 0) - (d.moving ? Math.abs(Math.sin(d.walk)) * 3 : 0));
  c.scale(d.facing * s, s);
  setLine(c, 3);
  let [C, B, S] = d.col || DINO_COL[d.kind];
  if (rainbowK() > 0.5) { const h = (t * 90 + d.def.home.x * 0.3) % 360; C = `hsl(${h},75%,70%)`; B = `hsl(${h},85%,88%)`; S = `hsl(${(h + 40) % 360},65%,58%)`; }
  DINO_DRAW[d.kind](c, C, B, S, sw, d.t, d.happyT > 0);
  c.restore();
}

function drawWitch(c, w, t) {
  const dancing = w.dance > 0.5;
  const sk = '#ffe0cc', sway = dancing ? Math.sin(w.t * 12) * 3 : Math.sin(w.t * 2) * 1;
  c.save(); c.translate(w.x, w.y);
  shadow(c, 0, 0, 24, 7);
  c.translate(0, -(w.lift || 0) - (w.sit ? 4 : 0)); c.scale(w.facing, 1); setLine(c, 3);   // sitting: on a chair, legs hidden
  c.fillStyle = w.hair;
  c.beginPath(); c.moveTo(-18, -86); c.quadraticCurveTo(-32, -60, -20, -46); c.lineTo(20, -46); c.quadraticCurveTo(32, -60, 18, -86); c.closePath(); c.fill(); c.stroke();
  if (!w.sit) for (const lx of [-7, 7]) {
    limb(c, [lx, -20, lx, -6], 6, '#ffffff');
    c.strokeStyle = '#7b4fc9'; c.lineWidth = 2.5;
    for (const yy of [-16, -11]) { c.beginPath(); c.moveTo(lx - 3, yy); c.lineTo(lx + 3, yy); c.stroke(); }
    setLine(c, 2.5); el(c, lx + 3, -4, 8, 4, '#2b2433');
  }
  setLine(c, 3);
  c.fillStyle = rainbowK() > 0.5 ? `hsl(${(t * 100 + w.home.x * 0.5) % 360},70%,60%)` : w.dress;
  c.beginPath(); c.moveTo(-11, -64); c.lineTo(11, -64); c.lineTo(25, -20);
  for (let i = 0; i <= 10; i++) c.lineTo(25 - i * 5, -18 + (i % 2 ? 5 : -2));
  c.closePath(); c.fill(); c.stroke();
  drawStar(c, 0, -40, 5.5, '#ffe066');
  const L = dancing ? [-22, -84 + sway] : [-17, -40];
  const R = w.cup ? (w.sip ? [10, -70] : [19, -47]) : dancing ? [22, -84 - sway] : [17, -40];   // holding a mug of coffee
  limb(c, [-10, -58, L[0], L[1]], 7, w.dress); limb(c, [10, -58, R[0], R[1]], 7, w.dress);
  setLine(c, 2.5); ci(c, L[0], L[1], 4, sk); ci(c, R[0], R[1], 4, sk);
  setLine(c, 3);
  ci(c, 0, -78, 17, sk);
  c.fillStyle = w.hair; c.beginPath(); c.arc(0, -78, 18, Math.PI * 1.05, Math.PI * 1.95);
  c.lineTo(12, -80); c.lineTo(5, -84); c.lineTo(-3, -80); c.lineTo(-10, -85); c.lineTo(-16, -80); c.closePath(); c.fill(); c.stroke();
  const ey = dancing ? 'happy' : null;
  eyeDot(c, -4, -76, 2.5, ey); eyeDot(c, 7, -76, 2.5, ey);
  smile(c, 2, -69, 4);
  el(c, -9, -71, 3.5, 2.2, 'rgba(255,120,150,0.4)', 0, false); el(c, 12, -71, 3.5, 2.2, 'rgba(255,120,150,0.4)', 0, false);
  el(c, 0, -92, 31, 7, w.hat);
  c.fillStyle = w.hat;
  c.beginPath(); c.moveTo(-15, -93); c.quadraticCurveTo(-6, -126, 4, -140); c.quadraticCurveTo(12, -152, 24, -146 + sway); c.quadraticCurveTo(10, -138, 16, -93); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = '#ffd23f'; c.beginPath(); c.moveTo(-14, -100); c.lineTo(16, -100); c.lineTo(15, -94); c.lineTo(-15, -94); c.closePath(); c.fill();
  drawStar(c, 4, -116, 5, '#ffe066');
  if (w.cup) drawHeld(c, 'mug', R[0], R[1] + 8, {});
  c.restore();
}

function drawWitchHouse(c, x, y, t) {
  c.save(); c.translate(x, y);
  shadow(c, 0, 2, 104, 22);
  setLine(c, 3);
  c.fillStyle = '#6b4f8f'; c.beginPath(); c.roundRect(42, -204, 24, 60, 4); c.fill(); c.stroke();
  c.fillStyle = '#8e6bbf';
  c.beginPath(); c.moveTo(-82, 0); c.lineTo(-76, -118); c.lineTo(78, -112); c.lineTo(84, 0); c.closePath(); c.fill(); c.stroke();
  c.strokeStyle = 'rgba(60,30,90,0.35)'; c.lineWidth = 2;
  for (let yy = -100; yy < 0; yy += 22) { c.beginPath(); c.moveTo(-78, yy); c.lineTo(80, yy + 3); c.stroke(); }
  setLine(c, 3); c.fillStyle = '#3d2a5c';
  c.beginPath(); c.moveTo(-100, -106); c.lineTo(-10, -228); c.quadraticCurveTo(18, -252, 34, -238); c.quadraticCurveTo(22, -232, 14, -214); c.lineTo(102, -102); c.closePath(); c.fill(); c.stroke();
  drawStar(c, -24, -158, 7, '#ffe066'); drawStar(c, 30, -134, 5, '#ffe066'); drawStar(c, -52, -122, 4, '#ffe066');
  const glow = 0.75 + Math.sin(t * 2) * 0.25;
  c.fillStyle = `rgba(255,224,102,${glow})`; c.beginPath(); c.arc(-40, -68, 19, 0, TAU); c.fill(); c.stroke();
  c.beginPath(); c.moveTo(-40, -87); c.lineTo(-40, -49); c.moveTo(-59, -68); c.lineTo(-21, -68); c.stroke();
  c.fillStyle = '#5aa86e';
  c.beginPath(); c.moveTo(16, 0); c.lineTo(16, -46); c.arc(36, -46, 20, Math.PI, 0); c.lineTo(56, 0); c.closePath(); c.fill(); c.stroke();
  // warm light glowing around the door: come in!
  const dg = 0.5 + 0.5 * Math.sin(t * 3);
  c.strokeStyle = `rgba(255,224,102,${0.35 + dg * 0.45})`; c.lineWidth = 4;
  c.beginPath(); c.moveTo(18, -2); c.lineTo(18, -46); c.arc(36, -46, 18, Math.PI, 0); c.lineTo(54, -2); c.stroke();
  setLine(c, 3);
  ci(c, 48, -26, 3, '#ffd23f');
  c.fillStyle = '#ffe066'; c.beginPath(); c.arc(36, -78, 9, 0.6, Math.PI * 2 - 0.6); c.arc(40, -78, 7, Math.PI * 2 - 0.9, 0.9, true); c.closePath(); c.fill();
  c.restore();
}

function drawCauldron(c, x, y, t, brewing) {
  c.save(); c.translate(x, y);
  shadow(c, 0, 2, 46, 12);
  limb(c, [-28, -2, 24, -10], 6, '#8a5a35'); limb(c, [-24, -10, 28, -2], 6, '#7a4a28');
  const fl = Math.sin(t * 12) * 3;
  c.fillStyle = '#ff9a3c';
  for (const fx of [-14, 0, 14]) { c.beginPath(); c.moveTo(fx - 7, -6); c.quadraticCurveTo(fx, -24 - fl - (fx === 0 ? 6 : 0), fx + 7, -6); c.closePath(); c.fill(); }
  c.fillStyle = '#ffe066';
  for (const fx of [-14, 0, 14]) { c.beginPath(); c.moveTo(fx - 3, -6); c.quadraticCurveTo(fx, -16 - fl, fx + 3, -6); c.closePath(); c.fill(); }
  setLine(c, 3);
  el(c, 0, -36, 37, 30, '#3a3340');
  el(c, 0, -60, 35, 10, '#55505e');
  const hue = (t * 120) % 360;
  el(c, 0, -60, 29, 7, brewing ? `hsl(${hue},90%,72%)` : '#7dff9a', 0, false);
  for (let i = 0; i < 4; i++) {
    const ph = ((t * (brewing ? 1.8 : 0.9) + i * 0.27) % 1);
    c.save(); c.globalAlpha *= 1 - ph;
    ci(c, -16 + i * 10, -60 - ph * 22, 3 + (i % 2), brewing ? `hsl(${(hue + i * 60) % 360},90%,75%)` : '#a8ffbc', false);
    c.restore();
  }
  c.restore();
}

// ------------------------------------------------------------------ the space trip (full screen)
function drawSpaceTrip(c, k, dir, tt) {
  const W = view.w, H = view.h, m = Math.min(W, H), t = G.t;
  const bg = c.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#0b0a2a'); bg.addColorStop(1, '#2b1a5c');
  c.fillStyle = bg; c.fillRect(0, 0, W, H);
  for (let i = 0; i < 140; i++) {
    const sp = 0.4 + (i % 7) * 0.15;
    const sx = (i * 137.7) % W, sy = (((i * 91.3) + tt * 700 * sp) % (H + 30)) - 15;
    c.strokeStyle = `rgba(255,255,255,${0.35 + (i % 5) * 0.13})`; c.lineWidth = 1 + (i % 3) * 0.7;
    c.beginPath(); c.moveTo(sx, sy); c.lineTo(sx, sy - (3 + sp * 14)); c.stroke();
  }
  const e = easeInOut(k);
  const fromEarth = dir === 'up';
  // the planet we're leaving slides away below; the one we're going to grows above
  const ox = W * 0.36, oy = lerp(H * 1.15, H * 1.9, e), orr = lerp(m * 0.75, m * 0.3, e);
  const dx = lerp(W * 0.64, W * 0.5, e), dy = lerp(H * 0.13, H * -0.05, e), dr = lerp(m * 0.05, m * 0.82, e * e);
  if (fromEarth) { drawEarthPlanet(c, ox, oy, orr, t); drawMoonPlanet(c, dx, dy, dr); }
  else { drawMoonPlanet(c, ox, oy, orr); drawEarthPlanet(c, dx, dy, dr, t); }
  // the rocket zooming along, with Sarah waving from the window (and the friend in a big porthole beside it)
  const rs = m / 640, PW = G.pal ? palWindowGeom() : null;
  const rx = W * (PW && PW.side ? 0.42 : 0.5) + Math.sin(tt * 3) * 8 * rs, ry = H * (PW && !PW.side ? 0.56 : 0.66) - e * H * 0.06;
  const rot = Math.sin(tt * 2.2) * 0.06;
  c.save(); c.translate(rx, ry); c.rotate(rot); c.scale(rs * 1.1, rs * 1.1);
  c.strokeStyle = 'rgba(255,255,255,0.5)'; c.lineWidth = 3;
  for (const lx of [-50, 50, -70, 70]) { const ph = (tt * 3 + lx) % 1; c.beginPath(); c.moveTo(lx, -150 + ph * 220); c.lineTo(lx, -110 + ph * 220); c.stroke(); }
  drawRocket(c, 0, 0, { flame: true, pilot: true, noShadow: true, pal: G.pal ? G.pal.kind : null }, t);
  c.restore();
  if (PW) drawPalWindow(c, PW, rx, ry, rot, rs * 1.1, tt, dir);
  if (k > 0.86) { c.fillStyle = `rgba(255,255,255,${(k - 0.86) / 0.14})`; c.fillRect(0, 0, W, H); }
}

// The friend's big window during the trip. Landscape: to the right of the rocket; portrait: below it.
function palWindowGeom() {
  const W = view.w, H = view.h, m = Math.min(W, H);
  const br = clamp(m * 0.13, 40, 100), ar = br * 0.42, span = br * 1.13 + 10 + ar;
  if (W > H * 1.15) return { side: true, bx: W * 0.76, by: H * 0.42, br, ar, span };
  return { side: false, bx: W * 0.5, by: H - br * 1.6 - 14, br, ar, span };
}
const canChoosePal = () => G.scene === 'trip' && G.trip.dir === 'up' && !!G.pal && !!G.palChoices && G.palChoices.length > 1;
function drawSideArrow(c, x, y, r, side) {
  c.save(); c.translate(x, y); c.scale(side, 1);
  c.beginPath(); c.moveTo(r, 0); c.lineTo(-r * 0.6, -r * 0.85); c.lineTo(-r * 0.6, r * 0.85); c.closePath();
  c.lineJoin = 'round'; c.lineWidth = Math.max(3, r * 0.16); c.strokeStyle = OL; c.fillStyle = '#ffd23f'; c.fill(); c.stroke();
  c.restore();
}
function drawPalWindow(c, g, rx, ry, rot, sc, tt, dir) {
  const T = G.trip, P = G.pal, t = G.t;
  const pop = easeOutBack(clamp(tt / 0.35, 0, 1));
  if (pop <= 0.01) return;
  const { bx, by } = g, br = g.br * pop;
  // a magnifier cone from the rocket's little top window to the big one
  const sx = rx + Math.sin(rot) * 177 * sc, sy = ry - Math.cos(rot) * 177 * sc, sr = 14 * sc;
  const dx = bx - sx, dy = by - sy, d = Math.hypot(dx, dy) || 1, nx = -dy / d, ny = dx / d;
  c.fillStyle = 'rgba(255,255,255,0.14)';
  c.beginPath(); c.moveTo(sx + nx * sr, sy + ny * sr); c.lineTo(bx + nx * br, by + ny * br); c.lineTo(bx - nx * br, by - ny * br); c.lineTo(sx - nx * sr, sy - ny * sr); c.closePath(); c.fill();
  c.save(); c.translate(bx, by);
  const lw = Math.max(2.5, br * 0.05);
  c.fillStyle = '#aab4c3'; c.beginPath(); c.arc(0, 0, br * 1.13, 0, TAU); c.fill();
  c.lineWidth = lw; c.strokeStyle = OL; c.stroke();
  c.fillStyle = '#d8dde6';
  for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; c.beginPath(); c.arc(Math.cos(a) * br * 1.065, Math.sin(a) * br * 1.065, br * 0.03, 0, TAU); c.fill(); }
  // the glass, with the friend inside (pops in when it changes)
  c.save(); c.beginPath(); c.arc(0, 0, br, 0, TAU); c.clip();
  const gl = c.createLinearGradient(0, -br, 0, br); gl.addColorStop(0, '#c4e8ff'); gl.addColorStop(1, '#8fcdf7');
  c.fillStyle = gl; c.fillRect(-br, -br, 2 * br, 2 * br);
  const sw = T.swapT != null ? clamp((t - T.swapT) / 0.3, 0, 1) : 1;
  const s = (0.55 + 0.45 * easeOutBack(sw)) * (1 + Math.sin(t * 4) * 0.02), isz = br * 2 * s;
  c.drawImage(getIcon(P.kind), -isz / 2, -isz / 2 + br * 0.08 + Math.sin(t * 3) * br * 0.03, isz, isz);
  c.restore();
  c.strokeStyle = 'rgba(255,255,255,0.8)'; c.lineWidth = br * 0.07; c.lineCap = 'round';
  c.beginPath(); c.arc(0, 0, br * 0.8, 3.5, 4.4); c.stroke();
  c.lineWidth = lw; c.strokeStyle = OL; c.beginPath(); c.arc(0, 0, br, 0, TAU); c.stroke();
  if (sw < 1) {
    c.globalAlpha = 1 - sw;
    for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, rr = br * (0.95 + sw * 0.5); drawStar(c, Math.cos(a) * rr, Math.sin(a) * rr, br * 0.1, COLORS[i % COLORS.length]); }
    c.globalAlpha = 1;
  }
  // on the way up, arrows to pick a different friend, and dots for how many there are
  const n = G.palChoices ? G.palChoices.length : 0;
  if (dir === 'up' && n > 1) {
    for (const side of [-1, 1]) {
      const pressed = T.swapT != null && T.swapDir === side && t - T.swapT < 0.2;
      const nudge = Math.max(0, Math.sin(t * 5)) * g.ar * 0.15;
      drawSideArrow(c, side * (g.span + nudge), 0, g.ar * pop * (pressed ? 1.25 : 1), side);
    }
    const cur = G.palChoices.indexOf(P.a), gap = br * 0.24;
    setLine(c, Math.max(1.5, br * 0.025));
    for (let i = 0; i < n; i++) ci(c, (i - (n - 1) / 2) * gap, br * 1.13 + br * 0.24, br * (i === cur ? 0.08 : 0.055), i === cur ? '#ffd23f' : '#ffffff');
  }
  c.restore();
}
// taps on the arrows (or the window) switch friends too
function tripHitRects() {
  if (!canChoosePal()) return [];
  const g = palWindowGeom();
  return [
    { id: 'palPrev', dir: -1, x: g.bx - g.span, y: g.by, r: g.ar * 1.3 },
    { id: 'palNext', dir: 1, x: g.bx + g.span, y: g.by, r: g.ar * 1.3 },
    { id: 'palWin', dir: 1, x: g.bx, y: g.by, r: g.br },
  ];
}
// swap the friend coming along for the next (dir 1) or previous (dir -1) one
function cyclePal(dir) {
  if (!canChoosePal()) return;
  const T = G.trip, opts = G.palChoices, P = G.pal, old = P.a;
  const a = opts[(opts.indexOf(old) + dir + opts.length) % opts.length];
  if (a === old) return;
  if (!P.basket) {   // the old friend stays home on Earth, back where it was
    old.state = P.prevState; old.hidden = false; old.hopZ = 0;
    if (old.hx0 != null) { old.x = old.hx0; old.y = old.hy0; }
  }
  const N = makePal(a);
  N.inRocket = true; N.hidden = true;
  if (!N.basket) { a.hx0 = a.x; a.hy0 = a.y; a.state = 'rocket'; a.hopZ = 0; a.hidden = true; a.x = ROCKET.x; a.y = ROCKET.y + 6; }
  G.pal = N;
  T.swapT = G.t; T.swapDir = dir;
  Sound.play('pop'); Sound.play(a.def.sound);
}

function startTrip(dir) {
  G.cut = null;
  G.scene = 'trip';
  // a little longer on the way up when there's a friend to choose
  G.trip = { dir, t: 0, dur: dir === 'up' && G.pal && G.palChoices && G.palChoices.length > 1 ? 3.4 : 2.2, armed: false, holdDir: 0, rep: 0, swapT: null, swapDir: 0 };
  G.particles = []; G.flying = [];
}
function updateTrip(dt, mv) {
  const T = G.trip;
  T.t += dt;
  // holding left or right cycles through the friends (only after the stick has been let go once,
  // since Sarah usually walks into the rocket still holding right)
  if (canChoosePal() && mv) {
    const hx = Math.abs(mv.x) > 0.5 && Math.abs(mv.x) > Math.abs(mv.y) ? Math.sign(mv.x) : 0;
    if (!T.armed) { if (mv.mag < 0.3) T.armed = true; }
    else if (hx && hx !== T.holdDir) { cyclePal(hx); T.holdDir = hx; T.rep = 0.55; }
    else if (hx) { T.rep -= dt; if (T.rep <= 0) { cyclePal(hx); T.rep = 0.45; } }
    else T.holdDir = 0;
  }
  if (T.t >= T.dur) { if (T.dir === 'up') arriveMoon(); else arriveEarth(); }
}
function renderTrip() {
  const c = ctx, T = G.trip;
  c.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
  drawSpaceTrip(c, clamp(T.t / T.dur, 0, 1), T.dir, T.t);
  if (T.t < 0.3) { c.fillStyle = `rgba(255,255,255,${1 - T.t / 0.3})`; c.fillRect(0, 0, view.w, view.h); }
  drawButtons(c);
}

function arriveMoon() {
  const p = G.player, M = G.moon;
  G.scene = 'moon';
  p.hidden = true; p.x = MOON_ROCKET.x; p.y = MOON_ROCKET.y + 10; p.jump = 0; p.pose = null; p.vx = p.vy = 0;
  M.rocket = { lift: 700, shake: 0, door: 0, flame: true };
  M.spell = null; M.spellOut = null; M.fw = []; M.flash = null; M.shake = 0;
  G.moonTrail = []; G.palChoices = null;
  const P = G.pal;
  if (P) { P.x = MOON_ROCKET.x; P.y = MOON_ROCKET.y + 10; P.hidden = true; P.inRocket = true; P.lift = 0; P.moving = false; }
  G.whiteFlash = G.t; G.camFocus = null; G.guide.path = null; G.guide.dirS = null;
  Sound.setMode('moon');
  startCut('landMoon');
  updateCamera(0, true);
}
function arriveEarth() {
  const p = G.player;
  G.scene = 'earth';
  p.hidden = true; p.x = ROCKET.x; p.y = ROCKET.y + 10; p.jump = 0; p.pose = null; p.vx = p.vy = 0;
  G.rocket = { lift: 700, shake: 0, door: 0, flame: true };
  const P = G.pal;
  if (P && !P.basket) { P.a.x = ROCKET.x; P.a.y = ROCKET.y + 10; P.a.hidden = true; P.inRocket = true; }
  G.whiteFlash = G.t; G.guide.path = null; G.guide.dirS = null;
  Sound.setMode(earthMusic());
  startCut('landEarth');
  G.camFocus = { x: ROCKET.x - 80, y: ROCKET.y - 40 };
  updateCamera(0, true);
}

// shared by both launches: hop in, rumble, blast off, then the space trip
function rocketLaunch(t, R, pos, dir) {
  const p = G.player;
  if (t < 0.35) { const k = t / 0.35; p.x = lerp(G.launchFrom.x, pos.x, k); p.y = lerp(G.launchFrom.y, pos.y + 6, k); p.jump = Math.sin(Math.PI * k) * 40; }
  if (at(0.35)) { p.hidden = true; p.jump = 0; if (!palHops()) R.door = 0; Sound.play('pop'); Sound.play('rumble'); }
  if (t > 0.35 && t < 1.0) {
    R.shake = (t - 0.35) * 2.5;
    if (Math.random() < 0.5) spawn('smoke', pos.x + rand(-40, 40), pos.y + rand(0, 14), { z: 4, vx: rand(-70, 70), vz: rand(10, 40), life: 1, size: rand(10, 16), color: '#ffffff' });
  }
  if (at(1.0)) { R.flame = true; Sound.play('blastoff'); }
  if (t >= 1.0) {
    const k = t - 1.0;
    R.shake = 1.2; R.lift = 80 * k + 1400 * k * k;
    if (Math.random() < 0.7) spawn('smoke', pos.x + rand(-14, 14), pos.y, { z: Math.max(0, R.lift - 20), vx: rand(-40, 40), vz: rand(-60, -20), life: 0.9, size: rand(10, 18), color: '#ffffff' });
  }
  if (t > 1.7) startTrip(dir);
}
// shared by both landings: rocket comes down, door opens, Sarah hops out
function rocketLand(t, R, pos, out) {
  const p = G.player;
  if (t < 0.7) {
    R.lift = 700 * (1 - easeOut(t / 0.7)); R.flame = true;
    if (R.lift < 120 && Math.random() < 0.6) spawn('smoke', pos.x + rand(-30, 30), pos.y + rand(0, 10), { z: 2, vx: rand(-90, 90), vz: rand(5, 25), life: 0.8, size: rand(10, 16), color: '#ffffff' });
  }
  if (at(0.7)) { R.lift = 0; R.flame = false; R.door = 1; Sound.play('land'); puff(pos.x, pos.y, 4, 8); }
  if (at(0.8)) { p.hidden = false; p.x = pos.x; p.y = pos.y + 8; Sound.play('boing'); }
  if (t > 0.8 && t < 1.2) {
    const k = (t - 0.8) / 0.4;
    p.x = lerp(pos.x, out.x, k); p.y = lerp(pos.y + 8, out.y, k); p.jump = Math.sin(Math.PI * k) * 36;
    p.facing = out.x > pos.x ? 1 : -1;
  }
  if (at(1.2)) { p.jump = 0; if (!palHops()) R.door = 0; p.happyUntil = G.t + 1.5; Sound.play('giggle'); }
}

// ------------------------------------------------------------------ the friend who comes along
// G.pal = { kind, a (the Earth animal), basket (the turtle just rides in Sarah's basket), x, y... (its moon copy) }
// on Earth the turtle rides in Sarah's basket; on the moon every friend hops along in its own helmet
const palHops = () => !!G.pal && (G.scene === 'moon' || !G.pal.basket);
const palInRocket = () => !!G.pal && (G.pal.basket && G.scene === 'earth' ? G.player.hidden : G.pal.inRocket);
function makePal(a) {
  return { kind: a.kind, a, prevState: a.state, basket: a.state === 'basket', x: a.x, y: a.y, facing: 1, walk: 0, moving: false, t: a.t, lift: 0, inRocket: false, hidden: false };
}
// a random friend from the conga line comes along; the others can be picked on the way up (cyclePal)
function choosePal() {
  const p = G.player;
  const friends = G.list.filter(a => a.joined && ['follow', 'join', 'basket'].includes(a.state) && dist(a, p) < 600);
  G.pal = null; G.palChoices = friends;
  if (!friends.length) return;
  const a = pick(friends);
  G.pal = makePal(a);
  if (!G.pal.basket) { a.state = 'rocket'; a.hopZ = 0; }
}
// o is the Earth animal or the moon copy; hops in just after Sarah, and out just after her
function palHopIn(t, o, pos, R) {
  const t0 = 0.15, t1 = 0.5;
  if (at(t0)) { o.hx0 = o.x; o.hy0 = o.y; o.facing = pos.x > o.x ? 1 : -1; Sound.play('boing'); }
  if (t > t0 && t < t1) { const k = (t - t0) / (t1 - t0); o.x = lerp(o.hx0, pos.x, k); o.y = lerp(o.hy0, pos.y + 6, k); o.hopZ = o.lift = Math.sin(Math.PI * k) * 50; }
  if (at(t1)) { o.hidden = true; o.hopZ = o.lift = 0; R.door = 0; G.pal.inRocket = true; Sound.play('pop'); }
}
function palHopOut(t, o, pos, out, R) {
  const t0 = 1.0, t1 = 1.4, def = ANIMALS[G.pal.kind];
  if (at(t0)) { o.hidden = false; o.x = pos.x; o.y = pos.y + 8; o.facing = out.x > pos.x ? 1 : -1; G.pal.inRocket = false; R.door = 1; Sound.play('boing'); }
  if (t > t0 && t < t1) { const k = (t - t0) / (t1 - t0); o.x = lerp(pos.x, out.x, k); o.y = lerp(pos.y + 8, out.y, k); o.hopZ = o.lift = Math.sin(Math.PI * k) * 36; }
  if (at(t1)) { o.hopZ = o.lift = 0; R.door = 0; Sound.play(def.sound); hearts(o.x, o.y, def.h, 3); }
}
function updatePal(dt) {
  const P = G.pal, p = G.player, M = G.moon;
  if (!P || P.hidden || G.cut) return;
  P.t += dt;
  const ox = P.x, oy = P.y;
  const s = trailPoint(50 + ANIMALS[P.kind].spacing * 0.6 + (sarahScale() - 1) * 28, G.moonTrail);
  if (!s.short) { const k = 1 - Math.exp(-6 * dt); P.x += (s.x - P.x) * k; P.y += (s.y - P.y) * k; }
  const sp = Math.hypot(P.x - ox, P.y - oy) / Math.max(dt, 1e-4);
  P.moving = sp > 14;
  if (P.moving) {
    P.walk += (sp * dt) / 11;
    if (Math.abs(P.x - ox) > 0.25) P.facing = P.x > ox ? 1 : -1;
    P.lift = Math.abs(Math.sin(P.walk * 0.45)) * 18;   // bouncy low-gravity steps
  } else if (M.dancing) {
    P.lift = Math.abs(Math.sin(G.t * 6 + 1)) * 14;
    P.flipT = (P.flipT || 0) - dt;
    if (P.flipT <= 0) { P.flipT = 0.5; P.facing *= -1; }
  } else {
    P.lift = Math.max(0, P.lift - dt * 80);
    P.facing = p.x > P.x ? 1 : -1;
  }
}

// ------------------------------------------------------------------ witch spells
const spellIs = k => !!G.moon.spell && G.moon.spell.kind === k;
function nextSpell(M) {
  let k;
  if (!M.spellsCast) k = 'broom';   // the very first brew teaches Sarah to fly
  else {
    if (!M.spellQ.length) {
      M.spellQ = SPELLS.slice();
      for (let i = M.spellQ.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [M.spellQ[i], M.spellQ[j]] = [M.spellQ[j], M.spellQ[i]]; }
      if (M.spellQ[0] === M.lastSpell) M.spellQ.push(M.spellQ.shift());
    }
    k = M.spellQ.shift();
  }
  M.spellsCast++; M.lastSpell = k;
  return k;
}
function poofCloud(x, y, z, s = 1) {
  for (let i = 0; i < 16; i++) {
    spawn('smoke', x + rand(-22, 22) * s, y + rand(-6, 6), { z: z + rand(-10, 40) * s, vx: rand(-90, 90) * s, vz: rand(-10, 60), life: rand(0.5, 0.8), size: rand(10, 16) * s, color: pick(['#ffffff', '#ffd6f5', '#e3d6ff', '#d6f7ff']) });
  }
  sparkles(x, y, z + 20 * s, 8);
  Sound.play('poof');
}
function startSpell(kind) {
  const M = G.moon, p = G.player;
  M.spellOut = null;
  M.spell = { kind, t: 0, dur: SPELL_DUR };
  Sound.play('magic');
  p.happyUntil = G.t + 2;
  hearts(p.x, p.y, 100, 4, true);
  if (kind === 'broom') { Sound.play('chime'); Sound.play('giggle'); }
  if (kind === 'giant') Sound.play('grow');
  if (kind === 'horse') { poofCloud(p.x, p.y, 30); Sound.play('neigh'); }
  if (kind === 'cat') { poofCloud(p.x, p.y, 20); Sound.play('meow'); M.meowT = 3; }
  if (kind === 'rainbow') Sound.play('chime');
  if (kind === 'fireworks') M.fwT = 0.1;
}
function endSpell() {
  const M = G.moon, S = M.spell, p = G.player;
  if (!S) return;
  M.spell = null;
  M.spellOut = { kind: S.kind, t: 0 };
  if (S.kind === 'giant') { Sound.play('shrink'); sparkles(p.x, p.y, 120, 10); }
  else if (S.kind === 'horse' || S.kind === 'cat' || S.kind === 'broom') poofCloud(p.x, p.y, 30);
  else Sound.play('poof');
}
// how big Sarah is: the giant spell grows her 3x with a bounce, and shrinks her back
function sarahScale() {
  if (G.scene !== 'moon') return 1;
  const S = G.moon.spell, O = G.moon.spellOut;
  if (S && S.kind === 'giant') return 1 + 2 * easeOutBack(clamp(S.t / 0.7, 0, 1));
  if (O && O.kind === 'giant') return 3 - 2 * easeInOut(clamp(O.t / 0.5, 0, 1));
  return 1;
}
function rainbowK() {
  if (G.scene !== 'moon') return 0;
  const S = G.moon.spell, O = G.moon.spellOut;
  if (S && S.kind === 'rainbow') return clamp(S.t / 0.8, 0, 1);
  if (O && O.kind === 'rainbow') return 1 - clamp(O.t / 0.8, 0, 1);
  return 0;
}
function fireworksDim() {
  if (G.scene !== 'moon') return 0;
  const S = G.moon.spell, O = G.moon.spellOut;
  if (S && S.kind === 'fireworks') return clamp(S.t / 0.6, 0, 1);
  if (O && O.kind === 'fireworks') return 1 - clamp(O.t / 0.9, 0, 1);
  return 0;
}
function flyLift(t) {
  const S = G.moon.spell, O = G.moon.spellOut;
  if (S && S.kind === 'broom') return Math.min(1, S.t / 0.4) * (26 + Math.sin(t * 3) * 5);
  if (O && O.kind === 'broom') return Math.max(0, 1 - O.t / 0.3) * 26;
  return 0;
}
// how Sarah moves under each spell: speed, and whether she goes right over craters
function moonMove() {
  const S = G.moon.spell;
  switch (S && S.kind) {
    case 'broom': return { speed: 250, free: true };
    case 'giant': return { speed: 235, free: true };
    case 'horse': return { speed: 290, free: false };
    case 'cat': return { speed: 215, free: false };
    default: return { speed: SPEED, free: false };
  }
}
function moonCam() {
  const sc = sarahScale();
  return { dy: flyLift(G.t) + 45 * (sc - 1) * 0.9, zoom: 1 / (1 + (sc - 1) * 0.3) };
}
function viewRect() {
  const cam = G.cam, vw = view.w / cam.zoom, vh = view.h / cam.zoom;
  return { x: cam.x - vw / 2, y: cam.y - vh / 2, w: vw, h: vh };
}

function updateSpell(dt) {
  const M = G.moon, S = M.spell, p = G.player;
  if (M.spellOut) { M.spellOut.t += dt; if (M.spellOut.t > 1) M.spellOut = null; }
  M.shake = Math.max(0, (M.shake || 0) - dt);
  updateFireworks(dt);
  if (!S) return;
  const prev = S.t;
  S.t += dt;
  const sc = sarahScale();
  if (S.dur - S.t < 2 && !p.hidden && Math.random() < dt * 10) sparkles(p.x + rand(-20, 20) * sc, p.y, rand(20, 90) * sc, 1);   // about to wear off
  switch (S.kind) {
    case 'broom':
      if (p.moving && Math.random() < dt * 20) spawn('sparkle', p.x - 40 * p.facing, p.y, { z: 30, vx: -p.vx * 0.2, vz: rand(-10, 20), life: 0.5, size: rand(4, 7), color: pick(FW_COLORS) });
      break;
    case 'fireworks':
      M.fwT -= dt;
      if (M.fwT <= 0) { M.fwT = rand(0.45, 0.8); launchShell(); }
      if (prev < 8.4 && S.t >= 8.4) for (let i = 0; i < 5; i++) launchShell(i);   // the big finale
      break;
    case 'giant':
      if (p.moving) {
        const ph = Math.floor(p.walk / 2.5 / Math.PI);
        if (ph !== M.stompPh) { M.stompPh = ph; Sound.play('stomp'); puff(p.x + rand(-25, 25), p.y + 4, 2, 4); M.shake = 0.18; }
      }
      break;
    case 'horse':
      if (p.moving) { const ph = Math.floor(p.walk * 0.6 / Math.PI); if (ph !== M.stompPh) { M.stompPh = ph; Sound.play('clop'); } }
      if (Math.random() < dt * 0.15) Sound.play('neigh');
      break;
    case 'cat':
      M.meowT -= dt;
      if (M.meowT <= 0) { M.meowT = rand(2.5, 4.5); Sound.play('meow'); }
      break;
    case 'rainbow':
      if (Math.random() < dt * 14) {
        const v = viewRect();
        spawn('star', v.x + rand(0, v.w), v.y + rand(0.2, 1) * v.h, { z: rand(120, 300), vz: -50, vx: rand(-15, 15), life: rand(1.5, 2.5), size: rand(5, 8), color: `hsl(${rand(0, 360) | 0},95%,70%)` });
      }
      break;
  }
  if (S.t >= S.dur) endSpell();
}

// fireworks: shells whistle up from the ground in view and burst into rings, hearts and stars
function launchShell(i) {
  const M = G.moon, v = viewRect();
  const x = i == null ? v.x + v.w * rand(0.12, 0.88) : v.x + v.w * (0.15 + i * 0.175);
  const y = v.y + v.h * rand(0.62, 0.9);
  M.fw.push({ x, y, z: 0, vz: v.h * rand(0.85, 1.05), g: v.h * 0.7, fuse: rand(0.8, 1.0), color: pick(FW_COLORS.slice(0, 6)), shape: pick(['ring', 'ring', 'heart', 'star']) });
  Sound.play('whistle');
}
function updateFireworks(dt) {
  const M = G.moon;
  for (const s of M.fw) {
    s.fuse -= dt; s.vz -= s.g * dt; s.z += s.vz * dt;
    if (Math.random() < 0.7) spawn('sparkle', s.x + rand(-2, 2), s.y, { z: s.z - 4, vz: -30, life: 0.35, size: 3.5, color: '#fff3a0' });
    if (s.fuse <= 0) { s.dead = true; burstShell(s); }
  }
  M.fw = M.fw.filter(s => !s.dead);
}
function burstShell(s) {
  const n = s.shape === 'heart' ? 46 : 44, sp = 210;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU;
    let vx, vz;
    if (s.shape === 'heart') { vx = 16 * Math.sin(a) ** 3 * 12; vz = (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) * 12; }
    else { const r = s.shape === 'star' ? sp * (0.55 + 0.45 * Math.abs(Math.cos(a * 2.5))) : sp * rand(0.92, 1.08); vx = Math.cos(a) * r; vz = Math.sin(a) * r; }
    spawn('spark', s.x, s.y, { z: s.z, vx, vz, g: 60, life: rand(1.2, 1.6), size: rand(4.5, 6.5), color: i % 4 === 0 ? '#ffffff' : s.color });
  }
  G.moon.flash = { t: G.t, color: s.color };
  Sound.play('boom');
}

// little pictures of each spell (the countdown badge and the magic orb)
function drawSpellIcon(c, kind, x, y, s, t) {
  c.save(); c.translate(x, y); c.scale(s, s);
  switch (kind) {
    case 'broom': drawItem(c, 'broom', 12, 6, 0.62); break;
    case 'fireworks':
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * TAU + t * 0.5, col = FW_COLORS[i % 6];
        c.strokeStyle = col; c.lineWidth = 3.5; c.lineCap = 'round';
        c.beginPath(); c.moveTo(Math.cos(a) * 7, Math.sin(a) * 7); c.lineTo(Math.cos(a) * 18, Math.sin(a) * 18); c.stroke();
        c.fillStyle = col; c.beginPath(); c.arc(Math.cos(a) * 22, Math.sin(a) * 22, 3, 0, TAU); c.fill();
      }
      drawStar(c, 0, 0, 7, '#ffffff');
      break;
    case 'giant':
      drawBunny(c, 'sarah', { x: -15, y: 22, t, facing: 1, scale: 0.2, noShadow: true, eyes: 'happy' });
      drawBunny(c, 'sarah', { x: 9, y: 24, t, facing: -1, scale: 0.42, noShadow: true, eyes: 'happy', pose: 'up' });
      break;
    case 'horse': drawPony(c, { x: -4, y: 26, t, facing: 1, scale: 0.38, noShadow: true, eyes: 'happy' }); break;
    case 'cat': drawKitty(c, { x: -2, y: 24, t, facing: 1, scale: 0.7, noShadow: true, eyes: 'happy' }); break;
    case 'rainbow': drawRainbowArc(c, 0, 13, 27, 1); break;
  }
  c.restore();
}
function drawSpellOrb(c, x, y, s, kind, t) {
  const r = 24 * s;
  const gl = c.createRadialGradient(x, y, r * 0.3, x, y, r * 1.8);
  gl.addColorStop(0, 'rgba(255,255,255,0.8)'); gl.addColorStop(1, 'rgba(255,200,255,0)');
  c.fillStyle = gl; c.beginPath(); c.arc(x, y, r * 1.8, 0, TAU); c.fill();
  setLine(c, 3); ci(c, x, y, r, `hsl(${(t * 200) % 360},90%,85%)`);
  drawSpellIcon(c, kind, x, y, 0.75 * s, t);
}
// the countdown: a picture of the spell inside a ring that runs out
function drawSpellBadge(c) {
  const S = G.moon.spell;
  if (!S) return;
  const hs = view.hud, r = 30 * hs, left = clamp(1 - S.t / S.dur, 0, 1);
  const pulse = S.dur - S.t < 2 ? 1 + Math.abs(Math.sin(G.t * 8)) * 0.1 : easeOutBack(clamp(S.t / 0.4, 0, 1));
  c.save(); c.translate(view.w / 2, 18 * hs + r); c.scale(pulse, pulse);
  c.fillStyle = 'rgba(255,255,255,0.94)'; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill();
  c.lineCap = 'round';
  c.strokeStyle = 'rgba(74,50,38,0.18)'; c.lineWidth = 7 * hs; c.beginPath(); c.arc(0, 0, r + 4 * hs, 0, TAU); c.stroke();
  c.strokeStyle = `hsl(${(G.t * 120) % 360},85%,60%)`; c.beginPath(); c.arc(0, 0, r + 4 * hs, -Math.PI / 2, -Math.PI / 2 + left * TAU); c.stroke();
  setLine(c, 2.5); c.beginPath(); c.arc(0, 0, r, 0, TAU); c.stroke();
  c.save(); c.beginPath(); c.arc(0, 0, r - 2, 0, TAU); c.clip();
  drawSpellIcon(c, S.kind, 0, 0, hs, G.t);
  c.restore();
  c.restore();
}

const MOON_CUTS = {
  launch: {   // on Earth
    start() {
      const p = G.player;
      G.launchFrom = { x: p.x, y: p.y }; G.rocket.door = 1;
      G.camFocus = { x: ROCKET.x - 80, y: ROCKET.y - 40 };
      p.facing = ROCKET.x > p.x ? 1 : -1;
      choosePal();   // one random friend from the conga line comes along
      Sound.play('boing');
    },
    update(t) { rocketLaunch(t, G.rocket, ROCKET, 'up'); if (palHops()) palHopIn(t, G.pal.a, ROCKET, G.rocket); },
  },
  landMoon: {
    update(t) {
      rocketLand(t, G.moon.rocket, MOON_ROCKET, { x: MOON_ROCKET.x + 80, y: MOON_ROCKET.y + 50 });
      if (palHops()) palHopOut(t, G.pal, MOON_ROCKET, { x: MOON_ROCKET.x + 30, y: MOON_ROCKET.y + 85 }, G.moon.rocket);
      if (t > (palHops() ? 1.5 : 1.3)) { G.moonTrail = [{ x: G.player.x, y: G.player.y }]; endCut(); }
    },
  },
  moonLaunch: {
    start() {
      const p = G.player, M = G.moon;
      if (M.spell) endSpell();
      G.launchFrom = { x: p.x, y: p.y }; M.rocket.door = 1; M.dancing = false;
      p.pose = null; p.facing = MOON_ROCKET.x > p.x ? 1 : -1;
      Sound.play('boing');
    },
    update(t) { rocketLaunch(t, G.moon.rocket, MOON_ROCKET, 'down'); if (palHops()) palHopIn(t, G.pal, MOON_ROCKET, G.moon.rocket); },
  },
  landEarth: {
    update(t) {
      rocketLand(t, G.rocket, ROCKET, { x: ROCKET.x - 80, y: ROCKET.y + 50 });
      const walks = palHops();
      if (walks) palHopOut(t, G.pal.a, ROCKET, { x: ROCKET.x - 40, y: ROCKET.y + 85 }, G.rocket);
      if (t > (walks ? 1.5 : 1.3)) {
        G.camFocus = null;
        const tr = G.trail; tr.unshift({ x: G.player.x, y: G.player.y });
        if (walks) { G.pal.a.state = G.pal.prevState; G.pal.a.hidden = false; }   // back in the conga line
        G.pal = null;
        endCut();
      }
    },
  },
  brew: {   // flowers into the cauldron, sparkly smoke, and the witches cast a spell on Sarah
    start() {
      const M = G.moon, p = G.player;
      if (M.spell) endSpell();
      G.camFocus = { x: CAULDRON.x, y: CAULDRON.y - 60 };
      M.brewing = true; M.dancing = false; p.pose = null; p.jump = 0;
      p.facing = CAULDRON.x > p.x ? 1 : -1;
      for (const w of M.witches) w.party = 6;
      G.brewN = M.basket.length;
      Sound.play('witch'); Sound.setMode('party');
    },
    update(t) {
      const M = G.moon, p = G.player;
      for (let i = 0; i < G.brewN; i++) {
        if (at(0.3 + i * 0.28)) {
          const k = M.basket.shift();
          if (k) G.flying.push({ icon: k, x0: p.x - 15 * p.facing, y0: p.y, z0: 52, t: 0, delay: 0, dur: 0.45,
            dest: () => ({ x: CAULDRON.x, y: CAULDRON.y, z: 64 }),
            done: () => { Sound.play('bubble'); sparkles(CAULDRON.x, CAULDRON.y, 70, 5); } });
        }
      }
      const tEnd = 0.3 + G.brewN * 0.28 + 0.4;
      if (t > 0.3 && t < tEnd + 1.3 && Math.random() < 0.35) {
        spawn('smoke', CAULDRON.x + rand(-15, 15), CAULDRON.y, { z: 66, vz: rand(40, 80), vx: rand(-15, 15), life: 1.4, size: rand(8, 14), color: pick(['#c9a6ff', '#7ef9ff', '#ff9cf0', '#9dffb0']) });
      }
      if (at(tEnd)) Sound.play('magic');
      if (at(tEnd + 1.0)) {
        Sound.play('fanfare');
        for (let j = 0; j < 26; j++) spawn('star', CAULDRON.x, CAULDRON.y, { z: 90, vx: rand(-170, 170), vy: rand(-60, 60), vz: rand(60, 230), g: 200, life: 1.5, size: rand(6, 10), color: pick(COLORS) });
        // a different spell each time: a magic orb with its picture flies from the cauldron to Sarah
        const kind = nextSpell(M);
        G.flying.push({ icon: 'spell', kind, x0: CAULDRON.x, y0: CAULDRON.y, z0: 120, t: 0, delay: 0, dur: 0.8,
          dest: () => ({ x: p.x, y: p.y, z: 50 }),
          done: () => startSpell(kind) });
      }
      if (t > tEnd + 2.4) { M.brewing = false; G.camFocus = null; Sound.setMode('moon'); endCut(); }
    },
  },
};

// ------------------------------------------------------------------ moon logic
// the arrow: flowers until there are 3, then the cauldron; nothing while a spell is on (just enjoy it)
function moonTarget() {
  const M = G.moon, p = G.player;
  if (M.basket.length >= 3) return { x: CAULDRON.x, y: CAULDRON.y, h: 90, kind: 'cauldron' };
  if (M.spell) return null;
  let best = null, bd = 1e9;
  for (const f of M.flowers) if (f.g >= 1) { const d = dist(p, f); if (d < bd) { bd = d; best = f; } }
  return best ? { x: best.x, y: best.y, h: 40, kind: 'mflower' } : null;
}

function feedDino(d) {
  const M = G.moon, p = G.player;
  d.cd = 1.4; d.tx = null; d.facing = p.x > d.x ? 1 : -1;
  if (!M.basket.length) { Sound.play(d.def.sound); d.happyT = 0.8; hearts(d.x, d.y, d.def.h, 2); return; }
  M.basket.pop();
  G.flying.push({ icon: 'moonflower', x0: p.x - 15 * p.facing, y0: p.y, z0: 52, t: 0, delay: 0, dur: 0.55,
    dest: () => { const s = dinoScale(d); return { x: d.x + d.def.mouth[0] * d.facing * s, y: d.y + 2, z: -d.def.mouth[1] * s + (d.lift || 0) }; },
    done: () => {
      Sound.play('nom'); Sound.play(d.def.sound);
      // a new colour every time, and a little bigger (up to a point)
      d.sizeFrom = dinoScale(d); d.size = Math.min(DINO_MAX, d.size + 0.16); d.growT = G.t;
      newDinoColor(d);
      if (d.size > d.sizeFrom + 0.01) Sound.play('grow');
      const s = d.size;
      d.happyT = 3; hearts(d.x, d.y, d.def.h * s, 4, true);
      for (let j = 0; j < 14; j++) spawn('sparkle', d.x + rand(-40, 40) * s, d.y, { z: rand(10, d.def.h * s), vx: rand(-60, 60), vz: rand(20, 90), life: 0.8, size: rand(5, 8), color: d.col[0] });
      for (let j = 0; j < 6; j++) spawn('crumb', d.x + d.def.mouth[0] * d.facing * s, d.y, { z: -d.def.mouth[1] * s, vx: rand(-50, 50), vz: rand(30, 90), g: 300, life: 0.7, size: 2.5 });
    } });
}

function updateDino(d, dt) {
  d.t += dt; d.cd -= dt; d.happyT -= dt;
  const ox = d.x, oy = d.y;
  if (d.happyT > 0) {
    d.lift = Math.abs(Math.sin(d.t * 7)) * 14;
    d.flipT = (d.flipT || 0) - dt;
    if (d.flipT <= 0) { d.flipT = 0.5; d.facing *= -1; }
  } else {
    d.lift = 0;
    if (d.wait > 0) d.wait -= dt;
    else {
      if (!d.tx) {
        for (let i = 0; i < 8; i++) {
          const a = rand(0, TAU), rr = rand(60, 220);
          const tx = d.def.home.x + Math.cos(a) * rr, ty = d.def.home.y + Math.sin(a) * rr * 0.7;
          if (!MoonNav.blockedAt(tx, ty) && MoonNav.lineClear(d.x, d.y, tx, ty, 26)) { d.tx = { x: tx, y: ty }; break; }
        }
        if (!d.tx) d.wait = 1;
      }
      if (d.tx && moveToward(d, d.tx.x, d.tx.y, d.def.speed * dt)) { d.tx = null; d.wait = rand(1.5, 4); }
    }
  }
  const mv = Math.hypot(d.x - ox, d.y - oy);
  d.moving = mv > 0.15;
  if (d.moving) { d.walk += mv / 10; if (Math.abs(d.x - ox) > 0.05) d.facing = d.x > ox ? 1 : -1; }
  else if (d.happyT <= 0 && dist(d, G.player) < 260) d.facing = G.player.x > d.x ? 1 : -1;
}

function updateWitch(w, dt, near) {
  w.t += dt; w.party -= dt;
  const on = near || w.party > 0 || G.moon.brewing;
  w.dance = on ? Math.min(1, w.dance + dt * 3) : Math.max(0, w.dance - dt * 2);
  if (w.dance > 0.5) {
    w.lift = Math.abs(Math.sin(w.t * 6 + w.home.x)) * 16;
    w.flipT -= dt;
    if (w.flipT <= 0) { w.flipT = 0.45; w.facing *= -1; }
    if (Math.random() < dt * 1.5) spawn('note', w.x + rand(-10, 10), w.y, { z: 150, vz: 45, vx: rand(-25, 25), life: 1.4, color: pick(['#ffe066', '#ff9cf0', '#7ef9ff']) });
  } else {
    w.lift = 0;
    moveToward(w, w.home.x, w.home.y, 40 * dt);
    if (dist(w, G.player) < 320) w.facing = G.player.x > w.x ? 1 : -1;
  }
}

function checkMoonInteractions() {
  const M = G.moon, p = G.player;
  if (p.frozen) return;
  if (Math.hypot(p.x - MOON_ROCKET.x, p.y - (MOON_ROCKET.y + 18)) < 60) return startCut('moonLaunch');
  const sc = sarahScale(), reach = sc > 1.5 ? 80 : 36;   // a giant reaches further
  // the witches' cottage door
  if (Math.abs(p.x - HOUSE_DOOR_OUT.x) < 30 && p.y < HOUSE_DOOR_OUT.y + 4 && p.y > WITCH_HOUSE.y - 20) return startCut('enterHouse');
  for (const d of M.dinos) if (d.cd <= 0 && dist(p, d) < d.def.r * dinoScale(d) + (sc - 1) * 30) feedDino(d);
  for (const f of M.flowers) {
    if (f.g >= 1 && M.basket.length < 6 && Math.hypot(f.x - p.x, f.y - p.y) < reach) {
      f.g = 0; M.basket.push('moonflower');
      Sound.play('tink'); Sound.play('sparkle');
      sparkles(f.x, f.y, 20, 6); p.happyUntil = G.t + 0.8;
    }
  }
  if (dist(p, CAULDRON) < 105) {
    if (M.basket.length >= 3) return startCut('brew');
    if (M.hintCD <= 0) {
      M.hintCD = 4; M.hint = { t0: G.t, until: G.t + 2.6 };
      Sound.play('witch');
      for (const w of M.witches) w.party = 1.5;
    }
  }
}

function updateMoon(dt, mv) {
  const M = G.moon, p = G.player, t = G.t;
  updatePlayer(dt, mv);
  if (G.cut) { G.cut.prev = G.cut.t; G.cut.t += dt; CUTS[G.cut.name].update(G.cut.t, dt); }
  if (G.scene !== 'moon') return;   // just left on the rocket
  for (const f of M.flowers) if (f.g < 1) f.g = Math.min(1, f.g + dt / 7);
  for (const d of M.dinos) updateDino(d, dt);
  const near = !p.hidden && M.witches.some(w => dist(w, p) < 190);
  for (const w of M.witches) updateWitch(w, dt, near);
  // dance with the witches when standing still next to them
  const dance = near && !p.frozen && mv.mag < 0.15;
  if (dance) {
    p.pose = 'up'; p.jump = Math.abs(Math.sin(t * 6)) * 10;
    if (Math.random() < dt * 1.2) spawn('note', p.x, p.y, { z: 120, vz: 45, vx: rand(-20, 20), life: 1.3, color: '#ff9cf0' });
  } else if (M.dancing && !G.cut) { p.pose = null; p.jump = 0; }
  M.dancing = dance;
  if (!G.cut) { const want = near ? 'party' : 'moon'; if (Sound.mode !== want) Sound.setMode(want); }
  if (Math.random() < dt * 2) spawn('smoke', WITCH_HOUSE.x + 54, WITCH_HOUSE.y, { z: 205, vz: 30, vx: rand(-8, 12), life: 2, size: rand(6, 10), color: pick(['#c9a6ff', '#ff9cf0', '#7ef9ff']) });
  M.hintCD -= dt;
  if (M.hint && t > M.hint.until) M.hint = null;
  updateSpell(dt);
  updatePal(dt);
  for (const f of G.flying) {
    if (f.icon === 'spell' && Math.random() < 0.8) spawn('sparkle', f.x, f.y, { z: f.z, vz: rand(-20, 20), vx: rand(-20, 20), life: 0.5, size: rand(4, 7), color: pick(FW_COLORS) });
  }
  updateFlying(dt);
  updateGuide(dt);
  if (!G.cut) checkMoonInteractions();
  updateParticles(dt);
  updateCamera(dt);
}

function renderMoon() {
  const c = ctx, dpr = view.dpr, cam = G.cam, z = cam.zoom, t = G.t, p = G.player, M = G.moon;
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.fillStyle = '#120f33'; c.fillRect(0, 0, canvas.width, canvas.height);
  const sh = (M.shake || 0) * 40;   // giant footsteps shake the camera
  const vw = view.w / z, vh = view.h / z, left = cam.x - vw / 2 + rand(-sh, sh), top = cam.y - vh / 2 + rand(-sh, sh);
  c.setTransform(dpr * z, 0, 0, dpr * z, -left * dpr * z, -top * dpr * z);
  c.drawImage(getMoonGround(), 0, 0, MOON.W, MOON.H);
  for (const s of MOON_TWINKLES) {
    const a = 0.5 + 0.5 * Math.sin(t * 2 + s.p);
    c.fillStyle = `rgba(255,255,230,${a})`; starPath(c, s.x, s.y, 3 + a * 3, 1.2, 4, 0); c.fill();
  }
  const rb = rainbowK();
  if (rb > 0) drawRainbowWash(c, cam, vw, vh, rb, t);
  for (const f of M.flowers) drawMoonFlower(c, f, t);
  // rainbows stand behind everyone, so they never hide Sarah
  if (rb > 0) RAINBOW_SPOTS.forEach((r, i) => drawRainbowArc(c, r.x, r.y, r.r, easeOutBack(clamp(rb * 1.6 - i * 0.07, 0, 1))));
  if (rb > 0) drawRainbowTrail(c, rb);
  drawGuideGround(c);
  const L = [];
  L.push({ y: MOON_ROCKET.y, fn: () => drawRocket(c, MOON_ROCKET.x, MOON_ROCKET.y, Object.assign({ pilot: p.hidden, pal: palInRocket() ? G.pal.kind : null }, M.rocket), t) });
  L.push({ y: WITCH_HOUSE.y, fn: () => drawWitchHouse(c, WITCH_HOUSE.x, WITCH_HOUSE.y, t) });
  L.push({ y: CAULDRON.y, fn: () => drawCauldron(c, CAULDRON.x, CAULDRON.y, t, M.brewing) });
  for (const d of M.dinos) L.push({ y: d.y, fn: () => drawDino(c, d, t) });
  for (const w of M.witches) if (!w.hidden) L.push({ y: w.y, fn: () => drawWitch(c, w, t) });
  const P = G.pal;
  if (P && !P.hidden) {
    L.push({ y: P.y, fn: () => drawAnimal(c, P.kind, { x: P.x, y: P.y, t: P.t, facing: P.facing, moving: P.moving, walk: P.walk, lift: P.lift, happy: true, helmet: true, grin: P.kind === 'alligator' }) });
  }
  if (!p.hidden) L.push({ y: p.y, fn: () => drawMoonSarah(c, t, rb) });
  L.sort((a, b) => a.y - b.y);
  for (const it of L) it.fn();
  for (const f of G.flying) {
    shadow(c, f.x, f.y, 12 * f.s);
    if (f.icon === 'spell') drawSpellOrb(c, f.x, f.y - f.z, Math.max(0.01, f.s) * 1.4, f.kind, t);
    else drawItem(c, f.icon, f.x, f.y - f.z, Math.max(0.01, f.s));
  }
  const dim = fireworksDim();   // the sky goes dark for the fireworks show
  if (dim > 0) { c.fillStyle = `rgba(14,10,46,${0.5 * dim})`; c.fillRect(left - 20, top - 20, vw + 40, vh + 40); }
  for (const s of M.fw) {   // firework shells on their way up
    c.fillStyle = 'rgba(255,240,180,0.35)'; c.beginPath(); c.arc(s.x, s.y - s.z, 9, 0, TAU); c.fill();
    c.fillStyle = '#ffffff'; c.beginPath(); c.arc(s.x, s.y - s.z, 3.5, 0, TAU); c.fill();
  }
  drawParticles(c);
  if (M.hint) {
    let w = M.witches[0];
    for (const x of M.witches) if (dist(x, p) < dist(w, p)) w = x;
    const k = bubbleScale(M.hint), bx = w.x, by = w.y - 205;
    drawThought(c, bx, by, 140, 64, w.x, w.y - 150, k);
    if (k > 0.5) for (let i = 0; i < 3; i++) { c.globalAlpha = i < M.basket.length ? 1 : 0.3; drawItem(c, 'moonflower', bx - 38 + i * 38, by + 22, 1.25); }
    c.globalAlpha = 1;
  }
  drawGuideArrow(c);
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (M.flash) {   // the sky lights up for a moment when a firework bursts
    const k = (G.t - M.flash.t) / 0.35;
    if (k < 1) { c.save(); c.globalAlpha = 0.14 * (1 - k); c.fillStyle = M.flash.color; c.fillRect(0, 0, view.w, view.h); c.restore(); }
  }
  drawSpellBadge(c);
  drawStick(c);
  drawButtons(c);
  drawWhiteFlash(c);
  if (G.fade > 0) { c.fillStyle = `rgba(10,12,30,${G.fade})`; c.fillRect(0, 0, view.w, view.h); }
}

// Sarah on the moon: a bunny (maybe giant, maybe on a broom), or a pony, or a kitten
function drawMoonSarah(c, t, rb) {
  const p = G.player, M = G.moon, S = M.spell;
  const form = S && (S.kind === 'horse' || S.kind === 'cat') ? S.kind : 'bunny';
  const cloth = rb > 0.5 ? `hsl(${(t * 120) % 360},90%,70%)` : null;
  const eyes = p.eyes || (t < p.happyUntil || M.dancing || spellIs('fireworks') ? 'happy' : null);
  const base = { x: p.x, y: p.y, t, facing: p.facing, moving: p.moving, eyes, basket: M.basket, helmet: true, cloth };
  if (form === 'horse') return drawPony(c, Object.assign(base, { walk: p.walk * 0.6, jump: p.jump }));
  if (form === 'cat') return drawKitty(c, Object.assign(base, { walk: p.walk, jump: p.jump }));
  const fly = flyLift(t), sc = sarahScale(), broom = spellIs('broom');
  drawBunny(c, 'sarah', Object.assign(base, {
    moving: p.moving && fly <= 0, walk: sc > 1.2 ? p.walk / 2.5 : p.walk, jump: (p.jump || 0) + fly,
    pose: p.pose || (spellIs('fireworks') && !p.moving ? 'up' : null), mouth: p.mouth,
    broom, sit: broom, scale: sc, pal: cloth ? { cloth } : null,
  }));
}

// the rainbow spell: rainbow-coloured ground, and a rainbow ribbon behind Sarah
function drawRainbowWash(c, cam, vw, vh, k, t) {
  c.save();
  c.globalCompositeOperation = 'color'; c.globalAlpha = 0.6 * k;
  c.translate(cam.x, cam.y); c.rotate(-0.6);
  const D = Math.hypot(vw, vh) / 2 + 60, bw = 70;
  for (let x = -D; x < D; x += bw) {
    const h = ((((x / bw) * 40 + t * 120) % 360) + 360) % 360;
    c.fillStyle = `hsl(${h | 0},90%,60%)`; c.fillRect(x, -D, bw + 1, 2 * D);
  }
  c.restore();
}
function drawRainbowTrail(c, k) {
  const tr = G.moonTrail;
  if (!tr || tr.length < 3 || G.player.hidden) return;
  const n = Math.min(tr.length, 40);
  c.save(); c.lineCap = 'round'; c.lineJoin = 'round'; c.globalAlpha = 0.85 * k; c.lineWidth = 5;
  RAINBOW.forEach((col, i) => {
    const z = 12 + (5 - i) * 5;
    c.strokeStyle = col; c.beginPath();
    for (let j = 0; j < n; j++) { const q = tr[j]; if (j) c.lineTo(q.x, q.y - z); else c.moveTo(q.x, q.y - z); }
    c.stroke();
  });
  c.restore();
}

function drawWhiteFlash(c) {
  if (G.whiteFlash == null) return;
  const a = 1 - (G.t - G.whiteFlash) / 0.35;
  if (a > 0) { c.fillStyle = `rgba(255,255,255,${a})`; c.fillRect(0, 0, view.w, view.h); }
}
