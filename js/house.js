'use strict';
// Inside the witches' cottage on the moon. Walk up to its door to go in; the three witches follow
// (the dinosaurs and Sarah's animal friend wait outside). The floor is a big coloring page: walking
// over a part fills it with colour. When the whole picture is coloured, the magic ribbon across the
// kitchen melts away, the witches sit down at their table, and Sarah can join them for coffee while
// they chat in emoji and play music. Eight magic things around the room sparkle and play a tune
// when she comes close. A new picture every visit. Walk out of the front door to leave.

const HOUSE = { W: 1640, H: 1450 };
const HDOOR = { x: 820, y: 1400 };              // the front door, bottom middle of the room
const HSPAWN = { x: 820, y: 1345 };
const HOUSE_DOOR_OUT = { x: 1396, y: 384 };     // just outside the cottage door, on the moon
const FLOOR_PIC = { x: 270, y: 530, s: 1.1 };   // where the coloring page lies on the floor
const HTABLE = { x: 1060, y: 380 };
const HSEATS = [   // Sarah's chair first, then one for each witch
  { x: 902, y: 400, face: 1 }, { x: 1220, y: 400, face: -1 }, { x: 985, y: 306, face: 1 }, { x: 1138, y: 306, face: -1 },
];
const HENTER = [{ x: 745, y: 1352 }, { x: 895, y: 1352 }, { x: 820, y: 1306 }];
const BARRIER_Y = 491;
const MAGIC_DEFS = [
  { kind: 'crystal', x: 150, y: 650 }, { kind: 'potions', x: 150, y: 870 }, { kind: 'harp', x: 150, y: 1090 }, { kind: 'shrooms', x: 160, y: 1300 },
  { kind: 'book', x: 1490, y: 650 }, { kind: 'mirror', x: 1490, y: 870 }, { kind: 'orrery', x: 1490, y: 1090 }, { kind: 'pumpkin', x: 1480, y: 1300 },
];
const CAFE_SONGS = ['cafe0', 'cafe1', 'cafe2', 'cafe3'];
const CAFE_EMOJI = { cafe0: '🎷🎶', cafe1: '🎻🎶', cafe2: '🎹🎶', cafe3: '🥁🎶' };
const WITCH_CHAT = ['☕😊', '🌙✨', '🐸🍄', '🎃👻', '🦄🌈', '🧁💖', '🔮⭐', '🐈🧹', '😂😂', '💃🎶', '🦇🌕', '🍪😋', '🌟🐰', '💜💚', '🐉🔥', '🌸🌼', '😴💤', '🤭', '🥰', '🍰☕', '🧙✨', '🪐🚀', '🦖💕', '🌈🎨'];
const SARAH_CHAT = ['😋☕', '💕', '🐰💗', '😄', '🌙', '🧁', '🎨😊', '🥰'];
const PAINT_NOTES = [60, 62, 64, 67, 69, 72, 74, 76, 79, 81, 84, 86, 88];

const HouseNav = createNav();       // the kitchen is closed off until the picture is done...
const HouseNavOpen = createNav();   // ...then it opens
const houseNav = () => (G.house && G.house.open ? HouseNavOpen : HouseNav);

function houseObstacles(open) {
  const W = HOUSE.W, H = HOUSE.H;
  const o = [
    { t: 'rect', x: 0, y: 0, w: W, h: 205 },
    { t: 'rect', x: 0, y: 0, w: 45, h: H },
    { t: 'rect', x: W - 45, y: 0, w: 45, h: H },
    { t: 'rect', x: 0, y: HDOOR.y, w: HDOOR.x - 70, h: H - HDOOR.y },
    { t: 'rect', x: HDOOR.x + 70, y: HDOOR.y, w: W - HDOOR.x - 70, h: H - HDOOR.y },
    { t: 'rect', x: HDOOR.x - 70, y: H - 20, w: 140, h: 20 },
    { t: 'rect', x: 140, y: 190, w: 640, h: 72 },
    { t: 'circle', x: HTABLE.x, y: HTABLE.y, r: 92 },
  ];
  for (const m of MAGIC_DEFS) o.push({ t: 'circle', x: m.x, y: m.y - 10, r: 40 });
  if (!open) o.push({ t: 'rect', x: 0, y: BARRIER_Y - 13, w: W, h: 26 });
  return o;
}

function makeHouse(n) {
  const i = n % PAGES.length, page = getPage(i), N = page.regs.length;
  return {
    page, pageIdx: i, filled: new Uint8Array(N), fillT: new Float32Array(N).fill(-9), fillX: new Float32Array(N), fillY: new Float32Array(N),
    count: 0, done: false, open: false, openT: -9, seated: false, sitArmed: false, seatCD: 0, everSat: false,
    talk: [], talkT: 1.5, songT: 0, sipT: 3, sarahSip: 0, lastSelf: G.t, helpT: 0, lastPX: null, lastPY: null,
    thumb: null, thumbDirty: true,
    magic: MAGIC_DEFS.map(d => ({ kind: d.kind, x: d.x, y: d.y, act: 0, cd: 0, near: false, t: rand(0, 5) })),
  };
}

// ------------------------------------------------------------------ going in and out
function enterHouseScene() {
  const M = G.moon, p = G.player;
  G.house = makeHouse(M.houseVisits || 0);
  M.houseVisits = (M.houseVisits || 0) + 1;
  G.scene = 'house';
  p.x = HSPAWN.x; p.y = HSPAWN.y + 50; p.facing = 1; p.pose = null; p.jump = 0; p.hidden = false; p.vx = p.vy = 0; p.sit = false; p.hold = null;
  G.houseTrail = [{ x: HSPAWN.x, y: HSPAWN.y }];
  for (const w of M.witches) { w.hidden = true; w.state = 'enter'; w.sit = false; w.cup = false; w.sip = false; w.dance = 0; w.lift = 0; w.path = null; w.cheer = 0; }
  G.camFocus = null; G.guide.path = null; G.guide.dirS = null; G.particles = []; G.flying = [];
  Sound.setMode('house');
  updateCamera(0, true);
}
function exitHouseScene() {
  const M = G.moon, p = G.player;
  G.scene = 'moon';
  p.x = HOUSE_DOOR_OUT.x; p.y = HOUSE_DOOR_OUT.y; p.facing = 1; p.sit = false; p.hold = null; p.pose = null; p.frozen = true;
  M.witches.forEach((w, i) => {
    w.hidden = false; w.sit = false; w.cup = false; w.sip = false; w.state = null; w.path = null; w.cheer = 0;
    w.x = HOUSE_DOOR_OUT.x - 40 + i * 40; w.y = HOUSE_DOOR_OUT.y + 36 + (i % 2) * 14; w.party = 1.2; w.lift = 0;
  });
  G.moonTrail = [{ x: p.x, y: p.y + 60 }];
  G.house = null;
  Sound.setMode('moon');
  G.camFocus = null; G.guide.path = null; G.guide.dirS = null; G.particles = []; G.flying = [];
  updateCamera(0, true);
}
function witchHopIn(w, t, t0, spot) {
  if (at(t0)) { w.hidden = false; w.x = HDOOR.x; w.y = HDOOR.y + 10; w.facing = spot.x >= HDOOR.x ? 1 : -1; Sound.play('boing'); }
  if (t > t0 && t < t0 + 0.45) { const k = (t - t0) / 0.45; w.x = lerp(HDOOR.x, spot.x, k); w.y = lerp(HDOOR.y + 10, spot.y, k); w.lift = Math.sin(Math.PI * k) * 46; }
  if (at(t0 + 0.45)) { w.lift = 0; w.state = 'follow'; w.cheer = 0.6; Sound.play('witch'); sparkles(w.x, w.y, 80, 5); }
}

