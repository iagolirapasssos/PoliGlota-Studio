// Progresso: a semana, os níveis e as conquistas
import { state, LANGS, getLast7DaysXP, getUnlockedBadges, currentStreak, countLessons, countChats, isLessonDone } from '../state.js';
import { loadCourse, LEVELS, LEVEL_NAMES } from '../content.js';
import { icon, escapeHtml, pageHead } from '../ui.js';

export async function renderProgress(root, { lang }) {
  const course = await loadCourse(lang);
  const days = getLast7DaysXP();
  const max = Math.max(state.dailyGoal, ...days.map((d) => d.xp));
  const badges = getUnlockedBadges();
  const streak = currentStreak();
  const nums = [
    [streak, streak === 1 ? 'dia seguido' : 'dias seguidos'],
    [course.lessons.filter((l) => isLessonDone(lang, l)).length, `lições de ${LANGS[lang].name.toLowerCase()}`],
    [countChats(lang), 'conversas'],
  ];
  const others = Object.values(LANGS).filter((l) => l.code !== lang && countLessons(l.code));

  root.innerHTML = `
    <section class="stack">
      ${pageHead({ title: 'Seu progresso', extra: `<a class="icon-btn" href="#/settings" aria-label="Ajustes">${icon('settings')}</a>` })}
      <dl class="nums">${nums.map(([n, t]) => `<div><dt>${t}</dt><dd>${n}</dd></div>`).join('')}</dl>
      <div class="card">
        <h2 class="mini">Pontos na semana</h2>
        <div class="week" role="img" aria-label="${days.map((d) => `${d.label} ${d.xp}`).join(', ')}">
          <i class="week-goal" style="bottom:calc(${(state.dailyGoal / max) * 100}% * .8 + 1.6rem)"></i>
          ${days.map((d) => `<div class="day"><span>${d.xp || ''}</span><i class="${d.xp >= state.dailyGoal ? 'hit' : ''}" style="height:${(d.xp / max) * 80}%"></i><b>${escapeHtml(d.label)}</b></div>`).join('')}
        </div>
      </div>
      <div class="card">
        <h2 class="mini">Níveis</h2>
        ${LEVELS.map((lv) => {
          const all = course.lessons.filter((l) => l.level === lv);
          const n = all.filter((l) => isLessonDone(lang, l)).length;
          return `<div class="level-bar"><strong>${lv}</strong><span>${LEVEL_NAMES[lv]}</span><div class="track"><i style="width:${(n / all.length) * 100}%"></i></div><small>${n}/${all.length}</small></div>`;
        }).join('')}
        ${others.length ? `<p class="small">Também em andamento: ${others.map((l) => `<a href="#/${l.code}/progress">${l.name}</a>, ${countLessons(l.code)} lições`).join('; ')}.</p>` : ''}
      </div>
      <div>
        <h2 class="mini">Conquistas</h2>
        <ul class="badges">${badges.map((b) => `<li class="${b.ok ? 'on' : ''}">${icon(b.icon)}<strong>${escapeHtml(b.title)}</strong><small>${b.ok ? 'Conseguida' : escapeHtml(b.desc)}</small></li>`).join('')}</ul>
      </div>
    </section>`;
}
