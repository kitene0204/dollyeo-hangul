// 빙글빙글 글자판, 받침 알아보기, 받침이 야호, 짜임 정리, 읽기 도전, 골든벨
import { compose, decompose, isUnder, NAMES } from './hangul.js';
import { WORDS } from './words.js';
import { GYEOP, LINK, PAIRS } from './data.js';
import { makeDisc } from './disc.js';
import { ADD, SWAP, RIDDLE, GYEOP_WRITE, LINK_WRITE } from './bank.js';
import * as sound from './sound.js';

const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const shuffle = (a) => a.map((v) => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map((x) => x[1]);
const pickOne = (a) => a[Math.floor(Math.random() * a.length)];
const button = (text, fn, cls = '') => {
  const b = document.createElement('button');
  b.type = 'button'; b.textContent = text; b.className = cls;
  b.addEventListener('click', () => fn(b));
  return b;
};

let api; // app.js 가 넘겨 주는 것: level(), addWord(), win(), confetti()

/* ---------- 빙글빙글 글자판 ---------- */
const HEADS = [...'ㄱㄴㄷㄹㅁㅂㅅㅇㅈㅊㅋㅌㅍㅎ'];
const FINALS = [...'ㄱㄴㄷㄹㅁㅂㅅㅇ'];
let vowel = 'ㅏ', sticker = '', disc, discSyl = '';

function renderDisc() {
  const outer = sticker ? [sticker] : HEADS.map((c) => compose(c, vowel));
  let ready = false;
  disc = makeDisc($('#discHost'), outer, FINALS, (base, jong) => {
    const d = decompose(base);
    discSyl = compose(d.cho, d.jung, jong);
    const parts = { cho: d.cho, jung: d.jung, jong };
    for (const [k, v] of Object.entries(parts)) $(`#discSlots .${k}`).textContent = v;
    $('#discSlots').classList.toggle('under', isUnder(d.jung));
    $('#discSum').textContent = `${d.cho} + ${d.jung} + ${jong} = ${discSyl}`;
    $('#discResult').textContent = discSyl;
    $('#discMsg').textContent = '';
    if (ready) sound.speak(discSyl);
  }, sound.tick);
  ready = true;
  $$('#vowels button').forEach((b) => b.setAttribute('aria-pressed', !sticker && b.textContent === compose('ㄱ', vowel)));
}

function initDisc() {
  for (const v of 'ㅏㅓㅗㅜㅡㅣ') {
    $('#vowels').append(button(compose('ㄱ', v), () => { vowel = v; sticker = ''; renderDisc(); }));
  }
  for (const s of ['파', '무', '구', '와']) $('#stickers').append(button(s, () => { sticker = s; renderDisc(); }));
  $('#stickerForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const v = $('#stickerInput').value.trim();
    const d = v.length === 1 ? decompose(v) : null;
    if (!d || d.jong) { $('#discMsg').textContent = '받침 없는 글자 하나를 적어 주세요.'; return; }
    sticker = v; renderDisc();
  });
  $$('[data-turn]').forEach((b) => b.addEventListener('click', () => {
    const [ring, dir] = b.dataset.turn.split(',').map(Number);
    disc.turn(ring, dir);
  }));
  $('#discResult').addEventListener('click', () => sound.speak(discSyl));
  $$('#discSlots [data-part]').forEach((b) => b.addEventListener('click', () => sound.speak(NAMES[b.textContent])));
  $('#discSpell').addEventListener('click', () => {
    const d = decompose(discSyl);
    const base = compose(d.cho, d.jung);
    sound.speak(`${NAMES[d.cho]}, ${NAMES[d.jung]}, ${base}. ${base}에 ${NAMES[d.jong]} 받침, ${discSyl}`, 0.75);
  });
  $('#discForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const w = $('#discWord').value.trim();
    const say = (t) => { $('#discMsg').textContent = t; };
    if (!/^[가-힣 ]+$/.test(w) || !w.includes(discSyl)) { say(`'${discSyl}' 자가 들어가는 낱말을 적어요.`); sound.nope(); return; }
    if (!api.addWord(w)) { say('이미 담은 낱말이에요.'); return; }
    say(`'${w}' 낱말장에 담았어요!`); $('#discWord').value = '';
    sound.speak(w); api.win();
  });
}

