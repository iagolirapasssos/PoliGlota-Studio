// Ajustes
import { state, saveState, applyThemeAndScale, exportBackup, importBackup, resetProgress, dayKey } from '../state.js';
import { getVoiceStatus, speakText } from '../speech.js';
import { a11yHtml, wireA11y } from '../a11y.js';
import { icon, pageHead, showToast, openModal } from '../ui.js';
import { sendPending } from '../ratings.js';
import { saveFile } from '../native.js';

const TEST = { en: 'Hello! Nice to meet you.', es: '¡Hola! Mucho gusto.', fr: 'Bonjour ! Enchanté.', zh: '你好！很高兴认识你。', ko: '안녕하세요! 만나서 반가워요.' };

export function renderSettings(root) {
  const voices = getVoiceStatus();
  const missing = [['en', 'inglês'], ['es', 'espanhol'], ['fr', 'francês'], ['zh', 'chinês'], ['ko', 'coreano']].filter(([k]) => !voices[k]).map(([, n]) => n);
  const opts = (list, cur) => list.map(([v, t]) => `<option value="${v}" ${String(cur) === String(v) ? 'selected' : ''}>${t}</option>`).join('');
  const row = (name, sub, control) => `<label class="switch-row"><span><strong>${name}</strong>${sub ? `<small>${sub}</small>` : ''}</span>${control}</label>`;

  root.innerHTML = `
    <section class="stack narrow">
      ${pageHead({ title: 'Ajustes', back: state.lang ? `#/${state.lang}/progress` : '#/' })}
      <h2 class="mini">Estudo</h2>
      <div class="settings-list">
        ${row('Meta por dia', 'Uma lição vale 30 pontos', `<select class="input" data-set="dailyGoal">${opts([[20, '20 pontos'], [40, '40 pontos'], [80, '80 pontos'], [120, '120 pontos']], state.dailyGoal)}</select>`)}
        ${row('Mãos livres', 'O microfone abre sozinho na conversa', `<input type="checkbox" class="switch" data-set="handsFree" ${state.handsFree ? 'checked' : ''}>`)}
        ${row('Pinyin e romanização', 'Pronúncia do chinês e do coreano em letras latinas', `<input type="checkbox" class="switch" data-set="showRoman" ${state.showRoman ? 'checked' : ''}>`)}
        ${row('Notas das lições', 'Mostra a média e deixa você avaliar. As notas são públicas e anônimas', `<input type="checkbox" class="switch" data-ratings ${state.ratingsOff ? '' : 'checked'}>`)}
        ${row('Tema', '', `<select class="input" data-set="theme">${opts([['auto', 'Automático'], ['light', 'Claro'], ['dark', 'Escuro']], state.theme)}</select>`)}
      </div>
      <h2 class="mini">Voz</h2>
      <div class="settings-list">
        ${row('Velocidade', '', `<select class="input" data-set="speechRate">${opts([[0.7, 'Devagar'], [0.85, 'Calma'], [0.95, 'Normal'], [1.1, 'Rápida']], state.speechRate)}</select>`)}
        ${row('Inglês', '', `<select class="input" data-set="accentEn">${opts([['en-US', 'Estados Unidos'], ['en-GB', 'Reino Unido']], state.accentEn)}</select>`)}
        ${row('Espanhol', '', `<select class="input" data-set="accentEs">${opts([['es-MX', 'América Latina'], ['es-ES', 'Espanha']], state.accentEs)}</select>`)}
        ${row('Francês', '', `<select class="input" data-set="accentFr">${opts([['fr-FR', 'França'], ['fr-CA', 'Canadá']], state.accentFr)}</select>`)}
        <div class="switch-row"><span><strong>Testar a voz</strong><small>${missing.length ? `Este aparelho não tem voz em ${missing.join(', ')}. Instale o idioma nas configurações do sistema.` : 'Todas as vozes estão instaladas'}</small></span>
          <span class="chips">${Object.keys(TEST).map((k) => `<button type="button" class="chip" data-test="${k}">${k.toUpperCase()}</button>`).join('')}</span></div>
      </div>
      <h2 class="mini">Acessibilidade</h2>
      ${a11yHtml()}
      <h2 class="mini">Seus dados</h2>
      <p class="small">Seu progresso fica só neste aparelho. Só as notas das lições saem daqui, sem nome. Baixe uma cópia para levar a outro.</p>
      <div class="actions">
        <button type="button" class="btn btn-soft" data-export>${icon('download')} Baixar cópia</button>
        <label class="btn btn-soft">${icon('upload')} Abrir cópia<input type="file" accept="application/json,.json" class="sr-only" data-import></label>
        <button type="button" class="btn btn-ghost-err" data-reset>${icon('delete')} Zerar progresso</button>
      </div>
      <p class="small"><a href="#/apps">Aplicativos para computador e celular</a></p>
      <p class="credits small">PoliGlota Studio 5.3. Notas pela rede Nostr, com a base do Sigilo. Dicionário: Free Dictionary API, Wiktionary, Datamuse e MyMemory. Rádios: Radio Browser. Traços: Hanzi Writer.</p>
    </section>`;

  wireA11y(root);
  root.querySelector('[data-ratings]').addEventListener('change', (e) => { state.ratingsOff = !e.target.checked; saveState(); if (!state.ratingsOff) sendPending(); });
  root.querySelectorAll('[data-set]').forEach((el) => el.addEventListener('change', () => {
    const k = el.dataset.set;
    state[k] = el.type === 'checkbox' ? el.checked : typeof state[k] === 'number' ? Number(el.value) : el.value;
    saveState();
    applyThemeAndScale();
  }));
  root.querySelectorAll('[data-test]').forEach((b) => b.addEventListener('click', () => {
    if (!speakText(TEST[b.dataset.test], b.dataset.test)) showToast('Este navegador não fala textos em voz alta.', 'warn');
  }));
  root.querySelector('[data-export]').addEventListener('click', () => {
    saveFile(`poliglota-${dayKey()}.json`, exportBackup()).catch(() => showToast('Não consegui criar o arquivo.', 'err'));
  });
  root.querySelector('[data-import]').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const text = await file.text();
    openModal({
      title: 'Trocar pelos dados da cópia?', desc: 'O progresso e as lições deste aparelho dão lugar aos do arquivo.', confirmText: 'Trocar', danger: true,
      onConfirm: () => {
        try { importBackup(text); showToast('Cópia aberta.', 'ok'); setTimeout(() => renderSettings(root)); } catch { showToast('Este arquivo não é uma cópia do PoliGlota.', 'err'); }
      },
    });
    e.target.value = '';
  });
  root.querySelector('[data-reset]').addEventListener('click', () => openModal({
    title: 'Zerar o progresso?', desc: 'Apaga pontos, lições concluídas, revisão e conversas de todos os idiomas. As lições que você criou ficam.', confirmText: 'Zerar', danger: true,
    onConfirm: () => { resetProgress(); showToast('Progresso zerado.'); },
  }));
}
