// Som: piano sintetizado, aplausos (5 plateias) e "plim" das estrelas — tudo gerado no navegador, sem arquivos.
const Sound = (() => {
  let ctx, master, forte, noiseBuf;

  function ac() {
    if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain();
      master.gain.value = 0.9;
      const comp = ctx.createDynamicsCompressor();
      master.connect(comp);
      comp.connect(ctx.destination);
      forte = saidaForte(ctx);
    }
    if (ctx.state === "suspended") ctx.resume();
    return ctx;
  }

  // Saída das notas de referência: bem mais forte que o resto, com limitador e teto macio para não estourar.
  const REFORCO = 6;
  function saidaForte(c) {
    const g = c.createGain(); g.gain.value = REFORCO;
    const lim = c.createDynamicsCompressor();
    lim.threshold.value = -12; lim.knee.value = 6; lim.ratio.value = 8; lim.attack.value = 0.002; lim.release.value = 0.12;
    const meio = c.createGain(); meio.gain.value = 0.5;          // a curva abaixo devolve o dobro
    const teto = c.createWaveShaper(), k = new Float32Array(4097);
    for (let i = 0; i < k.length; i++) { const x = i / 2048 - 1, a = Math.abs(x) * 2; k[i] = Math.sign(x) * (a < 0.7 ? a : 0.7 + 0.28 * Math.tanh((a - 0.7) / 0.28)); }
    teto.curve = k;
    g.connect(lim); lim.connect(meio); meio.connect(teto); teto.connect(c.destination);
    return g;
  }

  const hz = m => 440 * Math.pow(2, (m - 69) / 12);

  // Nas notas de referência os harmônicos são mais fortes e o som se sustenta mais: o alto-falante do celular
  // quase não reproduz o grave (Dó4 = 262 Hz), então é por eles que a nota aparece.
  const NORMAL = { parciais: [[1, 1], [2, 0.5], [3, 0.25], [4, 0.14], [5, 0.07], [6, 0.035]], sustenta: 0.3, cai: 0.35, brilho: 9 };
  const REFERENCIA = { parciais: [[1, 0.75], [2, 0.9], [3, 0.8], [4, 0.6], [5, 0.42], [6, 0.28], [7, 0.16], [8, 0.1]], sustenta: 0.8, cai: 0.8, brilho: 18 };

  // Piano: parciais harmônicos com ataque rápido e decaimento; parciais agudos somem antes.
  function piano(midi, when, dur, referencia) {
    const c = ac();
    const f = hz(midi), tom = referencia ? REFERENCIA : NORMAL;
    const out = c.createGain();
    out.gain.value = 0.32;
    const lp = c.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = Math.min(9000, f * tom.brilho);
    out.connect(lp);
    lp.connect(referencia ? forte : master);
    for (const [h, a] of tom.parciais) {
      const o = c.createOscillator();
      o.frequency.value = f * h * (referencia ? 1 : 1 + 0.0003 * h * h); // leve inarmonicidade de corda (não na referência)
      // na referência cada harmônico entra um tiquinho depois (fases de Schroeder): os picos não se somam e cabe mais volume
      const atraso = referencia ? ((h * (h - 1) / 16) % 1) / (f * h) : 0;
      const g = c.createGain();
      g.gain.setValueAtTime(0, when);
      g.gain.linearRampToValueAtTime(a, when + 0.006);
      g.gain.setTargetAtTime(a * tom.sustenta, when + 0.006, tom.cai / h);
      g.gain.setTargetAtTime(0, when + dur, 0.09);
      o.connect(g);
      g.connect(out);
      o.start(when + atraso);
      o.stop(when + dur + 0.6);
    }
  }

  function noise(c) {
    if (!noiseBuf) {
      noiseBuf = c.createBuffer(1, c.sampleRate, c.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    return noiseBuf;
  }

  function clap(c, t, gain) {
    const s = c.createBufferSource();
    s.buffer = noise(c);
    const bp = c.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = 800 + Math.random() * 1800;
    bp.Q.value = 0.7 + Math.random() * 0.9;
    const g = c.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(gain, t + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0005, t + 0.04 + Math.random() * 0.06);
    s.connect(bp);
    bp.connect(g);
    g.connect(master);
    s.start(t, Math.random() * 0.8, 0.14);
  }

  // ---------- Aplausos realistas, pré-gravados no próprio navegador (OfflineAudioContext) ----------
  // Cada "pessoa" bate palmas no seu ritmo, com seu timbre e posição no espaço.
  // 1: 3 pessoas espaçadas · 2: barzinho · 3: plateia de 20 · 4: teatro com 80 · 5: 80 + assovios e gritos
  const CROWDS = {
    1: { people: 3,  rate: [1.9, 2.6], dur: 2.4, room: 0.25, wet: 0.10, loud: 0.50 },
    2: { people: 9,  rate: [3.4, 4.8], dur: 3.0, room: 0.6,  wet: 0.18, loud: 0.62, cheers: 2, whistles: 0 },
    3: { people: 20, rate: [3.6, 5.0], dur: 3.6, room: 1.0,  wet: 0.25, loud: 0.75 },
    4: { people: 80, rate: [3.6, 5.2], dur: 4.4, room: 1.9,  wet: 0.32, loud: 0.88 },
    5: { people: 80, rate: [3.8, 5.4], dur: 6.0, room: 1.9,  wet: 0.32, loud: 1.0, cheers: 10, whistles: 5, roar: true },
  };
  const SR = 44100, rnd = (a, b) => a + Math.random() * (b - a);
  const crowdBufs = {};
  let current = null;

  function makeNoise(c, secs) {
    const b = c.createBuffer(1, Math.floor(SR * secs), SR), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return b;
  }
  function makeIR(c, secs) {
    const n = Math.floor(SR * secs), b = c.createBuffer(2, n, SR);
    for (let ch = 0; ch < 2; ch++) {
      const d = b.getChannelData(ch); let lp = 0;
      for (let i = 0; i < n; i++) { lp += 0.35 * ((Math.random() * 2 - 1) - lp); d[i] = lp * Math.pow(1 - i / n, 3); }
    }
    return b;
  }
  function pan(c, dest, p) {
    if (!c.createStereoPanner) return dest;
    const s = c.createStereoPanner(); s.pan.value = p; s.connect(dest); return s;
  }

  function renderCrowd(level) {
    const cfg = CROWDS[level];
    const len = cfg.dur + cfg.room + 0.3;
    const c = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(2, Math.ceil(SR * len), SR);
    const bus = c.createGain(); bus.connect(c.destination);
    const verb = c.createConvolver(); verb.buffer = makeIR(c, cfg.room);
    const wet = c.createGain(); wet.gain.value = cfg.wet; bus.connect(verb); verb.connect(wet); wet.connect(c.destination);
    const nz = makeNoise(c, 2);
    const per = 1 / Math.sqrt(cfg.people);

    // Palmas
    for (let p = 0; p < cfg.people; p++) {
      const out = pan(c, bus, rnd(-0.85, 0.85));
      const f = rnd(900, 2300), q = rnd(0.8, 1.6), body = rnd(0.5, 1), decay = rnd(0.012, 0.03);
      const vol = rnd(0.45, 1) * per;
      const period = 1 / rnd(cfg.rate[0], cfg.rate[1]);
      let t = rnd(0, level === 1 ? 0.6 : 0.35);
      const stop = cfg.dur - rnd(0, cfg.dur * 0.25);
      while (t < stop) {
        const x = t / cfg.dur;
        const env = Math.min(1, x * 6) * (x > 0.7 ? Math.max(0, 1 - (x - 0.7) / 0.3) : 1);
        const s = c.createBufferSource(); s.buffer = nz;
        const bp = c.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = f * rnd(0.93, 1.07); bp.Q.value = q;
        const g = c.createGain();
        const a = vol * env * rnd(0.75, 1.1) * (0.6 + 0.4 * body);
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a, t + 0.0015);
        g.gain.exponentialRampToValueAtTime(0.0003, t + decay * 5);
        s.connect(bp); bp.connect(g); g.connect(out);
        s.start(t, Math.random() * 1.8, decay * 5 + 0.01);
        t += period * rnd(0.88, 1.12);
      }
    }

    // Ovação de fundo (murmúrio da plateia)
    if (cfg.roar) {
      const s = c.createBufferSource(); s.buffer = nz; s.loop = true;
      const lp = c.createBiquadFilter(); lp.type = "bandpass"; lp.frequency.value = 700; lp.Q.value = 0.5;
      const g = c.createGain();
      g.gain.setValueAtTime(0, 0); g.gain.linearRampToValueAtTime(0.25, 0.8);
      g.gain.setValueAtTime(0.25, cfg.dur * 0.7); g.gain.linearRampToValueAtTime(0, cfg.dur);
      s.connect(lp); lp.connect(g); g.connect(bus); s.start(0); s.stop(cfg.dur);
    }

    // Gritos "uhuu" / "êêê"
    const vowels = [[300, 870], [530, 1840], [730, 1090], [400, 2000]];
    for (let i = 0; i < (cfg.cheers || 0); i++) {
      const out = pan(c, bus, rnd(-0.8, 0.8));
      const female = Math.random() < 0.5, f0 = female ? rnd(260, 380) : rnd(150, 230);
      const t = rnd(0.2, cfg.dur * 0.55), d = rnd(0.9, 1.8);
      const o = c.createOscillator(); o.type = "sawtooth";
      o.frequency.setValueAtTime(f0 * 0.8, t); o.frequency.linearRampToValueAtTime(f0 * 1.25, t + 0.25);
      o.frequency.setValueAtTime(f0 * 1.25, t + d * 0.6); o.frequency.linearRampToValueAtTime(f0 * 0.9, t + d);
      const vib = c.createOscillator(); vib.frequency.value = rnd(4.5, 6.5);
      const vg = c.createGain(); vg.gain.value = f0 * 0.03; vib.connect(vg); vg.connect(o.frequency);
      const g = c.createGain();
      const v = vowels[Math.floor(Math.random() * vowels.length)];
      const a = 0.05 / Math.sqrt(cfg.cheers) * 2.2;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a, t + 0.12);
      g.gain.setValueAtTime(a, t + d * 0.7); g.gain.linearRampToValueAtTime(0, t + d);
      for (const [ff, aa] of [[v[0], 1], [v[1], 0.5], [2800, 0.15]]) {
        const bp = c.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = ff * (female ? 1.12 : 1); bp.Q.value = 6;
        const fg = c.createGain(); fg.gain.value = aa * 3; o.connect(bp); bp.connect(fg); fg.connect(g);
      }
      g.connect(out); o.start(t); o.stop(t + d + 0.05); vib.start(t); vib.stop(t + d + 0.05);
    }

    // Assovios (fiu-fiuuu e assovio longo)
    for (let i = 0; i < (cfg.whistles || 0); i++) {
      const out = pan(c, bus, rnd(-0.7, 0.7));
      const base = rnd(1700, 2600), t = rnd(0.3, cfg.dur * 0.6);
      const o = c.createOscillator(); o.type = "sine";
      const g = c.createGain(); g.gain.value = 0;
      const a = 0.09;
      if (Math.random() < 0.6) {
        o.frequency.setValueAtTime(base * 0.75, t); o.frequency.exponentialRampToValueAtTime(base * 1.35, t + 0.22);
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a, t + 0.04); g.gain.linearRampToValueAtTime(0, t + 0.24);
        const t2 = t + 0.34;
        o.frequency.setValueAtTime(base * 0.8, t2); o.frequency.exponentialRampToValueAtTime(base * 1.45, t2 + 0.2);
        o.frequency.exponentialRampToValueAtTime(base * 0.85, t2 + 0.65);
        g.gain.setValueAtTime(0, t2); g.gain.linearRampToValueAtTime(a, t2 + 0.05); g.gain.setValueAtTime(a, t2 + 0.5); g.gain.linearRampToValueAtTime(0, t2 + 0.7);
        o.start(t); o.stop(t2 + 0.75);
      } else {
        const d = rnd(0.8, 1.4);
        o.frequency.setValueAtTime(base * 1.2, t);
        const vib = c.createOscillator(); vib.frequency.value = rnd(5, 8);
        const vg = c.createGain(); vg.gain.value = base * 0.025; vib.connect(vg); vg.connect(o.frequency);
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a, t + 0.06); g.gain.setValueAtTime(a, t + d - 0.1); g.gain.linearRampToValueAtTime(0, t + d);
        o.start(t); o.stop(t + d + 0.05); vib.start(t); vib.stop(t + d + 0.05);
      }
      o.connect(g); g.connect(out);
    }

    return c.startRendering().then(buf => {
      let peak = 0;
      for (let ch = 0; ch < buf.numberOfChannels; ch++) { const d = buf.getChannelData(ch); for (let i = 0; i < d.length; i++) peak = Math.max(peak, Math.abs(d[i])); }
      const k = peak > 0 ? (0.9 * cfg.loud) / peak : 1;
      for (let ch = 0; ch < buf.numberOfChannels; ch++) { const d = buf.getChannelData(ch); for (let i = 0; i < d.length; i++) d[i] *= k; }
      crowdBufs[level] = buf;
    });
  }

  // Prepara os 5 aplausos em segundo plano, um de cada vez, logo que a página abre.
  function prepareApplause() {
    if (prepareApplause.done) return; prepareApplause.done = true;
    let p = Promise.resolve();
    for (const lv of [1, 2, 3, 4, 5]) p = p.then(() => renderCrowd(lv)).catch(() => {});
  }
  // setTimeout(prepareApplause, 300);   // plateias sintéticas desligadas enquanto usamos o mp3

  // Som de vitória enviado pela professora (sons/fx-winner.mp3) — por enquanto vale para 1 a 5 estrelas.
  let winnerBuf = null;
  function loadWinner() {
    if (loadWinner.started) return; loadWinner.started = true;
    fetch("sons/fx-winner.mp3").then(r => r.arrayBuffer())
      .then(a => new Promise((ok, err) => ac().decodeAudioData(a, ok, err)))
      .then(b => { winnerBuf = b; }).catch(() => { loadWinner.started = false; });
  }
  setTimeout(loadWinner, 200);

  // Toca o aplauso do nível pedido; o anterior some suavemente (cada estrela "troca" a plateia).
  function applause(level) {
    const c = ac();
    const t = c.currentTime + 0.01;
    if (current) { const old = current; old.g.gain.setTargetAtTime(0, t, 0.12); old.s.stop(t + 0.8); current = null; }
    if (winnerBuf) {   // enquanto usamos o mp3, ele substitui as 5 plateias
      const s = c.createBufferSource(); s.buffer = winnerBuf;
      const g = c.createGain(); s.connect(g); g.connect(master); s.start(t);
      current = { s, g };
      return;
    }
    loadWinner();
    const buf = crowdBufs[level];
    if (!buf) return applauseSimple(level);
    const s = c.createBufferSource(); s.buffer = buf;
    const g = c.createGain(); g.gain.value = 1;
    s.connect(g); g.connect(master); s.start(t);
    current = { s, g };
  }

  // Versão simples, usada só se os aplausos ainda não ficaram prontos.
  function applauseSimple(level) {
    const c = ac();
    const t0 = c.currentTime + 0.02;
    const dur = 0.8 + level * 0.5;
    const n = Math.round(7 * Math.pow(level, 1.6) * dur);
    const loud = 0.35 + level * 0.12;
    for (let i = 0; i < n; i++) {
      const t = t0 + Math.random() * dur;
      const x = (t - t0) / dur;
      const env = Math.sin(Math.PI * Math.min(1, x * 1.3)) ** 0.6 * (x < 0.77 ? 1 : 1 - (x - 0.77) / 0.23);
      clap(c, t, (0.25 + 0.75 * Math.random()) * env * loud);
    }
  }

  // "Plim" de cada estrela, subindo de altura.
  function ding(i) {
    const c = ac();
    const t = c.currentTime + 0.01;
    const f = hz([84, 86, 88, 91, 96][i] || 96);
    for (const [h, a] of [[1, 0.25], [2.76, 0.06], [5.4, 0.03]]) {
      const o = c.createOscillator();
      o.frequency.value = f * h;
      const g = c.createGain();
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(a, t + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
      o.connect(g);
      g.connect(master);
      o.start(t);
      o.stop(t + 1);
    }
  }

  return { ac, piano, applause, ding, now: () => ac().currentTime, applauseReady: () => Object.keys(crowdBufs).map(Number) };
})();
