'use strict';
// Coloring pages for the floor of the witch house. A page is a list of regions (Path2D shapes in a
// 1000 x 700 picture space, each with the colour it becomes) plus line details (eyes, smiles,
// strings) drawn on top. Walking over a region fills it in (see house.js). Built once, on first use.

const PIC_W = 1000, PIC_H = 700;
const PAPER = '#f6f0e1';

function pageBuilder() {
  const regs = [], decos = [];
  const add = (p, col, b, rule) => {
    regs.push({ p, col, rule: rule || 'nonzero', x0: b[0], y0: b[1], x1: b[2], y1: b[3], cx: (b[0] + b[2]) / 2, cy: (b[1] + b[3]) / 2 });
  };
  const rr = (p, x, y, w, h, r) => {
    r = Math.min(r, w / 2, h / 2);
    p.moveTo(x + r, y); p.arcTo(x + w, y, x + w, y + h, r); p.arcTo(x + w, y + h, x, y + h, r);
    p.arcTo(x, y + h, x, y, r); p.arcTo(x, y, x + w, y, r); p.closePath();
  };
  const B = {
    regs, decos, rr,
    rect(x, y, w, h, col, r = 0) { const p = new Path2D(); if (r) rr(p, x, y, w, h, r); else p.rect(x, y, w, h); add(p, col, [x, y, x + w, y + h]); },
    ell(cx, cy, rx, ry, col, rot = 0) {
      const p = new Path2D(); p.ellipse(cx, cy, rx, ry, rot, 0, TAU);
      const m = Math.max(rx, ry);
      add(p, col, rot ? [cx - m, cy - m, cx + m, cy + m] : [cx - rx, cy - ry, cx + rx, cy + ry]);
    },
    circ(cx, cy, r, col) { B.ell(cx, cy, r, r, col); },
    poly(pts, col) {
      const p = new Path2D();
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
      for (let i = 0; i < pts.length; i += 2) {
        const x = pts[i], y = pts[i + 1];
        if (i) p.lineTo(x, y); else p.moveTo(x, y);
        x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y);
      }
      p.closePath(); add(p, col, [x0, y0, x1, y1]);
    },
    star(cx, cy, r, col, n = 5, k = 0.45, rot = -Math.PI / 2) {
      const pts = [];
      for (let i = 0; i < n * 2; i++) { const a = rot + (i * Math.PI) / n, q = i % 2 ? r * k : r; pts.push(cx + Math.cos(a) * q, cy + Math.sin(a) * q); }
      B.poly(pts, col);
    },
    heart(cx, cy, s, col) {
      const p = new Path2D();
      p.moveTo(cx, cy + s * 0.9);
      p.bezierCurveTo(cx - s * 1.3, cy, cx - s * 0.9, cy - s * 1.1, cx, cy - s * 0.4);
      p.bezierCurveTo(cx + s * 0.9, cy - s * 1.1, cx + s * 1.3, cy, cx, cy + s * 0.9);
      p.closePath(); add(p, col, [cx - s * 1.2, cy - s, cx + s * 1.2, cy + s]);
    },
    // a scalloped blob: clouds, tree tops, flower petals, frosting
    cloud(cx, cy, rx, ry, col, n = 8, bump = 1.3) {
      const p = new Path2D();
      for (let i = 0; i <= n; i++) {
        const a = (i / n) * TAU - Math.PI / 2, x = cx + Math.cos(a) * rx, y = cy + Math.sin(a) * ry;
        if (!i) { p.moveTo(x, y); continue; }
        const am = a - Math.PI / n;
        p.quadraticCurveTo(cx + Math.cos(am) * rx * bump, cy + Math.sin(am) * ry * bump, x, y);
      }
      p.closePath(); add(p, col, [cx - rx * bump, cy - ry * bump, cx + rx * bump, cy + ry * bump]);
    },
    ring(cx, cy, rx, ry, w, col, rot = 0) {
      const p = new Path2D(), r2x = Math.max(1, rx - w / 2), r2y = Math.max(1, ry - w / 2);
      p.ellipse(cx, cy, rx + w / 2, ry + w / 2, rot, 0, TAU);
      p.moveTo(cx + Math.cos(rot) * r2x, cy + Math.sin(rot) * r2x);
      p.ellipse(cx, cy, r2x, r2y, rot, 0, TAU);
      const m = Math.max(rx, ry) + w / 2;
      add(p, col, [cx - m, cy - m, cx + m, cy + m], 'evenodd');
    },
    shape(fn, col, b) { const p = new Path2D(); fn(p); add(p, col, b); },
    deco(fn) { decos.push(fn); },
  };
  return B;
}

// ---- line-detail helpers (picture space)
function pDot(c, x, y, r, col = OL) { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
function pSmile(c, x, y, w, col = OL, lw = 2.6) { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); c.moveTo(x - w, y); c.quadraticCurveTo(x, y + w * 0.9, x + w, y); c.stroke(); }
function pLine(c, pts, lw = 2.6, col = OL) { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); c.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); c.stroke(); }
function pFace(c, x, y, s, o = {}) {   // eyes, nose and smile for a round face centred at x,y
  pDot(c, x - 12 * s, y + 8 * s, 4.2 * s); pDot(c, x + 12 * s, y + 8 * s, 4.2 * s);
  if (o.glasses) { c.strokeStyle = OL; c.lineWidth = 2.4; for (const sx of [-1, 1]) { c.beginPath(); c.arc(x + sx * 12 * s, y + 8 * s, 10 * s, 0, TAU); c.stroke(); } pLine(c, [x - 2 * s, y + 7 * s, x + 2 * s, y + 7 * s], 2.4); }
  c.fillStyle = 'rgba(255,120,150,0.45)';
  for (const sx of [-1, 1]) { c.beginPath(); c.ellipse(x + sx * 21 * s, y + 17 * s, 6 * s, 3.6 * s, 0, 0, TAU); c.fill(); }
  if (o.nose !== false) { c.fillStyle = '#ff8fa8'; c.beginPath(); c.ellipse(x, y + 18 * s, 4 * s, 3 * s, 0, 0, TAU); c.fill(); }
  pSmile(c, x, y + 25 * s, 7 * s, o.smileCol || OL);
}

