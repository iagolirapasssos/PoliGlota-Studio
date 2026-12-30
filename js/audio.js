// PoliGlota Studio v4.0 — Speech Synthesis, Voice Detector & Sound Effects
import { state, getActiveVoiceLang } from './state.js';

let cachedVoices = [];

function refreshVoices() {
  if (!('speechSynthesis' in window)) return [];
  cachedVoices = window.speechSynthesis.getVoices() || [];
  return cachedVoices;
}

if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  refreshVoices();
  window.speechSynthesis.onvoiceschanged = refreshVoices;
}

export function getVoiceStatus() {
  const voices = refreshVoices();
  const hasPrefix = (prefix) => voices.some((v) => v.lang && v.lang.toLowerCase().startsWith(prefix));
  return {
    supported: 'speechSynthesis' in window,
    total: voices.length,
    en: hasPrefix('en'),
    zh: hasPrefix('zh'),
    ko: hasPrefix('ko'),
    fr: hasPrefix('fr'),
  };
}

function pickVoice(bcp47) {
  const voices = refreshVoices();
  const lower = bcp47.toLowerCase();
  const exact = voices.find((v) => v.lang.toLowerCase() === lower);
  if (exact) return exact;
  const prefix = lower.split('-')[0];
  return voices.find((v) => v.lang.toLowerCase().startsWith(prefix)) || null;
}

export function stopSpeaking() {
  if ('speechSynthesis' in window) window.speechSynthesis.cancel();
}

export function speakText(text, lang, rateOverride = null) {
  if (!text || !('speechSynthesis' in window)) return false;
  stopSpeaking();
  const bcp47 = getActiveVoiceLang(lang);
  const utter = new SpeechSynthesisUtterance(String(text));
  utter.lang = bcp47;
  const voice = pickVoice(bcp47);
  if (voice) utter.voice = voice;
  utter.rate = rateOverride !== null ? rateOverride : (state.speechRate || 0.95);
  utter.pitch = 1.0;
  window.speechSynthesis.speak(utter);
  return true;
}

export function speakSlow(text, lang) {
  return speakText(text, lang, 0.52);
}

export function speakDialogue(lines, lang, onLine = null) {
  if (!Array.isArray(lines) || !('speechSynthesis' in window)) return;
  stopSpeaking();
  lines.forEach((line, idx) => {
    const utter = new SpeechSynthesisUtterance(line.native);
    const bcp47 = getActiveVoiceLang(lang);
    utter.lang = bcp47;
    const voice = pickVoice(bcp47);
    if (voice) utter.voice = voice;
    utter.rate = state.speechRate || 0.95;
    utter.onstart = () => { if (onLine) onLine(idx); };
    utter.onend = () => { if (idx === lines.length - 1 && onLine) onLine(-1); };
    window.speechSynthesis.speak(utter);
  });
}

export function playAudioUrl(url) {
  if (!url) return;
  const audio = new Audio(url);
  audio.play().catch(() => {});
}

export function playSfx(kind = 'ok') {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.type = 'sine';
    const now = ctx.currentTime;
    if (kind === 'ok') {
      osc.frequency.setValueAtTime(523.25, now);
      osc.frequency.exponentialRampToValueAtTime(783.99, now + 0.12);
    } else {
      osc.frequency.setValueAtTime(240, now);
      osc.frequency.exponentialRampToValueAtTime(170, now + 0.16);
    }
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.start(now);
    osc.stop(now + 0.19);
  } catch {}
}
