// Incluir lições próprias: escrever, colar, abrir arquivo, compartilhar por link
import { LANGS, saveState } from '../state.js';
import { customLessons, saveCustom, deleteCustom, cleanLesson, parsePasted, toPasted, shareCode, readShareCode, LEVELS } from '../content.js';
import { icon, escapeHtml, pageHead, phrase, openModal, showToast } from '../ui.js';
import { go } from '../router.js';
import { publicBase, saveFile } from '../native.js';

const EXAMPLE = {
  en: 'Hi! Are you ready for the science fair? = Oi! Está pronto para a feira de ciências?\nAlmost. My robot needs a new battery. = Quase. Meu robô precisa de uma bateria nova.\n* battery = bateria',
  es: '¡Hola! ¿Listo para la feria? = Oi! Pronto para a feira?\nCasi. Mi robot necesita una batería. = Quase. Meu robô precisa de uma bateria.\n* batería = bateria',
  fr: 'Salut ! Tu es prêt pour la foire ? = Oi! Está pronto para a feira?\nPresque. Mon robot a besoin d\'une batterie. = Quase. Meu robô precisa de uma bateria.\n* batterie = bateria',
  zh: '你准备好了吗？ = Nǐ zhǔnbèi hǎo le ma? = Você está pronto?\n快好了。 = Kuài hǎo le. = Quase.\n* 准备 = zhǔnbèi = preparar',
  ko: '준비됐어요? = Junbidwaesseoyo? = Está pronto?\n거의요. = Geouiyo. = Quase.\n* 준비 = junbi = preparação',
};

const download = (name, data) => saveFile(name, JSON.stringify(data, null, 2)).catch(() => showToast('Não consegui criar o arquivo.', 'err'));

export function renderEditor(root, { lang, id }) {
  const old = id ? customLessons(lang).find((l) => l.id === id) : null;
  if (id && !old) throw new Error('Não encontrei esta lição entre as suas.');
  const l = old || { title: '', level: 'A1', other: '', first: 'other', tip: '', lines: [], vocab: [] };
  const roman = lang === 'zh' || lang === 'ko';

  root.innerHTML = `
    <section class="stack narrow">
      ${pageHead({ title: old ? 'Editar lição' : 'Criar lição', sub: `${LANGS[lang].name}. Fica salva só neste aparelho, até você compartilhar.`, back: `#/${lang}/mine` })}
      <form class="stack" novalidate>
        <label class="field"><span>Título</span><input class="input" name="title" maxlength="80" value="${escapeHtml(l.title)}" placeholder="Ex.: Feira de ciências" /></label>
        <div class="two">
          <label class="field"><span>Nível</span><select class="input" name="level">${LEVELS.map((v) => `<option ${v === l.level ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
          <label class="field"><span>Com quem é a conversa</span><input class="input" name="other" maxlength="40" value="${escapeHtml(l.other)}" placeholder="Ex.: Colega" /></label>
        </div>
        <fieldset class="field"><legend>Quem fala primeiro</legend>
          <label class="radio"><input type="radio" name="first" value="other" ${l.first !== 'me' ? 'checked' : ''}> A outra pessoa</label>
          <label class="radio"><input type="radio" name="first" value="me" ${l.first === 'me' ? 'checked' : ''}> Quem está estudando</label>
        </fieldset>
        <label class="field"><span>Conversa</span>
          <small>Uma fala por linha, com a tradução depois do sinal de igual. ${roman ? 'A pronúncia pode ir no meio. ' : ''}Comece com * para guardar uma palavra-chave.</small>
          <textarea class="input" name="text" rows="9" spellcheck="false" placeholder="${escapeHtml(EXAMPLE[lang])}">${escapeHtml(l.lines.length ? toPasted(l) : '')}</textarea></label>
        ${old ? '' : '<button type="button" class="link start" data-example>Preencher com um exemplo</button>'}
        <label class="field"><span>Dica (opcional)</span><textarea class="input" name="tip" rows="2" maxlength="500">${escapeHtml(l.tip)}</textarea></label>
        <p class="form-error" role="alert" hidden></p>
        <div class="actions">
          <button class="btn btn-primary">${old ? 'Salvar' : 'Salvar e abrir'}</button>
          ${old ? `<button type="button" class="btn btn-soft" data-share>${icon('share')} Compartilhar</button><button type="button" class="btn btn-ghost-err" data-del>${icon('delete')} Apagar</button>` : ''}
        </div>
      </form>
    </section>`;
  const form = root.querySelector('form');
  const error = root.querySelector('.form-error');

  function read() {
    const f = new FormData(form);
    const { lines, vocab, bad } = parsePasted(f.get('text'));
    if (!String(f.get('title')).trim()) throw new Error('Dê um título para a lição.');
    if (bad.length) throw new Error(`Falta a tradução na linha ${bad.join(', ')}. Use: frase = tradução.`);
    return cleanLesson({ title: f.get('title'), level: f.get('level'), other: f.get('other'), first: f.get('first'), tip: f.get('tip'), lines, vocab });
  }
  function guard(fn) {
    try { error.hidden = true; fn(read()); } catch (e) { error.textContent = e.message; error.hidden = false; }
  }
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    guard((lesson) => {
      const saved = saveCustom(lang, lesson, id);
      showToast('Lição salva.', 'ok');
      go(old ? `#/${lang}/mine` : `#/${lang}/lesson/${saved}`);
    });
  });
  root.querySelector('[data-example]')?.addEventListener('click', () => { form.elements.text.value = EXAMPLE[lang]; if (!form.elements.title.value) form.elements.title.value = 'Feira de ciências'; });
  root.querySelector('[data-share]')?.addEventListener('click', () => guard((lesson) => share(lang, lesson)));
  root.querySelector('[data-del]')?.addEventListener('click', () => openModal({
    title: `Apagar "${old.title}"?`, desc: 'A lição sai deste aparelho e não dá para desfazer.', confirmText: 'Apagar', danger: true,
    onConfirm: () => { deleteCustom(lang, id); saveState(); go(`#/${lang}/mine`); },
  }));
}

