// Revisão espaçada (SM-2): só o que vence hoje e poucas palavras novas
import { state, rateCardSM2 } from '../state.js';
import { reviewDeck, dueCards } from '../content.js';
import { say, playSfx, stopSpeaking } from '../speech.js';
import { icon, escapeHtml, LANG_TAG } from '../ui.js';

const RATES = [[0, 'Errei', 'bad'], [3, 'Difícil', ''], [4, 'Bom', ''], [5, 'Fácil', '']];

export async function renderFlashcards(root, { lang }) {
  const deck = await reviewDeck(lang);
  const queue = dueCards(lang, deck);
  const total = queue.length;
  let seen = 0;

  root.innerHTML = `
    <section class="player">
      <div class="player-top"><a class="icon-btn" href="#/${lang}/practice" aria-label="Sair da revisão">${icon('close')}</a><div class="player-bar"><i></i></div><span class="player-step"></span></div>
      <div class="player-body"></div>
    </section>`;
  const body = root.querySelector('.player-body');

  function nextLabel(card, q) {
    const prev = state.srs[`${lang}:${card.native}`];
    if (q < 3) return 'hoje';
    if (!prev || prev.reps === 0) return 'amanhã';
    const days = prev.reps === 1 ? 6 : Math.round(prev.interval * prev.ease);
    return `${days} dias`;
  }

  function show() {
    const card = queue[0];
    root.querySelector('.player-bar i').style.width = `${total ? Math.min(100, (seen / (seen + queue.length)) * 100) : 100}%`;
    root.querySelector('.player-step').textContent = queue.length ? `Faltam ${queue.length}` : '';
    if (!card) {
      body.innerHTML = `
        <div class="step-head center"><div class="avatar done">${icon('check')}</div>
        <h1>${total ? 'Revisão feita' : deck.length ? 'Nada para revisar agora' : 'Ainda não há palavras aqui'}</h1>
        <p>${deck.length ? 'As palavras voltam no dia certo, um pouco antes de você esquecer.' : 'As palavras das lições que você terminar aparecem aqui sozinhas.'}</p></div>
        <div class="player-foot"><a class="btn btn-primary btn-wide" href="#/${lang}/${deck.length ? 'quiz' : 'learn'}">${deck.length ? 'Fazer um treino rápido' : 'Ir para as lições'}</a><a class="link" href="#/${lang}">Voltar ao início</a></div>`;
      return;
    }
    body.innerHTML = `
      <div class="flash">
        <button type="button" class="icon-btn" data-play aria-label="Ouvir">${icon('volume_up')}</button>
        <div class="native" lang="${LANG_TAG[lang]}">${escapeHtml(card.native)}</div>
        <div data-back></div>
      </div>
      <div class="player-foot"><button type="button" class="btn btn-primary btn-wide" data-flip>Mostrar resposta</button></div>`;
    body.querySelector('[data-play]').addEventListener('click', () => say(card.native, lang));
    const flip = body.querySelector('[data-flip]');
    flip.focus({ preventScroll: true });
    say(card.native, lang);
    flip.addEventListener('click', () => {
      body.querySelector('[data-back]').innerHTML = `${card.roman ? `<div class="roman">${escapeHtml(card.roman)}</div>` : ''}<div class="flash-pt">${escapeHtml(card.pt)}</div>`;
      body.querySelector('.player-foot').innerHTML = `
        <p class="small center">Você lembrou?</p>
        <div class="rates">${RATES.map(([q, name, cls]) => `<button type="button" class="rate ${cls}" data-q="${q}"><strong>${name}</strong><small>${nextLabel(card, q)}</small></button>`).join('')}</div>`;
      body.querySelectorAll('[data-q]').forEach((b) => b.addEventListener('click', () => {
        const q = +b.dataset.q;
        queue.shift();
        rateCardSM2(`${lang}:${card.native}`, q);
        playSfx(q >= 3 ? 'ok' : 'no');
        if (q < 3) queue.push(card);
        else seen++;
        show();
      }));
      body.querySelector('[data-q="4"]').focus({ preventScroll: true });
    });
  }
  show();
  return stopSpeaking;
}
