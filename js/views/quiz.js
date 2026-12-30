// PoliGlota Studio v4.0 — Quiz Arena (5 Modes: Multiple Choice, Listening, Sentence, Cloze, Dictation)
import { LANGS, addXP } from '../state.js';
import { speakText, speakSlow, playSfx } from '../audio.js';
import { icon, escapeHtml, shuffle, renderBreadcrumb } from '../ui.js';

export function renderQuiz(container, lang, deck = []) {
  const lg = LANGS[lang];
  const modes = [
    { id: 'mc', label: 'Múltipla Escolha' },
    { id: 'listen', label: 'Escuta' },
    { id: 'cloze', label: 'Cloze (Lacuna)' },
    { id: 'dictation', label: 'Ditado' },
  ];
  let mode = 'mc';
  let score = 0;
  let total = 0;
  let current = null;
  let feedback = null;

  function nextQuestion() {
    if (!deck.length) return;
    const item = deck[Math.floor(Math.random() * deck.length)];
    const distractors = shuffle(deck.filter((x) => x.native !== item.native)).slice(0, 3);
    const options = shuffle([item, ...distractors]);
    let clozePrompt = '';
    const words = item.native.split(/\s+/);
    let clozeAnswer = item.native;
    if (words.length >= 2) {
      const targetIdx = Math.floor(words.length / 2);
      clozeAnswer = words[targetIdx].replace(/[.,!?]/g, '');
      clozePrompt = words.map((w, i) => (i === targetIdx ? '______' : w)).join(' ');
    } else {
      clozePrompt = '______';
      clozeAnswer = item.native;
    }
    current = { item, options, clozePrompt, clozeAnswer };
    feedback = null;
    render();
    if (mode === 'listen') speakText(item.native, lang);
    if (mode === 'dictation') speakSlow(item.native, lang);
  }

  function render() {
    if (!current) { nextQuestion(); return; }
    const { item, options, clozePrompt, clozeAnswer } = current;

    let body = '';
    if (mode === 'mc') {
      body = `
        <div class="word-display-lg font-native text-center" style="font-weight:800">${escapeHtml(item.native)}</div>
        ${item.roman ? `<div class="small text-soft text-center">${escapeHtml(item.roman)}</div>` : ''}
        <div class="grid grid-2 mt-3" style="gap:10px">
          ${options.map((o) => `<button type="button" class="btn btn-outline opt-btn" data-val="${escapeHtml(o.pt)}" style="padding:14px">${escapeHtml(o.pt)}</button>`).join('')}
        </div>`;
    } else if (mode === 'listen') {
      body = `
        <div class="row" style="justify-content:center">
          <button type="button" class="btn btn-primary speak-btn" data-speak="${escapeHtml(item.native)}">${icon('volume_up', 'ms-sm')} Ouvir normal</button>
          <button type="button" class="btn btn-warn slow-btn" data-slow="${escapeHtml(item.native)}">${icon('slow_motion_video', 'ms-sm')} Ouvir devagar</button>
        </div>
        <div class="grid grid-2 mt-3" style="gap:10px">
          ${options.map((o) => `<button type="button" class="btn btn-outline opt-btn" data-val="${escapeHtml(o.pt)}" style="padding:14px">${escapeHtml(o.pt)}</button>`).join('')}
        </div>`;
    } else if (mode === 'cloze') {
      body = `
        <div class="small text-soft text-center">Complete a lacuna: <strong>${escapeHtml(item.pt)}</strong></div>
        <div class="word-display-lg font-native text-center mt-2" style="font-weight:800">${escapeHtml(clozePrompt)}</div>
        <form id="cloze-form" class="row mt-3" style="justify-content:center">
          <input id="cloze-input" class="input" style="max-width:260px" placeholder="Digite a palavra que falta..." autocomplete="off" />
          <button type="submit" class="btn btn-primary">Verificar</button>
        </form>`;
    } else {
      body = `
        <div class="small text-soft text-center">Ouça em velocidade lenta e digite exatamente o que escutou:</div>
        <div class="row mt-2" style="justify-content:center">
          <button type="button" class="btn btn-warn slow-btn" data-slow="${escapeHtml(item.native)}">${icon('slow_motion_video', 'ms-sm')} Ouvir devagar</button>
          <button type="button" class="btn btn-primary speak-btn" data-speak="${escapeHtml(item.native)}">${icon('volume_up', 'ms-sm')} Normal</button>
        </div>
        <form id="dict-form" class="row mt-3" style="justify-content:center">
          <input id="dict-input" class="input" style="max-width:320px" placeholder="Digite o que ouviu..." autocomplete="off" />
          <button type="submit" class="btn btn-primary">Verificar</button>
        </form>`;
    }

    container.innerHTML = `
    <section class="stack">
      ${renderBreadcrumb([
        { label: 'Início', href: '#/' },
        { label: lg.name, href: `#/${lang}` },
        { label: 'Quiz Arena', href: `#/${lang}/quiz` },
      ])}

      <div class="card row-between">
        <div>
          <h1 style="margin:0">${icon('quiz', 'ms-sm')} Quiz Arena — ${escapeHtml(lg.name)}</h1>
          <p class="small text-muted" style="margin:4px 0 0">Pontuação da sessão: <strong>${score}/${total}</strong></p>
        </div>
        <div class="row">
          ${modes.map((m) => `<button type="button" class="chip qm-btn ${m.id === mode ? 'active' : ''}" data-m="${m.id}">${m.label}</button>`).join('')}
        </div>
      </div>

      <div class="card stack-sm">
        ${body}
        ${feedback ? `
        <div class="card-soft mt-3" style="border-color:${feedback.ok ? 'var(--ok)' : 'var(--err)'}">
          <strong style="color:${feedback.ok ? 'var(--ok)' : 'var(--err)'}">${feedback.ok ? 'Correto! +12 XP' : 'Quase!'}</strong>
          <div class="small mt-1">${escapeHtml(feedback.msg)}</div>
          <button type="button" id="next-q" class="btn btn-primary btn-sm mt-2">Próxima pergunta ${icon('chevron_right', 'ms-sm')}</button>
        </div>` : ''}
      </div>
    </section>`;

    container.querySelectorAll('.qm-btn').forEach((b) => b.addEventListener('click', () => { mode = b.dataset.m; nextQuestion(); }));
    container.querySelectorAll('.opt-btn').forEach((b) => b.addEventListener('click', () => {
      if (feedback) return;
      total++;
      const ok = b.dataset.val === item.pt;
      if (ok) { score++; addXP(12); }
      playSfx(ok ? 'ok' : 'err');
      feedback = { ok, msg: `${item.native} = ${item.pt}` };
      render();
    }));
    container.querySelector('#cloze-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      if (feedback) return;
      const val = container.querySelector('#cloze-input').value.trim().toLowerCase();
      total++;
      const ok = val === clozeAnswer.toLowerCase();
      if (ok) { score++; addXP(12); }
      playSfx(ok ? 'ok' : 'err');
      feedback = { ok, msg: `Resposta: ${clozeAnswer} — (${item.native})` };
      render();
    });
    container.querySelector('#dict-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      if (feedback) return;
      const clean = (s) => s.toLowerCase().replace(/[.,!?。，！？]/g, '').trim();
      const val = clean(container.querySelector('#dict-input').value);
      total++;
      const ok = val === clean(item.native);
      if (ok) { score++; addXP(12); }
      playSfx(ok ? 'ok' : 'err');
      feedback = { ok, msg: `Original: ${item.native} — ${item.pt}` };
      render();
    });
    container.querySelector('#next-q')?.addEventListener('click', nextQuestion);
  }

  render();
}