const HOUSE_CUTS = {
  enterHouse: {   // starts on the moon at the cottage door
    start() {
      const p = G.player, M = G.moon;
      if (M.spell) endSpell();
      M.dancing = false; p.pose = null;
      G.hx0 = p.x; G.hy0 = p.y; M.doorT = G.t;
      Sound.play('creak');
    },
    update(t, dt) {
      const p = G.player;
      if (t < 0.45) {
        const k = t / 0.45;
        p.x = lerp(G.hx0, HOUSE_DOOR_OUT.x, k); p.y = lerp(G.hy0, HOUSE_DOOR_OUT.y - 14, k); p.moving = true; p.walk += dt * 12;
      }
      if (t > 0.3 && t < 0.6) G.fade = (t - 0.3) / 0.3;
      if (at(0.6)) { G.fade = 1; enterHouseScene(); }
      if (t > 0.6 && t < 1.0) {
        const k = (t - 0.6) / 0.4;
        G.fade = 1 - k; p.x = HSPAWN.x; p.y = lerp(HSPAWN.y + 50, HSPAWN.y, k); p.moving = true; p.walk += dt * 12;
      }
      if (at(1.0)) { G.fade = 0; p.moving = false; p.happyUntil = G.t + 1.5; Sound.play('giggle'); }
      if (G.scene === 'house') G.moon.witches.forEach((w, i) => witchHopIn(w, t, 1.0 + i * 0.35, HENTER[i]));
      if (t > 2.2) endCut();
    },
  },
  exitHouse: {
    start() {
      const p = G.player;
      G.hx0 = p.x; G.hy0 = p.y; p.sit = false; p.pose = null; p.hold = null;
      Sound.play('creak');
    },
    update(t, dt) {
      const p = G.player;
      if (t < 0.4) { const k = t / 0.4; p.x = lerp(G.hx0, HDOOR.x, k); p.y = lerp(G.hy0, HDOOR.y + 30, k); p.moving = true; p.walk += dt * 12; G.fade = k; }
      if (at(0.4)) { G.fade = 1; exitHouseScene(); }
      if (t > 0.4 && t < 0.85) {
        const k = (t - 0.4) / 0.45;
        G.fade = 1 - k; p.x = HOUSE_DOOR_OUT.x; p.y = lerp(HOUSE_DOOR_OUT.y, HOUSE_DOOR_OUT.y + 56, k); p.moving = true; p.walk += dt * 12;
      }
      if (at(0.85)) { G.fade = 0; p.moving = false; endCut(); }
    },
  },
  picDone: {   // the whole picture is coloured!
    start() {
      const p = G.player, s = FLOOR_PIC.s;
      G.camFocus = { x: FLOOR_PIC.x + PIC_W * s / 2, y: FLOOR_PIC.y + PIC_H * s / 2 - 30, fit: { w: PIC_W * s + 120, h: PIC_H * s + 220 } };
      Sound.play('fanfare'); Sound.play('confetti');
      p.pose = 'up'; p.happyUntil = G.t + 4;
      for (const w of G.moon.witches) w.cheer = 3;
    },
    update(t) {
      const s = FLOOR_PIC.s, cx = FLOOR_PIC.x + PIC_W * s / 2, cy = FLOOR_PIC.y + PIC_H * s / 2;
      if (t < 2.2 && Math.random() < 0.6) confetti(cx, cy, 2, 520);
      if (at(0.5) || at(1.3)) { Sound.play('chime'); for (let i = 0; i < 12; i++) spawn('star', cx + rand(-500, 500), cy + rand(-360, 360), { z: rand(10, 60), vz: rand(60, 160), g: 120, life: 1.2, size: rand(8, 13), color: pick(COLORS) }); }
      if (at(2.4)) openKitchen();
      if (t > 3.6) { G.camFocus = null; G.player.pose = null; endCut(); }
    },
  },
};

function openKitchen() {
  const H = G.house;
  H.open = true; H.openT = G.t;
  Sound.play('magic'); Sound.play('sparkle');
  for (let x = 60; x < HOUSE.W - 40; x += 40) spawn('star', x, BARRIER_Y, { z: 20, vz: rand(80, 200), vx: rand(-40, 40), g: 60, life: 1.3, size: rand(7, 11), color: pick(['#ffe066', '#ff9cf0', '#7ef9ff', '#c9a6ff']) });
  G.camFocus = { x: HTABLE.x - 80, y: 420, fit: { w: 1000, h: 640 } };
  G.moon.witches.forEach((w, i) => {
    const s = HSEATS[i + 1];
    w.state = 'toSeat';
    w.path = HouseNavOpen.findPath(w.x, w.y, s.x, s.y) || [{ x: w.x, y: w.y }];
    const last = w.path[w.path.length - 1];
    if (Math.hypot(last.x - s.x, last.y - s.y) > 2) w.path.push({ x: s.x, y: s.y });
    w.pi = 1;
  });
}

// ------------------------------------------------------------------ coloring the floor
const toPic = (x, y) => [(x - FLOOR_PIC.x) / FLOOR_PIC.s, (y - FLOOR_PIC.y) / FLOOR_PIC.s];
const fromPic = (x, y) => [FLOOR_PIC.x + x * FLOOR_PIC.s, FLOOR_PIC.y + y * FLOOR_PIC.s];

function paintUnderFeet() {
  const H = G.house, p = G.player, regs = H.page.regs;
  if (H.lastPX != null && Math.hypot(p.x - H.lastPX, p.y - H.lastPY) < 3) return;
  H.lastPX = p.x; H.lastPY = p.y;
  const [px, py] = toPic(p.x, p.y), r = 14 / FLOOR_PIC.s;
  if (px < -r || py < -r || px > PIC_W + r || py > PIC_H + r) return;
  const pts = [[px, py]];
  for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; pts.push([px + Math.cos(a) * r, py + Math.sin(a) * r * 0.7]); }
  for (let i = 0; i < regs.length; i++) {
    if (H.filled[i]) continue;
    const g = regs[i];
    if (px + r < g.x0 || px - r > g.x1 || py + r < g.y0 || py - r > g.y1) continue;
    for (const [x, y] of pts) if (hitCtx.isPointInPath(g.p, x, y, g.rule)) { fillRegion(i, x, y, false); break; }
  }
}
function fillRegion(i, x, y, byWitch) {
  const H = G.house, g = H.page.regs[i];
  H.filled[i] = 1; H.fillT[i] = G.t; H.fillX[i] = x; H.fillY[i] = y; H.count++; H.thumbDirty = true;
  if (!byWitch) H.lastSelf = G.t;
  const [wx, wy] = fromPic(x, y);
  for (let j = 0; j < 5; j++) spawn('star', wx, wy, { z: 6, vx: rand(-70, 70), vy: rand(-25, 25), vz: rand(60, 140), g: 260, life: 0.7, size: rand(5, 8), color: g.col });
  const n = PAINT_NOTES.length, k = H.count % (2 * n - 2), idx = k < n ? k : 2 * n - 2 - k;
  Sound.note(PAINT_NOTES[idx], { type: 'triangle', dur: 0.4, vol: 0.06 });
  for (const w of G.moon.witches) if (w.state === 'follow' && Math.hypot(w.x - wx, w.y - wy) < 260 && Math.random() < 0.35) w.cheer = 0.5;
  if (H.count >= H.page.regs.length && !H.done) { H.done = true; startCut('picDone'); }
}
function nearestUnfilled(x, y) {
  const H = G.house, regs = H.page.regs, [px, py] = toPic(x, y);
  let best = -1, bd = 1e9;
  for (let i = 0; i < regs.length; i++) {
    if (H.filled[i]) continue;
    const g = regs[i], dx = Math.max(g.x0 - px, 0, px - g.x1), dy = Math.max(g.y0 - py, 0, py - g.y1), d = dx * dx + dy * dy;
    if (d < bd) { bd = d; best = i; }
  }
  return best;
}
// if Sarah hasn't found a new part for a while, a witch helps by colouring one in
function helpPaint(dt) {
  const H = G.house;
  H.helpT -= dt;
  if (H.helpT > 0 || G.t - H.lastSelf < 15 || H.count < H.page.regs.length * 0.6) return;
  H.helpT = 2.5;
  const i = nearestUnfilled(G.player.x, G.player.y);
  if (i < 0) return;
  const g = H.page.regs[i], [wx, wy] = fromPic(g.sx, g.sy);
  let w = G.moon.witches[0];
  for (const o of G.moon.witches) if (Math.hypot(o.x - wx, o.y - wy) < Math.hypot(w.x - wx, w.y - wy)) w = o;
  w.cheer = 1; Sound.play('witch');
  for (let k = 0; k <= 12; k++) spawn('sparkle', lerp(w.x, wx, k / 12), lerp(w.y, wy, k / 12), { z: lerp(120, 10, k / 12), vz: rand(-10, 30), life: 0.5 + k * 0.04, size: rand(5, 8), color: pick(['#ffe066', '#ff9cf0', '#7ef9ff']) });
  fillRegion(i, g.sx, g.sy, true);
}

function houseTarget() {
  const H = G.house, p = G.player;
  if (!H) return null;
  if (!H.done) {
    const i = nearestUnfilled(p.x, p.y);
    if (i < 0) return null;
    const g = H.page.regs[i], [x, y] = fromPic(g.sx, g.sy);
    return { x, y, h: 20, kind: 'paint' };
  }
  if (H.open && !H.seated) return { x: HSEATS[0].x, y: HSEATS[0].y, h: 80, kind: 'seat' };
  return null;
}