// ---- composite pieces
function sunPic(B, cx, cy, r, n, sun, ray) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU, h = 0.17, r1 = r + 8, r2 = r + 40;
    B.poly([cx + Math.cos(a - h) * r1, cy + Math.sin(a - h) * r1, cx + Math.cos(a) * r2, cy + Math.sin(a) * r2, cx + Math.cos(a + h) * r1, cy + Math.sin(a + h) * r1], ray);
  }
  B.circ(cx, cy, r, sun);
  B.deco(c => { pDot(c, cx - r * 0.3, cy - r * 0.1, 4); pDot(c, cx + r * 0.3, cy - r * 0.1, 4); pSmile(c, cx, cy + r * 0.25, r * 0.3); });
}
function flowerPic(B, x, y, r, petal, mid, stem = true) {
  if (stem) B.rect(x - 4, y, 8, r * 2.3, '#4fae4f');
  B.cloud(x, y, r, r, petal, 6, 1.6);
  B.circ(x, y, r * 0.42, mid);
}
function treePic(B, x, y, s, crown, fruit) {
  B.poly([x - 16 * s, y, x - 11 * s, y - 120 * s, x + 11 * s, y - 120 * s, x + 16 * s, y], '#9a6236');
  B.cloud(x, y - 175 * s, 92 * s, 72 * s, crown, 9, 1.25);
  if (fruit) for (const [dx, dy] of [[-45, -10], [10, -40], [50, 5], [-15, 30], [30, 45], [-60, 40]]) B.circ(x + dx * s, y - 175 * s + dy * s, 11 * s, fruit);
}
function bunnyPic(B, x, y, s, P) {
  const X = v => x + v * s, Y = v => y + v * s, S = v => v * s;
  if (P.longHair) B.shape(p => B.rr(p, X(-46), Y(-152), S(92), S(102), S(36)), P.hair, [X(-46), Y(-152), X(46), Y(-50)]);
  B.ell(X(-17), Y(-190), S(13), S(40), P.fur, -0.18); B.ell(X(17), Y(-190), S(13), S(40), P.fur, 0.18);
  B.ell(X(-17), Y(-188), S(6), S(28), P.ear, -0.18); B.ell(X(17), Y(-188), S(6), S(28), P.ear, 0.18);
  B.ell(X(-17), Y(-9), S(17), S(10), P.fur); B.ell(X(17), Y(-9), S(17), S(10), P.fur);
  if (P.style === 'shirt') {
    B.rect(X(-22), Y(-50), S(18), S(40), P.cloth2, S(5)); B.rect(X(4), Y(-50), S(18), S(40), P.cloth2, S(5));
    B.rect(X(-30), Y(-102), S(60), S(58), P.cloth, S(14));
    B.deco(c => { for (let i = 0; i < 3; i++) pDot(c, X(0), Y(-88 + i * 14), S(3.2)); });
  } else {
    B.shape(p => {
      p.moveTo(X(-22), Y(-102)); p.lineTo(X(22), Y(-102)); p.quadraticCurveTo(X(40), Y(-60), X(48), Y(-16));
      p.quadraticCurveTo(X(0), Y(-6), X(-48), Y(-16)); p.quadraticCurveTo(X(-40), Y(-60), X(-22), Y(-102)); p.closePath();
    }, P.cloth, [X(-48), Y(-102), X(48), Y(-8)]);
    if (P.apron) B.rect(X(-17), Y(-78), S(34), S(42), P.apron, S(8));
  }
  B.ell(X(-38), Y(-78), S(11), S(28), P.fur, 0.35); B.ell(X(38), Y(-78), S(11), S(28), P.fur, -0.35);
  B.circ(X(0), Y(-130), S(38), P.fur);
  if (P.messy) {
    B.shape(p => {
      p.moveTo(X(-35), Y(-140)); p.quadraticCurveTo(X(-38), Y(-176), X(-15), Y(-162)); p.quadraticCurveTo(X(-5), Y(-186), X(9), Y(-165));
      p.quadraticCurveTo(X(26), Y(-180), X(35), Y(-140)); p.quadraticCurveTo(X(0), Y(-152), X(-35), Y(-140)); p.closePath();
    }, P.hair, [X(-38), Y(-186), X(35), Y(-140)]);
  } else {
    B.shape(p => {
      p.arc(X(0), Y(-130), S(39), Math.PI * 1.1, Math.PI * 1.9);
      const zz = [35, -134, 26, -140, 17, -131, 8, -140, -1, -131, -10, -140, -19, -131, -28, -139, -35, -134];
      for (let i = 0; i < zz.length; i += 2) p.lineTo(X(zz[i]), Y(zz[i + 1]));
      p.closePath();
    }, P.hair, [X(-39), Y(-169), X(39), Y(-130)]);
  }
  if (P.beard) {
    B.shape(p => {
      p.moveTo(X(-35), Y(-124)); p.quadraticCurveTo(X(-34), Y(-88), X(0), Y(-82)); p.quadraticCurveTo(X(34), Y(-88), X(35), Y(-124));
      p.quadraticCurveTo(X(0), Y(-102), X(-35), Y(-124)); p.closePath();
    }, P.hair, [X(-35), Y(-124), X(35), Y(-82)]);
  }
  if (P.flower) flowerPic(B, X(50), Y(-112), S(13), '#ff9ccf', '#ffe066', false);
  B.deco(c => pFace(c, X(0), Y(-138), s, { glasses: P.glasses, smileCol: P.beard ? '#f6e3d2' : OL }));
}
function witchPic(B, x, y, s, P) {
  const X = v => x + v * s, Y = v => y + v * s, S = v => v * s;
  B.shape(p => {
    p.moveTo(X(-26), Y(-150)); p.quadraticCurveTo(X(-50), Y(-100), X(-32), Y(-78)); p.lineTo(X(32), Y(-78));
    p.quadraticCurveTo(X(50), Y(-100), X(26), Y(-150)); p.closePath();
  }, P.hair, [X(-50), Y(-150), X(50), Y(-78)]);
  B.rect(X(-17), Y(-36), S(11), S(30), P.socks, S(3)); B.rect(X(6), Y(-36), S(11), S(30), P.socks, S(3));
  B.ell(X(-13), Y(-6), S(14), S(7), '#4a3458'); B.ell(X(13), Y(-6), S(14), S(7), '#4a3458');
  B.poly([X(-18), Y(-112), X(18), Y(-112), X(44), Y(-30), X(-44), Y(-30)], P.dress);
  B.star(X(0), Y(-70), S(13), '#ffe066');
  B.ell(X(-32), Y(-92), S(8), S(22), P.dress, 0.55); B.ell(X(32), Y(-92), S(8), S(22), P.dress, -0.55);
  B.circ(X(-43), Y(-76), S(7.5), P.skin); B.circ(X(43), Y(-76), S(7.5), P.skin);
  if (P.wand) { B.rect(X(47), Y(-112), S(5), S(38), '#8a5a35'); B.star(X(50), Y(-118), S(11), '#ffe066'); }
  B.circ(X(0), Y(-132), S(27), P.skin);
  B.shape(p => {
    p.arc(X(0), Y(-132), S(28), Math.PI * 1.05, Math.PI * 1.95);
    const zz = [24, -128, 15, -134, 6, -127, -3, -134, -12, -127, -21, -133, -26, -128];
    for (let i = 0; i < zz.length; i += 2) p.lineTo(X(zz[i]), Y(zz[i + 1]));
    p.closePath();
  }, P.hair, [X(-28), Y(-160), X(28), Y(-127)]);
  B.ell(X(0), Y(-156), S(50), S(11), P.hat);
  B.shape(p => {
    p.moveTo(X(-25), Y(-158)); p.quadraticCurveTo(X(-10), Y(-212), X(6), Y(-234)); p.quadraticCurveTo(X(20), Y(-250), X(38), Y(-240));
    p.quadraticCurveTo(X(16), Y(-228), X(25), Y(-158)); p.closePath();
  }, P.hat, [X(-25), Y(-250), X(38), Y(-158)]);
  B.poly([X(-22), Y(-174), X(22), Y(-174), X(24), Y(-162), X(-24), Y(-162)], P.band);
  B.star(X(3), Y(-198), S(9), '#ffe066');
  B.deco(c => pFace(c, X(0), Y(-140), s * 0.72, { nose: false }));
}
function picketPic(B, x, y, col) { B.poly([x, y + 70, x, y + 12, x + 13, y - 4, x + 26, y + 12, x + 26, y + 70], col); }
function buntingPic(B, x0, x1, y, n, cols, sag = 22) {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const k0 = (i + 0.1) / n, k1 = (i + 0.9) / n, km = (i + 0.5) / n;
    const yy = k => y + Math.sin(Math.PI * k) * sag;
    const ax = lerp(x0, x1, k0), bx = lerp(x0, x1, k1), mx = lerp(x0, x1, km);
    B.poly([ax, yy(k0), bx, yy(k1), mx, yy(km) + 46], cols[i % cols.length]);
  }
  for (let i = 0; i <= 20; i++) pts.push(lerp(x0, x1, i / 20), y + Math.sin(Math.PI * i / 20) * sag);
  B.deco(c => pLine(c, pts, 2.4));
}
function cupcakePic(B, x, y, s, wrap, frost, cherry) {
  const X = v => x + v * s, Y = v => y + v * s, S = v => v * s;
  B.poly([X(-26), Y(-38), X(26), Y(-38), X(18), Y(0), X(-18), Y(0)], wrap);
  B.cloud(X(0), Y(-48), S(30), S(18), frost, 7, 1.3);
  B.circ(X(0), Y(-74), S(9), cherry);
  B.deco(c => { for (const dx of [-12, 0, 12]) pLine(c, [X(dx * 1.2), Y(-36), X(dx * 0.8), Y(-2)], 2); });
}
function presentPic(B, x, y, w, h, box, ribbon) {
  B.rect(x, y - h, w, h, box, 4);
  B.rect(x + w / 2 - 9, y - h, 18, h, ribbon);
  B.rect(x, y - h / 2 - 8, w, 16, ribbon);
  B.ell(x + w / 2 - 16, y - h - 10, 17, 11, ribbon, -0.4); B.ell(x + w / 2 + 16, y - h - 10, 17, 11, ribbon, 0.4);
}
function starsPic(B, list, col) { for (const [x, y, r] of list) B.star(x, y, r, col); }