function share(lang, lesson) {
  const link = `${publicBase()}#/${lang}/mine/add/${shareCode(lesson)}`;
  const long = link.length > 6000;
  const box = openModal({
    title: 'Compartilhar lição',
    desc: long ? 'Esta lição é grande demais para um link. Envie o arquivo.' : 'Quem abrir o link vê a lição e escolhe se quer incluir.',
    confirmText: 'Fechar', cancelText: '',
    extraHtml: `<div class="actions">
      ${long ? '' : `<button type="button" class="btn btn-primary" data-link>${icon('link')} Copiar link</button>`}
      <button type="button" class="btn btn-soft" data-file>${icon('download')} Baixar arquivo</button></div>`,
  });
  box.querySelector('[data-link]')?.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(link); showToast('Link copiado.', 'ok'); } catch { box.insertAdjacentHTML('beforeend', `<input class="input" readonly value="${escapeHtml(link)}" aria-label="Link da lição">`); box.querySelector('input').select(); }
  });
  box.querySelector('[data-file]').addEventListener('click', () => download(`poliglota-${lang}-licao.json`, { app: 'poliglota', lang, lessons: [lesson] }));
}

export function renderImport(root, { lang, code }) {
  let found = [];
  let target = lang;
  root.innerHTML = `
    <section class="stack narrow">
      ${pageHead({ title: 'Incluir lições', sub: 'De um arquivo do PoliGlota ou de um link que você recebeu', back: `#/${lang}/mine` })}
      <label class="drop" ${code ? 'hidden' : ''}>${icon('upload', 'ms-xl')}<strong>Escolher arquivo</strong><span>Arquivo .json salvo pelo PoliGlota</span><input type="file" accept="application/json,.json"></label>
      <form class="type-row" ${code ? 'hidden' : ''}><input class="input" name="link" type="url" inputmode="url" placeholder="Ou cole o link da lição" aria-label="Link da lição" /><button class="btn btn-soft">Abrir</button></form>
      <p class="form-error" role="alert" hidden></p>
      <div data-preview></div>
      ${customLessons(lang).length && !code ? `<button type="button" class="link start" data-export>${icon('download', 'ms-sm')} Baixar todas as minhas lições de ${LANGS[lang].name.toLowerCase()}</button>` : ''}
    </section>`;
  const error = root.querySelector('.form-error');
  const box = root.querySelector('[data-preview]');
  const fail = (m) => { error.textContent = m; error.hidden = false; };

  function preview() {
    error.hidden = true;
    box.innerHTML = `
      ${found.map((l) => `<article class="card preview"><h2>${escapeHtml(l.title)}</h2><p class="small">${l.level}, ${l.lines.length} falas</p>${l.lines.slice(0, 2).map((x) => phrase(x, target)).join('')}</article>`).join('')}
      <div class="actions"><button type="button" class="btn btn-primary" data-ok>${icon('add')} Incluir ${found.length === 1 ? 'esta lição' : `${found.length} lições`}</button></div>`;
    box.querySelector('[data-ok]').addEventListener('click', () => {
      const ids = found.map((l) => saveCustom(target, l));
      showToast(ids.length === 1 ? 'Lição incluída.' : `${ids.length} lições incluídas.`, 'ok');
      go(ids.length === 1 ? `#/${target}/lesson/${ids[0]}` : `#/${target}/mine`);
    });
  }
  root.querySelector('form').addEventListener('submit', (e) => {
    e.preventDefault();
    const [, l, c] = e.target.elements.link.value.match(/#\/(en|es|fr|zh|ko)\/mine\/add\/([\w-]+)/) || [];
    if (c) go(`#/${l}/mine/add/${c}`);
    else fail('Este link não é de uma lição do PoliGlota.');
  });
  if (code) {
    try { found = [readShareCode(code)]; preview(); } catch { fail('Este link está incompleto. Peça para enviarem de novo.'); }
  }
  root.querySelector('input[type=file]').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    box.innerHTML = '';
    if (file.size > 2e6) { fail('O arquivo passa de 2 MB.'); return; }
    try {
      const data = JSON.parse(await file.text());
      const list = Array.isArray(data) ? data : data.lessons || [data];
      target = Object.hasOwn(LANGS, data.lang) ? data.lang : lang;
      found = list.slice(0, 200).map(cleanLesson);
      if (!found.length) throw new Error('O arquivo não tem lições.');
      preview();
    } catch (err) { fail(err instanceof SyntaxError ? 'Este arquivo não é uma lição do PoliGlota.' : err.message); }
  });
  root.querySelector('[data-export]')?.addEventListener('click', () => download(`poliglota-${lang}-licoes.json`, { app: 'poliglota', lang, lessons: customLessons(lang).map(cleanLesson) }));
}
