// PoliGlota Studio — notas de 1 a 5 para lições e módulos, sem servidor próprio.
// Cada nota é um evento público e substituível (NIP-78, tipo 30078). A chave que assina é diferente
// para cada lição, então ninguém consegue juntar as notas de uma mesma pessoa.
// Limite conhecido: sem cadastro, quem quiser pode criar chaves e inflar uma nota.
import { state, saveState } from './state.js';
import { icon, escapeHtml, showToast } from './ui.js';

const KIND = 30078;
const APP = 'poliglota-studio';
const CACHE = 'poliglota_notas_v1';
const PAGE = 500;
const MAX_PAGES = 8;
const FRESH = 5 * 60 * 1000;
const SKEW = 2 * 24 * 3600;

export const lessonKey = (lang, id) => `${lang}:l:${id}`;
export const unitKey = (lang, id) => `${lang}:u:${id}`;
const tagOf = (lang) => `${APP}-${lang}`;
const nowSec = () => Math.floor(Date.now() / 1000);

let relays = null;
export function useRelays(list) { relays = list; } // para os testes

let cache = {};
try { cache = JSON.parse(localStorage.getItem(CACHE)) || {}; } catch { cache = {}; }
const box = (lang) => (cache[lang] ||= { since: 0, votes: {} });
function saveCache() {
  try { localStorage.setItem(CACHE, JSON.stringify(cache)); } catch { /* sem espaço: as notas voltam da rede */ }
}