// ------------------------------------------------------------------ the witches inside
function updateHouseWitches(dt) {
  const p = G.player;
  G.moon.witches.forEach((w, i) => {
    w.t += dt; w.cheer = Math.max(0, (w.cheer || 0) - dt);
    const ox = w.x, oy = w.y;
    if (w.state === 'follow') {
      const s = trailPoint(80 + i * 62, G.houseTrail);
      if (!s.short) { const k = 1 - Math.exp(-5 * dt); w.x += (s.x - w.x) * k; w.y += (s.y - w.y) * k; }
    } else if (w.state === 'toSeat') {
      if (followPath(w, dt, 180)) {
        const s = HSEATS[i + 1];
        w.x = s.x; w.y = s.y; w.state = 'sit'; w.sit = true; w.facing = s.face; w.cup = G.house.everSat;
        Sound.play('boing');
      }
    }
    if (w.hidden) return;
    const mv = Math.hypot(w.x - ox, w.y - oy);
    if (w.state !== 'enter') {
      if (mv > 0.3) { if (Math.abs(w.x - ox) > 0.2) w.facing = w.x > ox ? 1 : -1; w.lift = Math.abs(Math.sin(w.t * 9)) * 8; }
      else if (w.cheer > 0) {
        w.lift = Math.abs(Math.sin(w.t * 10)) * (w.sit ? 6 : 14);
        if (!w.sit) { w.flipT = (w.flipT || 0) - dt; if (w.flipT <= 0) { w.flipT = 0.4; w.facing *= -1; } }
      } else {
        w.lift = Math.max(0, w.lift - dt * 60);
        if (w.state === 'follow') w.facing = p.x > w.x ? 1 : -1;
      }
    }
    w.dance = w.cheer > 0 ? 1 : 0;
  });
}

// ------------------------------------------------------------------ coffee at the table
function say(who, text) {
  const H = G.house;
  H.talk = H.talk.filter(b => b.who !== who);
  H.talk.push({ who, text, t0: G.t, until: G.t + 2.0 });
  Sound.play(who === 'sarah' ? 'giggle' : 'babble');
}
function nextSong() {
  const H = G.house, M = G.moon;
  const song = CAFE_SONGS[(M.cafeSong || 0) % CAFE_SONGS.length];
  M.cafeSong = (M.cafeSong || 0) + 1;
  Sound.setMode(song);
  H.songT = 16;
  const sitting = M.witches.filter(w => w.state === 'sit');
  if (sitting.length) {
    const w = pick(sitting);
    say(w, CAFE_EMOJI[song]); w.cheer = 1.2;
    for (let i = 0; i < 6; i++) spawn('note', w.x + rand(-20, 20), w.y, { z: 150, vz: rand(40, 70), vx: rand(-40, 40), life: 1.5, color: pick(['#ffe066', '#ff9cf0', '#7ef9ff']) });
  }
}
function sitDown() {
  const H = G.house, p = G.player, s = HSEATS[0];
  H.seated = true; H.sitArmed = false; H.everSat = true;
  p.frozen = true; p.vx = p.vy = 0; p.moving = false; p.x = s.x; p.y = s.y; p.facing = s.face;
  p.sit = true; p.pose = 'cup'; p.hold = 'mug'; p.happyUntil = G.t + 2;
  Sound.play('boing'); Sound.play('pour');
  for (const w of G.moon.witches) if (w.state === 'sit') w.cup = true;
  sparkles(p.x + 20, p.y, 70, 8);
  nextSong();
  H.talkT = 1.0;
  G.camFocus = { x: HTABLE.x - 20, y: HTABLE.y - 90, fit: { w: 620, h: 520 } };   // frame the whole coffee table
}
function standUp() {
  const H = G.house, p = G.player;
  H.seated = false; H.seatCD = 1.2; H.sarahSip = 0;
  p.frozen = false; p.sit = false; p.pose = null; p.hold = null;
  p.x = HSEATS[0].x - 46; p.y = HSEATS[0].y + 14;
  G.camFocus = null;
  Sound.setMode('house');
}
function updateTable(dt) {
  const H = G.house, p = G.player;
  H.talk = H.talk.filter(b => G.t < b.until);
  if (!H.open) return;
  const sitting = G.moon.witches.filter(w => w.state === 'sit');
  if (!sitting.length) return;
  H.talkT -= dt;
  if (H.talkT <= 0) {
    H.talkT = rand(1.1, 2.0);
    if (H.seated && Math.random() < 0.25) say('sarah', pick(SARAH_CHAT));
    else { const w = pick(sitting); say(w, pick(WITCH_CHAT)); w.cheer = Math.max(w.cheer, 0.3); }
  }
  if (!H.seated) return;
  H.songT -= dt;
  if (H.songT <= 0) nextSong();
  // sips of coffee, and steam from the mugs
  H.sipT -= dt; H.sarahSip -= dt;
  if (H.sipT <= 0) {
    H.sipT = rand(1.4, 2.6);
    const who = pick([...sitting, 'sarah']);
    if (who === 'sarah') { H.sarahSip = 0.8; Sound.play('sip'); }
    else { who.sip = true; setTimeout(() => { who.sip = false; }, 800); Sound.play('sip'); }
  }
  p.pose = H.sarahSip > 0 ? 'sip' : 'cup';
  if (Math.random() < dt * 3) spawn('smoke', p.x + 20 * p.facing, p.y, { z: 78, vz: 22, vx: rand(-4, 4), life: 1.1, size: 3.5, color: '#ffffff' });
  for (const w of sitting) if (w.cup && Math.random() < dt * 2) spawn('smoke', w.x + 19 * w.facing, w.y, { z: 68, vz: 22, vx: rand(-4, 4), life: 1.1, size: 3.5, color: '#ffffff' });
}

