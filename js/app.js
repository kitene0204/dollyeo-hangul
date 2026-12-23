import { CHO, JUNG, JONG, LEVELS, NAMES, compose, decompose, chosung, isUnder } from './hangul.js';
import { wordsWith, SYLLABLES } from './words.js';
import { Wheel } from './wheel.js';
import * as sound from './sound.js';
import * as play from './play.js';

const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const pickOne = (a) => a[Math.floor(Math.random() * a.length)];

const KEY = 'dollyeo-hangul';
let saved = {};
try { saved = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { /* 저장이 막힌 브라우저 */ }
const state = {
  level: 1, book: [], theme: 'light', tts: true, sfx: true,
  teams: [0, 0, 0, 0], teamCount: 2, turn: 0, voice: 'female', stars: {}, count: {}, ...saved,
};
const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* 무시 */ } };

let pool = structuredClone(LEVELS[state.level]);
let made = { cho: '', jung: '', jong: '' };
let syl = '';
let view = 'home';
let busy = false;
let hintCount = 0;

const wheels = [new Wheel($('#wCho'), 'cho'), new Wheel($('#wJung'), 'jung'), new Wheel($('#wJong'), 'jong')];
const KEYS = ['cho', 'jung', 'jong'];

/* ---------- 화면 ---------- */
function go(name) {
  view = name;
  for (const id of ['home', 'spin', 'build', 'read', 'pair', 'disc', 'yaho', 'shape', 'quiz', 'bell', 'parts']) $(`#${id}`).hidden = id !== name;
  $('#study').hidden = !(name === 'spin' || name === 'build');
  $('#wordline').hidden = name !== 'build';
  $('main').classList.toggle('building', name === 'build');
  $('#shapeMode').hidden = !(name === 'spin' || name === 'build');
  applyShape();
  if (name === 'spin') { resetWheels(); clearMade(); renderTeams(); }
  if (name === 'build') { clearMade(); renderTiles(); }
  if (name === 'read') renderBook();
  if (name === 'home') renderLevels();
  play.enter(name);
  window.scrollTo(0, 0);
}
$$('[data-go]').forEach((b) => b.addEventListener('click', () => go(b.dataset.go)));

const GOAL = 5;
function renderLevels() {
  $$('#levels button').forEach((b) => {
    b.setAttribute('aria-pressed', +b.dataset.level === state.level);
    b.classList.toggle('star', !!state.stars[b.dataset.level]);
  });
  const n = state.level;
  $('#goal').textContent = state.stars[n] ? '이 단계는 별을 받았어요 ★' : n >= 4
    ? '‘겹받침·연음 읽기’에서 8개를 맞히면 별 ★'
    : `낱말을 말하거나 적어 ${GOAL}번 성공하면 별 ★ (${state.count[n] || 0}/${GOAL})`;
  $('#master').hidden = [1, 2, 3, 4, 5].some((i) => !state.stars[i]);
}
function star(n) {
  if (state.stars[n]) return;
  state.stars[n] = true; persist(); renderLevels();
  if ([1, 2, 3, 4, 5].every((i) => state.stars[i])) { sound.speak('축하해요! 한글 마스터가 되었어요!', 0.9); confetti(); }
}
function progress() {
  const n = state.level;
  if (n > 3) return;
  state.count[n] = (state.count[n] || 0) + 1; persist();
  if (state.count[n] >= GOAL) star(n);
}
$$('#levels button').forEach((b) => b.addEventListener('click', () => {
  state.level = +b.dataset.level;
  pool = structuredClone(LEVELS[state.level]);
  persist(); renderLevels(); sound.pop();
}));

/* ---------- 글자 칸 ---------- */
function clearMade() {
  made = { cho: '', jung: '', jong: '' };
  renderMade();
  setStep('say');
}

function renderMade() {
  const names = { cho: '첫소리', jung: '가운뎃소리', jong: '받침' };
  for (const k of KEYS) {
    const s = $(`.slot.${k}`);
    s.textContent = made[k] || names[k];
    s.classList.toggle('empty', !made[k]);
  }
  $('#slots').classList.toggle('under', isUnder(made.jung || '-'));
  const next = made.cho && made.jung ? compose(made.cho, made.jung, made.jong) : '';
  const changed = next !== syl;
  syl = next;
  $('#result').textContent = syl || '?';
  $('#guide').textContent = syl;
  $('#ask').textContent = syl ? `'${syl}' 자가 들어가는 낱말을 말해 보세요!` : '먼저 글자를 만들어요.';
  $('#said').disabled = $('#hint').disabled = !syl;
  if (changed) { hintCount = 0; $('#hints').textContent = ''; $('#msg').textContent = ''; clearPad(); }
  if (changed && syl) sound.speak(syl);
  $('#toLine').disabled = !syl;
}

