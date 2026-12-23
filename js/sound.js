export const opts = { tts: true, sfx: true, voice: 'female' };
let ctx;

function beep(freq, dur = 0.08, delay = 0, type = 'triangle', vol = 0.12) {
  if (!opts.sfx) return;
  ctx ??= new (window.AudioContext || window.webkitAudioContext)();
  ctx.resume();
  const t = ctx.currentTime + delay;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(ctx.destination);
  o.start(t); o.stop(t + dur);
}

export const tick = () => beep(880, 0.04, 0, 'square', 0.05);
export const pop = () => beep(520, 0.09);
export const cheer = () => [523, 659, 784, 1047].forEach((f, i) => beep(f, 0.18, i * 0.1));
export const nope = () => beep(200, 0.2, 0, 'sine');
export const bell = () => [1319, 1047, 1319, 1568].forEach((f, i) => beep(f, 0.5, i * 0.22, 'sine', 0.18));

// 선생님 컴퓨터에 효과음 파일이 있으면 틀고, 없으면 만든 소리를 낸다.
export function clip(name, fallback) {
  if (!opts.sfx) return Promise.resolve();
  return new Promise((done) => {
    const a = new Audio(`/sounds/${name}.wav`);
    a.onended = done;
    a.onerror = () => { fallback(); setTimeout(done, 900); };
    a.play().catch(() => done());
  });
}

const MALE = /injoon|hyunsu|bongjin|gookmin|male|남/i;
const FEMALE = /sunhi|heami|jimin|seohyeon|yujin|soonbok|yuna|female|여/i;

function pickVoice() {
  const ko = speechSynthesis.getVoices().filter((v) => v.lang.replace('_', '-').startsWith('ko'));
  const rank = (list) => list.find((v) => /natural/i.test(v.name)) || list[0];
  const male = ko.filter((v) => MALE.test(v.name) && !/female/i.test(v.name));
  const female = ko.filter((v) => FEMALE.test(v.name) && !male.includes(v));
  if (opts.voice === 'male') return { voice: rank(male) || rank(ko), pitch: male.length ? 1 : 0.6 };
  // 어린이 한국어 음성은 따로 없어서, 여자 목소리의 높이를 올린다.
  return { voice: rank(female) || rank(ko), pitch: opts.voice === 'child' ? 1.6 : 1 };
}

export function speak(text, rate = 0.85) {
  if (!opts.tts || !('speechSynthesis' in window)) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  const { voice, pitch } = pickVoice();
  u.lang = 'ko-KR'; u.rate = rate; u.pitch = pitch;
  if (voice) u.voice = voice;
  speechSynthesis.speak(u);
}
