// Lições: um nível por vez, uma unidade aberta por vez
import { LANGS, isLessonDone } from '../state.js';
import { loadCourse, nextLesson, LEVELS, LEVEL_NAMES } from '../content.js';
import { icon, escapeHtml, pageHead } from '../ui.js';
import { lessonKey, unitKey, scoreHtml, paintScores, loadRatings, rateHtml, wireRate } from '../ratings.js';

const remember = {}; // nível aberto em cada idioma, enquanto o app está aberto

export function lessonRow(lang, l, href, { note = '' } = {}) {
  const done = isLessonDone(lang, l);
  return `<li><a class="lesson-row ${done ? 'done' : ''}" href="${href}">
    <span class="tick">${icon(done ? 'check' : 'play_arrow', 'ms-sm')}</span>
    <span class="grow">${escapeHtml(l.title)}${note ? `<small>${escapeHtml(note)}</small>` : ''}</span>
    ${l.mine ? '' : scoreHtml(lessonKey(lang, l.id))}
    ${done ? '<span class="sr-only">concluída</span>' : ''}
  </a></li>`;
}

export const plain = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

export async function renderLearn(root, { lang }) {
  const course = await loadCourse(lang);
  const next = nextLesson(course, lang);
  let level = remember[lang] || next.level;
  const total = course.lessons.length;

  root.innerHTML = `
    <section class="stack">
      ${pageHead({ title: 'Lições', sub: `${total} lições de ${LANGS[lang].name.toLowerCase()}, em cinco níveis`, extra: `<button type="button" class="icon-btn" data-search aria-label="Buscar lição" aria-expanded="false">${icon('search')}</button>` })}
      <input class="input" type="search" data-q placeholder="Buscar por assunto ou palavra" aria-label="Buscar por assunto ou palavra" hidden />
      <div class="levels" role="tablist" aria-label="Nível">
        ${LEVELS.map((lv) => `<button type="button" role="tab" data-level="${lv}">${lv}</button>`).join('')}
        <button type="button" role="tab" data-level="mine">Minhas</button>
      </div>
      <div data-list role="tabpanel"></div>
    </section>`;
  const list = root.querySelector('[data-list]');
  const q = root.querySelector('[data-q]');
  const tabs = [...root.querySelectorAll('[data-level]')];

  function drawLevel() {
    remember[lang] = level;
    tabs.forEach((t) => {
      const on = t.dataset.level === level;
      t.setAttribute('aria-selected', on);
      t.tabIndex = on ? 0 : -1;
    });
    if (level === 'mine') { drawMine(); return; }
    const units = course.units.filter((u) => u.level === level);
    const open = units.find((u) => u.id === next.unit) || units.find((u) => u.lessons.some((l) => !isLessonDone(lang, l))) || units[0];
    const all = units.flatMap((u) => u.lessons);
    const done = all.filter((l) => isLessonDone(lang, l)).length;
    list.innerHTML = `
      <p class="level-line"><strong>${LEVEL_NAMES[level]}</strong><span>${done} de ${all.length} lições</span></p>
      <div class="units">${units.map((u) => {
        const n = u.lessons.filter((l) => isLessonDone(lang, l)).length;
        return `<details class="unit" name="unit" ${u === open ? 'open' : ''}>
          <summary>
            <span class="row-icon">${icon(u.icon)}</span>
            <span class="grow"><strong>${escapeHtml(u.title)}</strong><span>${escapeHtml(u.desc)}</span>${scoreHtml(unitKey(lang, u.id))}</span>
            <span class="count" aria-label="${n} de ${u.lessons.length} concluídas">${n}/${u.lessons.length}</span>
            ${icon('expand_more')}
          </summary>
          <ol class="lesson-list">${u.lessons.map((l) => lessonRow(lang, l, `#/${lang}/lesson/${l.id}`)).join('')}</ol>
          ${n ? rateHtml(unitKey(lang, u.id), 'este módulo') : ''}
        </details>`;
      }).join('')}</div>`;
    wireRate(list, () => paintScores(list));
  }

  function drawMine() {
    list.innerHTML = `
      ${course.mine.length ? `<ol class="lesson-list card">${course.mine.map((l) => `
        <li class="mine-row"><a class="lesson-row ${isLessonDone(lang, l) ? 'done' : ''}" href="#/${lang}/lesson/${l.id}">
          <span class="tick">${icon(isLessonDone(lang, l) ? 'check' : 'play_arrow', 'ms-sm')}</span>
          <span class="grow">${escapeHtml(l.title)}<small>${l.level}, ${l.lines.length} falas</small></span></a>
          <a class="icon-btn" href="#/${lang}/mine/${l.id}" aria-label="Editar ${escapeHtml(l.title)}">${icon('edit')}</a></li>`).join('')}</ol>` : `
        <div class="empty">${icon('edit_note', 'ms-xl')}<h2>Inclua suas próprias lições</h2>
        <p>Escreva uma conversa, cole um texto ou abra um arquivo. Ela ganha áudio, treinos e conversa por voz, como as outras.</p></div>`}
      <div class="actions">
        <a class="btn btn-primary" href="#/${lang}/mine/new">${icon('add')} Criar lição</a>
        <a class="btn btn-soft" href="#/${lang}/mine/add">${icon('upload')} Incluir de arquivo ou link</a>
      </div>`;
  }

  function drawSearch() {
    const words = plain(q.value).split(/\s+/).filter(Boolean);
    if (!words.length) { drawLevel(); return; }
    const hits = [...course.lessons, ...course.mine].map((l) => {
      const title = plain(l.title);
      const inTitle = words.every((w) => title.includes(w));
      if (inTitle) return { l, rank: 0, note: l.level };
      const line = [...l.vocab, ...l.lines].find((x) => words.every((w) => plain(`${x.native} ${x.pt}`).includes(w)));
      return line ? { l, rank: 1, note: `${l.level}: ${line.native}` } : null;
    }).filter(Boolean).sort((a, b) => a.rank - b.rank).slice(0, 30);
    list.innerHTML = hits.length
      ? `<ol class="lesson-list card">${hits.map((h) => lessonRow(lang, h.l, `#/${lang}/lesson/${h.l.id}`, { note: h.note })).join('')}</ol>`
      : `<div class="empty"><h2>Nada com "${escapeHtml(q.value)}"</h2><p>Tente outra palavra, em português ou no idioma que você estuda.</p></div>`;
  }

  tabs.forEach((t, i) => {
    t.addEventListener('click', () => { level = t.dataset.level; q.value = ''; drawLevel(); });
    t.addEventListener('keydown', (e) => {
      const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (!d) return;
      const to = tabs[(i + d + tabs.length) % tabs.length];
      to.click();
      to.focus();
    });
  });
  root.querySelector('[data-search]').addEventListener('click', (e) => {
    q.hidden = !q.hidden;
    e.currentTarget.setAttribute('aria-expanded', !q.hidden);
    if (q.hidden) { q.value = ''; drawLevel(); } else q.focus();
  });
  q.addEventListener('input', drawSearch);
  if (window.location.hash.endsWith('/mine')) level = 'mine';
  drawLevel();
  loadRatings(lang, course.rateKeys).then((news) => { if (news) paintScores(list); });
}