// ------------------------------------------------------------------ the pages
// 1. Sarah's house on Earth, with Mommy and Daddy out front
function pageHome(B) {
  B.rect(0, 0, 1000, 460, '#9fd8ff');
  sunPic(B, 880, 92, 46, 10, '#ffd23f', '#ffb02e');
  B.cloud(175, 92, 92, 36, '#d6ecff', 8); B.cloud(610, 66, 74, 28, '#d6ecff', 7);
  B.ell(160, 452, 250, 80, '#8fe0a0'); B.ell(870, 452, 220, 66, '#8fe0a0');
  B.rect(0, 430, 1000, 270, '#7bd88f');
  for (let i = 0; i < 7; i++) picketPic(B, 16 + i * 40, 432, '#ffe08a');
  for (let i = 0; i < 6; i++) picketPic(B, 720 + i * 44, 432, '#ffe08a');
  B.rect(8, 458, 290, 13, '#f2b84c', 4); B.rect(712, 458, 282, 13, '#f2b84c', 4);
  treePic(B, 92, 530, 0.95, '#4fb35e', '#ff5c5c');
  // the house
  B.rect(588, 170, 44, 96, '#c0623f'); B.rect(578, 156, 64, 20, '#a54f33', 4);
  B.rect(340, 290, 320, 234, '#ffcf9e');
  B.poly([306, 302, 500, 150, 694, 302], '#ef6b6b');
  B.rect(298, 296, 404, 18, '#c9483f', 8);
  B.circ(500, 238, 28, '#9fd8ff');
  for (const wx of [364, 554]) {
    B.rect(wx, 330, 82, 74, '#fff0a8', 6);
    B.rect(wx + 7, 337, 31, 28, '#9fd8ff'); B.rect(wx + 44, 337, 31, 28, '#9fd8ff');
    B.rect(wx + 7, 370, 31, 28, '#9fd8ff'); B.rect(wx + 44, 370, 31, 28, '#9fd8ff');
    B.rect(wx - 6, 405, 94, 17, '#b5653f', 4);
    B.circ(wx + 14, 400, 10, '#ff6b8a'); B.circ(wx + 41, 398, 10, '#ffd23f'); B.circ(wx + 68, 400, 10, '#c28bff');
  }
  B.rect(466, 392, 68, 132, '#7a4fc9', 12);
  B.circ(500, 424, 15, '#9fd8ff'); B.circ(521, 462, 7, '#ffd23f');
  B.rect(452, 522, 96, 13, '#c9b79c', 5);
  B.poly([466, 535, 534, 535, 606, 700, 394, 700], '#f0d9a8');
  for (const [sx, sy, w, h] of [[500, 566, 24, 9], [496, 606, 30, 11], [505, 648, 36, 12], [498, 688, 42, 10]]) B.ell(sx, sy, w, h, '#c9b79c');
  // flowers in the lawn
  for (const [fx, fy, a, b] of [[48, 612, '#ff6b8a', '#ffe066'], [150, 648, '#c28bff', '#fff3a0'], [372, 636, '#ff9f43', '#ffe066'], [638, 640, '#6bc5ff', '#fff3a0'], [880, 600, '#ff7bd5', '#ffe066'], [952, 652, '#ffd23f', '#ff9f43']]) flowerPic(B, fx, fy, 17, a, b);
  // a butterfly
  B.ell(236, 222, 18, 13, '#ff9cf0', -0.5); B.ell(264, 222, 18, 13, '#ff9cf0', 0.5);
  B.ell(240, 244, 12, 9, '#c9a6ff', 0.4); B.ell(260, 244, 12, 9, '#c9a6ff', -0.4);
  B.ell(250, 232, 4.5, 16, '#6b4a3a');
  bunnyPic(B, 240, 664, 0.8, { fur: '#ffd3e2', ear: '#ff8fb8', cloth: '#a78bf0', apron: '#fff0a8', hair: '#3b3138', style: 'gown', longHair: true });
  bunnyPic(B, 772, 664, 0.84, { fur: '#f3d5b5', ear: '#ff9fb0', cloth: '#6cbf6a', cloth2: '#4d6fb8', hair: '#6b6e75', style: 'shirt', beard: true, glasses: true, messy: true, flower: true });
  B.deco(c => {
    pLine(c, [478, 238, 522, 238], 2.4); pLine(c, [500, 216, 500, 260], 2.4);   // attic window cross
    for (const [bx, by] of [[330, 90], [372, 120], [760, 160]]) pLine(c, [bx - 12, by - 6, bx, by, bx + 12, by - 6], 2.6);   // birds
    pLine(c, [246, 216, 240, 204], 2); pLine(c, [254, 216, 260, 204], 2);   // butterfly feelers
  });
}

