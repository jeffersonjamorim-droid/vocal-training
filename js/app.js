// Vocal Training — Musical Kids: telas, fluxo do exercício, estrelas e progresso.
(() => {
  const BEAT = 1.0;       // segundos entre notas (andamento lento)
  const NOTE_LEN = 0.82;  // duração de cada nota
  const LEAD = 1.2;       // tempo até a primeira nota chegar na agulha
  const GAP = 1.6;        // pausa entre "Ouça" e "Sua vez!"
  const LATENCY = 0.12;   // atraso médio do microfone
  const UNLOCK = 3;       // estrelas para liberar o próximo exercício

  const $ = s => document.querySelector(s);
  const KEY = "mk-vocal-training";
  let save;
  try { save = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { save = {}; }
  save.best = save.best || {};
  save.mascots = save.mascots || [];
  const persist = () => localStorage.setItem(KEY, JSON.stringify(save));

  const LIST = [];
  CHAPTERS.forEach((ch, ci) => ch.exercises.forEach((ex, ei) => {
    LIST.push({ ci, ei, ch, ex, id: `${ci + 1}-${ei + 1}`, color: COLORS[ci % COLORS.length], notes: parseNotes(ex.notes) });
  }));
  const best = k => save.best[LIST[k].id] || 0;
  const unlocked = k => save.teacher || k === 0 || best(k - 1) >= UNLOCK;

  // ---------- Início ----------
  function starsHTML(n) {
    let s = "";
    for (let i = 0; i < 5; i++) s += `<span class="${i < n ? "on" : ""}">★</span>`;
    return s;
  }

  function renderHome() {
    renderMascots();
    const total = LIST.reduce((a, _, k) => a + best(k), 0);
    $("#total-stars").textContent = `${total} / ${LIST.length * 5}`;
    let html = "";
    CHAPTERS.forEach((ch, ci) => {
      const color = COLORS[ci % COLORS.length];
      const ks = LIST.map((x, k) => k).filter(k => LIST[k].ci === ci);
      const chOpen = unlocked(ks[0]);
      html += `<section class="chap ${chOpen ? "" : "locked"}" style="--c:${color}">
        <div class="chap-head"><div class="chap-num">${ci + 1}</div>
        <div><h2>${ch.title}</h2><p>${ch.subtitle}</p></div></div>
        <div class="ex-list">`;
      for (const k of ks) {
        const it = LIST[k], open = unlocked(k);
        html += `<button class="ex" data-k="${k}" ${open ? "" : "disabled"}>
          <span class="ex-n">${open ? it.ei + 1 : "🔒"}</span>
          <span class="ex-t">${it.ex.title}<small>${it.notes.map(n => n.name).join(" · ")}</small></span>
          <span class="stars">${starsHTML(best(k))}</span></button>`;
      }
      html += `</div></section>`;
    });
    $("#chapters").innerHTML = html;
  }

  $("#chapters").addEventListener("click", e => {
    const b = e.target.closest(".ex");
    if (b && !b.disabled) { const k = +b.dataset.k; openExercise(k); chapterSplash(LIST[k].ci); }
  });

  // ---------- Mascotes bônus ----------
  const chapterDone = ci => LIST.every((it, k) => it.ci !== ci || best(k) >= UNLOCK);
  function newMascot(ci) {
    const m = MASCOTS.find(m => m.chapter === ci + 1);
    if (!m || save.mascots.includes(m.id) || !chapterDone(ci)) return null;
    save.mascots.push(m.id); persist();
    return m;
  }
  function renderMascots() {
    $("#mascots").innerHTML = MASCOTS.map(m => {
      const have = save.mascots.includes(m.id);
      return `<button class="mascot ${have ? "have" : "locked"}" data-m="${m.id}" ${have ? "" : "disabled"}>
        <img src="img/mascotes/${m.id}.png" alt="">
        <span>${have ? m.name : `Cap. ${m.chapter}`}</span></button>`;
    }).join("");
  }
  $("#mascots").addEventListener("click", e => {
    const b = e.target.closest(".mascot.have");
    if (b) showReward(MASCOTS.find(m => m.id === b.dataset.m), false);
  });

  let rwStep = 0;
  function showReward(m, isNew) {
    const el = $("#reward");
    $("#rw-img").src = `img/mascotes/${m.id}.png`;
    $("#rw-name").textContent = m.name;
    $(".rw-pill").textContent = isNew ? "Mascote novo!" : "Meu mascote";
    el.classList.remove("hidden", "revealed", "leaving");
    void el.offsetWidth;
    el.classList.add("run");
    if (isNew) { rwStep = 1; $("#rw-hint").textContent = "Toque para descobrir"; }
    else { rwStep = 2; el.classList.add("revealed"); $("#rw-hint").textContent = "Toque para voltar"; }
  }
  $("#reward").addEventListener("click", () => {
    const el = $("#reward");
    if (rwStep === 1) {
      rwStep = 2;
      el.classList.add("revealed");
      $("#rw-hint").textContent = "Toque para continuar";
      Sound.applause(5);
    } else if (rwStep === 2) {
      rwStep = 0;
      el.classList.add("leaving");
      setTimeout(() => { el.classList.add("hidden"); el.classList.remove("run", "revealed"); }, 450);
      renderMascots();
    }
  });

  // ---------- Tela "Capítulo N" ----------
  let splashTimer = null;
  function chapterSplash(ci) {
    const el = $("#chap-intro");
    $("#ci-num").textContent = ci + 1;
    el.classList.remove("hidden", "leaving");
    void el.offsetWidth;                      // reinicia as animações
    el.classList.add("run");
    try { const t = Sound.now() + 0.35; [60, 64, 67].forEach((m, i) => Sound.piano(m, t + i * 0.12, 0.7)); } catch (e) {}
    clearTimeout(splashTimer);
    splashTimer = setTimeout(hideSplash, 2600);
  }
  function hideSplash() {
    clearTimeout(splashTimer);
    const el = $("#chap-intro");
    if (el.classList.contains("hidden")) return;
    el.classList.add("leaving");
    setTimeout(() => el.classList.add("hidden"), 450);
    el.classList.remove("run");
  }
  $("#chap-intro").addEventListener("click", hideSplash);

  function show(id) {
    for (const s of document.querySelectorAll(".screen")) s.classList.toggle("hidden", s.id !== id);
  }

  // ---------- Teclado ----------
  const WHITE = [60, 62, 64, 65, 67, 69, 71, 72];
  const BLACK = { 61: 1, 63: 2, 66: 4, 68: 5, 70: 6 }; // midi -> posição (após a tecla branca n)
  function buildKeys() {
    let h = "";
    WHITE.forEach(m => { h += `<div class="wk" data-m="${m}"><i></i><span>${midiName(m)}</span></div>`; });
    for (const m in BLACK) h += `<div class="bk" data-m="${m}" style="left:calc(${(BLACK[m] / WHITE.length) * 100}% - 3.2%)"><i></i></div>`;
    $("#keys").innerHTML = h;
  }
  function paintKeys(onMidi, targetMidi, voiceMidi) {
    const vm = voiceMidi == null ? null : Math.round(voiceMidi);
    for (const el of document.querySelectorAll("#keys [data-m]")) {
      const m = +el.dataset.m;
      el.classList.toggle("on", m === onMidi);
      el.classList.toggle("target", m === targetMidi);
      el.classList.toggle("voice", m === vm);
    }
  }

  // ---------- Exercício ----------
  let cur = null; // { k, tl, samples, running, raf }
  const cv = $("#roll");

  function buildTimeline(notes, t0) {
    const out = [];
    notes.forEach((n, i) => out.push({ ...n, seg: "listen", start: t0 + i * BEAT, end: t0 + i * BEAT + NOTE_LEN }));
    const listenEnd = t0 + (notes.length - 1) * BEAT + NOTE_LEN;
    const singStart = listenEnd + GAP;
    notes.forEach((n, i) => out.push({ ...n, seg: "sing", start: singStart + i * BEAT, end: singStart + i * BEAT + NOTE_LEN, result: null }));
    return { notes: out, listenStart: t0, divider: (listenEnd + singStart) / 2, singStart,
             end: singStart + (notes.length - 1) * BEAT + NOTE_LEN };
  }

  function setCoach(mood, text) {
    $("#coach-cat").dataset.mood = mood;
    $("#bubble").innerHTML = text;
  }

  function openExercise(k) {
    stopRun();
    const it = LIST[k];
    cur = { k, tl: buildTimeline(it.notes, LEAD), samples: [], now: 0 };
    document.documentElement.style.setProperty("--c", it.color);
    $("#ex-where").textContent = `Capítulo ${it.ci + 1} · Exercício ${it.ei + 1}`;
    $("#ex-title").textContent = it.ex.title;
    $("#ex-best").innerHTML = starsHTML(best(k));
    setCoach("idle", `Primeiro você <b>ouve</b> o piano.<br>Depois é a <b>sua vez</b> de cantar!`);
    $("#go").disabled = false;
    $("#go").textContent = "▶ Começar";
    show("play");
    paintKeys(null, null, null);
    requestAnimationFrame(() => drawFrame(0));
  }

  function drawFrame(now) {
    cur.now = now;
    const tl = cur.tl;
    const active = tl.notes.find(n => now >= n.start - 0.1 && now <= n.end + 0.1) ||
                   tl.notes.find(n => n.start > now);
    Roll.draw(cv, { tl, now, samples: cur.samples, color: LIST[cur.k].color, focusMidi: active ? active.midi : null });
  }

  async function startRun() {
    const go = $("#go");
    go.disabled = true;
    const ctx = Sound.ac();
    if (!Mic.ready) {
      setCoach("listen", "Vou pedir para usar o <b>microfone</b>. Toque em <b>Permitir</b>!");
      try {
        await Mic.start(ctx);
      } catch (e) {
        go.disabled = false;
        setCoach("sad", Mic.explain(e));
        return;
      }
    }
    const it = LIST[cur.k];
    const t0 = ctx.currentTime;
    cur.tl = buildTimeline(it.notes, t0 + LEAD);
    cur.samples = [];
    cur.running = true;
    for (const n of cur.tl.notes) if (n.seg === "listen") Sound.piano(n.midi, n.start, NOTE_LEN, true);
    go.textContent = "…";
    setCoach("listen", "👂 <b>Ouça</b> o piano…");
    loop();
  }

  function fold(midi, target) {
    let d = midi - target;
    while (d > 6) d -= 12;
    while (d < -6) d += 12;
    return target + d;
  }

  function evaluate(n) {
    const a = n.start + (n.end - n.start) * 0.25;
    const win = cur.samples.filter(s => s.t >= a && s.t <= n.end);
    const voiced = win.filter(s => s.midi != null);
    if (!win.length || voiced.length / win.length < 0.3) return { state: "silent", cents: 150 };
    const cs = voiced.map(s => (s.midi - n.midi) * 100).sort((x, y) => x - y);
    const med = cs[cs.length >> 1];
    const abs = Math.abs(med);
    return { state: abs <= 30 ? "ok" : abs <= 50 ? "near" : "miss", cents: med, sung: n.midi + med / 100 };
  }

  // Escuta (timer fixo ~60×/s, independe da tela) e desenho (a cada quadro) separados.
  function loop() {
    cur.voice = null;
    cur.timer = setInterval(listenTick, 15);
    cur.raf = requestAnimationFrame(drawTick);
  }

  function listenTick() {
    if (!cur || !cur.running) return;
    const now = Sound.now();
    const tl = cur.tl;
    const sing = tl.notes.filter(n => n.seg === "sing");

    if (now >= tl.singStart - 0.3) {
      const t = now - LATENCY;
      const target = (sing.find(n => t <= n.end + BEAT / 2) || sing[sing.length - 1]).midi;
      const r = Mic.read();
      const midi = r.midi == null ? null : fold(r.midi, target);
      cur.samples.push({ t, midi });
      cur.voice = midi;
      for (const n of sing) if (!n.result && now - LATENCY > n.end) n.result = evaluate(n);
    }

    if (now >= tl.divider && $("#coach-cat").dataset.mood !== "sing") {
      setCoach("sing", `🎤 <b>Sua vez!</b> Cante: ${LIST[cur.k].notes.map(n => n.name).join(" · ")}`);
    }

    if (now > tl.end + LATENCY + 0.15) {
      for (const n of sing) if (!n.result) n.result = evaluate(n);
      stopRun();
      drawFrame(now);
      paintKeys(null, null, null);
      setTimeout(() => finish(sing.map(n => n.result)), 500);
    }
  }

  function drawTick() {
    if (!cur || !cur.running) return;
    const now = Sound.now();
    const tl = cur.tl;
    const playing = tl.notes.find(n => n.seg === "listen" && now >= n.start && now <= n.end);
    const target = tl.notes.find(n => n.seg === "sing" && now >= n.start - 0.15 && now <= n.end);
    paintKeys(playing ? playing.midi : null, target ? target.midi : null, cur.voice);
    drawFrame(now);
    cur.raf = requestAnimationFrame(drawTick);
  }

  function stopRun() {
    if (cur) { cur.running = false; clearInterval(cur.timer); cancelAnimationFrame(cur.raf); }
  }

  // ---------- Estrelas ----------
  function starsFor(results) {
    if (results.every(r => r.state === "silent")) return 0;
    const mean = results.reduce((a, r) => a + Math.min(150, Math.abs(r.cents)), 0) / results.length;
    return mean <= 20 ? 5 : mean <= 35 ? 4 : mean <= 50 ? 3 : mean <= 80 ? 2 : 1;
  }

  const MESSAGES = [
    ["Não ouvi você!", "Cante mais perto do microfone e tente de novo."],
    ["Vamos de novo?", "Ouça bem o piano e tente imitar cada nota."],
    ["Quase lá!", "Tente mais uma vez para ganhar 3 estrelas."],
    ["Bom trabalho!", "Você passou para o próximo exercício!"],
    ["Muito bem!", "Sua afinação está ótima!"],
    ["Incrível!", "Afinação perfeita! 🎉"],
  ];

  function finish(results) {
    const k = cur.k;
    const stars = starsFor(results);
    const isNewBest = stars > best(k);
    if (isNewBest) { save.best[LIST[k].id] = stars; persist(); }
    const prize = newMascot(LIST[k].ci);   // completou um capítulo par? ganha mascote
    $("#ex-best").innerHTML = starsHTML(best(k));

    const ov = $("#result");
    const starEls = ov.querySelectorAll(".big-stars span");
    starEls.forEach(s => s.classList.remove("on"));
    $("#res-title").textContent = MESSAGES[stars][0];
    $("#res-cat").dataset.mood = stars >= 3 ? "happy" : stars === 0 ? "sad" : "idle";
    const nextOk = k + 1 < LIST.length && unlocked(k + 1);
    $("#res-next").disabled = !nextOk;
    $("#res-next").textContent = k + 1 < LIST.length ? "Próximo ▶" : "Fim! 🏆";
    ov.classList.remove("hidden");

    for (let i = 0; i < stars; i++) {
      setTimeout(() => {
        starEls[i].classList.add("on");
        Sound.ding(i);
        if (i === stars - 1) Sound.applause(stars);   // som de vitória quando acende a última estrela
      }, 450 + i * 750);
    }
    if (prize) setTimeout(() => showReward(prize, true), 450 + stars * 750 + 1300);
    setCoach(stars >= 3 ? "happy" : "idle", stars >= 3 ? "Você conseguiu! 🎉" : "Vamos tentar de novo? 💪");
    $("#go").disabled = false;
    $("#go").textContent = "↻ Cantar de novo";
  }

  $("#go").addEventListener("click", startRun);
  $("#back").addEventListener("click", () => { stopRun(); renderHome(); show("home"); });
  $("#res-again").addEventListener("click", () => { $("#result").classList.add("hidden"); openExercise(cur.k); startRun(); });
  $("#res-list").addEventListener("click", () => { $("#result").classList.add("hidden"); stopRun(); renderHome(); show("home"); });
  $("#res-next").addEventListener("click", () => {
    $("#result").classList.add("hidden");
    const k = cur.k + 1, newChapter = LIST[k].ci !== LIST[cur.k].ci;
    openExercise(k);
    if (newChapter) chapterSplash(LIST[k].ci);
  });

  window.addEventListener("resize", () => { if (cur && !cur.running) drawFrame(cur.now); });

  // ---------- Ajustes (professor) ----------
  let testing = false;
  $("#open-settings").addEventListener("click", () => {
    $("#teacher").checked = !!save.teacher;
    $("#settings").classList.remove("hidden");
  });
  $("#close-settings").addEventListener("click", () => {
    testing = false;
    $("#settings").classList.add("hidden");
    renderHome();
  });
  $("#teacher").addEventListener("change", e => { save.teacher = e.target.checked; persist(); });
  $("#reset").addEventListener("click", () => {
    if (confirm("Apagar todas as estrelas deste aparelho?")) { save.best = {}; persist(); renderHome(); }
  });
  $("#mic-test").addEventListener("click", async () => {
    const ctx = Sound.ac();
    $("#mic-read").textContent = "Abrindo o microfone…";
    try { await Mic.start(ctx); } catch (e) { $("#mic-read").textContent = Mic.explain(e); return; }
    testing = true;
    const tick = () => {
      if (!testing) return;
      const r = Mic.read();
      $("#mic-level").style.width = Math.min(100, r.rms * 900) + "%";
      if (r.midi == null) $("#mic-read").textContent = r.rms > 0.002 ? "Ouvindo… cante uma nota longa" : "Microfone ligado. Cante!";
      else {
        const near = Math.round(r.midi), c = Math.round((r.midi - near) * 100);
        $("#mic-read").textContent = `${midiName(near)}${Math.floor(near / 12) - 1}  ${c >= 0 ? "+" : ""}${c} cents`;
      }
      requestAnimationFrame(tick);
    };
    tick();
  });

  // ---------- Abertura ----------
  // Toque em qualquer lugar: toca Dó-Mi-Sol-Dó no piano (isso também libera o áudio no celular) e entra no jogo.
  const intro = $("#intro");
  intro.addEventListener("click", () => {
    if (intro.classList.contains("leaving")) return;
    const t = Sound.now() + 0.05;
    [60, 64, 67, 72].forEach((m, i) => Sound.piano(m, t + i * 0.12, i === 3 ? 0.9 : 0.25));
    intro.classList.add("leaving");
    setTimeout(() => intro.remove(), 600);
  });

  // ---------- Início ----------
  for (const el of document.querySelectorAll(".cat")) el.innerHTML = catSVG();
  buildKeys();
  renderHome();
  show("home");

  if ("serviceWorker" in navigator && location.protocol === "https:") {
    // Quando chega uma versão nova do app, recarrega uma vez sozinho para mostrar a novidade.
    const hadController = !!navigator.serviceWorker.controller;
    let reloaded = false;
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      const onHome = !document.getElementById("home").classList.contains("hidden");   // nunca interrompe um exercício
      if (hadController && !reloaded && onHome) { reloaded = true; location.reload(); }
    });
    navigator.serviceWorker.register("sw.js", { updateViaCache: "none" })
      .then(reg => { reg.update(); document.addEventListener("visibilitychange", () => { if (!document.hidden) reg.update(); }); })
      .catch(() => {});
  }
})();

// Ajustes: ouvir cada nível de aplauso
document.querySelectorAll("[data-clap]").forEach(b => b.addEventListener("click", () => Sound.applause(+b.dataset.clap)));
