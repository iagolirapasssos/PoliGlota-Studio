// PoliGlota Studio v4.0 — Settings (Voice Pack Detector, Accent Selector, Theme, Scale, Backup)
import { state, saveState, applyThemeAndScale, exportBackup, importBackup, resetProgress } from '../state.js';
import { getVoiceStatus, speakText } from '../audio.js';
import { icon, renderBreadcrumb, showToast, openModal } from '../ui.js';

export function renderSettings(container) {
  const vs = getVoiceStatus();

  container.innerHTML = `
  <section class="stack">
    ${renderBreadcrumb([{ label: 'Início', href: '#/' }, { label: 'Configurações', href: '#/settings' }])}

    <div class="card stack-sm">
      <h1 style="margin:0">${icon('settings', 'ms-sm')} Configurações e Acessibilidade</h1>
      <p class="small text-muted" style="margin:0">Personalize tema, tamanho da escrita, sotaque e confira os pacotes de voz do seu dispositivo.</p>
    </div>

    <div class="grid grid-2">
      <div class="card stack-sm">
        <h3 style="margin:0">${icon('palette', 'ms-sm')} Aparência e Leitura</h3>
        <label class="row-between card-soft" style="cursor:pointer">
          <span class="small" style="font-weight:700">Tema escuro (padrão)</span>
          <input type="checkbox" id="set-dark" ${state.darkMode ? 'checked' : ''} style="width:18px;height:18px" />
        </label>
        <div class="card-soft">
          <div class="row-between mb-2">
            <span class="small" style="font-weight:700">Escala das palavras (A- / A+)</span>
            <span id="set-scale-lbl" class="small text-soft">${Number(state.fontScale || 1.25).toFixed(2)}x</span>
          </div>
          <input type="range" id="set-scale" min="0.9" max="1.9" step="0.05" value="${state.fontScale || 1.25}" style="width:100%" />
        </div>
        <div class="card-soft">
          <div class="row-between mb-2">
            <span class="small" style="font-weight:700">Velocidade normal de fala</span>
            <span id="set-rate-lbl" class="small text-soft">${Number(state.speechRate || 0.95).toFixed(2)}x</span>
          </div>
          <input type="range" id="set-rate" min="0.5" max="1.3" step="0.05" value="${state.speechRate || 0.95}" style="width:100%" />
        </div>
      </div>

      <div class="card stack-sm">
        <h3 style="margin:0">${icon('record_voice_over', 'ms-sm')} Sotaques & Pacotes de Voz</h3>
        <div class="card-soft row-between">
          <span class="small" style="font-weight:700">Sotaque de Inglês</span>
          <select id="set-accent-en" class="input" style="width:auto">
            <option value="en-US" ${state.accentEn === 'en-US' ? 'selected' : ''}>EUA (en-US)</option>
            <option value="en-GB" ${state.accentEn === 'en-GB' ? 'selected' : ''}>Reino Unido (en-GB)</option>
          </select>
        </div>
        <div class="card-soft row-between">
          <span class="small" style="font-weight:700">Sotaque de Francês</span>
          <select id="set-accent-fr" class="input" style="width:auto">
            <option value="fr-FR" ${state.accentFr === 'fr-FR' ? 'selected' : ''}>França (fr-FR)</option>
            <option value="fr-CA" ${state.accentFr === 'fr-CA' ? 'selected' : ''}>Canadá (fr-CA)</option>
          </select>
        </div>
        <div class="card-soft stack-sm" style="gap:6px">
          <div class="small" style="font-weight:800">Diagnóstico de vozes instaladas (${vs.total}):</div>
          <div class="row">
            ${[['en', 'EN'], ['zh', 'ZH'], ['ko', 'KO'], ['fr', 'FR']].map(([k, lbl]) => `
              <span class="badge ${vs[k] ? 'badge-ok' : 'badge-warn'}">${lbl}: ${vs[k] ? 'OK' : 'Ausente'}</span>
            `).join('')}
          </div>
          ${(!vs.zh || !vs.ko) ? `<div class="tiny text-warn">Alguns pacotes de voz (ex.: ZH/KO) não foram detectados neste dispositivo. Instale o idioma nas configurações do sistema ou use Chrome/Edge.</div>` : ''}
          <div class="row mt-1">
            <button type="button" class="btn btn-outline btn-sm test-v" data-l="en" data-t="Hello, welcome to PoliGlota Studio!">Testar EN</button>
            <button type="button" class="btn btn-outline btn-sm test-v" data-l="zh" data-t="你好，欢迎学习中文！">Testar ZH</button>
            <button type="button" class="btn btn-outline btn-sm test-v" data-l="ko" data-t="안녕하세요, 반갑습니다!">Testar KO</button>
            <button type="button" class="btn btn-outline btn-sm test-v" data-l="fr" data-t="Bonjour et bienvenue !">Testar FR</button>
          </div>
        </div>
      </div>
    </div>

    <div class="card stack-sm">
      <h3 style="margin:0">${icon('save', 'ms-sm')} Backup do Progresso</h3>
      <div class="row">
        <button type="button" id="btn-export" class="btn btn-primary btn-sm">${icon('download', 'ms-sm')} Exportar JSON</button>
        <label class="btn btn-outline btn-sm" style="cursor:pointer">
          ${icon('upload', 'ms-sm')} Importar JSON
          <input type="file" id="inp-import" accept="application/json" style="display:none" />
        </label>
        <button type="button" id="btn-reset" class="btn btn-outline btn-sm" style="color:var(--err);border-color:var(--err)">${icon('delete_forever', 'ms-sm')} Zerar progresso</button>
      </div>
    </div>
  </section>`;

  container.querySelector('#set-dark')?.addEventListener('change', (e) => {
    state.darkMode = e.target.checked;
    saveState();
    applyThemeAndScale();
  });
  container.querySelector('#set-scale')?.addEventListener('input', (e) => {
    state.fontScale = Number(e.target.value);
    container.querySelector('#set-scale-lbl').textContent = `${state.fontScale.toFixed(2)}x`;
    saveState();
    applyThemeAndScale();
  });
  container.querySelector('#set-rate')?.addEventListener('input', (e) => {
    state.speechRate = Number(e.target.value);
    container.querySelector('#set-rate-lbl').textContent = `${state.speechRate.toFixed(2)}x`;
    saveState();
  });
  container.querySelector('#set-accent-en')?.addEventListener('change', (e) => { state.accentEn = e.target.value; saveState(); showToast('Sotaque inglês atualizado.', 'ok'); });
  container.querySelector('#set-accent-fr')?.addEventListener('change', (e) => { state.accentFr = e.target.value; saveState(); showToast('Sotaque francês atualizado.', 'ok'); });
  container.querySelectorAll('.test-v').forEach((b) => b.addEventListener('click', () => speakText(b.dataset.t, b.dataset.l)));

  container.querySelector('#btn-export')?.addEventListener('click', () => {
    const blob = new Blob([exportBackup()], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'poliglota-studio-backup.json';
    a.click();
    URL.revokeObjectURL(url);
    showToast('Backup exportado!', 'ok');
  });

  container.querySelector('#inp-import')?.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      importBackup(text);
      showToast('Backup importado com sucesso!', 'ok');
      renderSettings(container);
    } catch {
      showToast('Arquivo JSON inválido.', 'err');
    }
  });

  container.querySelector('#btn-reset')?.addEventListener('click', () => {
    openModal({
      title: 'Zerar todo o progresso?',
      desc: 'Esta ação remove XP, módulos concluídos, flashcards SM-2 e histórico de conversas.',
      confirmText: 'Sim, zerar',
      onConfirm: () => { resetProgress(); showToast('Progresso zerado.', 'info'); renderSettings(container); },
    });
  });
}