// 2. A big rocket on the moon, with the Earth, the sun and the planets
function pageRocket(B) {
  B.rect(0, 0, 1000, 520, '#27256a');
  sunPic(B, 112, 112, 52, 12, '#ffd23f', '#ff9f43');
  starsPic(B, [[260, 40, 15], [420, 150, 13], [330, 220, 16], [470, 40, 14], [680, 60, 15], [640, 210, 12], [960, 300, 14], [930, 40, 13],
    [40, 300, 15], [150, 400, 13], [890, 420, 15], [740, 260, 13], [370, 330, 14], [610, 400, 12]], '#ffe066');
  B.circ(820, 140, 70, '#4fa8ef');
  B.cloud(790, 115, 26, 18, '#6cc66f', 6, 1.2); B.cloud(850, 170, 28, 16, '#6cc66f', 6, 1.2); B.cloud(845, 95, 14, 10, '#6cc66f', 5, 1.2);
  B.circ(560, 110, 34, '#ff9f6b');
  B.ring(560, 110, 64, 17, 11, '#ffd59a', -0.3);
  B.circ(340, 72, 24, '#b48bff'); B.circ(230, 300, 30, '#7ef9ff'); B.circ(222, 290, 7, '#5ad1c4'); B.circ(240, 312, 6, '#5ad1c4');
  B.circ(700, 330, 21, '#ff7bd5');
  B.poly([940, 200, 860, 248, 870, 262], '#c9e8ff'); B.circ(944, 200, 16, '#fff3a0');   // comet
  // the moon's surface
  B.shape(p => {
    p.moveTo(0, 520);
    for (let i = 0; i <= 10; i++) p.quadraticCurveTo(i * 100 - 50, 500 - (i % 2) * 22, i * 100, 515 - (i % 3) * 6);
    p.lineTo(1000, 700); p.lineTo(0, 700); p.closePath();
  }, '#d9d4e8', [0, 478, 1000, 700]);
  for (const [cx, cy, rx, ry] of [[140, 600, 62, 22], [360, 664, 46, 16], [820, 614, 70, 24], [660, 676, 42, 14], [930, 672, 38, 12]]) B.ell(cx, cy, rx, ry, '#b5afca');
  // the rocket
  B.poly([455, 452, 405, 532, 410, 568, 455, 528], '#ef4b4b'); B.poly([545, 452, 595, 532, 590, 568, 545, 528], '#ef4b4b');
  B.shape(p => { p.moveTo(455, 548); p.lineTo(455, 330); p.quadraticCurveTo(455, 270, 500, 232); p.quadraticCurveTo(545, 270, 545, 330); p.lineTo(545, 548); p.closePath(); }, '#dfe6f1', [455, 232, 545, 548]);
  B.shape(p => { p.moveTo(456, 320); p.quadraticCurveTo(458, 268, 500, 232); p.quadraticCurveTo(542, 268, 544, 320); p.closePath(); }, '#ef4b4b', [456, 232, 544, 320]);
  B.circ(500, 372, 36, '#aab4c3'); B.circ(500, 372, 26, '#9fd8ff');
  B.circ(500, 434, 17, '#aab4c3'); B.circ(500, 434, 11, '#9fd8ff');
  B.rect(455, 458, 90, 22, '#ef4b4b');
  B.rect(480, 490, 40, 58, '#c9ced8', 10);
  B.poly([462, 548, 438, 590, 448, 594, 474, 548], '#9aa3b5'); B.poly([538, 548, 562, 590, 552, 594, 526, 548], '#9aa3b5');
  B.ell(440, 594, 22, 8, '#7d8799'); B.ell(560, 594, 22, 8, '#7d8799');
  // a flag with a heart
  B.rect(702, 438, 8, 132, '#9aa3b5'); B.poly([710, 440, 800, 460, 710, 486], '#ff6b8a'); B.heart(740, 462, 11, '#ffd23f');
  for (const [fx, fy, a] of [[250, 590, '#7ef9ff'], [312, 548, '#ff9cf0'], [880, 548, '#c9a6ff'], [610, 600, '#fff59a']]) flowerPic(B, fx, fy, 18, a, '#fff7c2');
  B.deco(c => {
    // Sarah waving from the window
    c.save(); c.beginPath(); c.arc(500, 372, 26, 0, TAU); c.clip();
    pLine(c, [490, 366, 486, 340], 2.4); pLine(c, [510, 366, 514, 340], 2.4);
    c.strokeStyle = OL; c.lineWidth = 2.4; c.beginPath(); c.arc(500, 382, 14, 0, TAU); c.stroke();
    pDot(c, 495, 380, 2.4); pDot(c, 505, 380, 2.4); pSmile(c, 500, 387, 3.5);
    c.restore();
    pDot(c, 510, 520, 3);   // door knob
  });
}

