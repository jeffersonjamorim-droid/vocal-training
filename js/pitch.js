// Microfone + detecção de afinação (algoritmo YIN), tudo no navegador. Nada é gravado ou enviado.
const Mic = (() => {
  let analyser, buf, stream, sr;
  const MIN_HZ = 150, MAX_HZ = 1300, THRESH = 0.15, MIN_RMS = 0.004;

  async function start(ctx) {
    if (analyser) return;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      throw new Error("insecure");
    }
    stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
    });
    const src = ctx.createMediaStreamSource(stream);
    analyser = ctx.createAnalyser();
    analyser.fftSize = 2048;
    src.connect(analyser);
    buf = new Float32Array(analyser.fftSize);
    sr = ctx.sampleRate;
  }

  function yin(x) {
    const half = x.length >> 1;
    const minTau = Math.floor(sr / MAX_HZ);
    const maxTau = Math.min(half - 1, Math.ceil(sr / MIN_HZ));
    const d = new Float32Array(maxTau + 2);
    for (let tau = 1; tau <= maxTau + 1; tau++) {
      let s = 0;
      for (let i = 0; i < half; i++) {
        const v = x[i] - x[i + tau];
        s += v * v;
      }
      d[tau] = s;
    }
    d[0] = 1;
    let run = 0;
    for (let tau = 1; tau <= maxTau + 1; tau++) {
      run += d[tau];
      d[tau] = run ? (d[tau] * tau) / run : 1;
    }
    let tau = -1;
    for (let t = minTau; t <= maxTau; t++) {
      if (d[t] < THRESH) {
        while (t + 1 <= maxTau && d[t + 1] < d[t]) t++;
        tau = t;
        break;
      }
    }
    if (tau < 0) return null;
    const a = d[tau - 1], b = d[tau], c = d[tau + 1];
    const den = a + c - 2 * b;
    const better = den ? tau + (a - c) / (2 * den) : tau;
    return { hz: sr / better, clarity: 1 - b };
  }

  // Lê o microfone agora. Retorna { midi } (contínuo, ex. 60.12) ou { midi: null } se silêncio/ruído.
  function read() {
    if (!analyser) return { midi: null, rms: 0 };
    analyser.getFloatTimeDomainData(buf);
    let rms = 0;
    for (let i = 0; i < buf.length; i++) rms += buf[i] * buf[i];
    rms = Math.sqrt(rms / buf.length);
    if (rms < MIN_RMS) return { midi: null, rms };
    const r = yin(buf);
    if (!r) return { midi: null, rms };
    return { midi: 69 + 12 * Math.log2(r.hz / 440), rms };
  }

  // Explica em português por que o microfone não abriu.
  function explain(e) {
    const n = e && (e.name || e.message);
    if (n === "insecure") return "Abra o app pelo endereço http://localhost:8091 (ou https). Em outro endereço o navegador bloqueia o microfone.";
    if (n === "NotAllowedError" || n === "SecurityError") return "O microfone foi bloqueado. No Chrome: clique no ícone à esquerda do endereço → Microfone → Permitir. No Mac: Ajustes do Sistema → Privacidade e Segurança → Microfone → ligue o Google Chrome. Depois recarregue a página.";
    if (n === "NotFoundError" || n === "OverconstrainedError") return "Nenhum microfone encontrado. Conecte um microfone ou fone com microfone.";
    if (n === "NotReadableError" || n === "AbortError") return "O microfone está sendo usado por outro programa (Zoom, Meet, WhatsApp…). Feche-o e tente de novo.";
    return "Não consegui abrir o microfone (" + n + ").";
  }

  return { start, read, explain, get ready() { return !!analyser; } };
})();