// ------------------------------------------------------------------ the magic things
const MAGIC_FX = {
  crystal: {
    burst(m) {
      for (let i = 0; i < 22; i++) spawn('sparkle', m.x, m.y, { z: 72, vx: rand(-110, 110), vy: rand(-30, 30), vz: rand(40, 200), g: 60, life: rand(0.8, 1.4), size: rand(6, 10), color: pick(['#7ef9ff', '#ff9cf0', '#c9a6ff', '#ffffff']) });
      for (let i = 0; i < 8; i++) spawn('star', m.x, m.y, { z: 80, vx: rand(-80, 80), vz: rand(80, 180), g: 90, life: 1.3, size: rand(6, 9), color: pick(['#7ef9ff', '#ff9cf0']) });
    },
    drip(m) { spawn('sparkle', m.x + rand(-26, 26), m.y, { z: rand(50, 100), vz: 30, life: 0.7, size: rand(4, 7), color: pick(['#7ef9ff', '#ff9cf0']) }); },
  },
  potions: {
    burst(m) { for (let i = 0; i < 18; i++) spawn('bubble', m.x + rand(-36, 36), m.y, { z: rand(60, 85), vz: rand(40, 120), vx: rand(-20, 20), life: rand(1.2, 2), size: rand(5, 11), color: pick(['#ff7bd5', '#7bd88f', '#6bc5ff', '#ff9f43']), rot: rand(0, 6) }); },
    drip(m) { spawn('bubble', m.x + rand(-34, 34), m.y, { z: 70, vz: rand(30, 60), life: 1.4, size: rand(4, 7), color: pick(['#ff7bd5', '#7bd88f', '#6bc5ff', '#ff9f43']), rot: rand(0, 6) }); },
  },
  harp: {
    burst(m) {
      for (let i = 0; i < 12; i++) spawn('note', m.x + rand(-20, 20), m.y, { z: rand(60, 110), vz: rand(40, 90), vx: rand(-60, 60), life: 1.6, color: pick(['#ffe066', '#ff9cf0', '#7ef9ff', '#ffffff']) });
      for (let i = 0; i < 10; i++) spawn('sparkle', m.x, m.y, { z: 90, vx: rand(-80, 80), vz: rand(20, 120), life: 0.9, size: rand(5, 8), color: '#ffe066' });
    },
    drip(m) { spawn('note', m.x + rand(-20, 20), m.y, { z: 100, vz: 40, vx: rand(-20, 20), life: 1.3, color: pick(['#ffe066', '#ff9cf0']) }); },
  },
  shrooms: {
    burst(m) { for (let i = 0; i < 26; i++) spawn('spark', m.x + rand(-40, 40), m.y + rand(-15, 15), { z: rand(10, 40), vz: rand(30, 90), vx: rand(-25, 25), g: -15, life: rand(1.4, 2.2), size: rand(2.5, 4), color: pick(['#b6ff6b', '#fff36b', '#7ef9c8']) }); },
    drip(m) { spawn('spark', m.x + rand(-40, 40), m.y + rand(-15, 15), { z: 20, vz: 30, vx: rand(-8, 8), g: -10, life: 1.6, size: 3, color: pick(['#b6ff6b', '#fff36b']) }); },
  },
  book: {
    burst(m) {
      for (let i = 0; i < 10; i++) spawn('confetti', m.x + rand(-20, 20), m.y + rand(-10, 10), { z: rand(80, 110), vz: rand(60, 140), vx: rand(-90, 90), g: 140, life: 2.2, size: rand(9, 12), rot: rand(0, TAU), vr: rand(-6, 6), color: '#fff6dd' });
      for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; spawn('star', m.x, m.y, { z: 90, vx: Math.cos(a) * 120, vy: Math.sin(a) * 40, vz: 60, g: 40, life: 1.2, size: rand(6, 9), color: pick(['#ffe066', '#c9a6ff']) }); }
    },
    drip(m) { spawn('star', m.x + rand(-30, 30), m.y, { z: rand(70, 110), vz: 30, life: 0.9, size: 5, color: '#ffe066' }); },
  },
  mirror: {
    burst(m) {
      for (let i = 0; i < 12; i++) spawn('heart', m.x + rand(-20, 20), m.y, { z: rand(60, 120), vz: rand(40, 90), vx: rand(-70, 70), life: 1.5, size: rand(8, 12), color: `hsl(${(i * 30) % 360},90%,70%)` });
      for (let i = 0; i < 14; i++) spawn('sparkle', m.x, m.y, { z: 90, vx: rand(-90, 90), vz: rand(20, 120), life: 0.9, size: rand(5, 9), color: '#ffffff' });
    },
    drip(m) { spawn('sparkle', m.x + rand(-24, 24), m.y, { z: rand(50, 120), vz: 20, life: 0.7, size: rand(4, 7), color: `hsl(${rand(0, 360) | 0},90%,80%)` }); },
  },
  orrery: {
    burst(m) {
      for (let i = 0; i < 18; i++) { const a = rand(0, TAU), sp = rand(80, 170); spawn('spark', m.x, m.y, { z: 82, vx: Math.cos(a) * sp, vz: Math.sin(a) * sp, g: 30, life: rand(0.9, 1.4), size: rand(3, 5), color: pick(['#ffd23f', '#6bc5ff', '#ff9f6b', '#c9a6ff']) }); }
      for (let i = 0; i < 6; i++) spawn('star', m.x, m.y, { z: 90, vx: rand(-60, 60), vz: rand(80, 160), g: 100, life: 1.2, size: 8, color: '#ffe066' });
    },
    drip(m) { spawn('sparkle', m.x + rand(-40, 40), m.y, { z: rand(60, 100), vz: 25, life: 0.7, size: 5, color: pick(['#ffd23f', '#6bc5ff']) }); },
  },
  pumpkin: {
    burst(m) {
      for (let i = 0; i < 7; i++) spawn('bat', m.x + rand(-10, 10), m.y, { z: 50, vx: rand(-140, 140), vz: rand(60, 150), vy: rand(-20, 20), life: rand(1.2, 1.8), size: rand(7, 10), rot: rand(0, 6), color: '#3a2a4a' });
      for (let i = 0; i < 10; i++) spawn('smoke', m.x + rand(-20, 20), m.y, { z: rand(30, 60), vz: rand(20, 60), vx: rand(-30, 30), life: 1.3, size: rand(8, 13), color: pick(['#b48bff', '#7b4fc9']) });
      for (let i = 0; i < 8; i++) spawn('sparkle', m.x, m.y, { z: 40, vx: rand(-80, 80), vz: rand(40, 120), life: 0.9, size: 6, color: '#ffb02e' });
    },
    drip(m) { spawn('smoke', m.x + rand(-20, 20), m.y, { z: 70, vz: 25, life: 1.2, size: 6, color: '#b48bff' }); },
  },
};
function updateMagic(dt) {
  const H = G.house, p = G.player;
  for (const m of H.magic) {
    m.t += dt; m.cd -= dt; m.act = Math.max(0, m.act - dt * 0.45);
    const near = !p.frozen && Math.hypot(p.x - m.x, p.y - m.y) < 125;
    if (near && ((!m.near && m.cd <= 0) || m.cd <= -2.5)) { m.cd = 3.5; m.act = 1; MAGIC_FX[m.kind].burst(m); Sound.play(m.kind); }
    if (near && Math.random() < dt * 6) MAGIC_FX[m.kind].drip(m);
    m.near = near;
  }
}

// ------------------------------------------------------------------ update
function checkHouseInteractions() {
  const H = G.house, p = G.player;
  if (p.frozen) return;
  if (p.y > HDOOR.y - 18 && Math.abs(p.x - HDOOR.x) < 60) return startCut('exitHouse');
  if (H.open && !H.seated && H.seatCD <= 0 && Math.hypot(p.x - HSEATS[0].x, p.y - HSEATS[0].y) < 40) sitDown();
}
function updateHouse(dt, mv) {
  const H = G.house;
  if (H.seated && !G.cut) {
    if (mv.mag < 0.3) H.sitArmed = true;
    else if (H.sitArmed && mv.mag > 0.5) standUp();   // push the stick to get up from the table
  }
  updatePlayer(dt, mv);
  if (G.cut) { G.cut.prev = G.cut.t; G.cut.t += dt; CUTS[G.cut.name].update(G.cut.t, dt); }
  if (G.scene !== 'house') return;   // just walked out of the door
  H.seatCD -= dt;
  if (!H.done && !G.cut) { paintUnderFeet(); helpPaint(dt); }
  updateHouseWitches(dt);
  updateMagic(dt);
  updateTable(dt);
  if (Math.random() < dt * 2) spawn('smoke', 372, 210, { z: 40, vz: 26, vx: rand(-4, 8), life: 1.6, size: rand(5, 8), color: '#ffffff' });   // the kettle
  updateFlying(dt);
  updateGuide(dt);
  if (!G.cut) checkHouseInteractions();
  updateParticles(dt);
  updateCamera(dt);
}