// 3. The witches' party under the moon
function pageWitchParty(B) {
  B.rect(0, 0, 1000, 480, '#3b2a6e');
  B.circ(860, 218, 58, '#fff3a0');
  B.circ(840, 200, 12, '#f0dc78'); B.circ(878, 236, 9, '#f0dc78'); B.circ(866, 196, 6, '#f0dc78');
  starsPic(B, [[90, 150, 13], [450, 150, 12], [610, 230, 15], [720, 120, 12], [960, 330, 13], [40, 320, 12], [560, 330, 12], [380, 250, 14], [960, 120, 12]], '#ffe066');
  buntingPic(B, 0, 1000, 26, 11, ['#ff5c8a', '#ffd23f', '#7bd88f', '#6bc5ff', '#c28bff'], 26);
  for (const [bx, by, s] of [[190, 180, 1], [330, 120, 0.8], [700, 300, 0.9]]) {
    B.shape(p => {
      p.moveTo(bx, by); p.quadraticCurveTo(bx - 20 * s, by - 22 * s, bx - 44 * s, by - 8 * s); p.quadraticCurveTo(bx - 36 * s, by - 2 * s, bx - 34 * s, by + 8 * s);
      p.quadraticCurveTo(bx - 20 * s, by, bx, by + 6 * s); p.quadraticCurveTo(bx + 20 * s, by, bx + 34 * s, by + 8 * s);
      p.quadraticCurveTo(bx + 36 * s, by - 2 * s, bx + 44 * s, by - 8 * s); p.quadraticCurveTo(bx + 20 * s, by - 22 * s, bx, by); p.closePath();
    }, '#6b5a85', [bx - 44 * s, by - 22 * s, bx + 44 * s, by + 8 * s]);
    B.deco(c => { pDot(c, bx - 4 * s, by - 2 * s, 2, '#ffffff'); pDot(c, bx + 4 * s, by - 2 * s, 2, '#ffffff'); });
  }
  B.rect(0, 470, 1000, 230, '#4f8a5a');
  B.ell(500, 470, 360, 46, '#5e9c68');
  // a witch flying past on her broom
  B.poly([292, 270, 230, 252, 224, 262, 232, 290, 292, 282], '#e8c35a'); B.rect(286, 268, 140, 10, '#a8743f', 5);
  witchPic(B, 350, 290, 0.55, { hair: '#ff8a3d', dress: '#2fa39a', hat: '#1f5f5a', band: '#ffd23f', skin: '#ffe0cc', socks: '#ffffff' });
  // the cauldron with its fire
  for (const fx of [425, 500, 575]) B.poly([fx - 28, 668, fx, 612, fx + 28, 668], '#ff9a3c');
  B.ell(500, 580, 92, 66, '#4a4458');
  B.ell(500, 522, 96, 20, '#6b6478');
  B.ell(500, 520, 80, 13, '#7dff9a');
  for (const [bx, by, r] of [[460, 494, 12], [512, 478, 16], [552, 498, 10], [490, 452, 9], [540, 446, 8]]) B.circ(bx, by, r, '#a8ffbc');
  witchPic(B, 190, 690, 0.95, { hair: '#ff8a3d', dress: '#7b4fc9', hat: '#4a2f7a', band: '#ffd23f', skin: '#ffe0cc', socks: '#ff9cf0', wand: true });
  witchPic(B, 810, 690, 0.95, { hair: '#ffd23f', dress: '#d94f9a', hat: '#7a1f55', band: '#7ef9ff', skin: '#ffe0cc', socks: '#a8ffbc', wand: true });
  for (const [px, py, r] of [[62, 610, 34], [940, 620, 30], [372, 668, 26], [640, 672, 24]]) {
    B.rect(px - 5, py - r - 12, 10, 16, '#5a8f3c', 3);
    B.ell(px, py - r * 0.75, r, r * 0.8, '#ff9f43');
    B.deco(c => { c.fillStyle = OL; c.beginPath(); c.moveTo(px - r * 0.45, py - r * 0.9); c.lineTo(px - r * 0.2, py - r * 0.9); c.lineTo(px - r * 0.32, py - r * 1.1); c.fill();
      c.beginPath(); c.moveTo(px + r * 0.2, py - r * 0.9); c.lineTo(px + r * 0.45, py - r * 0.9); c.lineTo(px + r * 0.32, py - r * 1.1); c.fill(); pSmile(c, px, py - r * 0.6, r * 0.35); });
  }
  for (const [nx, ny, col] of [[620, 380, '#ff9cf0'], [680, 410, '#7ef9ff'], [300, 400, '#ffe066']]) { B.rect(nx + 8, ny - 46, 6, 46, col); B.ell(nx, ny, 13, 10, col, -0.4); }
}

