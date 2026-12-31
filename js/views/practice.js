// Praticar: tudo o que não é lição, em três grupos
import { LANGS } from '../state.js';
import { reviewDeck, dueCards } from '../content.js';
import { icon, escapeHtml, pageHead } from '../ui.js';

export async function renderPractice(root, { lang }) {
  const due = dueCards(lang, await reviewDeck(lang)).length;
  const alphabet = { en: 'Sons e formação de palavras', es: 'Sons, verbos e falsos amigos', fr: 'Sons, acentos e conjugação', zh: 'Pinyin, tons e ordem dos traços', ko: 'Hangul, sílabas e batchim' }[lang];
  const exam = { en: 'IELTS e TOEFL', es: 'DELE', fr: 'DELF', zh: 'HSK 1 a 3', ko: 'TOPIK I' }[lang];
  const groups = [
    ['Memória', [
      ['flashcards', 'style', 'Revisar palavras', due ? `${due} esperando por você` : 'Em dia'],
      ['quiz', 'bolt', 'Treino rápido', 'Dez perguntas sobre as suas lições'],
    ]],
    ['Ouvir e ler', [
      ['readings', 'article', 'Leituras', 'Textos curtos e falsos cognatos'],
      ['#/media', 'radio', 'Rádios e vídeos', 'Ouça gente de verdade falando'],
    ]],
    ['Consultar', [
      ['lab', 'science', 'Letras e sons', alphabet],
      ['dictionary', 'translate', 'Dicionário', `Palavras em ${LANGS[lang].name.toLowerCase()}`],
      ['exams', 'workspace_premium', 'Simulado', exam],
    ]],
  ];
  root.innerHTML = `
    <section class="stack">
      ${pageHead({ title: 'Praticar', sub: 'Para fixar o que você já viu' })}
      ${groups.map(([title, items]) => `
        <div><h2 class="mini">${title}</h2><div class="rows">
          ${items.map(([to, ic, name, sub]) => `
            <a class="row-link" href="${to.startsWith('#') ? to : `#/${lang}/${to}`}">
              <span class="row-icon">${icon(ic)}</span><span class="grow"><strong>${name}</strong><span>${escapeHtml(sub)}</span></span>${icon('chevron_right')}
            </a>`).join('')}
        </div></div>`).join('')}
    </section>`;
}
