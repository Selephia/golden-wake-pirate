// Golden Wake — sound without files. One job: every effect the game
// needs, synthesised with WebAudio, so the game ships no audio assets and
// makes no network request.
export function createSfx() {
  const sfx = { ctx: null, muted: false, master: null };

  sfx.ensure = function ensure() {
    if (sfx.ctx) {
      if (sfx.ctx.state === 'suspended') sfx.ctx.resume().catch(() => {});
      return;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      sfx.ctx = new AC();
      sfx.master = sfx.ctx.createGain();
      sfx.master.gain.value = 0.5;
      sfx.master.connect(sfx.ctx.destination);
    } catch (e) {
      sfx.ctx = null;
    }
  };

  function tone(freq, dur, type, vol, slideTo) {
    if (!sfx.ctx || sfx.muted) return;
    const t = sfx.ctx.currentTime;
    const o = sfx.ctx.createOscillator();
    const g = sfx.ctx.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g);
    g.connect(sfx.master);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  function noise(dur, vol, lowpass) {
    if (!sfx.ctx || sfx.muted) return;
    const t = sfx.ctx.currentTime;
    const len = Math.floor(sfx.ctx.sampleRate * dur);
    const buf = sfx.ctx.createBuffer(1, len, sfx.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = sfx.ctx.createBufferSource();
    src.buffer = buf;
    const f = sfx.ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = lowpass || 900;
    const g = sfx.ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(f);
    f.connect(g);
    g.connect(sfx.master);
    src.start(t);
  }

  sfx.boom = function boom() {
    noise(0.7, 0.9, 420);
    tone(70, 0.5, 'sine', 0.7, 32);
  };
  sfx.splash = function splash() {
    noise(0.35, 0.35, 1400);
  };
  sfx.coin = function coin() {
    tone(1320, 0.09, 'triangle', 0.35);
    setTimeout(() => tone(1760, 0.14, 'triangle', 0.3), 70);
  };
  sfx.creak = function creak() {
    tone(140, 0.4, 'sawtooth', 0.06, 90);
  };
  sfx.thunder = function thunder() {
    noise(1.6, 0.5, 220);
  };
  sfx.click = function click() {
    tone(660, 0.05, 'square', 0.12);
  };
  sfx.fanfare = function fanfare() {
    [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.35, 'triangle', 0.3), i * 130));
  };
  return sfx;
}