/* ---------- 글자의 짜임 ---------- */
const PARTS = [
  ['첫소리 + 모음(옆)', '모음이 첫소리의 옆에 있어요.', '가나머'],
  ['첫소리 + 모음(아래)', '모음이 첫소리의 아래에 있어요.', '고누스'],
  ['첫소리 + 모음(아래와 옆)', '모음이 아래와 옆에 함께 있어요.', '과뒤쥐'],
  ['받침: 팔', '옆에 모음이 있는 글자 아래에 받침이 와요.', '팔강집'],
  ['받침: 물', '아래에 모음이 있는 글자 아래에 받침이 와요.', '물곰눈'],
  ['받침: 왕', '아래와 옆에 모음이 있는 글자 아래에 받침이 와요.', '왕원귓'],
];
const WRAP = { ㅘ: 'ㅗㅏ', ㅙ: 'ㅗㅐ', ㅚ: 'ㅗㅣ', ㅝ: 'ㅜㅓ', ㅞ: 'ㅜㅔ', ㅟ: 'ㅜㅣ', ㅢ: 'ㅡㅣ' };
let partAt = 0, partWord = 0;

function renderParts() {
  const [, say, words] = PARTS[partAt];
  const ch = words[partWord];
  const d = decompose(ch);
  const wrap = WRAP[d.jung];
  const shape = wrap ? 'wrap' : isUnder(d.jung) ? 'under' : 'side';
  const cells = [['cho', d.cho, 'c']];
  if (wrap) cells.push(['jung', wrap[0], 'u'], ['jung', wrap[1], 'v']);
  else cells.push(['jung', d.jung, shape === 'under' ? 'u' : 'v']);
  if (d.jong) cells.push(['jong', d.jong, 'j']);
  const box = $('#partsSlots');
  box.className = `slots parts ${shape}${d.jong ? '' : ' open'}`;
  box.textContent = '';
  for (const [kind, text, area] of cells) {
    const b = button(text, () => sound.speak(NAMES[text]), `slot ${kind}`);
    b.style.gridArea = area;
    box.append(b);
  }
  $('#partsSay').textContent = say;
  $('#partsResult').textContent = ch;
  $$('#partsTabs button').forEach((b, i) => b.setAttribute('aria-pressed', i === partAt));
}
function initParts() {
  PARTS.forEach(([name], i) => $('#partsTabs').append(button(name, () => { partAt = i; partWord = 0; renderParts(); sound.pop(); })));
  $('#partsWord').addEventListener('click', () => { partWord = (partWord + 1) % PARTS[partAt][2].length; renderParts(); sound.pop(); });
  $('#partsNext').addEventListener('click', () => { partAt = (partAt + 1) % PARTS.length; partWord = 0; renderParts(); sound.pop(); });
  const spell = () => {
    const ch = $('#partsResult').textContent;
    const d = decompose(ch);
    const base = compose(d.cho, d.jung);
    const tail = d.jong ? ` ${base}에 ${NAMES[d.jong]} 받침, ${ch}` : '';
    sound.speak(`${NAMES[d.cho]}, ${NAMES[d.jung]}, ${base}.${tail}`, 0.75);
  };
  $('#partsListen').addEventListener('click', spell);
  $('#partsResult').addEventListener('click', () => sound.speak($('#partsResult').textContent));
}

/* ---------- 받침 알아보기 ---------- */
let pairAt = 0;
function renderPair() {
  const [base, jong] = PAIRS[pairAt % PAIRS.length];
  const d = decompose(base);
  $('#pairBase').textContent = base;
  $('#pairJong').textContent = jong;
  $('#pairMade').textContent = '?';
  $('#pairNew').textContent = compose(d.cho, d.jung, jong);
}
function initPair() {
  $('#pairShow').addEventListener('click', () => {
    $('#pairMade').textContent = $('#pairNew').textContent;
    sound.pop(); sound.speak(`${$('#pairBase').textContent}. ${$('#pairMade').textContent}`);
  });
  $('#pairNext').addEventListener('click', () => { pairAt += 1; renderPair(); });
}

