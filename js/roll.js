// Grade de notas (piano roll): notas na lateral, tempo correndo da direita para a esquerda.
const Roll = (() => {
  const MIN = 59, MAX = 74; // Si3 a Ré5 (a região de canto é Dó4–Dó5)
  const LABEL_W = 62;
  const INK = "#1d1d1f";
  const STATE = {
    ok:     { fill: "#3DA35D", glyph: "✓" },
    near:   { fill: "#E9A400", glyph: "~" },
    miss:   { fill: "#E2463B", glyph: "✕" },
    silent: { fill: "#B9B9BE", glyph: "?" },
  };
  const isBlack = m => [1, 3, 6, 8, 10].includes(((m % 12) + 12) % 12);

  function rr(g, x, y, w, h, r) {
    r = Math.min(r, h / 2, w / 2);
    g.beginPath();
    g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r);
    g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r);
    g.arcTo(x, y, x + w, y, r);
    g.closePath();
  }

  function pill(g, x, y, text, bg, fg) {
    g.font = "800 15px Nunito, system-ui, sans-serif";
    const w = g.measureText(text).width + 22;
    rr(g, x, y, w, 30, 15);
    g.fillStyle = bg;
    g.fill();
    g.fillStyle = fg;
    g.textAlign = "left";
    g.textBaseline = "middle";
    g.fillText(text, x + 11, y + 15.5);
  }

  // opt: { tl, now, samples, color, focusMidi }
  function draw(cv, opt) {
    const dpr = window.devicePixelRatio || 1;
    const W = cv.clientWidth, H = cv.clientHeight;
    if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) {
      cv.width = Math.round(W * dpr);
      cv.height = Math.round(H * dpr);
    }
    const g = cv.getContext("2d");
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, H);

    const { tl, now, samples, color, focusMidi } = opt;
    const rows = MAX - MIN + 1;
    const rowH = H / rows;
    const yc = m => (MAX - m) * rowH + rowH / 2;
    const gridW = W - LABEL_W;
    const pps = Math.max(95, gridW / 6.2);
    const px = LABEL_W + gridW * 0.3;
    const X = t => px + (t - now) * pps;

    // Linhas da grade
    for (let m = MIN; m <= MAX; m++) {
      const top = (MAX - m) * rowH;
      g.fillStyle = isBlack(m) ? "#F3F3F4" : "#FFFFFF";
      g.fillRect(LABEL_W, top, gridW, rowH);
      if (m === focusMidi) {
        g.globalAlpha = 0.16;
        g.fillStyle = color;
        g.fillRect(LABEL_W, top, gridW, rowH);
        g.globalAlpha = 1;
      }
      g.fillStyle = "#E7E7EA";
      g.fillRect(LABEL_W, top + rowH - 0.5, gridW, 0.5);
    }

    if (tl) {
      // Marcadores "Ouça" e "Sua vez!"
      const lx = X(tl.listenStart) - 10;
      const sx = X(tl.divider);
      g.save();
      g.setLineDash([6, 6]);
      g.strokeStyle = INK;
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(sx, 0);
      g.lineTo(sx, H);
      g.stroke();
      g.restore();
      pill(g, Math.max(LABEL_W + 6, lx), 8, "👂 Ouça", "#FFFFFF", INK);
      pill(g, sx + 10, 8, "🎤 Sua vez!", color, "#FFFFFF");

      const boxH = Math.min(rowH * 0.92, 54);
      const fontPx = Math.max(13, Math.min(boxH * 0.55, 20));

      for (const n of tl.notes) {
        const x = X(n.start), w = (n.end - n.start) * pps;
        if (x > W + 20 || x + w < LABEL_W - 20) continue;
        const y = yc(n.midi) - boxH / 2;
        const playing = now >= n.start && now <= n.end;
        let fill, text, stroke = INK, lw = 2;

        if (n.seg === "listen") {
          fill = color;
          text = "#FFFFFF";
          if (playing) lw = 4;
        } else if (n.result) {
          fill = STATE[n.result.state].fill;
          text = "#FFFFFF";
        } else {
          fill = "#FFFFFF";
          text = INK;
          if (playing) lw = 3.5;
        }

        // Onde a voz ficou (nota errada): caixa tracejada
        if (n.result && n.result.state === "miss" && n.result.sung != null) {
          const ys = yc(Math.max(MIN, Math.min(MAX, n.result.sung))) - boxH / 2;
          g.save();
          g.setLineDash([5, 4]);
          g.strokeStyle = STATE.miss.fill;
          g.lineWidth = 2.5;
          rr(g, x, ys, w, boxH, 8);
          g.stroke();
          g.restore();
        }

        rr(g, x, y, w, boxH, 8);
        g.fillStyle = fill;
        g.fill();
        g.lineWidth = lw;
        g.strokeStyle = stroke;
        g.stroke();

        g.fillStyle = text;
        g.font = `800 ${fontPx}px Nunito, system-ui, sans-serif`;
        g.textAlign = "center";
        g.textBaseline = "middle";
        g.fillText(n.name, x + w / 2, y + boxH / 2 + 1);

        if (n.result) {
          const s = STATE[n.result.state];
          const r = Math.max(9, Math.min(13, boxH * 0.26));
          const bx = x + w - 2, by = y + 2;
          g.beginPath();
          g.arc(bx, by, r, 0, Math.PI * 2);
          g.fillStyle = s.fill;
          g.fill();
          g.lineWidth = 2;
          g.strokeStyle = "#FFFFFF";
          g.stroke();
          g.fillStyle = "#FFFFFF";
          g.font = `900 ${r * 1.25}px Nunito, system-ui, sans-serif`;
          g.fillText(s.glyph, bx, by + 1);
        }
      }

      // Linha da voz da criança
      if (samples && samples.length) {
        g.strokeStyle = INK;
        g.lineWidth = 3;
        g.lineJoin = "round";
        g.lineCap = "round";
        g.beginPath();
        let prev = null;
        for (const s of samples) {
          if (s.midi == null || s.midi < MIN - 0.5 || s.midi > MAX + 0.5) { prev = null; continue; }
          const x = X(s.t), y = yc(s.midi);
          if (prev && s.t - prev.t < 0.09) g.lineTo(x, y);
          else g.moveTo(x, y);
          prev = s;
        }
        g.stroke();
      }
    }

    // Agulha (linha do "agora")
    g.fillStyle = INK;
    g.fillRect(px - 1.5, 0, 3, H);

    // Coluna com os nomes das notas
    g.fillStyle = "#FFFFFF";
    g.fillRect(0, 0, LABEL_W, H);
    g.fillStyle = INK;
    g.fillRect(LABEL_W - 2, 0, 2, H);
    g.textAlign = "right";
    g.textBaseline = "middle";
    for (let m = MIN; m <= MAX; m++) {
      if (isBlack(m)) continue;
      const focus = m === focusMidi;
      g.font = `${focus ? 900 : 700} ${Math.min(17, rowH * 0.62)}px Nunito, system-ui, sans-serif`;
      g.fillStyle = focus ? color : m < 60 || m > 72 ? "#A6A6AD" : INK;
      g.fillText(midiName(m), LABEL_W - 12, yc(m) + 1);
    }
  }

  return { draw, MIN, MAX };
})();