// ------------------------------------------------------------------ drawing
let houseBg = null, houseBgScale = 0;
function getHouseBg() {
  const gs = groundScale || 1;
  if (!houseBg || houseBgScale !== gs) { houseBgScale = gs; houseBg = renderHouseBg(gs); }
  return houseBg;
}
function renderHouseBg(gs) {
  const W = HOUSE.W, H = HOUSE.H;
  const cv = document.createElement('canvas');
  cv.width = Math.ceil(W * gs); cv.height = Math.ceil(H * gs);
  const c = cv.getContext('2d');
  c.scale(gs, gs);
  const r = mulberry32(9);
  // wooden floorboards, and purple-and-lilac tiles in the kitchen
  for (let y = 205, row = 0; y < H; y += 38, row++) {
    c.fillStyle = row % 2 ? '#a8714a' : '#b47d53'; c.fillRect(0, y, W, 38);
    c.strokeStyle = 'rgba(70,40,20,0.35)'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke();
    for (let x = (row * 137) % 260; x < W; x += 260 + r() * 60) { c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + 38); c.stroke(); }
  }
  for (let y = 205; y < BARRIER_Y + 14; y += 48) for (let x = 45; x < W - 45; x += 48) {
    c.fillStyle = ((x - 45) / 48 + (y - 205) / 48) % 2 < 1 ? '#d9c6f0' : '#c3a9e6';
    c.fillRect(x, y, 48, Math.min(48, BARRIER_Y + 14 - y));
  }
  // the back wall: starry wallpaper, two windows onto space, shelves full of jars
  c.fillStyle = '#6b4f8f'; c.fillRect(0, 0, W, 205);
  for (let y = 22; y < 180; y += 44) for (let x = 20 + ((y / 44) % 2) * 30; x < W; x += 60) {
    if ((x + y) % 3 < 1) { c.fillStyle = 'rgba(255,224,102,0.35)'; c.beginPath(); c.arc(x, y, 7, 0.6, Math.PI * 2 - 0.6); c.arc(x + 4, y, 6, Math.PI * 2 - 0.9, 0.9, true); c.fill(); }
    else { c.fillStyle = 'rgba(255,224,102,0.3)'; starPath(c, x, y, 6, 2.6, 5); c.fill(); }
  }
  c.fillStyle = '#4a3266'; c.fillRect(0, 188, W, 17);
  setLine(c, 3); c.beginPath(); c.moveTo(0, 205); c.lineTo(W, 205); c.stroke();
  for (const [wx, earth] of [[1250, true], [1470, false]]) {
    c.fillStyle = '#4a3266'; c.beginPath(); c.roundRect(wx - 66, 18, 132, 150, 30); c.fill(); c.stroke();
    c.fillStyle = '#1b1440'; c.beginPath(); c.roundRect(wx - 54, 30, 108, 128, 24); c.fill();
    for (let i = 0; i < 14; i++) { c.fillStyle = `rgba(255,255,255,${0.5 + r() * 0.5})`; c.beginPath(); c.arc(wx - 48 + r() * 96, 40 + r() * 110, 1 + r() * 1.6, 0, TAU); c.fill(); }
    if (earth) drawEarthPlanet(c, wx + 14, 78, 26, 0);
    else { c.fillStyle = '#fff3a0'; c.beginPath(); c.arc(wx - 10, 70, 18, 0.9, Math.PI * 2 - 0.9); c.arc(wx - 2, 70, 15, Math.PI * 2 - 1.3, 1.3, true); c.fill(); }
    c.strokeStyle = '#4a3266'; c.lineWidth = 7;
    c.beginPath(); c.moveTo(wx, 30); c.lineTo(wx, 158); c.moveTo(wx - 54, 100); c.lineTo(wx + 54, 100); c.stroke();
    setLine(c, 3); c.beginPath(); c.roundRect(wx - 54, 30, 108, 128, 24); c.stroke();
    c.fillStyle = '#7a4a28'; c.beginPath(); c.roundRect(wx - 74, 160, 148, 12, 4); c.fill(); c.stroke();
  }
  // a moon clock
  setLine(c, 3); ci(c, 1060, 86, 40, '#fff6dd'); ci(c, 1060, 86, 33, '#ffe9a8', false);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; pDot(c, 1060 + Math.cos(a) * 28, 86 + Math.sin(a) * 28, 2.2); }
  limb(c, [1060, 86, 1060, 64], 2, OL); limb(c, [1060, 86, 1076, 92], 2, OL);
  drawStar(c, 1060, 30, 9, '#ffe066');
  // shelves with jars, bottles and books
  for (const sy of [62, 128]) {
    c.fillStyle = '#7a4a28'; c.beginPath(); c.roundRect(160, sy, 600, 11, 3); c.fill(); c.stroke();
    for (let x = 180; x < 740; x += 46 + r() * 20) {
      const kind = Math.floor(r() * 4), col = pick(['#ff7bd5', '#7bd88f', '#6bc5ff', '#ffd23f', '#c9a6ff', '#ff9f43']);
      setLine(c, 2.5);
      if (kind === 0) { c.fillStyle = col; c.beginPath(); c.roundRect(x - 13, sy - 34, 26, 34, 6); c.fill(); c.stroke(); c.fillStyle = '#c98b58'; c.fillRect(x - 11, sy - 40, 22, 7); c.strokeRect(x - 11, sy - 40, 22, 7); }
      else if (kind === 1) { ci(c, x, sy - 16, 16, col); c.fillStyle = '#e8f4ff'; c.fillRect(x - 4, sy - 42, 8, 12); c.strokeRect(x - 4, sy - 42, 8, 12); }
      else if (kind === 2) { for (let b = 0; b < 3; b++) { c.fillStyle = ['#d94f9a', '#2fa39a', '#7b4fc9'][b]; c.fillRect(x - 15 + b * 10, sy - 40 + b * 3, 9, 40 - b * 3); c.strokeRect(x - 15 + b * 10, sy - 40 + b * 3, 9, 40 - b * 3); } }
      else { c.fillStyle = '#c98b58'; c.beginPath(); c.moveTo(x - 12, sy); c.lineTo(x - 15, sy - 18); c.lineTo(x + 15, sy - 18); c.lineTo(x + 12, sy); c.closePath(); c.fill(); c.stroke(); blobs(c, [[x - 6, sy - 28, 8], [x + 6, sy - 30, 9], [x, sy - 38, 8]], '#5fb04f', 4); }
    }
  }
  // hanging herbs
  for (const hx of [830, 880, 930]) { limb(c, [hx, 0, hx, 34], 2, '#8a5a35'); blobs(c, [[hx - 6, 42, 8], [hx + 6, 44, 8], [hx, 54, 9]], '#6cc66f', 4); }
  // the kitchen counter, with a stove and a sink
  setLine(c, 3);
  c.fillStyle = '#8e6bbf'; c.beginPath(); c.roundRect(140, 186, 640, 78, 6); c.fill(); c.stroke();
  for (let x = 160; x < 760; x += 104) { c.fillStyle = '#9d7ccc'; c.beginPath(); c.roundRect(x, 198, 88, 56, 6); c.fill(); c.stroke(); ci(c, x + 76, 226, 4, '#ffd23f'); }
  c.fillStyle = '#e8c9a0'; c.beginPath(); c.roundRect(130, 168, 660, 22, 6); c.fill(); c.stroke();
  c.fillStyle = '#3a3340'; c.beginPath(); c.roundRect(300, 160, 130, 16, 5); c.fill(); c.stroke();
  for (const bx of [334, 396]) { el(c, bx, 166, 20, 5, '#55505e'); }
  // kettle on the stove
  c.fillStyle = '#ff7bd5'; c.beginPath(); c.moveTo(352, 164); c.quadraticCurveTo(346, 128, 372, 126); c.quadraticCurveTo(398, 128, 392, 164); c.closePath(); c.fill(); c.stroke();
  limb(c, [392, 146, 408, 132], 5, '#ff7bd5'); c.beginPath(); c.arc(372, 132, 14, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); ci(c, 372, 124, 4, '#ffd23f');
  el(c, 620, 176, 46, 9, '#9fd8ff'); limb(c, [620, 168, 620, 146, 638, 146, 638, 154], 4, '#aab4c3');
  for (const [mx, col] of [[500, '#7ec8e3'], [530, '#ffb3c7'], [700, '#a8ffbc']]) { c.fillStyle = col; c.beginPath(); c.roundRect(mx - 9, 150, 18, 18, 3); c.fill(); c.stroke(); }
  // side walls and the front wall with the door
  c.fillStyle = '#4a3266'; c.fillRect(0, 0, 45, H); c.fillRect(W - 45, 0, 45, H);
  c.fillRect(0, HDOOR.y, W, H - HDOOR.y);
  setLine(c, 3);
  c.beginPath(); c.moveTo(45, 205); c.lineTo(45, HDOOR.y); c.lineTo(HDOOR.x - 70, HDOOR.y); c.moveTo(HDOOR.x + 70, HDOOR.y); c.lineTo(W - 45, HDOOR.y); c.lineTo(W - 45, 205); c.stroke();
  c.fillStyle = '#1b1440'; c.fillRect(HDOOR.x - 64, HDOOR.y, 128, H - HDOOR.y);
  for (let i = 0; i < 10; i++) { c.fillStyle = '#ffffff'; c.beginPath(); c.arc(HDOOR.x - 56 + r() * 112, HDOOR.y + 8 + r() * 36, 1.3, 0, TAU); c.fill(); }
  c.fillStyle = '#7a4a28'; c.fillRect(HDOOR.x - 76, HDOOR.y - 6, 12, H - HDOOR.y + 6); c.fillRect(HDOOR.x + 64, HDOOR.y - 6, 12, H - HDOOR.y + 6);
  c.strokeRect(HDOOR.x - 76, HDOOR.y - 6, 12, H - HDOOR.y + 6); c.strokeRect(HDOOR.x + 64, HDOOR.y - 6, 12, H - HDOOR.y + 6);
  // Sarah's space helmet hangs on a hook by the door while she's inside
  limb(c, [HDOOR.x + 118, HDOOR.y + 4, HDOOR.x + 118, HDOOR.y + 14], 3, '#aab4c3');
  bubbleHelmet(c, HDOOR.x + 118, HDOOR.y + 28, 16, 20, 2.5);
  // doormat and the rug under the table
  c.fillStyle = '#7bd88f'; c.beginPath(); c.roundRect(HDOOR.x - 74, HDOOR.y - 50, 148, 38, 10); c.fill(); c.stroke();
  drawStar(c, HDOOR.x, HDOOR.y - 31, 10, '#ffe066');
  el(c, HTABLE.x, HTABLE.y + 8, 250, 120, '#c94f9a'); el(c, HTABLE.x, HTABLE.y + 8, 214, 98, '#e86fb4', 0, false);
  c.strokeStyle = '#ffd6ec'; c.lineWidth = 4; c.setLineDash([10, 12]); c.beginPath(); c.ellipse(HTABLE.x, HTABLE.y + 8, 232, 109, 0, 0, TAU); c.stroke(); c.setLineDash([]);
  // cobwebs in the corners
  c.strokeStyle = 'rgba(255,255,255,0.45)'; c.lineWidth = 1.5;
  for (const [cx, sx] of [[45, 1], [W - 45, -1]]) {
    for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(cx, 205); c.lineTo(cx + sx * Math.cos(i * 0.5) * 70, 205 + Math.sin(i * 0.5) * 70); c.stroke(); }
    for (const rr of [24, 44, 64]) { c.beginPath(); c.arc(cx, 205, rr, sx > 0 ? 0 : Math.PI / 2, sx > 0 ? Math.PI / 2 : Math.PI); c.stroke(); }
  }
  // soft shadows in the corners of the room
  const vg = c.createRadialGradient(W / 2, H / 2, 300, W / 2, H / 2, 1100);
  vg.addColorStop(0, 'rgba(30,10,50,0)'); vg.addColorStop(1, 'rgba(30,10,50,0.35)');
  c.fillStyle = vg; c.fillRect(0, 0, W, H);
  return cv;
}