/* ---------- 받침이 야호 ---------- */
let yahoJong = 'ㅇ';
const hasJong = (w, j) => [...w].some((c) => decompose(c)?.jong === j);
function yahoReset() {
  yahoJong = pickOne(FINALS);
  $('#yahoAsk').textContent = `'${yahoJong}' 받침이 들어간 낱말 4개를 만들어요!`;
  $('#yahoList').textContent = '';
  $('#yahoMsg').textContent = '';
}
function initYaho() {
  const add = (w) => {
    if ($$('#yahoList button').some((b) => b.textContent === w)) return;
    $('#yahoList').append(button(w, () => sound.speak(w)));
  };
  $('#yahoForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const w = $('#yahoInput').value.trim();
    if (!/^[가-힣]+$/.test(w) || !hasJong(w, yahoJong)) { $('#yahoMsg').textContent = `'${yahoJong}' 받침이 있는지 다시 볼까요?`; sound.nope(); return; }
    add(w); api.addWord(w); $('#yahoInput').value = ''; sound.speak(w);
    $('#yahoMsg').textContent = `${$('#yahoList').children.length}개!`;
  });
  $('#yahoShout').addEventListener('click', () => {
    const n = $('#yahoList').children.length;
    sound.cheer(); sound.speak('야호!', 1); api.confetti();
    $('#yahoMsg').textContent = n >= 4 ? '야호! 성공이에요!' : '야호! 말로 한 낱말도 좋아요.';
  });
  $('#yahoNext').addEventListener('click', yahoReset);
}

/* ---------- 짜임 정리 ---------- */
const SHAPES = [
  ['팔', '모음이 옆에', 'ㅏㅐㅑㅒㅓㅔㅕㅖㅣ'],
  ['물', '모음이 아래에', 'ㅗㅛㅜㅠㅡ'],
  ['왕', '모음이 아래와 옆에', 'ㅘㅙㅚㅝㅞㅟㅢ'],
];
const SHAPE_WORDS = [...'달강산집밤말곰물눈국꽃콩옷문손왕원왼월귓뭔활팥창잠'];
let shapeSyl = '';
function shapeNext() {
  shapeSyl = pickOne(SHAPE_WORDS.filter((c) => c !== shapeSyl));
  $('#shapeSyl').textContent = shapeSyl;
  $('#shapeMsg').textContent = '';
}
function initShape() {
  for (const [ex, label, vowels] of SHAPES) {
    $('#shapeBtns').append(button(`‘${ex}’처럼 (${label})`, () => {
      if (vowels.includes(decompose(shapeSyl).jung)) { $('#shapeMsg').textContent = '맞았어요!'; sound.cheer(); setTimeout(shapeNext, 1100); }
      else { $('#shapeMsg').textContent = '모음이 어디 있는지 다시 봐요.'; sound.nope(); }
    }));
  }
}