// 4. All the animals together in the park
function pagePark(B) {
  B.rect(0, 0, 1000, 380, '#a6dcff');
  sunPic(B, 96, 86, 42, 10, '#ffd23f', '#ffb02e');
  B.cloud(370, 70, 80, 30, '#d6ecff', 7); B.cloud(700, 104, 70, 26, '#d6ecff', 7);
  treePic(B, 900, 380, 1.05, '#4fb35e', '#ff9f43');
  treePic(B, 230, 360, 0.8, '#6cc66f', null);
  B.rect(0, 350, 1000, 350, '#8fd977');
  B.shape(p => { p.moveTo(0, 470); p.quadraticCurveTo(250, 420, 420, 480); p.quadraticCurveTo(560, 530, 560, 700); p.lineTo(470, 700); p.quadraticCurveTo(470, 560, 380, 520); p.quadraticCurveTo(220, 470, 0, 520); p.closePath(); }, '#f0d9a8', [0, 420, 560, 700]);
  B.ell(770, 470, 165, 56, '#6bc5ff');
  B.ell(860, 492, 24, 9, '#4fb35e'); B.ell(650, 482, 20, 8, '#4fb35e'); flowerPic(B, 862, 486, 9, '#ff9cf0', '#ffe066', false);
  // goose on the pond
  B.ell(730, 456, 44, 22, '#eef1f6'); B.ell(722, 452, 24, 11, '#d5dae4');
  B.shape(p => { p.moveTo(756, 450); p.quadraticCurveTo(780, 420, 766, 392); p.lineTo(780, 386); p.quadraticCurveTo(796, 420, 770, 456); p.closePath(); }, '#eef1f6', [756, 386, 796, 456]);
  B.circ(774, 384, 13, '#eef1f6'); B.poly([784, 380, 806, 386, 784, 392], '#ff9f1c');
  // alligator sunbathing
  B.poly([60, 470, 20, 488, 64, 494], '#5fb04f');
  B.ell(130, 482, 80, 20, '#5fb04f'); B.ell(126, 492, 62, 8, '#c6e48e');
  B.rect(196, 466, 86, 28, '#5fb04f', 13); B.circ(212, 462, 10, '#5fb04f'); B.circ(232, 462, 9, '#5fb04f');
  for (const lx of [90, 120, 160, 190]) B.ell(lx, 502, 12, 7, '#4a9440');
  // alpaca
  for (const lx of [-28, -12, 14, 30]) B.rect(470 + lx - 5, 560, 11, 68, '#8f5f3f', 4);
  B.cloud(470, 548, 62, 34, '#c9965f', 9, 1.2);
  B.rect(500, 446, 30, 100, '#c9965f', 14);
  B.cloud(515, 430, 26, 22, '#e6c6a6', 7, 1.15);
  B.ell(506, 402, 7, 15, '#8f5f3f', -0.3); B.ell(528, 402, 7, 15, '#8f5f3f', 0.3);
  B.cloud(516, 412, 18, 9, '#c9965f', 6, 1.3);
  // dog
  B.ell(150, 642, 15, 9, '#e0a86a', 0.9);
  for (const lx of [-30, -14, 14, 30]) B.rect(200 + lx - 5, 630, 11, 40, '#e0a86a', 4);
  B.ell(200, 630, 48, 22, '#e0a86a'); B.ell(186, 622, 16, 10, '#9a6236');
  B.rect(236, 600, 16, 26, '#e84a4a', 5); B.circ(244, 630, 6, '#ffd23f');
  B.circ(254, 596, 26, '#e0a86a'); B.ell(238, 600, 9, 20, '#9a6236', 0.3); B.ell(272, 604, 13, 9, '#f6d8b0');
  // turtle
  for (const lx of [-26, 22]) B.ell(84 + lx, 676, 13, 9, '#9bd87a');
  B.circ(128, 656, 15, '#9bd87a');
  B.shape(p => { p.moveTo(40, 674); p.quadraticCurveTo(44, 612, 84, 612); p.quadraticCurveTo(124, 612, 128, 674); p.closePath(); }, '#5fae4c', [40, 612, 128, 674]);
  for (const [hx, hy, r] of [[84, 640, 13], [60, 656, 9], [108, 656, 9], [70, 626, 7], [98, 626, 7]]) B.star(hx, hy, r, '#3f8f39', 6, 0.88, 0);
  B.rect(38, 668, 92, 11, '#c9e58a', 5);
  // chickens
  for (const [hx, hy] of [[330, 680], [390, 664]]) {
    B.poly([hx - 20, hy - 28, hx - 34, hy - 50, hx - 16, hy - 36], '#fff4dc');
    B.ell(hx, hy - 24, 24, 19, '#fff4dc'); B.ell(hx - 5, hy - 24, 12, 8, '#efe0c8');
    B.cloud(hx + 16, hy - 62, 9, 6, '#ff5a5a', 5, 1.4);
    B.circ(hx + 16, hy - 48, 12, '#fff4dc'); B.poly([hx + 26, hy - 50, hx + 38, hy - 46, hx + 26, hy - 42], '#ffb02e');
  }
  // fox
  B.ell(612, 650, 40, 13, '#f28a3a', -0.5); B.ell(580, 668, 14, 9, '#fff6ea', -0.5);
  for (const lx of [-16, 14]) B.rect(650 + lx - 4, 650, 9, 32, '#5a3a2a', 4);
  B.ell(650, 648, 34, 19, '#f28a3a');
  B.poly([668, 604, 670, 576, 684, 596], '#f28a3a'); B.poly([686, 600, 698, 574, 704, 602], '#f28a3a');
  B.circ(684, 618, 22, '#f28a3a'); B.ell(694, 628, 12, 7, '#fff6ea');
  // cow
  for (const lx of [-44, -22, 22, 44]) B.rect(850 + lx - 6, 620, 13, 58, '#f4efe6', 4);
  B.rect(780, 560, 140, 72, '#f4efe6', 30);
  B.ell(820, 580, 22, 14, '#3d3431'); B.ell(872, 606, 18, 12, '#3d3431'); B.ell(800, 614, 12, 8, '#3d3431');
  B.ell(852, 636, 16, 9, '#ffb3c1');
  B.poly([926, 532, 920, 512, 934, 526], '#fff1c9'); B.poly([958, 526, 972, 512, 966, 532], '#fff1c9');
  B.ell(912, 548, 14, 7, '#f4efe6', -0.4); B.ell(980, 548, 14, 7, '#f4efe6', 0.4);
  B.rect(920, 528, 52, 60, '#f4efe6', 22); B.ell(946, 580, 25, 15, '#ffb8c6');
  B.circ(946, 600, 8, '#ffd23f');
  for (const [fx, fy, a] of [[470, 650, '#ff6b8a'], [560, 690, '#c28bff'], [30, 560, '#ffd23f'], [980, 668, '#6bc5ff']]) flowerPic(B, fx, fy, 13, a, '#fff3a0', fy < 680);
  B.deco(c => {
    pDot(c, 776, 382, 2.4); pDot(c, 212, 460, 2.4); pDot(c, 232, 460, 2.2); pSmile(c, 246, 482, 14);
    pDot(c, 508, 428, 2.4); pDot(c, 524, 428, 2.4); pSmile(c, 516, 438, 4);
    pDot(c, 258, 590, 2.6); pDot(c, 284, 604, 3.4); pDot(c, 136, 652, 2.4); pSmile(c, 138, 660, 4);
    pDot(c, 404, 618, 2.4); pDot(c, 344, 634, 2.4); pDot(c, 690, 612, 2.6); pDot(c, 704, 626, 3.2);
    pDot(c, 934, 552, 2.8); pDot(c, 958, 552, 2.8); pDot(c, 938, 580, 2.4); pDot(c, 954, 580, 2.4);
    for (const [hx, hy] of [[330, 680], [390, 664]]) { pLine(c, [hx - 6, hy - 6, hx - 8, hy + 6], 2.4, '#ffb02e'); pLine(c, [hx + 6, hy - 6, hx + 8, hy + 6], 2.4, '#ffb02e'); }
    for (const [bx, by] of [[520, 160], [560, 190]]) pLine(c, [bx - 12, by - 6, bx, by, bx + 12, by - 6], 2.6);
  });
}