const hex = (bytes) => [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('');
async function secretFor(key) {
  if (!/^[0-9a-f]{64}$/.test(state.raterSeed || '')) {
    state.raterSeed = hex(crypto.getRandomValues(new Uint8Array(32)));
    saveState();
  }
  return new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${state.raterSeed}|${key}`)));
}

/** Lê uma nota de um evento da rede. Devolve null se não for uma nota nossa e bem formada. */
export function readVote(e) {
  if (e?.kind !== KIND || !Array.isArray(e.tags)) return null;
  const tag = (n) => e.tags.find((t) => t[0] === n)?.[1];
  const [, key] = String(tag('d') || '').match(/^poliglota-studio:((?:en|es|fr|zh|ko):[lu]:[\w-]{1,40})$/) || [];
  const value = Number(tag('rating'));
  if (!key || !Number.isInteger(value) || value < 0 || value > 5) return null; // 0 = nota retirada
  if (!(e.created_at <= nowSec() + 600)) return null;
  return { key, lang: key.slice(0, 2), who: String(e.pubkey).slice(0, 16), value, at: e.created_at };
}

function keep(v) {
  const votes = (box(v.lang).votes[v.key] ||= {});
  if ((votes[v.who]?.[1] || 0) <= v.at) votes[v.who] = [v.value, v.at];
}

/** Média e quantidade de notas já conhecidas neste aparelho. */
export function scoreOf(key) {
  const list = Object.values(cache[key.slice(0, 2)]?.votes[key] || {}).map((v) => v[0]).filter(Boolean);
  return { count: list.length, average: list.length ? list.reduce((a, b) => a + b, 0) / list.length : 0 };
}
export const myRating = (key) => state.ratings[key]?.value || 0;

async function connect(accept) {
  const { Transport } = await import('./nostr.js');
  return new Transport({ ...(relays ? { relays } : {}), accept });
}

const loading = new Map();
const loadedAt = {};
/** Busca as notas novas de um idioma. `known` são as chaves que existem no curso. */
export function loadRatings(lang, known) {
  if (state.ratingsOff || navigator.onLine === false) return Promise.resolve(false);
  if (loading.has(lang)) return loading.get(lang);
  if (Date.now() - (loadedAt[lang] || 0) < FRESH) return Promise.resolve(false);
  const job = (async () => {
    const good = (e) => { const v = readVote(e); return v && v.lang === lang && known.has(v.key) ? v : null; };
    const net = await connect(good);
    try {
      const start = nowSec();
      const since = Math.max(0, box(lang).since - SKEW);
      let any = false;
      let complete = true;
      for (const relay of net.relays) {
        let until;
        let page = 0;
        for (; page < MAX_PAGES; page++) {
          const { events, oldest } = await net.query(relay, { kinds: [KIND], '#t': [tagOf(lang)], limit: PAGE, ...(since ? { since } : {}), ...(until ? { until } : {}) });
          events.map(good).filter(Boolean).forEach((v) => { keep(v); any = true; });
          if (oldest === Infinity || oldest === until) break;
          until = oldest;
        }
        if (page === MAX_PAGES) complete = false;
      }
      // Só avança a marca quando algo veio e nada ficou para trás; senão, a próxima visita busca de novo.
      if (any && complete) box(lang).since = start;
      if (any) saveCache();
      loadedAt[lang] = Date.now();
      return any;
    } finally { net.destroy(); }
  })().catch(() => false).finally(() => loading.delete(lang));
  loading.set(lang, job);
  return job;
}

/** Guarda a nota no aparelho na hora e tenta enviar. Resolve true se a rede aceitou. */
export async function rate(key, value) {
  const at = Math.max(nowSec(), (state.ratings[key]?.at || 0) + 1);
  state.ratings[key] = { value, at, sent: false };
  saveState();
  const { getPublicKey } = await import('./nostr.js');
  keep({ key, lang: key.slice(0, 2), who: getPublicKey(await secretFor(key)).slice(0, 16), value, at });
  saveCache();
  return sendPending();
}

let sending = null;
/** Envia as notas que ficaram para trás, por exemplo dadas sem internet. */
export function sendPending() {
  const run = async () => {
    const waiting = Object.entries(state.ratings).filter(([, r]) => !r.sent);
    if (!waiting.length) return true;
    if (state.ratingsOff || navigator.onLine === false) return false;
    const { finalizeEvent } = await import('./nostr.js');
    const net = await connect();
    let all = true;
    try {
      for (const [key, r] of waiting) {
        const lang = key.slice(0, 2);
        // Nota dada sem internet dias atrás leva a hora do envio: é por ela que os outros buscam novidades.
        r.at = Math.max(r.at, nowSec());
        const { at } = r;
        const event = finalizeEvent({
          kind: KIND, created_at: at, content: '',
          tags: [['d', `${APP}:${key}`], ['t', tagOf(lang)], ['rating', String(r.value)], ['alt', 'Nota de uma lição do PoliGlota Studio']],
        }, await secretFor(key));
        const ok = await net.publish(event);
        if (ok && state.ratings[key]?.at === at) state.ratings[key].sent = true;
        if (!ok) all = false;
      }
      saveState();
    } finally { net.destroy(); }
    return all;
  };
  sending = (sending || Promise.resolve()).catch(() => {}).then(run).catch(() => false);
  return sending;
}

// ---------- Interface ----------
const fmt = (n) => n.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const people = (n) => `${n} ${n === 1 ? 'nota' : 'notas'}`;

/** Lugar da média na tela. Fica vazio, sem ocupar espaço, enquanto não há notas. */
export const scoreHtml = (key) => `<span class="score" data-score="${escapeHtml(key)}">${scoreText(key)}</span>`;
function scoreText(key) {
  const { count, average } = scoreOf(key);
  if (state.ratingsOff || !count) return '';
  return `${icon('star', 'ms-sm ms-fill')}<span aria-hidden="true">${fmt(average)} (${count})</span><span class="sr-only">média ${fmt(average)} de 5, ${people(count)}</span>`;
}
export function paintScores(root) {
  root.querySelectorAll('[data-score]').forEach((el) => { el.innerHTML = scoreText(el.dataset.score); });
}

const WORDS = ['', 'Não ajudou', 'Fraca', 'Regular', 'Boa', 'Ótima'];
let serial = 0;
/** Estrelas para dar nota. `what` é "esta lição" ou "este módulo". */
export function rateHtml(key, what) {
  if (state.ratingsOff) return '';
  const mine = myRating(key);
  const name = `nota-${++serial}`;
  return `<form class="rating" data-rate="${escapeHtml(key)}">
    <fieldset>
      <legend>${mine ? 'Sua nota para' : 'Que nota você dá para'} ${escapeHtml(what)}${mine ? '' : '?'}</legend>
      <div class="stars">${[1, 2, 3, 4, 5].map((n) => `<label class="${n <= mine ? 'on' : ''}"><input type="radio" name="${name}" value="${n}" ${n === mine ? 'checked' : ''} aria-label="${n} de 5, ${WORDS[n].toLowerCase()}">${icon('star')}</label>`).join('')}</div>
    </fieldset>
    <p class="small" role="status">${mine ? WORDS[mine] : 'A nota é pública e anônima.'}</p>
    <button type="button" class="link" data-clear ${mine ? '' : 'hidden'}>Retirar nota</button>
  </form>`;
}

export function wireRate(root, onChange = null) {
  root.querySelectorAll('[data-rate]').forEach((form) => {
    const key = form.dataset.rate;
    const status = form.querySelector('[role=status]');
    const clear = form.querySelector('[data-clear]');
    let timer = null;
    const paint = (value) => form.querySelectorAll('.stars label').forEach((l, i) => l.classList.toggle('on', i < value));
    async function send(value) {
      const sent = await rate(key, value);
      onChange?.();
      if (myRating(key) !== value) return;
      status.textContent = value
        ? `${WORDS[value]}. ${sent ? 'Obrigado pela nota.' : 'Guardada aqui. Será enviada quando houver internet.'}`
        : 'Nota retirada.';
    }
    form.addEventListener('submit', (e) => e.preventDefault());
    form.addEventListener('change', (e) => {
      const value = Number(e.target.value);
      paint(value);
      clear.hidden = false;
      status.textContent = `${WORDS[value]}. Enviando...`;
      // Pelas setas do teclado a escolha passa por várias estrelas: envia só a última.
      clearTimeout(timer);
      timer = setTimeout(() => send(value).catch(() => showToast('Não consegui guardar a nota.', 'err')), 700);
    });
    clear.addEventListener('click', () => {
      clearTimeout(timer);
      form.querySelectorAll('input').forEach((i) => { i.checked = false; });
      paint(0);
      clear.hidden = true;
      form.querySelector('input').focus();
      send(0).catch(() => {});
    });
  });
}
