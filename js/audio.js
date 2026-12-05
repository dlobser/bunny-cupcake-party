'use strict';
// All sounds are synthesized with Web Audio: no audio files, no words.
// Browsers only allow audio after a tap/click/key, so Sound.init() is called
// from those events (see game.js).

const Sound = (() => {
  let ctx = null, master = null, sfxBus = null, musicBus = null, noiseBuf = null;
  let muted = false;
  try { muted = localStorage.getItem('bunnycupcake_muted') === '1'; } catch (e) { /* ignore */ }
  const lastPlay = {};

  function init() {
    try {
      if (!ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        ctx = new AC();
        master = ctx.createGain();
        master.gain.value = muted ? 0 : 0.9;
        master.connect(ctx.destination);
        const comp = ctx.createDynamicsCompressor();
        comp.threshold.value = -14; comp.knee.value = 10; comp.ratio.value = 4;
        comp.connect(master);
        sfxBus = ctx.createGain(); sfxBus.gain.value = 1; sfxBus.connect(comp);
        musicBus = ctx.createGain(); musicBus.gain.value = 0.55; musicBus.connect(comp);
        const len = Math.floor(ctx.sampleRate * 1.5);
        noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
        const d = noiseBuf.getChannelData(0);
        for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
        setInterval(schedule, 60);
      }
      if (ctx.state === 'suspended') ctx.resume();
    } catch (e) { console.warn('audio init failed', e); }
  }

  function env(g, t0, vol, attack, hold, dur) {
    vol = Math.max(vol, 0.0002);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + attack);
    if (hold > 0) g.gain.setValueAtTime(vol, t0 + attack + hold);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  }

  function shape(param, t0, start, slide, to, dur) {
    param.setValueAtTime(start, t0);
    if (slide) for (const [v, tt] of slide) param.linearRampToValueAtTime(v, t0 + tt);
    else if (to) param.exponentialRampToValueAtTime(to, t0 + dur);
  }

  function tone(o) {
    const t0 = ctx.currentTime + (o.when || 0) + 0.005;
    const dur = o.dur || 0.2;
    const osc = ctx.createOscillator();
    osc.type = o.type || 'sine';
    shape(osc.frequency, t0, o.freq, o.slide, o.to, dur);
    let node = osc;
    if (o.vib) {
      const l = ctx.createOscillator(), lg = ctx.createGain();
      l.frequency.value = o.vib[0]; lg.gain.value = o.vib[1];
      l.connect(lg); lg.connect(osc.frequency);
      l.start(t0); l.stop(t0 + dur + 0.05);
    }
    if (o.filter) {
      const f = ctx.createBiquadFilter();
      f.type = o.filter.type || 'lowpass';
      f.Q.value = o.filter.Q || 0.7;
      shape(f.frequency, t0, o.filter.freq, o.filter.slide, o.filter.to, dur);
      node.connect(f); node = f;
    }
    const g = ctx.createGain();
    env(g, t0, o.vol ?? 0.15, o.attack ?? 0.01, o.hold || 0, dur);
    node.connect(g); g.connect(o.bus || sfxBus);
    osc.start(t0); osc.stop(t0 + dur + 0.05);
  }

  function noise(o) {
    const t0 = ctx.currentTime + (o.when || 0) + 0.005;
    const dur = o.dur || 0.2;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    const f = ctx.createBiquadFilter();
    f.type = o.ftype || 'bandpass';
    f.Q.value = o.Q ?? 1;
    shape(f.frequency, t0, o.freq || 1000, o.slide, o.to, dur);
    const g = ctx.createGain();
    env(g, t0, o.vol ?? 0.1, o.attack ?? 0.01, o.hold || 0, dur);
    src.connect(f); f.connect(g); g.connect(sfxBus);
    src.start(t0, Math.random() * 0.8); src.stop(t0 + dur + 0.05);
  }

  const S = {
    pop() { tone({ freq: 380, to: 950, dur: 0.1, vol: 0.22 }); },
    chime() {
      [784, 988, 1175, 1568].forEach((f, i) => tone({ freq: f, type: 'triangle', dur: 0.55, vol: 0.16, when: i * 0.08 }));
      tone({ freq: 2093, dur: 0.7, vol: 0.05, when: 0.32 });
    },
    sparkle() { for (let i = 0; i < 5; i++) tone({ freq: 1800 + Math.random() * 1600, dur: 0.18, vol: 0.04, when: i * 0.05 }); },
    tink() { tone({ freq: 1500 + Math.random() * 600, dur: 0.12, vol: 0.035 }); },
    yawn() {
      tone({ freq: 250, type: 'sawtooth', dur: 1.4, vol: 0.11, attack: 0.15, hold: 0.7,
        slide: [[340, 0.4], [300, 0.9], [190, 1.35]], vib: [5, 4],
        filter: { type: 'lowpass', freq: 400, Q: 5, slide: [[1300, 0.4], [1000, 0.9], [300, 1.35]] } });
    },
    giggle() {
      [880, 1000, 930, 1060, 980, 1120].forEach((f, i) =>
        tone({ freq: f, to: f * 0.82, type: 'triangle', dur: 0.09, vol: 0.12, when: i * 0.085, vib: [30, 25] }));
    },
    mommy() {
      tone({ freq: 440, slide: [[523, 0.15]], type: 'sine', dur: 0.3, vol: 0.14, vib: [6, 6] });
      tone({ freq: 523, slide: [[698, 0.2]], type: 'sine', dur: 0.45, vol: 0.14, when: 0.3, vib: [6, 8] });
    },
    dad() {
      tone({ freq: 220, slide: [[294, 0.15]], type: 'triangle', dur: 0.28, vol: 0.16, vib: [5, 4] });
      tone({ freq: 294, slide: [[392, 0.18]], type: 'triangle', dur: 0.4, vol: 0.16, when: 0.28, vib: [5, 6] });
    },
    hug() {
      tone({ freq: 520, to: 900, dur: 0.14, vol: 0.1 });
      [523, 659, 784].forEach(f => tone({ freq: f, type: 'triangle', dur: 1.3, vol: 0.06, attack: 0.15, when: 0.1 }));
      S.giggle();
    },
    cluck() {
      [0, 0.12, 0.24].forEach((w, i) => tone({ freq: 520 + i * 40, to: 380, type: 'square', dur: 0.07, vol: 0.07, when: w, filter: { type: 'bandpass', freq: 1400, Q: 2 } }));
      tone({ freq: 760, to: 520, type: 'square', dur: 0.22, vol: 0.08, when: 0.42, filter: { type: 'bandpass', freq: 1600, Q: 2 } });
    },
    moo() {
      tone({ freq: 125, type: 'sawtooth', dur: 1.15, vol: 0.17, attack: 0.12, hold: 0.5,
        slide: [[155, 0.3], [150, 0.75], [100, 1.1]], vib: [4, 3],
        filter: { type: 'lowpass', freq: 450, Q: 3, slide: [[950, 0.3], [700, 0.75], [300, 1.1]] } });
    },
    honk() {
      [0, 0.26].forEach(w => {
        tone({ freq: 340, to: 300, type: 'sawtooth', dur: 0.19, vol: 0.1, when: w, filter: { type: 'bandpass', freq: 1000, Q: 4 } });
        tone({ freq: 680, to: 600, type: 'square', dur: 0.19, vol: 0.025, when: w });
      });
    },
    bark() {
      [0, 0.22].forEach(w => {
        noise({ freq: 700, Q: 1.5, dur: 0.08, vol: 0.16, when: w });
        tone({ freq: 330, to: 170, type: 'sawtooth', dur: 0.14, vol: 0.12, when: w, filter: { type: 'lowpass', freq: 1300 } });
      });
    },
    hum() {
      tone({ freq: 300, type: 'sine', dur: 0.95, vol: 0.16, attack: 0.1, hold: 0.4, slide: [[345, 0.25], [325, 0.6], [280, 0.9]], vib: [6, 8] });
      tone({ freq: 600, type: 'sine', dur: 0.9, vol: 0.03, attack: 0.1, vib: [6, 16] });
    },
    squeak() {
      tone({ freq: 1300, to: 1800, dur: 0.08, vol: 0.12 });
      tone({ freq: 1500, to: 2100, dur: 0.08, vol: 0.1, when: 0.12 });
    },
    gator() {
      tone({ freq: 85, type: 'sawtooth', dur: 0.6, vol: 0.16, attack: 0.05, hold: 0.3, vib: [14, 10], filter: { type: 'lowpass', freq: 420 } });
      tone({ freq: 500, to: 820, type: 'triangle', dur: 0.12, vol: 0.08, when: 0.55 });
      tone({ freq: 620, to: 960, type: 'triangle', dur: 0.12, vol: 0.08, when: 0.7 });
    },
    yip() { [0, 0.16].forEach(w => tone({ freq: 900, slide: [[1500, 0.05], [1000, 0.12]], type: 'triangle', dur: 0.13, vol: 0.12, when: w })); },
    ding() {
      tone({ freq: 1760, dur: 1.7, vol: 0.17 });
      tone({ freq: 2640, dur: 1.2, vol: 0.06 });
      tone({ freq: 4400, dur: 0.5, vol: 0.025 });
    },
    swish() { noise({ freq: 600, to: 2400, Q: 2, dur: 0.3, vol: 0.1, attack: 0.08 }); },
    whoosh() { noise({ freq: 300, to: 1600, Q: 1, dur: 0.45, vol: 0.09, attack: 0.15 }); },
    splash() {
      noise({ ftype: 'lowpass', freq: 3200, to: 300, dur: 0.6, vol: 0.18 });
      tone({ freq: 500, to: 200, dur: 0.15, vol: 0.05 });
    },
    rustle() { noise({ ftype: 'highpass', freq: 2600, dur: 0.18, vol: 0.05, attack: 0.03 }); },
    boing() { tone({ freq: 220, to: 660, dur: 0.18, vol: 0.13 }); },
    nom() { [0, 0.14].forEach(w => tone({ freq: 230, to: 160, type: 'square', dur: 0.07, vol: 0.06, when: w, filter: { type: 'lowpass', freq: 700 } })); },
    oven() { tone({ freq: 110, type: 'sine', dur: 2.0, vol: 0.06, attack: 0.4, hold: 1.0 }); },
    snore() { noise({ ftype: 'lowpass', freq: 300, slide: [[700, 0.6], [250, 1.2]], dur: 1.2, vol: 0.05, attack: 0.5 }); },
    fanfare() {
      [523, 659, 784, 1047].forEach((f, i) => tone({ freq: f, type: 'triangle', dur: 0.3, vol: 0.14, when: i * 0.12 }));
      [523, 659, 784, 1047].forEach(f => tone({ freq: f, type: 'triangle', dur: 1.3, vol: 0.06, when: 0.5 }));
    },
    confetti() { for (let i = 0; i < 6; i++) noise({ freq: 2000 + Math.random() * 3000, Q: 3, dur: 0.05, vol: 0.07, when: i * 0.04 }); },
    // --- rocket and moon
    rumble() {
      noise({ ftype: 'lowpass', freq: 220, dur: 1.1, vol: 0.22, attack: 0.2, hold: 0.6 });
      tone({ freq: 55, type: 'sawtooth', dur: 1.1, vol: 0.08, attack: 0.2, hold: 0.6, filter: { type: 'lowpass', freq: 200 } });
    },
    blastoff() {
      noise({ ftype: 'bandpass', freq: 300, to: 3000, Q: 0.8, dur: 1.4, vol: 0.2, attack: 0.1 });
      tone({ freq: 120, to: 900, type: 'sawtooth', dur: 1.3, vol: 0.06, filter: { type: 'lowpass', freq: 1200 } });
    },
    land() {
      noise({ ftype: 'lowpass', freq: 400, to: 80, dur: 0.5, vol: 0.2 });
      tone({ freq: 90, to: 50, dur: 0.3, vol: 0.15 });
    },
    rawr() {
      tone({ freq: 180, slide: [[290, 0.18], [200, 0.45]], type: 'sawtooth', dur: 0.5, vol: 0.13, attack: 0.04, vib: [18, 12], filter: { type: 'lowpass', freq: 900 } });
    },
    hoot() {
      tone({ freq: 120, slide: [[165, 0.3], [110, 0.8]], dur: 0.85, vol: 0.18, attack: 0.08, vib: [5, 4] });
      tone({ freq: 240, slide: [[330, 0.3], [220, 0.8]], dur: 0.85, vol: 0.04 });
    },
    witch() {
      [1200, 1050, 1250, 1100, 1300].forEach((f, i) => tone({ freq: f, to: f * 0.8, type: 'triangle', dur: 0.08, vol: 0.09, when: i * 0.07, vib: [40, 30] }));
    },
    bubble() { for (let i = 0; i < 3; i++) tone({ freq: 300 + Math.random() * 300, to: 900, dur: 0.07, vol: 0.07, when: i * 0.09 }); },
    magic() { [659, 784, 988, 1319, 1568, 1976].forEach((f, i) => tone({ freq: f, type: 'triangle', dur: 0.45, vol: 0.08, when: i * 0.06 })); },
    // --- witch spells
    poof() { noise({ freq: 900, to: 250, Q: 1, dur: 0.35, vol: 0.14 }); tone({ freq: 300, to: 700, dur: 0.12, vol: 0.08 }); },
    neigh() {
      tone({ freq: 500, slide: [[900, 0.12], [760, 0.5], [420, 0.85]], type: 'sawtooth', dur: 0.9, vol: 0.09, vib: [22, 40], filter: { type: 'bandpass', freq: 1400, Q: 1.5 } });
    },
    clop() { tone({ freq: 900 + Math.random() * 200, to: 500, type: 'triangle', dur: 0.05, vol: 0.07, filter: { type: 'bandpass', freq: 1200, Q: 3 } }); },
    meow() {
      tone({ freq: 620, slide: [[880, 0.12], [700, 0.35], [520, 0.5]], type: 'triangle', dur: 0.55, vol: 0.13, vib: [7, 10], filter: { type: 'lowpass', freq: 2400 } });
    },
    grow() { tone({ freq: 160, to: 640, type: 'sawtooth', dur: 0.7, vol: 0.07, vib: [8, 20], filter: { type: 'lowpass', freq: 1200 } }); },
    shrink() { tone({ freq: 640, to: 200, type: 'sawtooth', dur: 0.5, vol: 0.06, vib: [8, 20], filter: { type: 'lowpass', freq: 1400 } }); },
    stomp() { tone({ freq: 90, to: 38, dur: 0.25, vol: 0.2 }); noise({ ftype: 'lowpass', freq: 300, dur: 0.18, vol: 0.1 }); },
    whistle() { tone({ freq: 700, to: 1900, dur: 0.6, vol: 0.035, vib: [12, 20] }); },
    boom() {
      noise({ ftype: 'lowpass', freq: 900, to: 120, dur: 0.7, vol: 0.2 });
      for (let i = 0; i < 7; i++) noise({ ftype: 'highpass', freq: 4000, dur: 0.03, vol: 0.05, when: 0.15 + Math.random() * 0.6 });
    },
    // --- the witches' cottage
    creak() { tone({ freq: 190, slide: [[240, 0.2], [150, 0.5]], type: 'sawtooth', dur: 0.55, vol: 0.05, vib: [18, 14], filter: { type: 'bandpass', freq: 900, Q: 4 } }); },
    pour() { noise({ ftype: 'bandpass', freq: 1500, to: 700, Q: 2, dur: 0.9, vol: 0.07, attack: 0.08 }); for (let i = 0; i < 4; i++) tone({ freq: 500 + i * 90, to: 800, dur: 0.06, vol: 0.03, when: 0.2 + i * 0.15 }); },
    sip() { noise({ ftype: 'bandpass', freq: 700, to: 1600, Q: 3, dur: 0.28, vol: 0.05, attack: 0.05 }); },
    babble() { const n = 2 + Math.floor(Math.random() * 3); for (let i = 0; i < n; i++) { const f = 700 + Math.random() * 500; tone({ freq: f, to: f * (Math.random() < 0.5 ? 0.8 : 1.2), type: 'triangle', dur: 0.08, vol: 0.06, when: i * 0.09, vib: [30, 20] }); } },
    crystal() { seq([[81, 0], [85, 0.11], [88, 0.22], [93, 0.33], [92, 0.5], [88, 0.66]], { type: 'sine', vol: 0.06, dur: 0.8, vib: [6, 7], attack: 0.04 }); },
    potions() {
      [60, 64, 67, 72, 67, 76].forEach((m, i) => tone({ freq: mtof(m), to: mtof(m + 7), dur: 0.09, vol: 0.09, when: i * 0.1 }));
      noise({ ftype: 'bandpass', freq: 900, Q: 6, dur: 0.6, vol: 0.03 });
    },
    harp() { seq([60, 62, 64, 67, 69, 72, 74, 76, 79, 81, 84].map((m, i) => [m, i * 0.045]), { type: 'triangle', vol: 0.05, dur: 0.9 }); },
    shrooms() { seq([[72, 0], [76, 0.13], [79, 0.26], [76, 0.39], [84, 0.52]], { type: 'sine', vol: 0.1, dur: 0.16, attack: 0.005 }); S.boing(); },
    book() {
      for (let i = 0; i < 4; i++) noise({ ftype: 'highpass', freq: 3000, dur: 0.05, vol: 0.05, when: i * 0.06 });
      seq([[76, 0.25], [79, 0.37], [83, 0.49], [88, 0.61]], { type: 'triangle', vol: 0.07, dur: 0.5 });
    },
    mirror() { seq([[64, 0], [67, 0.08], [71, 0.16], [74, 0.24], [79, 0.32]], { type: 'sine', vol: 0.045, dur: 1.5, attack: 0.25 }); S.sparkle(); },
    orrery() { seq([[84, 0], [88, 0.14], [91, 0.28], [88, 0.42], [86, 0.56], [83, 0.7], [84, 0.84]], { type: 'triangle', vol: 0.06, dur: 0.25 }); },
    pumpkin() { seq([[57, 0], [60, 0.13], [64, 0.26], [63, 0.39], [60, 0.52], [57, 0.65], [56, 0.78], [57, 0.91]], { type: 'square', vol: 0.05, dur: 0.18, filter: { type: 'lowpass', freq: 1200 } }); },
  };
  // a little tune: [[midi, when, dur?], ...]
  function seq(notes, o) { for (const n of notes) tone(Object.assign({}, o, { freq: mtof(n[0]), when: n[1], dur: n[2] || o.dur || 0.3 })); }

  // Gentle original music-box tune (C major pentatonic).
  const MEL = [76, 79, 81, 79, 76, 74, 72, 74, 76, 79, 81, 84, 81, 79, 76, 0,
    74, 76, 79, 76, 74, 72, 69, 72, 74, 76, 74, 72, 72, 0, 0, 0];
  const BASS = [48, 43, 48, 43, 45, 52, 45, 52, 41, 48, 43, 50, 43, 50, 48, 0];
  const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
  let mode = 'day', step = 0, nextT = 0;
  // Songs for inside the witches' cottage: a spooky-sweet waltz, and four tunes the witches play
  // at the coffee table (swing, polka, music-box lullaby, calypso). 0 = rest.
  const SONGS = {
    house: { spb: 0.3, wave: 'sine', vol: 0.055, len: 2, shine: true, bassEvery: 3,
      mel: [69, 72, 76, 74, 72, 71, 69, 0, 64, 65, 69, 72, 71, 0, 67, 64, 0, 0, 69, 72, 76, 77, 76, 74, 72, 71, 69, 71, 72, 74, 76, 0, 0, 69, 0, 0],
      bass: [45, 41, 43, 40, 45, 41, 43, 45, 45, 38, 40, 45] },
    cafe0: { spb: 0.2, wave: 'triangle', vol: 0.05, len: 1.3, swing: 0.3, bassEvery: 2, hat: true,
      mel: [72, 76, 79, 81, 79, 76, 74, 72, 74, 77, 81, 84, 83, 81, 79, 0, 76, 79, 83, 86, 84, 81, 79, 76, 77, 76, 74, 72, 71, 72, 0, 0],
      bass: [48, 52, 55, 57, 53, 57, 60, 62, 55, 59, 62, 59, 48, 52, 55, 48] },
    cafe1: { spb: 0.18, wave: 'square', vol: 0.035, len: 0.9, bassEvery: 2, beat: true, filter: { type: 'lowpass', freq: 1800 },
      mel: [62, 65, 69, 65, 62, 65, 69, 74, 73, 70, 67, 64, 61, 64, 67, 70, 69, 65, 62, 65, 69, 74, 77, 74, 73, 69, 64, 61, 62, 0, 62, 0],
      bass: [38, 45, 38, 45, 43, 50, 45, 52, 38, 45, 37, 45, 38, 45, 38, 0] },
    cafe2: { spb: 0.26, wave: 'sine', vol: 0.055, len: 1.8, shine: true, bassEvery: 4,
      mel: [77, 0, 72, 0, 74, 76, 77, 0, 79, 77, 76, 74, 72, 0, 0, 0, 74, 0, 70, 0, 72, 74, 76, 0, 77, 76, 74, 72, 77, 0, 0, 0],
      bass: [53, 58, 60, 53, 50, 58, 60, 53] },
    cafe3: { spb: 0.17, wave: 'triangle', vol: 0.05, len: 0.8, bassEvery: 2, beat: true,
      mel: [67, 71, 74, 71, 0, 74, 76, 74, 72, 76, 79, 76, 74, 0, 71, 0, 67, 71, 74, 79, 78, 76, 74, 71, 72, 71, 69, 67, 66, 67, 0, 0],
      bass: [43, 50, 43, 50, 48, 55, 48, 55, 50, 57, 50, 57, 43, 50, 43, 0] },
  };

  function scheduleSong(song) {
    const spb = song.spb;
    if (nextT < ctx.currentTime - 0.05) nextT = ctx.currentTime + 0.05;
    while (nextT < ctx.currentTime + 0.3) {
      const w0 = nextT - ctx.currentTime, when = w0 + (song.swing && step % 2 ? spb * song.swing : 0);
      const m = song.mel[step % song.mel.length];
      if (m) {
        tone({ freq: mtof(m), type: song.wave, dur: spb * song.len, vol: song.vol, when, bus: musicBus, filter: song.filter });
        if (song.shine) tone({ freq: mtof(m + 12), type: 'sine', dur: spb, vol: 0.012, when, bus: musicBus });
      }
      if (step % song.bassEvery === 0) {
        const b = song.bass[(step / song.bassEvery) % song.bass.length];
        if (b) tone({ freq: mtof(b), type: 'sine', dur: spb * song.bassEvery * 0.9, vol: 0.06, attack: 0.02, when: w0, bus: musicBus });
      }
      if (song.beat && step % 4 === 0) tone({ freq: 120, to: 45, dur: 0.12, vol: 0.08, when: w0, bus: musicBus });
      if ((song.beat || song.hat) && step % 2 === 1) noise({ ftype: 'highpass', freq: 6500, dur: 0.04, vol: 0.02, when });
      nextT += spb;
      step++;
    }
  }

  function schedule() {
    if (!ctx || ctx.state !== 'running') return;
    if (SONGS[mode]) return scheduleSong(SONGS[mode]);
    const spb = mode === 'party' ? 0.2 : mode === 'night' ? 0.46 : mode === 'moon' ? 0.38 : 0.3;
    if (nextT < ctx.currentTime - 0.05) nextT = ctx.currentTime + 0.05;
    while (nextT < ctx.currentTime + 0.3) {
      const when = nextT - ctx.currentTime;
      const tr = mode === 'night' ? -12 : mode === 'moon' ? 5 : 0;
      const m = MEL[step % MEL.length];
      if (m) {
        tone({ freq: mtof(m + tr), type: 'triangle', dur: spb * 1.6, vol: 0.05, when, bus: musicBus });
        tone({ freq: mtof(m + tr + 12), type: 'sine', dur: spb * 1.2, vol: 0.012, when, bus: musicBus });
      }
      if (step % 2 === 0) {
        const b = BASS[(step / 2) % BASS.length];
        if (b) tone({ freq: mtof(b), type: 'sine', dur: spb * 2.2, vol: 0.06, attack: 0.02, when, bus: musicBus });
      }
      if (mode === 'party' && step % 2 === 1) noise({ ftype: 'highpass', freq: 6000, dur: 0.05, vol: 0.025, when });
      nextT += spb;
      step++;
    }
  }

  function play(name) {
    if (!ctx || muted || ctx.state !== 'running') return;
    const now = performance.now();
    if (lastPlay[name] && now - lastPlay[name] < 70) return;
    lastPlay[name] = now;
    const f = S[name];
    if (f) { try { f(); } catch (e) { console.warn(e); } }
  }

  function setMode(m) { if (m !== mode && (SONGS[m] || SONGS[mode])) step = 0; mode = m; }
  // one note, for colouring in (each new part plays the next note of a scale)
  function note(m, o = {}) {
    if (!ctx || muted || ctx.state !== 'running') return;
    try { tone({ freq: mtof(m), type: o.type || 'triangle', dur: o.dur || 0.3, vol: o.vol || 0.06 }); } catch (e) { console.warn(e); }
  }

  function toggleMute() {
    muted = !muted;
    try { localStorage.setItem('bunnycupcake_muted', muted ? '1' : '0'); } catch (e) { /* ignore */ }
    if (master) master.gain.setTargetAtTime(muted ? 0 : 0.9, ctx.currentTime, 0.05);
    return muted;
  }

  return { init, play, note, setMode, toggleMute, get muted() { return muted; }, get mode() { return mode; } };
})();
