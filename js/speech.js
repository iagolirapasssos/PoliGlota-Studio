// PoliGlota Studio — ouvir (síntese) e falar (reconhecimento), com cancelamento seguro
import './native.js'; // primeiro: nos celulares, ele põe a voz do sistema no lugar da do navegador
import { state, getActiveVoiceLang } from './state.js';

const synth = typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis : null;
let voices = [];
function refresh() { voices = synth ? synth.getVoices() || [] : []; return voices; }
if (synth) {
  refresh();
  synth.addEventListener?.('voiceschanged', refresh);
}

function rank(v) {
  let s = 0;
  if (/natural|neural|premium|enhanced|siri/i.test(v.name)) s += 4;
  if (/google/i.test(v.name)) s += 3;
  if (/compact|espeak|eloquence/i.test(v.name)) s -= 3;
  if (/\+/.test(v.name)) s -= 1; // variações do espeak, no Linux
  if (/latn|pinyin|-x-/i.test(v.lang)) s -= 6; // leem letras latinas ou outro sotaque
  return s;
}

// O Linux chama o mandarim de "cmn".
const norm = (l) => String(l || '').toLowerCase().replaceAll('_', '-').replace(/^cmn/, 'zh');

/** Até duas vozes diferentes do idioma, da melhor para a pior: uma para cada pessoa da conversa. */
function voicePair(bcp47) {
  const all = voices.length ? voices : refresh();
  const want = norm(bcp47);
  let list = all.filter((v) => norm(v.lang) === want);
  if (!list.length) list = all.filter((v) => norm(v.lang).startsWith(want.split('-')[0]));
  list = [...list].sort((a, b) => rank(b) - rank(a));
  return [list[0] || null, list[1] || null];
}

export function getVoiceStatus() {
  const all = refresh();
  const has = (p) => all.some((v) => norm(v.lang).startsWith(p));
  return { supported: Boolean(synth), total: all.length, en: has('en'), zh: has('zh'), ko: has('ko'), fr: has('fr'), es: has('es') };
}

let token = 0;
let keepAlive = null; // referência viva: alguns navegadores descartam a fala no meio

export function stopSpeaking() {
  token++;
  if (synth) synth.cancel();
}

/**
 * Fala um texto e resolve quando termina (true) ou é interrompida (false).
 * `part` 0 ou 1 escolhe a voz de cada pessoa.
 */
export function say(text, lang, { rate = null, part = 0 } = {}) {
  stopSpeaking();
  const mine = token;
  const chars = String(text || '').length;
  const speed = rate ?? state.speechRate ?? 0.95;
  if (state.soundOff || !synth || !text) {
    const wait = Math.min(2600, 500 + chars * (lang === 'zh' || lang === 'ko' ? 90 : 35));
    return new Promise((r) => setTimeout(() => r(mine === token), wait));
  }
  return new Promise((resolve) => {
    const code = getActiveVoiceLang(lang);
    const pair = voicePair(code);
    const u = new SpeechSynthesisUtterance(String(text));
    u.lang = code;
    const voice = pair[part] || pair[0];
    if (voice) u.voice = voice;
    u.rate = speed;
    u.pitch = part === 1 && !pair[1] ? 1.18 : 1;
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      clearTimeout(guard);
      resolve(mine === token);
    };
    // Rede de segurança: há navegadores que nunca avisam que a fala terminou.
    const guard = setTimeout(finish, 1800 + (chars * (lang === 'zh' || lang === 'ko' ? 330 : 105)) / speed);
    u.onend = finish;
    u.onerror = finish;
    keepAlive = u;
    synth.speak(u);
  });
}

export async function sayLines(lines, lang, { rate = null, onLine = null } = {}) {
  let mine = null;
  for (let i = 0; i < lines.length; i++) {
    if (mine !== null && mine !== token) return false;
    onLine?.(i);
    const p = say(lines[i].native, lang, { rate, part: i % 2 });
    mine = token;
    if (!(await p)) { onLine?.(-1); return false; }
    await new Promise((r) => setTimeout(r, 220));
  }
  onLine?.(-1);
  return true;
}

// Compatibilidade com as telas de prática
export function speakText(text, lang, rate = null) {
  if (!synth) return false;
  say(text, lang, { rate });
  return true;
}
export const speakSlow = (text, lang) => speakText(text, lang, 0.55);

export function playAudioUrl(url) {
  if (url && !state.soundOff) new Audio(url).play().catch(() => {});
}

let sfx = null;
export function playSfx(kind = 'ok') {
  if (state.soundOff) return;
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    sfx = sfx || new Ctx();
    const osc = sfx.createOscillator();
    const gain = sfx.createGain();
    osc.connect(gain);
    gain.connect(sfx.destination);
    const now = sfx.currentTime;
    const [a, b] = kind === 'ok' ? [523.25, 783.99] : [240, 170];
    osc.frequency.setValueAtTime(a, now);
    osc.frequency.exponentialRampToValueAtTime(b, now + 0.13);
    gain.gain.setValueAtTime(0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.start(now);
    osc.stop(now + 0.19);
  } catch { /* sem áudio, sem problema */ }
}

// ---------- Reconhecimento de voz ----------
const SR = typeof window !== 'undefined' ? window.SpeechRecognition || window.webkitSpeechRecognition : null;
export const canListen = () => Boolean(SR) && !state.micOff;

/**
 * Escuta uma fala. Devolve { stop, abort, result } e result resolve em
 * { alternatives: [...] } ou { error: 'no-speech' | 'not-allowed' | 'aborted' | ... }.
 */
export function listen(lang, { onPartial = null } = {}) {
  if (!canListen()) return { stop() {}, abort() {}, result: Promise.resolve({ error: 'unsupported' }) };
  const rec = new SR();
  const patient = Boolean(state.moreTime);
  rec.lang = getActiveVoiceLang(lang);
  rec.interimResults = true;
  rec.maxAlternatives = 4;
  rec.continuous = patient;
  let error = null;
  let settled = false;
  let silence = null;
  const finals = [];
  let partial = '';
  const result = new Promise((resolve) => {
    const settle = (value) => {
      if (settled) return;
      settled = true;
      clearTimeout(silence);
      resolve(value);
    };
    rec.onresult = (e) => {
      finals.length = 0;
      partial = '';
      for (const r of e.results) {
        if (r.isFinal) finals.push([...r].map((a) => a.transcript));
        else partial += r[0].transcript;
      }
      onPartial?.(finals.map((f) => f[0]).join(' ') + partial);
      if (patient) {
        clearTimeout(silence);
        silence = setTimeout(() => { try { rec.stop(); } catch { /* já parou */ } }, 3500);
      }
    };
    rec.onerror = (e) => { error = e.error || 'erro'; };
    rec.onend = () => {
      if (finals.length || partial) {
        const width = Math.max(1, ...finals.map((f) => f.length));
        const alternatives = [];
        for (let i = 0; i < width; i++) alternatives.push(`${finals.map((f) => f[i] ?? f[0]).join(' ')} ${partial}`.trim());
        settle({ alternatives });
      } else settle({ error: error || 'no-speech' });
    };
    try { rec.start(); } catch (e) { settle({ error: e.name || 'erro' }); }
  });
  return {
    stop() { try { rec.stop(); } catch { /* já parou */ } },
    abort() { error = 'aborted'; finals.length = 0; partial = ''; try { rec.abort(); } catch { /* já parou */ } },
    result,
  };
}