// the coloring page itself (also drawn small for the corner picture)
function drawPage(c, H, anim, lw) {
  const regs = H.page.regs, t = G.t;
  c.fillStyle = PAPER; c.fillRect(0, 0, PIC_W, PIC_H);
  c.lineJoin = 'round'; c.lineCap = 'round'; c.strokeStyle = OL; c.lineWidth = lw;
  for (let i = 0; i < regs.length; i++) {
    const g = regs[i], f = H.filled[i], k = anim && f ? (t - H.fillT[i]) / 0.5 : 1;
    if (f && k >= 1) { c.fillStyle = g.col; c.fill(g.p, g.rule); }
    else {
      c.fillStyle = PAPER; c.fill(g.p, g.rule);
      if (f) {   // the colour spreads out from where Sarah stepped
        c.save(); c.clip(g.p, g.rule);
        c.fillStyle = g.col; c.beginPath();
        c.arc(H.fillX[i], H.fillY[i], 4 + easeOut(k) * Math.hypot(g.x1 - g.x0, g.y1 - g.y0), 0, TAU); c.fill();
        c.restore();
      }
    }
    c.stroke(g.p);
  }
  for (const d of H.page.decos) d(c);
}
function drawFloorPicture(c) {
  const H = G.house, s = FLOOR_PIC.s;
  c.save(); c.translate(FLOOR_PIC.x, FLOOR_PIC.y); c.scale(s, s);
  c.fillStyle = 'rgba(40,20,10,0.25)'; c.fillRect(10, 12, PIC_W, PIC_H);
  c.fillStyle = '#fffdf6'; c.fillRect(-14, -14, PIC_W + 28, PIC_H + 28);
  drawPage(c, H, true, 2.7);
  setLine(c, 3.2); c.strokeRect(-14, -14, PIC_W + 28, PIC_H + 28);
  c.restore();
}
function drawPicThumb(c) {
  const H = G.house;
  if (!H) return;
  const s = view.hud, w = 170 * s, h = w * 0.7, x = view.w - w - 16 * s, y = 16 * s;
  if (!H.thumb) { H.thumb = document.createElement('canvas'); H.thumb.width = 340; H.thumb.height = 238; }
  if (H.thumbDirty) {
    const tc = H.thumb.getContext('2d');
    tc.setTransform(0.34, 0, 0, 0.34, 0, 0);
    drawPage(tc, H, false, 4);
    H.thumbDirty = false;
  }
  c.save();
  c.fillStyle = '#ffffff'; c.strokeStyle = OL; c.lineWidth = 3;
  c.beginPath(); c.roundRect(x - 6 * s, y - 6 * s, w + 12 * s, h + 12 * s, 10 * s); c.fill(); c.stroke();
  c.drawImage(H.thumb, x, y, w, h);
  c.lineWidth = 2; c.strokeRect(x, y, w, h);
  if (H.done) drawCheck(c, x + w - 4 * s, y + h - 4 * s, 16 * s);
  c.restore();
}
function drawBarrier(c, t) {
  const H = G.house;
  const k = H.open ? 1 - (G.t - H.openT) / 1.2 : 1;
  if (k <= 0) return;
  c.save(); c.globalAlpha = Math.max(0, k);
  const grad = c.createLinearGradient(45, 0, HOUSE.W - 45, 0);
  grad.addColorStop(0, 'rgba(201,166,255,0.8)'); grad.addColorStop(0.5, 'rgba(255,156,240,0.8)'); grad.addColorStop(1, 'rgba(126,249,255,0.8)');
  c.strokeStyle = grad; c.lineWidth = 10; c.lineCap = 'round';
  c.beginPath();
  for (let x = 45; x <= HOUSE.W - 45; x += 20) { const y = BARRIER_Y - 26 + Math.sin(x * 0.02 + t * 2) * 6; if (x === 45) c.moveTo(x, y); else c.lineTo(x, y); }
  c.stroke();
  for (let x = 80; x < HOUSE.W - 45; x += 70) {
    const y = BARRIER_Y - 26 + Math.sin(x * 0.02 + t * 2) * 6 - (1 - k) * 200;
    drawStar(c, x, y + Math.sin(t * 3 + x) * 4, 9 + Math.sin(t * 4 + x) * 2, ['#ffe066', '#ff9cf0', '#7ef9ff'][Math.floor(x / 70) % 3], t + x);
  }
  c.restore();
}
function drawWitchTable(c, x, y, t) {
  shadow(c, x, y + 6, 100, 24);
  setLine(c, 3);
  for (const [lx, ly] of [[-62, -4], [62, -4], [-28, 12], [28, 12]]) limb(c, [x + lx, y + ly - 34, x + lx, y + ly], 8, '#7a4a28');
  el(c, x, y - 34, 104, 58, '#8e5a3a');
  el(c, x, y - 40, 100, 54, '#7b4fc9');
  for (const [sx, sy] of [[-60, -30], [-10, -70], [50, -24], [70, -60], [-40, -64], [10, -16]]) drawStar(c, x + sx, y + sy, 5, '#ffe066');
  // a plate of star cookies
  el(c, x - 36, y - 46, 26, 11, '#ffffff');
  drawStar(c, x - 44, y - 50, 8, '#e8b86a'); drawStar(c, x - 28, y - 46, 8, '#e8b86a'); drawStar(c, x - 36, y - 56, 7, '#e8b86a');
  // the coffee pot
  setLine(c, 3);
  c.fillStyle = '#4a3a5c'; c.beginPath(); c.moveTo(x + 4, y - 50); c.quadraticCurveTo(x - 4, y - 86, x + 16, y - 90); c.quadraticCurveTo(x + 36, y - 86, x + 28, y - 50); c.closePath(); c.fill(); c.stroke();
  limb(c, [x + 30, y - 66, x + 44, y - 80], 4, '#4a3a5c');
  c.beginPath(); c.arc(x + 2, y - 70, 9, Math.PI * 0.5, Math.PI * 1.5); c.stroke();
  ci(c, x + 16, y - 93, 4.5, '#ffd23f');
  drawStar(c, x + 16, y - 68, 6, '#ffe066');
  // a candle
  const fl = Math.sin(t * 9) * 1.5;
  const gl = c.createRadialGradient(x + 62, y - 84, 2, x + 62, y - 84, 40);
  gl.addColorStop(0, 'rgba(255,220,120,0.5)'); gl.addColorStop(1, 'rgba(255,220,120,0)');
  c.fillStyle = gl; c.beginPath(); c.arc(x + 62, y - 84, 40, 0, TAU); c.fill();
  setLine(c, 2.5); c.fillStyle = '#fff3c4'; c.beginPath(); c.roundRect(x + 57, y - 76, 10, 26, 3); c.fill(); c.stroke();
  el(c, x + 62, y - 83 + fl * 0.3, 4.5, 8 + fl, '#ffb02e'); el(c, x + 62, y - 81, 2, 4, '#fff3a0', 0, false);
}
function glowAt(c, x, y, r, col) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, col); g.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
}
function drawMagicThing(c, m, t) {
  const x = m.x, y = m.y, a = m.act, tt = m.t;
  shadow(c, x, y, 40, 12);
  setLine(c, 3);
  switch (m.kind) {
    case 'crystal': {
      c.fillStyle = '#5a3d7a'; c.beginPath(); c.moveTo(x - 26, y); c.lineTo(x - 14, y - 40); c.lineTo(x + 14, y - 40); c.lineTo(x + 26, y); c.closePath(); c.fill(); c.stroke();
      el(c, x, y - 42, 24, 7, '#ffd23f');
      glowAt(c, x, y - 74, 60 + a * 30, `rgba(150,220,255,${0.25 + a * 0.5})`);
      c.save(); c.beginPath(); c.arc(x, y - 74, 30, 0, TAU); c.clip();
      c.fillStyle = '#c4ecff'; c.fillRect(x - 30, y - 104, 60, 60);
      for (let i = 0; i < 3; i++) {
        const ang = tt * (1.2 + a * 4) + i * 2.1;
        c.fillStyle = ['rgba(255,120,220,0.6)', 'rgba(110,190,255,0.6)', 'rgba(190,140,255,0.6)'][i];
        c.beginPath(); c.ellipse(x + Math.cos(ang) * 12, y - 74 + Math.sin(ang) * 9, 17, 10, ang, 0, TAU); c.fill();
      }
      c.restore();
      setLine(c, 3); c.beginPath(); c.arc(x, y - 74, 30, 0, TAU); c.stroke();
      c.strokeStyle = 'rgba(255,255,255,0.9)'; c.lineWidth = 4; c.beginPath(); c.arc(x, y - 74, 22, 3.7, 4.5); c.stroke();
      break;
    }
    case 'potions': {
      for (const lx of [-38, 38]) limb(c, [x + lx, y - 34, x + lx, y], 5, '#7a4a28');
      c.fillStyle = '#8a5a35'; c.beginPath(); c.roundRect(x - 50, y - 42, 100, 11, 4); c.fill(); c.stroke();
      const bottles = [[-30, '#ff7bd5', 0], [-8, '#7bd88f', 1], [14, '#6bc5ff', 2], [36, '#ff9f43', 3]];
      for (const [bx, col, kind] of bottles) {
        const j = Math.sin(tt * 30 + bx) * 3 * a, X = x + bx + j, Y = y - 42;
        setLine(c, 2.5);
        if (kind === 0) { ci(c, X, Y - 15, 14, col); c.fillStyle = '#e8f4ff'; c.fillRect(X - 4, Y - 40, 8, 12); c.strokeRect(X - 4, Y - 40, 8, 12); }
        else if (kind === 1) { c.fillStyle = col; c.beginPath(); c.roundRect(X - 9, Y - 44, 18, 44, 5); c.fill(); c.stroke(); c.fillStyle = '#e8f4ff'; c.fillRect(X - 4, Y - 54, 8, 11); c.strokeRect(X - 4, Y - 54, 8, 11); }
        else if (kind === 2) { tri(c, X - 13, Y, X + 13, Y, X, Y - 30, col); c.fillStyle = '#e8f4ff'; c.fillRect(X - 3, Y - 40, 6, 12); c.strokeRect(X - 3, Y - 40, 6, 12); }
        else { c.fillStyle = col; c.beginPath(); c.roundRect(X - 5, Y - 26, 10, 26, 4); c.fill(); c.stroke(); }
        const top = kind === 0 ? Y - 44 : kind === 1 ? Y - 58 : kind === 2 ? Y - 44 : Y - 30;
        c.fillStyle = '#c98b58'; c.beginPath(); c.roundRect(X - 4, top, 8, 6, 2); c.fill(); c.stroke();
        c.fillStyle = 'rgba(255,255,255,0.7)';
        for (let i = 0; i < 2; i++) { const ph = (tt * (0.8 + a * 2) + i * 0.5 + bx * 0.01) % 1; c.beginPath(); c.arc(X + Math.sin(ph * 9) * 2, Y - 4 - ph * 22, 2, 0, TAU); c.fill(); }
      }
      break;
    }
    case 'harp': {
      // a golden harp: straight pillar on the left, curved neck on top, soundboard down to the base
      el(c, x, y - 4, 28, 8, '#c99a3a');
      const neck = s => { const u = 1 - s; return [u * u * (x - 26) + 2 * u * s * (x + 4) + s * s * (x + 28), u * u * (y - 120) + 2 * u * s * (y - 132) + s * s * (y - 88)]; };
      const board = xx => y - 88 + ((x + 28 - xx) / 48) * 80;
      c.strokeStyle = '#fff6dd'; c.lineWidth = 1.8;
      for (let i = 0; i < 7; i++) {
        const s = 0.12 + i * 0.12, [xt, yt] = neck(s), yb = board(xt), wob = Math.sin(tt * 45 + i * 2) * 3 * a;
        c.beginPath(); c.moveTo(xt, yt); c.quadraticCurveTo(xt + wob, (yt + yb) / 2, xt, yb); c.stroke();
      }
      limb(c, [x - 26, y - 6, x - 26, y - 120], 7, '#e0b440');
      limb(c, [x + 28, y - 88, x - 20, y - 8], 11, '#e0b440');
      c.strokeStyle = OL; c.lineWidth = 11; c.beginPath(); c.moveTo(x - 26, y - 120); c.quadraticCurveTo(x + 4, y - 132, x + 28, y - 88); c.stroke();
      c.strokeStyle = '#e0b440'; c.lineWidth = 6; c.stroke();
      drawStar(c, x - 26, y - 126, 8, '#ffe066');
      break;
    }
    case 'shrooms': {
      glowAt(c, x, y - 10, 70, `rgba(180,255,120,${0.15 + a * 0.4})`);
      const list = [[-36, -6, 1, '#ff5c5c'], [0, -18, 1.25, '#b48bff'], [36, -6, 1, '#5ab8ff'], [-20, 16, 0.8, '#ff9cf0'], [22, 18, 0.9, '#ff5c5c']];
      for (const [dx, dy, s, col] of list) {
        const X = x + dx, Y = y + dy, b = 1 + Math.sin(tt * 12 + dx) * 0.12 * a;
        setLine(c, 2.5);
        c.fillStyle = '#fff3dc'; c.beginPath(); c.roundRect(X - 6 * s, Y - 24 * s, 12 * s, 24 * s, 4); c.fill(); c.stroke();
        c.save(); c.translate(X, Y - 22 * s); c.scale(1, b);
        c.fillStyle = col; c.beginPath(); c.ellipse(0, 0, 22 * s, 18 * s, 0, Math.PI, TAU); c.closePath(); c.fill(); c.stroke();
        c.fillStyle = '#ffffff'; for (const [px, py, r] of [[-9, -7, 3.5], [5, -11, 3], [12, -4, 2.5]]) { c.beginPath(); c.arc(px * s, py * s, r * s, 0, TAU); c.fill(); }
        c.restore();
      }
      break;
    }
    case 'book': {
      limb(c, [x, y, x, y - 46], 7, '#7a4a28');
      el(c, x, y - 2, 18, 6, '#7a4a28');
      const by = y - 84 + Math.sin(tt * 2) * 5;
      c.strokeStyle = `rgba(201,166,255,${0.4 + a * 0.5})`; c.lineWidth = 3; c.setLineDash([6, 7]); c.lineDashOffset = -tt * 30;
      c.beginPath(); c.ellipse(x, y - 52, 40, 11, 0, 0, TAU); c.stroke(); c.setLineDash([]);
      setLine(c, 3);
      c.fillStyle = '#7b4fc9'; c.beginPath(); c.moveTo(x - 46, by + 4); c.lineTo(x, by + 12); c.lineTo(x + 46, by + 4); c.lineTo(x + 44, by - 30); c.lineTo(x, by - 22); c.lineTo(x - 44, by - 30); c.closePath(); c.fill(); c.stroke();
      c.fillStyle = '#fff6dd';
      c.beginPath(); c.moveTo(x - 40, by); c.lineTo(x, by + 7); c.lineTo(x, by - 25); c.lineTo(x - 39, by - 32); c.closePath(); c.fill(); c.stroke();
      c.beginPath(); c.moveTo(x + 40, by); c.lineTo(x, by + 7); c.lineTo(x, by - 25); c.lineTo(x + 39, by - 32); c.closePath(); c.fill(); c.stroke();
      if (a > 0.05) {   // a page flipping over
        const k = (tt * 2.5) % 1, px = x + Math.cos(k * Math.PI) * 39;
        c.beginPath(); c.moveTo(x, by + 7); c.lineTo(px, by - (k < 0.5 ? 0 : 2) - Math.sin(k * Math.PI) * 14); c.lineTo(px, by - 32 - Math.sin(k * Math.PI) * 14); c.lineTo(x, by - 25); c.closePath(); c.fill(); c.stroke();
      }
      c.strokeStyle = 'rgba(122,79,201,0.6)'; c.lineWidth = 2;
      for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(x - 32, by - 20 + i * 7); c.lineTo(x - 8, by - 15 + i * 7); c.stroke(); }
      drawStar(c, x + 20, by - 12, 7, '#ffe066');
      break;
    }
    case 'mirror': {
      limb(c, [x - 16, y, x - 10, y - 30], 5, '#c99a3a'); limb(c, [x + 16, y, x + 10, y - 30], 5, '#c99a3a');
      el(c, x, y - 82, 33, 50, '#e0b440');
      c.save(); c.beginPath(); c.ellipse(x, y - 82, 25, 41, 0, 0, TAU); c.clip();
      const g = c.createLinearGradient(x - 25, y - 123, x + 25, y - 41);
      g.addColorStop(0, '#dff6ff'); g.addColorStop(1, '#9fc8f0');
      c.fillStyle = g; c.fillRect(x - 25, y - 123, 50, 82);
      if (a > 0.02) { c.globalAlpha = a; const rg = c.createLinearGradient(x, y - 123, x, y - 41); RAINBOW.forEach((col, i) => rg.addColorStop(i / 5, col)); c.fillStyle = rg; c.fillRect(x - 25, y - 123, 50, 82); c.globalAlpha = 1; }
      const sh = ((tt * 0.5) % 1.6) - 0.3;
      c.fillStyle = 'rgba(255,255,255,0.6)'; c.beginPath(); c.moveTo(x - 30 + sh * 60, y - 130); c.lineTo(x - 18 + sh * 60, y - 130); c.lineTo(x - 38 + sh * 60, y - 34); c.lineTo(x - 50 + sh * 60, y - 34); c.closePath(); c.fill();
      c.restore();
      setLine(c, 3); c.beginPath(); c.ellipse(x, y - 82, 25, 41, 0, 0, TAU); c.stroke();
      drawHeart(c, x, y - 136, 9, '#ff5c8a');
      break;
    }
    case 'orrery': {
      el(c, x, y - 4, 26, 8, '#b5863a');
      limb(c, [x, y - 4, x, y - 60], 5, '#c99a3a');
      const cy = y - 84, sp = 1 + a * 4;
      c.strokeStyle = 'rgba(255,224,150,0.7)'; c.lineWidth = 1.6;
      const orbits = [[34, 11, 1.6, '#6bc5ff', 8], [54, 17, 1.0, '#ff9f6b', 10], [74, 23, 0.65, '#c9a6ff', 9]];
      for (const [rx, ry] of orbits) { c.beginPath(); c.ellipse(x, cy, rx, ry, 0, 0, TAU); c.stroke(); }
      const planets = orbits.map(([rx, ry, w, col, r], i) => { const ang = tt * w * sp + i * 2; return { x: x + Math.cos(ang) * rx, y: cy + Math.sin(ang) * ry, back: Math.sin(ang) < 0, col, r }; });
      setLine(c, 2.5);
      for (const q of planets) if (q.back) ci(c, q.x, q.y, q.r, q.col);
      glowAt(c, x, cy, 30 + a * 20, `rgba(255,220,100,${0.4 + a * 0.4})`);
      setLine(c, 2.5); ci(c, x, cy, 16, '#ffd23f');
      for (const q of planets) if (!q.back) ci(c, q.x, q.y, q.r, q.col);
      break;
    }
    case 'pumpkin': {
      glowAt(c, x, y - 34, 60 + a * 30, `rgba(255,170,60,${0.2 + a * 0.5})`);
      el(c, x - 20, y - 32, 26, 30, '#ff9f43'); el(c, x + 20, y - 32, 26, 30, '#ff9f43'); el(c, x, y - 32, 26, 32, '#ffad5c');
      const lit = `rgba(255,236,120,${0.7 + a * 0.3})`;
      tri(c, x - 22, y - 36, x - 8, y - 36, x - 15, y - 50, lit); tri(c, x + 8, y - 36, x + 22, y - 36, x + 15, y - 50, lit);
      c.fillStyle = lit; c.beginPath(); c.moveTo(x - 22, y - 24);
      for (let i = 0; i <= 8; i++) c.lineTo(x - 22 + i * 5.5, y - 24 + (i % 2 ? -6 : 0) + Math.sin(i / 8 * Math.PI) * 10);
      c.lineTo(x + 22, y - 24); c.closePath(); c.fill(); c.stroke();
      limb(c, [x, y - 62, x + 4, y - 74], 6, '#5a8f3c');
      // its little witch hat
      el(c, x + 4, y - 66, 30, 7, '#4a2f7a');
      c.fillStyle = '#4a2f7a'; c.beginPath(); c.moveTo(x - 12, y - 68); c.quadraticCurveTo(x, y - 96, x + 12, y - 108); c.quadraticCurveTo(x + 22, y - 112, x + 28, y - 104); c.quadraticCurveTo(x + 16, y - 100, x + 20, y - 68); c.closePath(); c.fill(); c.stroke();
      drawStar(c, x + 6, y - 82, 5, '#ffe066');
      break;
    }
  }
}
function drawEmojiBubble(c, x, y, text, k) {
  c.save(); c.translate(x, y); c.scale(k, k);
  c.font = '26px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif';
  const w = Math.max(46, c.measureText(text).width + 24), h = 44;
  setLine(c, 2.5); c.fillStyle = '#ffffff';
  c.beginPath(); c.roundRect(-w / 2, -h - 10, w, h, 18); c.fill(); c.stroke();
  c.beginPath(); c.moveTo(-8, -11.5); c.lineTo(0, 2); c.lineTo(8, -11.5); c.fill();
  c.beginPath(); c.moveTo(-8, -10); c.lineTo(0, 2); c.lineTo(8, -10); c.stroke();
  c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#000000';
  c.fillText(text, 0, -h / 2 - 9);
  c.restore();
}