// 5. A cupcake party
function pageCupcakes(B) {
  B.rect(0, 0, 1000, 470, '#ffd6e6');
  for (let i = 0; i < 9; i++) B.rect(30 + i * 112, 70, 46, 400, '#ffc2d9');
  buntingPic(B, 0, 1000, 24, 12, ['#ff5c8a', '#ffd23f', '#6bc5ff', '#7bd88f', '#c28bff', '#ff9f43'], 30);
  B.rect(0, 470, 1000, 230, '#d39a55');
  for (let i = 0; i < 4; i++) B.rect(0, 486 + i * 54, 1000, 22, '#c98b4a');
  for (const [bx, by, col] of [[110, 180, '#ff5c8a'], [190, 140, '#6bc5ff'], [820, 150, '#ffd23f'], [900, 190, '#7bd88f'], [860, 260, '#c28bff']]) {
    B.ell(bx, by, 40, 50, col); B.poly([bx - 8, by + 56, bx, by + 46, bx + 8, by + 56], col);
    B.deco(c => { c.strokeStyle = OL; c.lineWidth = 2; c.beginPath(); c.moveTo(bx, by + 56); c.quadraticCurveTo(bx + 16, by + 110, bx - 4, by + 170); c.stroke();
      c.strokeStyle = 'rgba(255,255,255,0.8)'; c.lineWidth = 5; c.beginPath(); c.arc(bx - 4, by - 6, 26, 3.6, 4.4); c.stroke(); });
  }
  B.rect(210, 590, 14, 90, '#8a5a35'); B.rect(776, 590, 14, 90, '#8a5a35');
  B.shape(p => { p.moveTo(180, 420); p.lineTo(820, 420); p.lineTo(830, 584); for (let i = 0; i < 12; i++) p.quadraticCurveTo(830 - i * 55 - 27.5, 614, 830 - (i + 1) * 55, 584); p.lineTo(180, 420); p.closePath(); }, '#6bc5ff', [170, 420, 830, 612]);
  // the big cake
  B.rect(380, 330, 240, 96, '#c9a6ff', 12);
  B.rect(410, 250, 180, 86, '#ffd6e6', 12);
  B.rect(440, 186, 120, 70, '#fff1d2', 12);
  B.cloud(500, 330, 120, 10, '#ffffff', 10, 1.6); B.cloud(500, 252, 92, 9, '#ff9ccf', 9, 1.6); B.cloud(500, 188, 62, 8, '#fff59a', 7, 1.6);
  for (let i = 0; i < 5; i++) { const cx = 458 + i * 21; B.rect(cx - 5, 142, 10, 40, ['#6bc5ff', '#ff5c8a', '#7bd88f', '#ffd23f', '#c28bff'][i], 3); B.ell(cx, 132, 7, 11, '#ffb02e'); }
  B.circ(436, 372, 12, '#ff4b6b'); B.circ(500, 380, 12, '#ff4b6b'); B.circ(564, 372, 12, '#ff4b6b');
  B.heart(500, 292, 16, '#ff5c8a');
  for (const [cx, cy, w, f] of [[250, 430, '#ff8ab3', '#fff1d2'], [330, 446, '#7bd88f', '#ffd6e6'], [670, 446, '#ffd23f', '#c9a6ff'], [750, 430, '#6bc5ff', '#fff59a']]) cupcakePic(B, cx, cy, 1, w, f, '#ff4b6b');
  presentPic(B, 40, 690, 110, 80, '#ff8ab3', '#ffd23f');
  presentPic(B, 860, 690, 100, 96, '#7bd88f', '#ff5c8a');
  presentPic(B, 370, 694, 80, 60, '#c28bff', '#6bc5ff');
  presentPic(B, 560, 694, 90, 64, '#ffd23f', '#7a4fc9');
}

