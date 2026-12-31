// PoliGlota Studio — conversa em turnos: o app fala, a pessoa responde e a conversa anda sozinha
import { state, saveState, recordChat, learnWords, LANGS } from './state.js';
import { say, stopSpeaking, listen, canListen, playSfx } from './speech.js';
import { compare, best, tiles } from './compare.js';
import { sideOf } from './content.js';
import { icon, escapeHtml, shuffle, LANG_TAG } from './ui.js';

const PASS = 65; // a partir daqui a conversa segue sem interromper
const pause = (ms) => new Promise((r) => setTimeout(r, state.calm ? Math.min(ms, 150) : ms));

/**
 * Monta a conversa dentro de `root`.
 * `me` é o lado da pessoa (0 ou 1); `show` mostra a frase pronta (sem valor, decide pelo nível).
 */
export function mountChat(root, { lang, lesson, me, show = null, onDone }) {
  // No Poliglota, cada fala traz a própria língua.
  const langOf = (l) => l.lang || lang;
  const mixed = lesson.lines.some((l) => l.lang);
  const other = escapeHtml(lesson.other);
  const first = !Object.keys(state.chatDone).some((k) => k.startsWith(`${lang}:${lesson.id}:`));
  const showByDefault = show ?? (first && ['A1', 'A2'].includes(lesson.level));
  let alive = true;
  let turn = 0;
  let mic = null;
  let mode = canListen() ? 'talk' : 'build';
  let revealed = false;
  let tries = 0;
  let busy = false;
  const results = [];

  root.innerHTML = `
    <div class="chat">
      <div class="chat-log" role="log" aria-label="Conversa" tabindex="0"></div>
      <div class="chat-dock" hidden></div>
    </div>`;
  const log = root.querySelector('.chat-log');
  const dock = root.querySelector('.chat-dock');
  const line = () => lesson.lines[turn];

  function toEnd() {
    log.scrollTo({ top: log.scrollHeight, behavior: state.calm ? 'auto' : 'smooth' });
  }

  function bubble(i, { mine, words = null }) {
    const l = lesson.lines[i];
    const el = document.createElement('div');
    el.className = `bubble ${mine ? 'mine' : 'theirs'}`;
    const text = words
      ? words.map((w) => (w.ok ? escapeHtml(w.text) : `<mark title="Não ouvi bem esta parte">${escapeHtml(w.text)}</mark>`)).join(langOf(l) === 'zh' ? '' : ' ')
      : escapeHtml(l.native);
    const tag = LANG_TAG[langOf(l)];
    if (mixed) el.style.setProperty('--accent', LANGS[l.lang].color);
    el.innerHTML = `${mixed ? `<span class="tag">${LANGS[l.lang].name}</span>` : ''}
      <span class="sr-only">${mine ? 'Você' : other}:</span>
      <button type="button" class="bubble-text" lang="${tag}" aria-label="Ouvir de novo: ${escapeHtml(l.native)}">${text}</button>
      ${l.roman ? `<div class="roman">${escapeHtml(l.roman)}</div>` : ''}
      <button type="button" class="bubble-pt" aria-expanded="${!mine && showByDefault}">${!mine && showByDefault ? escapeHtml(l.pt) : 'Tradução'}</button>`;
    el.querySelector('.bubble-text').addEventListener('click', () => { stopMic(); say(l.native, langOf(l), { part: mine ? 1 : 0 }); });
    el.querySelector('.bubble-pt').addEventListener('click', (e) => {
      e.currentTarget.textContent = l.pt;
      e.currentTarget.setAttribute('aria-expanded', 'true');
    });
    log.append(el);
    toEnd();
  }

  function stopMic() {
    mic?.abort();
    mic = null;
    dock.querySelector('.mic')?.classList.remove('on');
  }

  async function theirTurn() {
    dock.hidden = true;
    const dots = document.createElement('div');
    dots.className = 'bubble theirs typing';
    dots.innerHTML = '<i></i><i></i><i></i>';
    dots.setAttribute('aria-hidden', 'true');
    log.append(dots);
    toEnd();
    await pause(420);
    if (!alive) return;
    dots.remove();
    bubble(turn, { mine: false });
    const here = turn;
    // Sem esperar o fim da fala para mostrar a próxima ação: quem já entendeu pode responder.
    const nextIsMine = here + 1 < lesson.lines.length && sideOf(lesson, here + 1) === me;
    const speaking = say(lesson.lines[here].native, langOf(lesson.lines[here]), { part: 0 });
    if (nextIsMine) {
      turn++;
      startMine(false);
      const finished = await speaking;
      if (alive && finished && turn === here + 1 && mode === 'talk' && state.handsFree && !mic && !tries) openMic();
      return;
    }
    await speaking;
    if (!alive) return;
    turn++;
    step();
  }

  function startMine(auto = true) {
    revealed = showByDefault;
    tries = 0;
    busy = false;
    drawDock();
    if (auto && mode === 'talk' && state.handsFree) openMic();
  }

  function drawDock(note = '') {
    const l = line();
    const tag = LANG_TAG[langOf(l)];
    dock.hidden = false;
    const modes = [
      ...(canListen() ? [['talk', 'mic', 'Falar']] : []),
      ['build', 'extension', 'Montar'],
      ['type', 'keyboard', 'Digitar'],
    ];
    dock.innerHTML = `
      <div class="dock-top">
        <span class="dock-label">Sua vez. Diga${mixed ? ` em <b>${LANGS[l.lang].name.toLowerCase()}</b>` : ''}:</span>
        <div class="seg" role="group" aria-label="Como responder">
          ${modes.map(([id, ic, name]) => `<button type="button" data-mode="${id}" aria-pressed="${mode === id}" title="${name}">${icon(ic)}<span>${name}</span></button>`).join('')}
        </div>
      </div>
      <p class="dock-pt">${escapeHtml(l.pt)}</p>
      ${revealed ? `<p class="dock-native" lang="${tag}">${escapeHtml(l.native)}</p>${l.roman ? `<p class="roman">${escapeHtml(l.roman)}</p>` : ''}` : ''}
      <div class="dock-note" role="status">${note}</div>
      <div class="dock-body"></div>
      <div class="dock-links">
        ${revealed ? `<button type="button" class="link" data-act="hear">${icon('volume_up', 'ms-sm')} Ouvir a frase</button>` : `<button type="button" class="link" data-act="show">${icon('visibility', 'ms-sm')} Ver a frase</button>`}
        <button type="button" class="link" data-act="skip">${tries ? 'Valeu, seguir' : 'Pular'} ${icon('chevron_right', 'ms-sm')}</button>
      </div>`;
    const body = dock.querySelector('.dock-body');
    if (mode === 'talk') drawMic(body);
    else if (mode === 'type') drawType(body);
    else drawBuild(body);
    dock.querySelectorAll('[data-mode]').forEach((b) => b.addEventListener('click', () => {
      stopMic();
      stopSpeaking();
      mode = b.dataset.mode;
      drawDock();
      if (mode === 'talk') openMic();
    }));
    dock.querySelector('[data-act="show"]')?.addEventListener('click', () => { stopMic(); revealed = true; drawDock(); });
    dock.querySelector('[data-act="hear"]')?.addEventListener('click', () => { stopMic(); say(l.native, langOf(l), { rate: 0.7, part: 1 }); });
    dock.querySelector('[data-act="skip"]').addEventListener('click', () => accept(null));
    toEnd();
  }

  function drawMic(body) {
    body.innerHTML = `
      <button type="button" class="mic" aria-label="Falar">${icon('mic')}</button>
      <p class="mic-hint">Toque e fale</p>`;
    const btn = body.querySelector('.mic');
    btn.addEventListener('click', () => { if (mic) mic.stop(); else openMic(); });
    if (!dock.contains(document.activeElement)) btn.focus({ preventScroll: true });
  }

  async function openMic() {
    if (!alive || mic || busy) return;
    stopSpeaking();
    const hint = dock.querySelector('.mic-hint');
    const btn = dock.querySelector('.mic');
    if (!btn) return;
    btn.classList.add('on');
    btn.setAttribute('aria-label', 'Terminar de falar');
    hint.textContent = 'Estou ouvindo...';
    const mine = listen(langOf(line()), { onPartial: (t) => { if (mic === mine) hint.textContent = t; } });
    mic = mine;
    const r = await mine.result;
    if (!alive || mic !== mine) return;
    mic = null;
    if (r.alternatives) { check(best(line().native, r.alternatives, langOf(line()))); return; }
    if (r.error === 'aborted') return;
    if (r.error === 'no-speech') { drawDock('Não ouvi nada. Toque no microfone quando quiser.'); return; }
    mode = 'build';
    drawDock(r.error === 'not-allowed' || r.error === 'service-not-allowed'
      ? 'O microfone está bloqueado. Monte a frase ou digite.'
      : 'O reconhecimento de voz falhou agora. Monte a frase ou digite.');
  }

  function drawType(body) {
    body.innerHTML = `
      <form class="type-row">
        <input class="input" lang="${LANG_TAG[langOf(line())]}" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Escreva sua resposta" placeholder="Escreva sua resposta" />
        <button class="btn btn-primary" aria-label="Enviar">${icon('send')}</button>
      </form>`;
    const input = body.querySelector('input');
    input.focus({ preventScroll: true });
    body.querySelector('form').addEventListener('submit', (e) => {
      e.preventDefault();
      if (input.value.trim()) check(compare(line().native, input.value, langOf(line())));
    });
  }

  function drawBuild(body) {
    buildSentence(body, line().native, langOf(line()), (text) => check(compare(line().native, text, langOf(line()))));
  }

  function check(r) {
    if (busy) return;
    if (r.score >= PASS) { accept(r); return; }
    tries++;
    playSfx('no');
    revealed = true;
    const missed = r.words.filter((w) => !w.ok && !w.silent).map((w) => w.text.replace(/[.,!?。，！？]/g, ''));
    const heard = r.spoken ? `Entendi "${escapeHtml(r.spoken)}". ` : '';
    drawDock(missed.length && missed.length <= 3
      ? `${heard}Quase! Faltou <b lang="${LANG_TAG[langOf(line())]}">${escapeHtml(missed.join(', '))}</b>.`
      : `${heard}Tente mais uma vez, ou siga em frente.`);
  }

  async function accept(r) {
    if (busy) return;
    busy = true;
    stopMic();
    stopSpeaking();
    results.push({ i: turn, score: r ? r.score : 0, skipped: !r, tries });
    bubble(turn, { mine: true, words: r?.words });
    if (r) playSfx('ok');
    dock.hidden = true;
    turn++;
    await pause(r ? 160 : 60);
    if (alive) step();
  }

  function step() {
    if (!alive) return;
    if (turn >= lesson.lines.length) { finish(); return; }
    if (sideOf(lesson, turn) === me) startMine();
    else theirTurn();
  }

  function finish() {
    const said = results.filter((r) => !r.skipped);
    const score = results.length ? Math.round(said.reduce((s, r) => s + r.score, 0) / results.length) : 0;
    const weak = results.filter((r) => r.skipped || r.tries || r.score < 80).map((r) => lesson.lines[r.i]);
    if (said.length) recordChat(lang, lesson, me, score);
    if (weak.length) weak.forEach((l) => learnWords(langOf(l), [l]));
    else saveState();
    onDone({ score, weak, said: said.length, total: results.length });
  }

  step();
  return () => { alive = false; stopMic(); stopSpeaking(); };
}

