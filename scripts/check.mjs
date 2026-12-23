import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { compose, decompose, LEVELS, CHO, JUNG, JONG } from '../js/hangul.js';
import { WORDS, SYLLABLES, wordsWith } from '../js/words.js';

assert.equal(compose('ㄱ', 'ㅏ'), '가');
assert.equal(compose('ㅎ', 'ㅣ', 'ㅎ'), '힣');
for (const c of CHO) for (const v of JUNG) for (const f of JONG)
  assert.deepEqual(decompose(compose(c, v, f)), { cho: c, jung: v, jong: f });
assert.equal(new Set(WORDS).size, WORDS.length);
assert.ok(WORDS.every((w) => /^[가-힣]+$/.test(w)), '한글 아닌 낱말: ' + WORDS.filter((w) => !/^[가-힣]+$/.test(w)));
assert.ok(wordsWith('나').includes('나비'));
for (const [n, p] of Object.entries(LEVELS)) {
  const ok = [...SYLLABLES].filter((s) => { const d = decompose(s); return p.cho.includes(d.cho) && p.jung.includes(d.jung) && p.jong.includes(d.jong); });
  console.log(`${n}단계: 낱말 있는 글자 ${ok.length}개`);
  assert.ok(ok.length >= 15);
}
const { GYEOP, LINK, PAIRS } = await import('../js/data.js');
for (const [w, ok, b, c, why] of [...GYEOP, ...LINK]) assert.ok(w && why && new Set([ok, b, c]).size === 3, '보기 겹침: ' + w);
for (const [base, jong] of PAIRS) assert.ok(compose(decompose(base).cho, decompose(base).jung, jong));
const { ADD, SWAP, RIDDLE, GYEOP_WRITE, LINK_WRITE } = await import('../js/bank.js');
for (const [from, jong, to] of [...ADD, ...SWAP]) {
  const d = decompose(from);
  assert.equal(compose(d.cho, d.jung, jong), to, `받침 문제 오류: ${from} ${jong}`);
}
for (const [q, a] of [...RIDDLE, ...GYEOP_WRITE, ...LINK_WRITE]) assert.ok(q && /^[가-힣]+$/.test(a) && !q.includes(a), '문제에 정답이 보임: ' + a);
console.log(`골든벨 문제: 받침 ${ADD.length + SWAP.length}, 수수께끼 ${RIDDLE.length}, 겹받침 ${GYEOP_WRITE.length + GYEOP.length}, 연음 ${LINK_WRITE.length + LINK.length}`);
const css = readFileSync(new URL('../css/style.css', import.meta.url), 'utf8');
const outside = css.replace(/(:root|\[data-theme='dark'\])\s*\{[^}]*\}/g, '');
assert.equal(outside.match(/#[0-9a-f]{3,8}\b(?![\w-])(?=[\s;])|rgb\(|hsl\(/gi), null, ':root 밖에 색이 있음');

const vars = Object.fromEntries([...css.matchAll(/(:root|\[data-theme='dark'\])\s*\{([^}]*)\}/g)]
  .map(([, k, body]) => [k, Object.fromEntries([...body.matchAll(/(--color-[\w-]+):\s*(#[0-9a-f]{6})/g)].map((m) => [m[1], m[2]]))]));
const lum = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255)
  .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
  .reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i], 0);
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
for (const [theme, v] of Object.entries(vars)) {
  for (const [fg, bg] of [['ink', 'bg'], ['ink', 'sub'], ['muted', 'bg'], ['on-accent', 'accent'], ['ink', 'cho-soft'], ['ink', 'jung-soft'], ['ink', 'jong-soft']]) {
    const r = ratio(v[`--color-${fg}`], v[`--color-${bg}`]);
    assert.ok(r >= 4.5, `${theme} ${fg}/${bg} 대비 ${r.toFixed(2)}`);
  }
}
console.log(`낱말 ${WORDS.length}개, 모든 검사 통과`);
