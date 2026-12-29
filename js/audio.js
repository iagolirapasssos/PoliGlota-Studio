import { getState, LANG_META } from './state.js';
import { showToast } from './ui.js';

let audioCtx = null;
let currentAudioEl = null;

export function playSfx(type) {
  const state = getState();
  if (!state.sfxEnabled) return;
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    if (!audioCtx) audioCtx = new Ctx();
    if (audioCtx.state === 'suspended') audioCtx.resume();

    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain);
    gain.connect(audioCtx.destination);

    const now = audioCtx.currentTime;
    if (type === 'success') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(523.25, now);
      osc.frequency.exponentialRampToValueAtTime(783.99, now + 0.12);
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      osc.start(now);
      osc.stop(now + 0.25);
    } else if (type === 'error') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(240, now);
      osc.frequency.exponentialRampToValueAtTime(160, now + 0.15);
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      osc.start(now);
      osc.stop(now + 0.23);
    } else {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(440, now);
      gain.gain.setValueAtTime(0.05, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
      osc.start(now);
      osc.stop(now + 0.09);
    }
  } catch {
    // Ignore
  }
}

export function stopSpeech() {
  try {
    if (currentAudioEl) {
      currentAudioEl.pause();
      currentAudioEl.currentTime = 0;
      currentAudioEl = null;
    }
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
  } catch {
    // Ignore
  }
}

export function playAudioUrl(url, fallbackText = '', langCode = 'en-US', customRate = null) {
  stopSpeech();
  const state = getState();
  if (!url) {
    speakText(fallbackText, langCode, customRate);
    return;
  }
  try {
    const audio = new Audio(url);
    audio.playbackRate = customRate || state.speechRate || 1.0;
    currentAudioEl = audio;
    audio.play().catch(() => {
      speakText(fallbackText, langCode, customRate);
    });
  } catch {
    speakText(fallbackText, langCode, customRate);
  }
}

export function speakText(text, langCode, customRate = null) {
  const state = getState();
  try {
    if (!('speechSynthesis' in window)) {
      showToast('Seu navegador não suporta síntese de voz.', 'info');
      return;
    }
    stopSpeech();
    const utter = new SpeechSynthesisUtterance(text);
    const resolvedLang = langCode || LANG_META[state.activeLang]?.speechLang || 'en-US';
    utter.lang = resolvedLang;
    utter.rate = customRate !== null ? customRate : (state.speechRate || 1.0);

    const voices = window.speechSynthesis.getVoices();
    const prefix = resolvedLang.split('-')[0].toLowerCase();
    const match =
      voices.find(v => v.lang.toLowerCase() === resolvedLang.toLowerCase()) ||
      voices.find(v => v.lang.toLowerCase().startsWith(prefix));
    if (match) utter.voice = match;

    window.speechSynthesis.speak(utter);
  } catch {
    showToast('Não foi possível reproduzir o áudio.', 'error');
  }
}

export function speakSlow(text, langCode) {
  const state = getState();
  const slow = Number(state.slowRate) || 0.58;
  speakText(text, langCode, slow);
}

export function speakDialogue(lines, langCode, onLineChange = null, customRate = null) {
  const state = getState();
  try {
    if (!('speechSynthesis' in window)) {
      showToast('Seu navegador não suporta síntese de voz.', 'info');
      return;
    }
    stopSpeech();
    const voices = window.speechSynthesis.getVoices();
    const prefix = langCode.split('-')[0].toLowerCase();
    const match =
      voices.find(v => v.lang.toLowerCase() === langCode.toLowerCase()) ||
      voices.find(v => v.lang.toLowerCase().startsWith(prefix));

    const rate = customRate !== null ? customRate : (state.speechRate || 1.0);

    lines.forEach((line, idx) => {
      const utter = new SpeechSynthesisUtterance(line.native);
      utter.lang = langCode;
      utter.rate = rate;
      if (match) utter.voice = match;
      utter.onstart = () => {
        if (onLineChange) onLineChange(idx);
      };
      utter.onend = () => {
        if (idx === lines.length - 1 && onLineChange) onLineChange(-1);
      };
      window.speechSynthesis.speak(utter);
    });
    showToast(rate < 0.8 ? `Reproduzindo devagar (${rate.toFixed(2)}x)...` : 'Reproduzindo conversa...', 'info');
  } catch {
    showToast('Erro ao reproduzir diálogo.', 'error');
  }
}