function renderHouse() {
  const c = ctx, dpr = view.dpr, cam = G.cam, z = cam.zoom, t = G.t, p = G.player, H = G.house, M = G.moon;
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.fillStyle = '#2a1d3f'; c.fillRect(0, 0, canvas.width, canvas.height);
  const vw = view.w / z, vh = view.h / z, left = cam.x - vw / 2, top = cam.y - vh / 2;
  c.setTransform(dpr * z, 0, 0, dpr * z, -left * dpr * z, -top * dpr * z);
  c.drawImage(getHouseBg(), 0, 0, HOUSE.W, HOUSE.H);
  drawFloorPicture(c);
  drawGuideGround(c);
  const L = [];
  L.push({ y: HTABLE.y, fn: () => drawWitchTable(c, HTABLE.x, HTABLE.y, t) });
  for (const s of HSEATS) L.push({ y: s.y - 3, fn: () => drawChair(c, s.x, s.y) });
  for (const m of H.magic) L.push({ y: m.y, fn: () => drawMagicThing(c, m, t) });
  L.push({ y: BARRIER_Y, fn: () => drawBarrier(c, t) });
  for (const w of M.witches) if (!w.hidden) L.push({ y: w.y + 1, fn: () => drawWitch(c, w, t) });
  L.push({ y: p.y + 2, fn: () => drawBunny(c, 'sarah', {
    x: p.x, y: p.y, t, facing: p.facing, moving: p.moving, walk: p.walk, jump: p.jump, pose: p.pose,
    eyes: p.eyes || (t < p.happyUntil || H.seated ? 'happy' : null), mouth: p.mouth, basket: M.basket, hold: p.hold, sit: p.sit,
  }) });
  L.sort((a, b) => a.y - b.y);
  for (const it of L) it.fn();
  for (const f of G.flying) { shadow(c, f.x, f.y, 12 * f.s); drawItem(c, f.icon, f.x, f.y - f.z, Math.max(0.01, f.s)); }
  drawParticles(c);
  for (const b of H.talk) {
    const k = bubbleScale(b) * Math.min(1, (b.until - G.t) / 0.2);
    if (b.who === 'sarah') drawEmojiBubble(c, p.x + 4, p.y - (p.sit ? 122 : 128), b.text, k);
    else drawEmojiBubble(c, b.who.x, b.who.y - 168 - (b.who.lift || 0), b.text, k);
  }
  drawGuideArrow(c);
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  drawPicThumb(c);
  drawStick(c);
  drawButtons(c);
  drawWhiteFlash(c);
  if (G.fade > 0) { c.fillStyle = `rgba(10,12,30,${G.fade})`; c.fillRect(0, 0, view.w, view.h); }
}