/** Peças para montar uma frase tocando ou pelo teclado. Usada na conversa e nos treinos. */
export function buildSentence(body, sentence, lang, onReady) {
  const right = tiles(sentence, lang).map((t) => t.replace(/^[¿¡]+|[.,!?;:。，！？；：…]+$/gu, '')).filter(Boolean);
  const order = shuffle(right.map((text, id) => ({ text, id })));
  if (order.length > 1 && order.every((o, i) => o.id === i)) order.push(order.shift());
  const picked = [];
  const tag = LANG_TAG[lang];
  body.innerHTML = `
    <div class="slots" aria-label="Sua frase" aria-live="polite"></div>
    <div class="tiles"></div>
    <button type="button" class="btn btn-primary btn-wide" data-ok disabled>Pronto</button>`;
  const slots = body.querySelector('.slots');
  const pool = body.querySelector('.tiles');
  const ok = body.querySelector('[data-ok]');
  function draw() {
    slots.innerHTML = picked.map((o) => `<button type="button" class="tile" lang="${tag}" data-id="${o.id}" aria-label="Tirar ${escapeHtml(o.text)}">${escapeHtml(o.text)}</button>`).join('')
      || '<span class="slots-empty">Toque nas palavras, na ordem</span>';
    pool.innerHTML = order.map((o) => `<button type="button" class="tile" lang="${tag}" data-id="${o.id}" ${picked.includes(o) ? 'disabled' : ''}>${escapeHtml(o.text)}</button>`).join('');
    ok.disabled = picked.length !== order.length;
  }
  pool.addEventListener('click', (e) => {
    const b = e.target.closest('.tile');
    if (!b) return;
    picked.push(order.find((o) => o.id === +b.dataset.id));
    draw();
    (pool.querySelector('.tile:not([disabled])') || ok).focus({ preventScroll: true });
  });
  slots.addEventListener('click', (e) => {
    const b = e.target.closest('.tile');
    if (!b) return;
    picked.splice(picked.findIndex((o) => o.id === +b.dataset.id), 1);
    draw();
  });
  ok.addEventListener('click', () => onReady(picked.map((o) => o.text).join(lang === 'zh' ? '' : ' ')));
  draw();
}
