// 効果音（その場で合成するので音声ファイルは不要）
let ctx;
let enabled = true;
export const setSound = (on) => { enabled = on; };

function tone(from, to, start, length, { type = 'sine', gain = 0.09 } = {}) {
  const t = ctx.currentTime + start;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(from, t);
  osc.frequency.exponentialRampToValueAtTime(to, t + length);
  amp.gain.setValueAtTime(0.0001, t);
  amp.gain.exponentialRampToValueAtTime(gain, t + 0.012);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + length);
  osc.connect(amp).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + length + 0.02);
}

const SOUNDS = {
  tap: () => tone(520, 640, 0, 0.06, { gain: 0.05 }),
  piyo: () => { tone(2300, 3400, 0, 0.09); tone(2500, 3600, 0.13, 0.1); },
  ok: () => { tone(660, 660, 0, 0.09, { type: 'triangle' }); tone(990, 990, 0.09, 0.16, { type: 'triangle' }); },
  ng: () => tone(240, 150, 0, 0.22, { type: 'triangle' }),
  stamp: () => { tone(180, 60, 0, 0.18, { type: 'square', gain: 0.07 }); tone(2400, 3300, 0.2, 0.1); },
  reward: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, f, i * 0.08, 0.2, { type: 'triangle' })),
};

/** 画面操作の中から呼ぶこと（自動再生の制限のため） */
export function play(name) {
  if (!enabled) return;
  try {
    ctx ??= new AudioContext();
    if (ctx.state === 'suspended') ctx.resume();
    SOUNDS[name]();
  } catch { /* 音が出せない環境では黙って続ける */ }
}