$('#result').addEventListener('click', () => syl && sound.speak(syl));

function setStep(step) {
  $$('.steps button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.step === step));
  $$('[data-panel]').forEach((p) => { p.hidden = p.dataset.panel !== step; });
  if (step === 'read') renderBook();
}
$$('.steps button').forEach((b) => b.addEventListener('click', () => { setStep(b.dataset.step); sound.pop(); }));

/* ---------- 받침 없는 칸 / 받침 있는 칸 ---------- */
function applyShape() {
  const has = pool.jong.some(Boolean);
  $$('[data-jong]').forEach((b) => b.setAttribute('aria-pressed', (b.dataset.jong === '1') === has));
  $('.slot.jong').hidden = $('.wheels figure.jong').hidden = $('#jongTitle').hidden = $('#tJong').hidden = !has;
  $('#slots').classList.toggle('two', !has);
  $('.wheels').classList.toggle('two', !has);
}
$$('[data-jong]').forEach((b) => b.addEventListener('click', () => {
  if (busy) return;
  const level = LEVELS[state.level].jong;
  // 새싹 단계에서 받침 칸을 고르면 쉬운 받침을 쓴다.
  pool.jong = b.dataset.jong === '1' ? [...(level.some(Boolean) ? level : LEVELS[2].jong)] : [''];
  applyShape(); resetWheels(); clearMade(); renderTiles(); sound.pop();
}));

/* ---------- 룰렛 ---------- */
function resetWheels() {
  wheels.forEach((w, i) => w.setItems(pool[KEYS[i]]));
}

// '낱말 있는 글자만'이면 낱말 목록에 있는 글자 중에서 먼저 정한다.
function choose(which) {
  const fixed = {};
  KEYS.forEach((k, i) => { if (!which.includes(i) && (made[k] || (k === 'jong' && made.cho))) fixed[k] = made[k]; });
  if ($('#onlyWords').checked) {
    const list = [...SYLLABLES].map(decompose).filter((d) => d
      && KEYS.every((k) => pool[k].includes(d[k]) && (!(k in fixed) || fixed[k] === d[k])));
    if (list.length) return pickOne(list);
  }
  return Object.fromEntries(KEYS.map((k) => [k, pickOne(pool[k])]));
}

async function spin(which) {
  if (busy) return;
  busy = true;
  setSpinDisabled(true);
  const target = choose(which);
  // 바뀌는 칸은 돌아가는 동안 비워 둔다.
  which.forEach((i) => { made[KEYS[i]] = ''; });
  renderMade(); setStep('say');
  let ticking = true, gap = 60;
  (function t() { if (!ticking) return; sound.tick(); gap *= 1.12; setTimeout(t, gap); })();
  await Promise.all(which.map((i, order) => wheels[i].spin(target[KEYS[i]], 2200 + order * 500)
    .then(() => { made[KEYS[i]] = target[KEYS[i]]; sound.pop(); })));
  ticking = false;
  busy = false;
  setSpinDisabled(false);
  renderMade();
}
const setSpinDisabled = (v) => $$('#spin button, header .logo').forEach((b) => { b.disabled = v; });
$('#spinAll').addEventListener('click', () => spin([0, 1, 2]));
$$('[data-spin]').forEach((b) => b.addEventListener('click', () => spin([+b.dataset.spin])));

/* ---------- 룰렛 글자 고르기 ---------- */
const FULL = { cho: CHO, jung: JUNG, jong: JONG };
const PICK = { cho: '#pCho', jung: '#pJung', jong: '#pJong' };
$('#editBtn').addEventListener('click', () => {
  for (const k of KEYS) {
    const box = $(PICK[k]);
    box.textContent = '';
    for (const ch of FULL[k]) {
      const b = document.createElement('button');
      b.type = 'button'; b.textContent = ch || '없음'; b.dataset.v = ch;
      b.setAttribute('aria-pressed', pool[k].includes(ch));
      b.addEventListener('click', () => b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true'));
      box.append(b);
    }
  }
  $('#picker').showModal();
});
$('#picker').addEventListener('close', () => {
  for (const k of KEYS) {
    const list = [...$(PICK[k]).children].filter((b) => b.getAttribute('aria-pressed') === 'true').map((b) => b.dataset.v);
    pool[k] = list.length ? list : LEVELS[state.level][k];
  }
  applyShape(); resetWheels(); clearMade();
});

/* ---------- 조립판 ---------- */
const BASIC_CHO = [...'ㄱㄴㄷㄹㅁㅂㅅㅇㅈㅊㅋㅌㅍㅎ'];
const TENSE = { ㄱ: 'ㄲ', ㄷ: 'ㄸ', ㅂ: 'ㅃ', ㅅ: 'ㅆ', ㅈ: 'ㅉ' };
const ALL_JUNG = [...'ㅏㅑㅓㅕㅗㅛㅜㅠㅡㅣㅐㅒㅔㅖㅚㅟㅘㅙㅝㅞㅢ'];
const LINE_SIZE = 4;
let tense = false;
let line = [];
let dragged = false;

function place(slot, ch) {
  made[slot] = ch;
  if (ch) sound.speak(NAMES[ch] ?? ch); else sound.pop();
  renderMade();
}

// 손가락이나 마우스로 끌면 조각 그림자가 따라오고, 놓은 자리를 알려 준다.
function draggable(node, getText, onDrop) {
  node.addEventListener('pointerdown', (e) => {
    dragged = false;
    const text = getText();
    if (view !== 'build' || !text) return;
    const start = [e.clientX, e.clientY];
    let ghost = null;
    const move = (ev) => {
      if (!ghost && Math.hypot(ev.clientX - start[0], ev.clientY - start[1]) < 8) return;
      if (!ghost) {
        ghost = document.createElement('div');
        ghost.className = 'ghost'; ghost.textContent = text;
        document.body.append(ghost);
        dragged = true;
      }
      ghost.style.left = `${ev.clientX}px`; ghost.style.top = `${ev.clientY}px`;
    };
    const end = (ev) => {
      removeEventListener('pointermove', move);
      removeEventListener('pointerup', end);
      removeEventListener('pointercancel', end);
      if (!ghost) return;
      ghost.remove();
      if (ev.type === 'pointerup') onDrop(document.elementFromPoint(ev.clientX, ev.clientY));
    };
    addEventListener('pointermove', move);
    addEventListener('pointerup', end);
    addEventListener('pointercancel', end);
  });
}

function tile(box, kind, ch) {
  const b = document.createElement('button');
  b.textContent = ch || '없음';
  b.addEventListener('click', () => { if (!dragged) place(kind, ch); });
  draggable(b, () => ch, (target) => {
    const slot = target?.closest('#slots [data-slot]')?.dataset.slot;
    if (!slot) return;
    // 모음은 가운뎃소리 칸에, 자음은 첫소리나 받침 칸에만 들어간다.
    const isVowel = kind === 'jung';
    if (isVowel !== (slot === 'jung')) { sound.nope(); return; }
    if (slot === 'jong' && !JONG.includes(ch)) { sound.nope(); return; }
    place(slot, ch);
  });
  box.append(b);
}

function renderTiles() {
  const lists = {
    cho: ['#tCho', BASIC_CHO.map((c) => (tense && TENSE[c]) || c)],
    jung: ['#tJung', ALL_JUNG],
    jong: ['#tJong', pool.jong],
  };
  for (const [kind, [sel, list]] of Object.entries(lists)) {
    const box = $(sel);
    box.textContent = '';
    for (const ch of list) tile(box, kind, ch);
  }
}

$$('#slots .slot').forEach((s) => {
  const slot = s.dataset.slot;
  s.addEventListener('click', () => {
    if (dragged || view !== 'build' || !made[slot]) return;
    place(slot, '');
  });
  draggable(s, () => made[slot], (target) => { if (!target?.closest('#slots')) place(slot, ''); });
});

$$('[data-random]').forEach((b) => b.addEventListener('click', () => {
  const which = b.dataset.random;
  const cho = BASIC_CHO.map((c) => (tense && TENSE[c]) || c);
  // 바로 앞에 나온 것은 다시 뽑지 않는다.
  const draw = (list, prev) => pickOne(list.filter((c) => c !== prev));
  if (which === 'all') {
    made = {
      cho: draw(cho, made.cho), jung: draw(ALL_JUNG.slice(0, 10), made.jung),
      jong: pool.jong.some(Boolean) ? pickOne(pool.jong.filter(Boolean)) : '',
    };
    renderMade(); sound.pop();
  } else {
    place(which, draw(which === 'cho' ? cho : ALL_JUNG.slice(0, 10), made[which]));
  }
}));

$('#tense').addEventListener('click', (e) => {
  tense = !tense;
  e.currentTarget.setAttribute('aria-pressed', tense);
  renderTiles(); sound.pop();
});

function renderLine() {
  const box = $('#line');
  box.textContent = '';
  for (let i = 0; i < LINE_SIZE; i += 1) {
    const b = document.createElement('button');
    b.textContent = line[i] ?? '';
    b.setAttribute('aria-label', line[i] ? `${line[i]} 빼기` : '빈 칸');
    b.addEventListener('click', () => { if (line[i]) { line.splice(i, 1); renderLine(); sound.pop(); } });
    box.append(b);
  }
  $('#lineRead').disabled = $('#lineSave').disabled = !line.length;
  $('#lineMsg').textContent = '';
}
$('#toLine').addEventListener('click', () => {
  if (!syl) return;
  if (line.length >= LINE_SIZE) { $('#lineMsg').textContent = '낱말 줄이 다 찼어요.'; sound.nope(); return; }
  line.push(syl);
  made = { cho: '', jung: '', jong: '' };
  renderMade(); renderLine(); sound.pop();
});
$('#clearSlots').addEventListener('click', () => { clearMade(); sound.pop(); });
$('#lineClear').addEventListener('click', () => { line = []; renderLine(); sound.pop(); });
$('#lineRead').addEventListener('click', () => sound.speak(line.join(''), 0.7));
$('#lineSave').addEventListener('click', () => {
  const w = line.join('');
  const added = addWord(w);
  $('#lineMsg').textContent = added ? `'${w}' 낱말장에 담았어요!` : '이미 담은 낱말이에요.';
  if (added) { sound.speak(w); confetti(); }
});
renderLine();

/* ---------- 모둠 점수 ---------- */
const TEAM_NAMES = ['해님', '달님', '별님', '구름'];
function renderTeams() {
  const box = $('#teams');
  box.textContent = '';
  state.turn %= state.teamCount;
  TEAM_NAMES.slice(0, state.teamCount).forEach((name, i) => {
    const b = document.createElement('button');
    b.textContent = `${name} ${state.teams[i]}점`;
    b.setAttribute('aria-pressed', i === state.turn);
    b.addEventListener('click', () => { state.turn = i; persist(); renderTeams(); });
    box.append(b);
  });
  const add = (label, fn) => {
    const b = document.createElement('button');
    b.className = 'small'; b.textContent = label;
    b.addEventListener('click', () => { fn(); persist(); renderTeams(); });
    box.append(b);
  };
  add(`모둠 수 ${state.teamCount}`, () => { state.teamCount = (state.teamCount % 4) + 1; });
  add('점수 0점', () => { state.teams = [0, 0, 0, 0]; state.turn = 0; });
}

function score() {
  if (view !== 'spin') return;
  state.teams[state.turn] += 1;
  persist(); renderTeams();
}

// 같은 글자에서 여러 번 눌러도 별 진도는 한 번만 올라간다.
let counted = '';
$('#said').addEventListener('click', () => {
  score(); if (counted !== syl) { counted = syl; progress(); } sound.cheer(); confetti();
});
$('#hint').addEventListener('click', () => {
  const list = wordsWith(syl);
  const box = $('#hints');
  if (!list.length) { box.textContent = '낱말 목록에 없어요. 함께 찾아볼까요?'; return; }
  // 처음에는 첫소리만, 한 번 더 누르면 낱말
  hintCount += 1;
  box.textContent = '';
  for (const w of list.slice(0, 6)) {
    const b = document.createElement('button');
    b.textContent = hintCount === 1 ? chosung(w) : w;
    if (hintCount > 1) b.addEventListener('click', () => { sound.speak(w); addWord(w); });
    box.append(b);
  }
});

/* ---------- 낱말장 ---------- */
function addWord(w) {
  if (state.book.includes(w)) return false;
  state.book.push(w); persist(); renderBook();
  return true;
}

$('#wordForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const w = $('#wordInput').value.trim();
  const say = (t) => { $('#msg').textContent = t; };
  if (!syl) { say('먼저 글자를 만들어요.'); return; }
  if (!/^[가-힣 ]+$/.test(w)) { say('한글 낱말을 끝까지 적어 주세요.'); sound.nope(); return; }
  if (!w.includes(syl)) { say(`'${syl}' 자가 들어가야 해요.`); sound.nope(); return; }
  if (!addWord(w)) { say('이미 담은 낱말이에요.'); return; }
  say(`'${w}' 낱말장에 담았어요!`);
  $('#wordInput').value = '';
  sound.cheer(); sound.speak(w); score(); progress(); confetti();
});

function renderBook() {
  $$('[data-book]').forEach((box) => {
    box.textContent = '';
    if (!state.book.length) { box.textContent = '아직 담은 낱말이 없어요.'; return; }
    for (const w of state.book) {
      const b = document.createElement('button');
      b.textContent = w;
      b.addEventListener('click', () => sound.speak(w, 0.7));
      box.append(b);
    }
  });
}
$('#readAll').addEventListener('click', () => sound.speak(state.book.join(', '), 0.75));
$('#wipe').addEventListener('click', () => {
  if (!state.book.length || !confirm('낱말장을 모두 비울까요?')) return;
  state.book = []; persist(); renderBook();
});

/* ---------- 따라 쓰기 ---------- */
const canvas = $('#canvas');
const pen = canvas.getContext('2d');
let drawing = false;
function clearPad() { pen.clearRect(0, 0, canvas.width, canvas.height); }
const point = (e) => {
  const r = canvas.getBoundingClientRect();
  return [(e.clientX - r.left) * (canvas.width / r.width), (e.clientY - r.top) * (canvas.height / r.height)];
};
canvas.addEventListener('pointerdown', (e) => {
  drawing = true; canvas.setPointerCapture(e.pointerId);
  pen.strokeStyle = getComputedStyle(canvas).color;
  pen.lineWidth = 26; pen.lineCap = pen.lineJoin = 'round';
  pen.beginPath(); pen.moveTo(...point(e)); pen.lineTo(...point(e)); pen.stroke();
});
canvas.addEventListener('pointermove', (e) => { if (drawing) { pen.lineTo(...point(e)); pen.stroke(); } });
for (const ev of ['pointerup', 'pointercancel']) canvas.addEventListener(ev, () => { drawing = false; });
$('#clear').addEventListener('click', clearPad);
$('#guideBtn').addEventListener('click', (e) => {
  const on = e.currentTarget.getAttribute('aria-pressed') !== 'true';
  e.currentTarget.setAttribute('aria-pressed', on);
  $('#guide').hidden = !on;
});

/* ---------- 도구 ---------- */
function applyOpts() {
  sound.opts.tts = state.tts; sound.opts.sfx = state.sfx; sound.opts.voice = state.voice;
  $('#voice').value = state.voice;
  $$('[data-opt]').forEach((b) => b.setAttribute('aria-pressed', state[b.dataset.opt]));
  document.documentElement.dataset.theme = state.theme;
  $('#themeBtn').setAttribute('aria-pressed', state.theme === 'dark');
}
$$('[data-opt]').forEach((b) => b.addEventListener('click', () => {
  state[b.dataset.opt] = !state[b.dataset.opt]; persist(); applyOpts();
}));
$('#themeBtn').addEventListener('click', () => {
  state.theme = state.theme === 'dark' ? 'light' : 'dark'; persist(); applyOpts();
});

$('#voice').addEventListener('change', (e) => {
  state.voice = e.target.value; persist(); applyOpts(); sound.speak('안녕하세요. 함께 한글을 익혀요.');
});

function confetti() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const c = $('#confetti'), x = c.getContext('2d');
  c.width = innerWidth; c.height = innerHeight;
  const css = getComputedStyle(document.documentElement);
  const colors = ['--color-accent', '--color-cho', '--color-jung', '--color-jong'].map((v) => css.getPropertyValue(v));
  const bits = Array.from({ length: 90 }, () => ({
    x: Math.random() * c.width, y: -Math.random() * c.height * 0.4,
    v: 3 + Math.random() * 4, d: Math.random() * 2 - 1, s: 6 + Math.random() * 8, c: pickOne(colors),
  }));
  let frames = 0;
  cancelAnimationFrame(confetti.id);
  (function draw() {
    x.clearRect(0, 0, c.width, c.height);
    if (++frames > 110) return;
    for (const b of bits) { b.x += b.d; b.y += b.v; x.fillStyle = b.c; x.fillRect(b.x, b.y, b.s, b.s * 0.6); }
    confetti.id = requestAnimationFrame(draw);
  })();
}

document.addEventListener('dblclick', (e) => e.preventDefault(), { passive: false });
document.addEventListener('gesturestart', (e) => e.preventDefault());

play.init({
  level: () => state.level, addWord, confetti, star,
  win: () => { progress(); sound.cheer(); confetti(); },
});
applyOpts();
renderLevels();
renderBook();
