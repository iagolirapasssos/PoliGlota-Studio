// PoliGlota Studio — diferenças entre o site, os aplicativos de celular (Capacitor) e os de computador (Electron).
// Nos celulares, a voz do sistema entra no lugar das funções do navegador, com o mesmo formato,
// então o resto do app não precisa saber onde está rodando.
export const PUBLIC_URL = 'https://iagolirapasssos.github.io/PoliGlota-Studio/';

const w = globalThis.window || globalThis;
export const platform = w.androidBridge ? 'android'
  : w.webkit?.messageHandlers?.bridge ? 'ios'
    : /Electron\//.test(globalThis.navigator?.userAgent || '') ? 'desktop' : '';
export const isApp = platform !== '';
/** Endereço que funciona fora do aparelho: dentro do aplicativo, o endereço atual não serve para compartilhar. */
export const publicBase = () => (isApp ? PUBLIC_URL : w.location.href.split('#')[0]);

/** Voz do sistema com o formato de window.speechSynthesis. */
export function nativeSynth(TTS) {
  let voices = [];
  let current = null;
  const target = new EventTarget();
  const synth = {
    getVoices: () => voices,
    addEventListener: (...a) => target.addEventListener(...a),
    cancel() {
      const u = current;
      current = null;
      if (!u) return;
      TTS.stop().catch(() => {});
      u.onerror?.({ error: 'canceled' });
    },
    speak(u) {
      current = u;
      const end = (how) => () => { if (current === u) { current = null; u[how]?.({}); } };
      TTS.speak({ text: u.text, lang: u.lang, rate: u.rate || 1, pitch: u.pitch || 1, volume: 1, category: 'playback', ...(u.voice ? { voice: u.voice.index } : {}) })
        .then(end('onend'), end('onerror'));
    },
    async load(tries = 6) {
      for (let i = 0; i < tries && !voices.length; i++) {
        const list = await TTS.getSupportedVoices().then((r) => r.voices || [], () => []);
        const all = list.map((v, index) => ({ index, name: v.voiceURI || v.name || '', lang: v.lang, local: v.localService !== false }));
        // Vozes que dependem da internet só entram quando o idioma não tem outra.
        const base = (v) => String(v.lang).slice(0, 2).toLowerCase();
        voices = all.filter((v) => v.local || !all.some((o) => o.local && base(o) === base(v)));
        if (!voices.length) await new Promise((r) => setTimeout(r, 700));
      }
      target.dispatchEvent(new Event('voiceschanged'));
    },
  };
  return synth;
}

const errorName = (e) => {
  const m = String(e?.message || e || '');
  if (/no match|no speech|didn't understand/i.test(m)) return 'no-speech';
  if (/permission|denied|not determined|restricted/i.test(m)) return 'not-allowed';
  return 'network';
};
const FIRST_WAIT = 8000; // silêncio até a pessoa começar
const PAUSE = 1700; // silêncio que encerra a fala, no iPhone

/** Reconhecimento do sistema com o formato de window.SpeechRecognition. */
export function nativeRecognition(SR, kind) {
  return class {
    start() { this.#run().catch((e) => this.#finish(errorName(e))); }

    stop() {
      this.stopping = true;
      this.#silence(null);
      SR.stop().catch(() => {}); // no Android esta chamada não responde; o fim chega pelo resultado
      if (kind === 'ios') setTimeout(() => this.#finish(), 900); // tempo para a versão final chegar
    }

    abort() {
      this.stopping = true;
      this.finals = [];
      if (this.done) return;
      SR.stop().catch(() => {});
      this.#finish('aborted');
    }

    #emit(matches, isFinal) {
      if (this.done || !matches?.length) return;
      const wrap = (list, final) => Object.assign(list.map((transcript) => ({ transcript })), { isFinal: final });
      const results = this.finals.map((m) => wrap(m, true));
      if (isFinal) { this.finals.push(matches); results.push(wrap(matches, true)); } else results.push(wrap(matches, false));
      this.onresult?.({ results });
    }

    #silence(ms) {
      clearTimeout(this.timer);
      if (ms) this.timer = setTimeout(() => this.stop(), ms);
    }

    #finish(error = '') {
      if (this.done) return;
      this.done = true;
      this.#silence(null);
      this.handle?.remove?.();
      if (error && error !== 'aborted') this.onerror?.({ error });
      this.onend?.();
    }

    async #run() {
      this.finals = [];
      this.done = false;
      this.stopping = false;
      let ok = (await SR.checkPermissions()).speechRecognition === 'granted';
      if (!ok) ok = (await SR.requestPermissions()).speechRecognition === 'granted';
      if (this.done) return;
      if (!ok) { this.#finish('not-allowed'); return; }
      const options = { language: this.lang, maxResults: this.maxAlternatives || 4, popup: false };
      if (kind === 'ios') {
        // O iPhone não percebe sozinho o fim da fala: conta o silêncio depois da última palavra.
        this.handle = await SR.addListener('partialResults', ({ matches }) => {
          this.#emit(matches, false);
          if (!this.stopping) this.#silence(this.continuous ? PAUSE * 2.5 : PAUSE);
        });
        if (this.done) { this.handle.remove(); return; }
        await SR.start({ ...options, partialResults: true });
        if (this.done) { SR.stop().catch(() => {}); return; }
        this.#silence(FIRST_WAIT);
        return;
      }
      // O Android encerra na primeira pausa. Com "Mais tempo para falar", volta a ouvir até a pessoa parar.
      do {
        try {
          const { matches } = await SR.start({ ...options, partialResults: false });
          this.#emit(matches, true);
        } catch (e) {
          if (!this.finals.length) throw e;
          break;
        }
      } while (this.continuous && !this.stopping && !this.done);
      this.#finish();
    }
  };
}

let files = null;
if (platform === 'android' || platform === 'ios') {
  const { registerPlugin } = await import('./vendor/native.js');
  const synth = nativeSynth(registerPlugin('TextToSpeech'));
  Object.defineProperty(w, 'speechSynthesis', { value: synth, configurable: true });
  w.SpeechSynthesisUtterance = class { constructor(text) { this.text = text; } };
  w.SpeechRecognition = nativeRecognition(registerPlugin('SpeechRecognition'), platform);
  files = { fs: registerPlugin('Filesystem'), share: registerPlugin('Share') };
  synth.load();
} else if (platform === 'desktop') {
  // O reconhecimento de voz do Chrome depende de um serviço do Google que o Electron não tem.
  w.SpeechRecognition = undefined;
  w.webkitSpeechRecognition = undefined;
}

/** Entrega um arquivo de texto: baixa no navegador e no computador, compartilha no celular. */
export async function saveFile(name, text) {
  if (files) {
    const { uri } = await files.fs.writeFile({ path: name, data: text, directory: 'CACHE', encoding: 'utf8' });
    await files.share.share({ title: name, files: [uri] }).catch(() => {}); // fechar a janela não é erro
    return;
  }
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  Object.assign(document.createElement('a'), { href: url, download: name }).click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
