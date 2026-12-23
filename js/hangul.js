// 한글 조합 규칙 (유니코드 순서)
export const CHO = [...'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'];
export const JUNG = [...'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ'];
export const JONG = ['', ...'ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ'];

export function compose(cho, jung, jong = '') {
  const a = CHO.indexOf(cho), b = JUNG.indexOf(jung), c = JONG.indexOf(jong);
  if (a < 0 || b < 0 || c < 0) return '';
  return String.fromCharCode(0xac00 + (a * 21 + b) * 28 + c);
}

export function decompose(ch) {
  const n = ch.charCodeAt(0) - 0xac00;
  if (n < 0 || n > 11171) return null;
  return { cho: CHO[Math.floor(n / 588)], jung: JUNG[Math.floor(n / 28) % 21], jong: JONG[n % 28] };
}

export const chosung = (word) => [...word].map((c) => decompose(c)?.cho ?? c).join('');

export const NAMES = {
  ㄱ: '기역', ㄲ: '쌍기역', ㄴ: '니은', ㄷ: '디귿', ㄸ: '쌍디귿', ㄹ: '리을', ㅁ: '미음', ㅂ: '비읍', ㅃ: '쌍비읍',
  ㅅ: '시옷', ㅆ: '쌍시옷', ㅇ: '이응', ㅈ: '지읒', ㅉ: '쌍지읒', ㅊ: '치읓', ㅋ: '키읔', ㅌ: '티읕', ㅍ: '피읖', ㅎ: '히읗',
  ㅏ: '아', ㅐ: '애', ㅑ: '야', ㅒ: '얘', ㅓ: '어', ㅔ: '에', ㅕ: '여', ㅖ: '예', ㅗ: '오', ㅘ: '와', ㅙ: '왜', ㅚ: '외',
  ㅛ: '요', ㅜ: '우', ㅝ: '워', ㅞ: '웨', ㅟ: '위', ㅠ: '유', ㅡ: '으', ㅢ: '의', ㅣ: '이',
};

// 모음이 첫소리 아래에 오는 짜임(고, 구, 그 …)
export const isUnder = (jung) => 'ㅗㅛㅜㅠㅡ'.includes(jung);

export const LEVELS = {
  1: { name: '새싹', cho: [...'ㄱㄴㄷㄹㅁㅂㅅㅇㅈㅊㅋㅌㅍㅎ'], jung: [...'ㅏㅑㅓㅕㅗㅛㅜㅠㅡㅣ'], jong: [''] },
  2: { name: '잎새', cho: [...'ㄱㄴㄷㄹㅁㅂㅅㅇㅈㅊㅋㅌㅍㅎ'], jung: [...'ㅏㅑㅓㅕㅗㅛㅜㅠㅡㅣ'], jong: ['', ...'ㄱㄴㄹㅁㅂㅅㅇ'] },
  3: { name: '열매', cho: [...CHO], jung: [...JUNG], jong: ['', ...'ㄱㄲㄴㄷㄹㅁㅂㅅㅆㅇㅈㅊㅋㅌㅍㅎ'] },
  4: { name: '겹받침', cho: [...'ㄱㄴㄷㄹㅁㅂㅅㅇㅈㅊㅋㅌㅍㅎ'], jung: [...'ㅏㅓㅗㅜㅡㅣㅑㅕㅐㅔ'], jong: [...'ㄳㄵㄶㄺㄻㄼㄽㄾㄿㅀㅄ'] },
  5: { name: '연음', cho: [...'ㄱㄴㄷㄹㅁㅂㅅㅇㅈㅊㅋㅌㅍㅎ'], jung: [...'ㅏㅑㅓㅕㅗㅛㅜㅠㅡㅣ'], jong: ['', ...'ㄱㄲㄴㄷㄹㅁㅂㅅㅆㅇㅈㅊㅋㅌㅍㅎ'] },
};
