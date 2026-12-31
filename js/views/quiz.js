// Treino rápido: dez exercícios misturados das lições já feitas
import { isLessonDone, addXP } from '../state.js';
import { loadCourse, nextLesson } from '../content.js';
import { stopSpeaking } from '../speech.js';
import { makeExercises, runExercises } from '../exercise.js';
import { icon, shuffle } from '../ui.js';

const KINDS = [
  ['mix', 'Misturado', 'casino', null],
  ['ear', 'Só ouvir', 'hearing', ['hear']],
  ['build', 'Montar frases', 'extension', ['build']],
  ['write', 'Ditado', 'keyboard', ['write']],
];

export async function renderQuiz(root, { lang }) {
  const course = await loadCourse(lang);
  const done = course.lessons.filter((l) => isLessonDone(lang, l));
  const next = nextLesson(course, lang);
  const unit = course.lessons.filter((l) => l.unit === next.unit);
  const pool = done.length >= 4 ? done : [...done, ...unit];
  const words = pool.flatMap((l) => l.vocab);

  function menu() {
    root.innerHTML = `
      <section class="player">
        <div class="player-top"><a class="icon-btn" href="#/${lang}/practice" aria-label="Voltar">${icon('arrow_back')}</a></div>
        <div class="player-body">
          <div class="step-head"><h1>Treino rápido</h1><p>Dez perguntas. As que você errar voltam no final.</p></div>
          <div class="rows">${KINDS.map(([id, name, ic]) => `<button type="button" class="row-link" data-k="${id}"><span class="row-icon">${icon(ic)}</span><span class="grow"><strong>${name}</strong></span>${icon('chevron_right')}</button>`).join('')}</div>
        </div>
      </section>`;
    root.querySelectorAll('[data-k]').forEach((b) => b.addEventListener('click', () => run(KINDS.find((k) => k[0] === b.dataset.k))));
  }

  function run(kind) {
    const list = [];
    for (const l of shuffle([...pool, ...pool, ...pool])) {
      if (list.length >= 10) break;
      const made = shuffle(makeExercises(l, lang, { kinds: kind[3], pool: words }));
      const pick = made.find((x) => !list.some((y) => y.kind === x.kind && y.item.native === x.item.native));
      if (pick) list.push(pick);
    }
    root.innerHTML = `
      <section class="player">
        <div class="player-top"><a class="icon-btn" href="#/${lang}/practice" aria-label="Sair do treino">${icon('close')}</a><div class="player-bar"><i></i></div></div>
        <div class="player-body step-drill"></div>
      </section>`;
    const body = root.querySelector('.player-body');
    runExercises(body, list, lang, {
      onStep: (p) => { root.querySelector('.player-bar i').style.width = `${p * 100}%`; },
      onDone: ({ right, total }) => {
        addXP(right * 3 + 5);
        body.className = 'player-body';
        body.innerHTML = `
          <div class="step-head center"><div class="avatar done">${icon('check')}</div><h1>${right} de ${total} de primeira</h1><p>${right === total ? 'Nenhum tropeço.' : 'As erradas você já refez.'}</p></div>
          <div class="player-foot"><button type="button" class="btn btn-primary btn-wide" data-again>Treinar mais</button><a class="link" href="#/${lang}">Voltar ao início</a></div>`;
        body.querySelector('[data-again]').addEventListener('click', () => run(kind));
      },
    });
  }
  menu();
  return stopSpeaking;
}
