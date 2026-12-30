// Mini sintetizador WebAudio + voz, sin assets externos.
// Todo es opcional y falla en silencio (tablets con autoplay bloqueado).

let ctx = null;

function audio() {
  try {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function tone(freq, start = 0, dur = 0.15, type = 'sine', vol = 0.16) {
  const ac = audio();
  if (!ac) return;
  try {
    const t = ac.currentTime + start;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(vol, t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(t);
    osc.stop(t + dur + 0.05);
  } catch {
    /* noop */
  }
}

export const sfx = {
  flip() {
    tone(520, 0, 0.09, 'triangle', 0.12);
  },
  good() {
    tone(660, 0, 0.12, 'sine', 0.16);
    tone(880, 0.09, 0.16, 'sine', 0.16);
  },
  bad() {
    tone(220, 0, 0.18, 'sawtooth', 0.07);
    tone(180, 0.08, 0.18, 'sawtooth', 0.06);
  },
  pop() {
    tone(740, 0, 0.08, 'square', 0.06);
  },
  win() {
    [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.12, 0.22, 'triangle', 0.15));
    tone(1319, 0.5, 0.35, 'sine', 0.14);
  },
  star() {
    tone(1200, 0, 0.12, 'sine', 0.12);
    tone(1600, 0.08, 0.18, 'sine', 0.1);
  },
};

// Lee instrucciones en voz alta (es-MX / es-ES según tablet). Ideal kínder.
export function speak(text) {
  try {
    if (!('speechSynthesis' in window) || !text) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'es-MX';
    u.rate = 0.92;
    u.pitch = 1.1;
    window.speechSynthesis.speak(u);
  } catch {
    /* noop */
  }
}

export function stopSpeak() {
  try {
    window.speechSynthesis?.cancel();
  } catch {
    /* noop */
  }
}
