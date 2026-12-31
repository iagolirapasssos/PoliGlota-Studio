// PoliGlota Studio — recursos de inclusão, no botão do topo e em Ajustes
import { state, saveState, applyThemeAndScale } from './state.js';
import { stopSpeaking } from './speech.js';
import { openModal } from './ui.js';

const TOGGLES = [
  ['contrast', 'Alto contraste', 'Cores mais fortes e contornos visíveis'],
  ['spacing', 'Texto mais espaçado', 'Ajuda quem tem dislexia ou se perde nas linhas'],
  ['micOff', 'Sem microfone', 'Responda montando a frase ou digitando'],
  ['soundOff', 'Sem som', 'Os treinos de ouvir viram treinos de ler'],
  ['moreTime', 'Mais tempo para falar', 'O microfone espera suas pausas'],
  ['calm', 'Menos movimento', 'Sem animações nem rolagem suave'],
];

export const a11yHtml = () => `
  <div class="settings-list">
    <div class="switch-row"><span><strong>Tamanho do texto</strong><small data-size>${Math.round(state.fontScale * 100)}%</small></span>
      <span class="stepper"><button type="button" class="icon-btn" data-font="-1" aria-label="Diminuir texto">A-</button><button type="button" class="icon-btn" data-font="1" aria-label="Aumentar texto">A+</button></span></div>
    ${TOGGLES.map(([k, name, sub]) => `<label class="switch-row"><span><strong>${name}</strong><small>${sub}</small></span><input type="checkbox" class="switch" data-a11y="${k}" ${state[k] ? 'checked' : ''}></label>`).join('')}
  </div>`;

export function wireA11y(root) {
  root.querySelectorAll('[data-a11y]').forEach((c) => c.addEventListener('change', () => {
    state[c.dataset.a11y] = c.checked;
    if (c.dataset.a11y === 'soundOff') stopSpeaking();
    saveState();
    applyThemeAndScale();
  }));
  root.querySelectorAll('[data-font]').forEach((b) => b.addEventListener('click', () => {
    state.fontScale = Math.min(1.6, Math.max(0.9, +(state.fontScale + 0.1 * b.dataset.font).toFixed(1)));
    root.querySelector('[data-size]').textContent = `${Math.round(state.fontScale * 100)}%`;
    saveState();
    applyThemeAndScale();
  }));
}

export function openA11y() {
  wireA11y(openModal({ title: 'Acessibilidade', extraHtml: a11yHtml(), confirmText: 'Pronto', cancelText: '' }));
}