/* ---------- 겹받침·연음 읽기 ---------- */
let quiz = null;
function startQuiz(kind) {
  quiz = { kind, list: shuffle(kind === 'link' ? LINK : GYEOP).slice(0, 10), at: 0, right: 0 };
  $$('[data-quiz]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.quiz === kind));
  showQuiz();
}
function showQuiz() {
  const { list, at, right, kind } = quiz;
  $('#quizChoices').textContent = '';
  $('#quizWhy').textContent = '';
  $('#quizNext').hidden = true;
  if (at >= list.length) {
    const pass = right >= 8;
    $('#quizCount').textContent = '';
    $('#quizWord').textContent = `${right} / ${list.length}`;
    $('#quizWhy').textContent = pass ? '별을 받았어요!' : '8개를 맞히면 별을 받아요. 다시 해 볼까요?';
    if (pass) { api.star(kind === 'link' ? 5 : 4); sound.cheer(); api.confetti(); }
    return;
  }
  const [word, ok, ...rest] = list[at];
  const why = rest.pop();
  $('#quizCount').textContent = `${at + 1} / ${list.length} · 소리 나는 대로 고르면?`;
  $('#quizWord').textContent = word;
  for (const c of shuffle([ok, ...rest])) {
    const b = button(`[${c}]`, () => {
      const good = c === ok;
      if (good) { quiz.right += 1; sound.cheer(); } else sound.nope();
      [...$('#quizChoices').children].forEach((x) => { x.disabled = true; if (x.textContent === `[${ok}]`) x.classList.add('primary'); });
      $('#quizWhy').textContent = `${good ? '맞았어요!' : '아쉬워요.'} ${word} → [${ok}] · ${why}`;
      $('#quizNext').hidden = false;
      sound.speak(word);
    });
    b.dataset.ok = c === ok;
    $('#quizChoices').append(b);
  }
}
function initQuiz() {
  $$('[data-quiz]').forEach((b) => b.addEventListener('click', () => startQuiz(b.dataset.quiz)));
  $('#quizNext').addEventListener('click', () => { quiz.at += 1; showQuiz(); });
  $('#quizWord').addEventListener('click', () => sound.speak($('#quizWord').textContent));
}

/* ---------- 골든벨 ---------- */
let gb = null, gbTimer = 0, gbKind = 'mix', gbCount = 10;
const KIND_NAMES = {
  mix: '섞어서', write: '받아쓰기', jong: '받침 붙이기·바꾸기', riddle: '수수께끼',
  gyeop: '겹받침', link: '연음',
};
const kindsFor = (level) => ({
  1: ['mix', 'write', 'riddle'],
  2: ['mix', 'write', 'jong', 'riddle'],
  3: ['mix', 'write', 'jong', 'riddle'],
  4: ['mix', 'gyeop'],
  5: ['mix', 'link'],
}[level]);

// 고른 단계에서 배운 글자로만 된 정답인지 확인한다.
const fits = (w, level) => [...w].every((c) => {
  const { jong } = decompose(c);
  if (level === 1) return !jong;
  if (level === 2) return !jong || 'ㄱㄴㄹㅁㅂㅅㅇ'.includes(jong);
  return true;
});

const spoken = (ask) => ({ ask, say: ask.replace(/[[\]“”‘’]/g, '') });
const MAKERS = {
  write(level) {
    let pool = WORDS.filter((w) => w.length >= 2 && w.length <= 3 && fits(w, level));
    if (level === 2) pool = pool.filter((w) => [...w].some((c) => decompose(c).jong));
    return pool.map((w) => ({ ask: '잘 듣고 낱말을 적어요.', say: w, answer: w }));
  },
  jong(level) {
    const make = (list, verb) => list.filter(([, , to]) => fits(to, level)).map(([from, jong, to]) => ({
      ...spoken(verb === 'add' ? `‘${from}’에 ‘${jong}’ 받침을 붙이면?` : `‘${from}’의 받침을 ‘${jong}’(으)로 바꾸면?`),
      say: verb === 'add' ? `${from}에 ${NAMES[jong] ?? jong} 받침을 붙이면?` : `${from}의 받침을 ${NAMES[jong] ?? jong}, 으로 바꾸면?`,
      answer: to,
    }));
    return [...make(ADD, 'add'), ...make(SWAP, 'swap')];
  },
  riddle: (level) => RIDDLE.filter(([, a]) => fits(a, level)).map(([q, answer]) => ({ ...spoken(q), answer })),
  gyeop: () => [
    ...GYEOP_WRITE.map(([q, answer]) => ({ ...spoken(q), answer })),
    ...GYEOP.map(([w, p]) => ({ ask: `‘${w}’, 어떻게 소리 날까요?`, say: w, answer: `[${p}]` })),
  ],
  link: () => [
    ...LINK_WRITE.map(([q, answer]) => ({ ...spoken(q), answer })),
    ...LINK.map(([w, p]) => ({ ask: `‘${w}’, 어떻게 소리 날까요?`, say: w, answer: `[${p}]` })),
  ],
};

// 섞어서: 종류별로 번갈아 뽑아 한쪽에 몰리지 않게 한다.
function gbQuestions(level, kind, count) {
  const kinds = kind === 'mix' ? kindsFor(level).filter((k) => k !== 'mix') : [kind];
  const piles = kinds.map((k) => shuffle(MAKERS[k](level)));
  const list = [], seen = new Set();
  for (let i = 0; list.length < count && piles.some((p) => i < p.length); i += 1) {
    for (const pile of piles) {
      const q = pile[i];
      if (!q || list.length >= count || seen.has(q.answer)) continue;
      seen.add(q.answer);
      list.push(q);
    }
  }
  return shuffle(list);
}
function renderKinds() {
  const list = kindsFor(api.level());
  if (!list.includes(gbKind)) gbKind = 'mix';
  const box = $('#gbKinds');
  box.textContent = '';
  for (const k of list) {
    const b = button(KIND_NAMES[k], () => { gbKind = k; renderKinds(); sound.pop(); });
    b.setAttribute('aria-pressed', k === gbKind);
    box.append(b);
  }
}
function gbShow() {
  clearInterval(gbTimer);
  const q = gb.list[gb.at];
  $('#gbStart').hidden = true;
  $('#gbPlay').hidden = false;
  $('#gbNo').textContent = `${gb.at + 1}번 문제 / ${gb.list.length}`;
  $('#gbAsk').textContent = q.ask;
  $('#gbAnswer').textContent = '';
  $('#gbTime').textContent = '';
  $('#gbOpen').disabled = false;
  $('#gbNext').hidden = true;
  sound.bell();
  setTimeout(() => sound.speak(q.say, 0.7), 900);
}
function initBell() {
  $$('[data-count]').forEach((b) => b.addEventListener('click', () => {
    gbCount = Number(b.dataset.count);
    $$('[data-count]').forEach((x) => x.setAttribute('aria-pressed', x === b));
    sound.pop();
  }));
  $('#gbGo').addEventListener('click', () => {
    gb = { list: gbQuestions(api.level(), gbKind, gbCount), at: 0 };
    gbShow();
  });
  $('#gbSay').addEventListener('click', () => sound.speak(gb.list[gb.at].say, 0.7));
  $('#gbCount').addEventListener('click', () => {
    clearInterval(gbTimer);
    let n = 10;
    $('#gbTime').textContent = n;
    gbTimer = setInterval(() => {
      n -= 1;
      $('#gbTime').textContent = n || '판을 들어 주세요!';
      sound.tick();
      if (!n) { clearInterval(gbTimer); sound.clip('answer-up', sound.bell); }
    }, 1000);
  });
  $('#gbOpen').addEventListener('click', async () => {
    clearInterval(gbTimer);
    $('#gbOpen').disabled = true;
    const asked = gb.at;
    await sound.clip('answer-is', sound.bell);
    if (gb.at !== asked) return;
    $('#gbAnswer').textContent = gb.list[asked].answer;
    $('#gbNext').hidden = false;
    $('#gbNext').textContent = asked === gb.list.length - 1 ? '끝내기' : '다음 문제';
    api.confetti();
    await sound.clip('answer-after', sound.cheer);
  });
  $('#gbNext').addEventListener('click', () => {
    gb.at += 1;
    if (gb.at >= gb.list.length) { gbReset(); sound.cheer(); api.confetti(); return; }
    gbShow();
  });
}
function gbReset() {
  clearInterval(gbTimer);
  $('#gbStart').hidden = false;
  $('#gbPlay').hidden = true;
}

export function init(given) {
  api = given;
  initParts(); initDisc(); initPair(); initYaho(); initShape(); initQuiz(); initBell();
}

export function enter(name) {
  if (name === 'parts') { partAt = 0; partWord = 0; renderParts(); }
  if (name === 'disc') renderDisc();
  if (name === 'pair') renderPair();
  if (name === 'yaho') yahoReset();
  if (name === 'shape') shapeNext();
  if (name === 'quiz') startQuiz(api.level() === 5 ? 'link' : 'gyeop');
  if (name === 'bell') { gbReset(); renderKinds(); }
}