// 6. The dinosaurs on the moon
function pageDinos(B) {
  B.rect(0, 0, 1000, 470, '#2b1f63');
  starsPic(B, [[90, 60, 14], [260, 120, 12], [420, 50, 15], [560, 150, 12], [700, 60, 14], [930, 160, 13], [40, 250, 12], [340, 260, 13], [640, 290, 12], [860, 300, 13]], '#ffe066');
  B.circ(820, 100, 54, '#4fa8ef'); B.cloud(800, 86, 20, 14, '#6cc66f', 6, 1.2); B.cloud(842, 118, 18, 11, '#6cc66f', 5, 1.2);
  B.circ(150, 170, 26, '#ff9f6b'); B.ring(150, 170, 48, 12, 8, '#ffd59a', -0.25);
  B.shape(p => { p.moveTo(0, 470); for (let i = 0; i <= 8; i++) p.quadraticCurveTo(i * 125 - 62, 440 + (i % 2) * 30, i * 125, 462); p.lineTo(1000, 700); p.lineTo(0, 700); p.closePath(); }, '#d9d4e8', [0, 440, 1000, 700]);
  for (const [cx, cy, rx, ry] of [[480, 520, 50, 16], [160, 640, 60, 20], [880, 660, 48, 15]]) B.ell(cx, cy, rx, ry, '#b5afca');
  // brontosaurus
  B.poly([120, 470, 30, 500, 120, 500], '#86d1a7');
  for (const lx of [-50, -18, 18, 50]) B.rect(200 + lx - 10, 470, 20, 80, '#62b487', 6);
  B.ell(200, 470, 90, 50, '#86d1a7');
  B.ell(200, 500, 66, 16, '#c9efd6');
  B.shape(p => { p.moveTo(250, 440); p.quadraticCurveTo(300, 380, 300, 290); p.lineTo(330, 290); p.quadraticCurveTo(330, 400, 280, 470); p.closePath(); }, '#86d1a7', [250, 290, 330, 470]);
  B.ell(330, 278, 34, 22, '#86d1a7');
  for (const [sx, sy, r] of [[170, 440, 13], [210, 430, 10], [240, 452, 8]]) B.circ(sx, sy, r, '#62b487');
  // T-rex
  B.poly([520, 640, 440, 660, 520, 614], '#f6a35b');
  B.rect(548, 620, 22, 66, '#e0853a', 7); B.rect(592, 620, 22, 66, '#e0853a', 7);
  B.ell(578, 600, 52, 46, '#f6a35b', -0.3); B.ell(594, 610, 26, 30, '#ffd9b0', -0.3);
  B.rect(608, 576, 26, 8, '#f6a35b', 4);
  B.rect(584, 500, 92, 60, '#f6a35b', 24);
  B.poly([620, 548, 668, 546, 660, 552, 626, 556], '#ffffff');
  // triceratops
  B.poly([840, 520, 960, 520, 950, 540], '#b49ae9');
  for (const lx of [-40, -14, 14, 40]) B.rect(820 + lx - 9, 520, 18, 52, '#9278d6', 6);
  B.ell(830, 520, 74, 40, '#b49ae9');
  B.cloud(748, 486, 40, 44, '#e3d6ff', 8, 1.25);
  B.ell(732, 512, 34, 26, '#b49ae9');
  B.poly([730, 486, 738, 446, 746, 488], '#fff6dd'); B.poly([754, 484, 768, 446, 772, 490], '#fff6dd'); B.poly([706, 510, 688, 496, 706, 522], '#fff6dd');
  for (const [fx, fy, a] of [[380, 600, '#7ef9ff'], [700, 640, '#ff9cf0'], [970, 600, '#c9a6ff'], [60, 600, '#fff59a']]) flowerPic(B, fx, fy, 17, a, '#fff7c2');
  B.deco(c => {
    pDot(c, 338, 272, 3); pSmile(c, 352, 282, 5); pDot(c, 630, 518, 5); pDot(c, 632, 516, 1.6, '#ffffff'); pSmile(c, 650, 534, 6);
    pDot(c, 724, 506, 3.4); pSmile(c, 712, 520, 5);
  });
}

const PAGES = [pageHome, pageRocket, pageWitchParty, pagePark, pageCupcakes, pageDinos];
const pageCache = [];
const hitCtx = document.createElement('canvas').getContext('2d');   // for "is Sarah standing on this part?"
// a point that is really inside the region (for the arrow and the witches' help)
function seedPoint(g) {
  if (hitCtx.isPointInPath(g.p, g.cx, g.cy, g.rule)) return [g.cx, g.cy];
  let best = null, bd = 1e9;
  for (let i = 0; i <= 8; i++) for (let j = 0; j <= 8; j++) {
    const x = lerp(g.x0, g.x1, i / 8), y = lerp(g.y0, g.y1, j / 8);
    if (hitCtx.isPointInPath(g.p, x, y, g.rule)) { const d = (x - g.cx) ** 2 + (y - g.cy) ** 2; if (d < bd) { bd = d; best = [x, y]; } }
  }
  return best || [g.cx, g.cy];
}
function getPage(i) {
  if (!pageCache[i]) {
    const B = pageBuilder(); PAGES[i](B);
    for (const g of B.regs) [g.sx, g.sy] = seedPoint(g);
    pageCache[i] = { regs: B.regs, decos: B.decos };
  }
  return pageCache[i];
}
