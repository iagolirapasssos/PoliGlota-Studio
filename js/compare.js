// PoliGlota Studio — comparação entre o que a pessoa falou e a frase esperada (tolerante e por idioma)

const EN_CONTRACTIONS = [
  [/\bwon't\b/g, 'will not'], [/\bcan't\b/g, 'can not'], [/\bcannot\b/g, 'can not'], [/\blet's\b/g, 'let us'],
  [/n't\b/g, ' not'], [/\bi'm\b/g, 'i am'], [/'re\b/g, ' are'], [/'ve\b/g, ' have'], [/'ll\b/g, ' will'],
  [/\b(what|where|who|how|when|it|that|there|here|he|she|everyone)'s\b/g, '$1 is'], [/'d\b/g, ' would'],
  [/\bgonna\b/g, 'going to'], [/\bwanna\b/g, 'want to'], [/\bdunno\b/g, 'do not know'], [/\bgotta\b/g, 'got to'],
  [/\bok\b/g, 'okay'], [/\bwifi\b|\bwi fi\b/g, 'wifi'], [/\bmr\b/g, 'mister'],
];

const EN_ONES = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' ');
const EN_TENS = ' ten twenty thirty forty fifty sixty seventy eighty ninety'.split(' ');
const FR_ONES = 'zero un deux trois quatre cinq six sept huit neuf dix onze douze treize quatorze quinze seize'.split(' ');
const FR_TENS = ' dix vingt trente quarante cinquante soixante'.split(' ');

function enNumber(n) {
  if (n < 20) return EN_ONES[n];
  if (n < 100) return EN_TENS[Math.floor(n / 10)] + (n % 10 ? ` ${EN_ONES[n % 10]}` : '');
  if (n < 1000) return `${EN_ONES[Math.floor(n / 100)]} hundred${n % 100 ? ` ${enNumber(n % 100)}` : ''}`;
  if (n < 10000) return `${EN_ONES[Math.floor(n / 1000)]} thousand${n % 1000 ? ` ${enNumber(n % 1000)}` : ''}`;
  return String(n);
}
function frNumber(n) {
  if (n < 17) return FR_ONES[n];
  if (n < 20) return `dix ${FR_ONES[n - 10]}`;
  if (n < 70) return FR_TENS[Math.floor(n / 10)] + (n % 10 === 1 ? ' et un' : n % 10 ? ` ${FR_ONES[n % 10]}` : '');
  if (n < 80) return `soixante ${n === 71 ? 'et ' : ''}${frNumber(n - 60)}`;
  if (n < 100) return `quatre ${n === 80 ? 'vingts' : `vingt ${frNumber(n - 80)}`}`;
  if (n < 1000) return `${n >= 200 ? `${FR_ONES[Math.floor(n / 100)]} ` : ''}cent${n % 100 ? ` ${frNumber(n % 100)}` : ''}`;
  if (n < 10000) return `${n >= 2000 ? `${FR_ONES[Math.floor(n / 1000)]} ` : ''}mille${n % 1000 ? ` ${frNumber(n % 1000)}` : ''}`;
  return String(n);
}
const ES_ONES = 'cero uno dos tres cuatro cinco seis siete ocho nueve diez once doce trece catorce quince dieciseis diecisiete dieciocho diecinueve veinte veintiuno veintidos veintitres veinticuatro veinticinco veintiseis veintisiete veintiocho veintinueve'.split(' ');
const ES_TENS = '   treinta cuarenta cincuenta sesenta setenta ochenta noventa'.split(' ');
const ES_HUNDREDS = ' ciento doscientos trescientos cuatrocientos quinientos seiscientos setecientos ochocientos novecientos'.split(' ');
function esNumber(n) {
  if (n < 30) return ES_ONES[n];
  if (n < 100) return ES_TENS[Math.floor(n / 10)] + (n % 10 ? ` y ${ES_ONES[n % 10]}` : '');
  if (n === 100) return 'cien';
  if (n < 1000) return ES_HUNDREDS[Math.floor(n / 100)] + (n % 100 ? ` ${esNumber(n % 100)}` : '');
  if (n < 10000) return `${n >= 2000 ? `${ES_ONES[Math.floor(n / 1000)]} ` : ''}mil${n % 1000 ? ` ${esNumber(n % 1000)}` : ''}`;
  return String(n);
}
function asianNumber(n, digits, units) {
  if (n === 0) return digits[0];
  let out = '';
  const s = String(n);
  if (s.length > 4) return s;
  [...s].forEach((d, i) => {
    const u = units[s.length - 1 - i];
    if (d === '0') return;
    out += (d === '1' && u && i === 0 && (u !== units[2] || units === KO_UNITS) ? '' : digits[+d]) + u;
  });
  return out;
}
const ZH_DIGITS = [...'零一二三四五六七八九'];
const ZH_UNITS = ['', '十', '百', '千'];
const KO_DIGITS = [...'영일이삼사오육칠팔구'];
const KO_UNITS = ['', '십', '백', '천'];

function spellNumbers(text, lang) {
  const clock = lang === 'fr'
    ? (_, a, b) => `${+a} heures ${+b || ''}`
    : (_, a, b) => `${+a} ${+b || ''}`;
  return text.replace(/(\d{1,2})\s?[:h]\s?(\d{2})/g, clock).replace(/\d+/g, (m) => {
    const n = Number(m);
    if (lang === 'en') return ` ${enNumber(n)} `;
    if (lang === 'fr') return ` ${frNumber(n)} `;
    if (lang === 'es') return ` ${esNumber(n)} `;
    if (lang === 'zh') return asianNumber(n, ZH_DIGITS, ZH_UNITS);
    return asianNumber(n, KO_DIGITS, KO_UNITS);
  });
}

/** Divide um texto em unidades comparáveis: palavras (EN/ES/FR) ou caracteres (ZH/KO). */
export function tokenize(text, lang) {
  let t = String(text || '').toLowerCase().replace(/[’‘`´]/g, "'").replace(/%/g, lang === 'fr' ? ' pour cent' : lang === 'en' ? ' percent' : lang === 'es' ? ' por ciento' : '%');
  t = spellNumbers(t, lang);
  if (lang === 'zh' || lang === 'ko') return [...t.normalize('NFC')].filter((c) => /[\p{L}\p{N}]/u.test(c));
  if (lang === 'fr') t = t.replace(/\bet\b/g, ' ').replace(/\bdemie\b/g, 'trente').replace(/\bquart\b/g, 'quinze').replace(/\bheure\b/g, 'heures'); // "et demie" e "trente" valem o mesmo
  if (lang === 'es') t = t.replace(/\bmedia\b/g, 'treinta').replace(/\bcuarto\b/g, 'quince').replace(/\by\b/g, ' ');
  if (lang === 'en') EN_CONTRACTIONS.forEach(([re, by]) => { t = t.replace(re, by); });
  t = t.replace(/œ/g, 'oe').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  return t.replace(/[^\p{L}\p{N}]+/gu, ' ').trim().split(' ').filter(Boolean);
}

function near(a, b) {
  if (a === b) return true;
  if (a.length < 4 || b.length < 4 || Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  let j = 0;
  let edits = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) { i++; j++; continue; }
    if (++edits > 1) return false;
    if (a.length > b.length) i++;
    else if (b.length > a.length) j++;
    else { i++; j++; }
  }
  return edits + (a.length - i) + (b.length - j) <= 1;
}

/** Marca quais unidades de `target` foram ditas, na ordem (maior subsequência comum). */
export function align(target, spoken) {
  const n = target.length;
  const m = spoken.length;
  const t = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      t[i][j] = near(target[i], spoken[j]) ? t[i + 1][j + 1] + 1 : Math.max(t[i + 1][j], t[i][j + 1]);
    }
  }
  const hit = new Array(n).fill(false);
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (near(target[i], spoken[j]) && t[i][j] === t[i + 1][j + 1] + 1) { hit[i] = true; i++; j++; }
    else if (t[i + 1][j] >= t[i][j + 1]) i++;
    else j++;
  }
  return hit;
}

/** Pedaços visíveis da frase: palavras com sua pontuação ou, em chinês, cada caractere. */
export function pieces(text, lang) {
  if (lang === 'zh') return [...String(text)];
  return String(text).split(/\s+/).filter(Boolean);
}

export function compare(targetText, spokenText, lang) {
  const parts = pieces(targetText, lang);
  const spans = parts.map((p) => tokenize(p, lang));
  const target = spans.flat();
  const spoken = tokenize(spokenText, lang);
  const hit = align(target, spoken);
  let k = 0;
  const words = parts.map((text, i) => {
    const len = spans[i].length;
    const okCount = hit.slice(k, k + len).filter(Boolean).length;
    k += len;
    return { text, ok: len === 0 || okCount * 2 >= len, silent: len === 0 };
  });
  const total = target.length || 1;
  const matched = hit.filter(Boolean).length;
  // Palavras a mais descontam pouco: repetir ou hesitar faz parte da fala.
  const extra = Math.max(0, spoken.length - target.length) / total;
  const score = Math.max(0, Math.round((matched / total - Math.min(0.15, extra * 0.1)) * 100));
  return { score, words, spoken: String(spokenText || '').trim() };
}

/** Escolhe a melhor entre as alternativas que o reconhecedor de voz devolveu. */
export function best(targetText, alternatives, lang) {
  return alternatives.map((a) => compare(targetText, a, lang)).sort((a, b) => b.score - a.score)[0];
}

/** Peças para montar a frase. Em chinês, usa palavras quando o navegador sabe separá-las. */
export function tiles(text, lang) {
  if (lang !== 'zh') return pieces(text, lang);
  if (typeof Intl !== 'undefined' && Intl.Segmenter) {
    const out = [];
    for (const { segment, isWordLike } of new Intl.Segmenter('zh', { granularity: 'word' }).segment(text)) {
      if (isWordLike || !out.length) out.push(segment);
      else out[out.length - 1] += segment;
    }
    return out;
  }
  return text.split(/(?<=[，。？！])/);
}
