// Aplicativos: o que baixar em cada aparelho, conforme a versão lançada no GitHub
import { icon, escapeHtml, pageHead, showToast } from '../ui.js';
import { state } from '../state.js';

const REPO = 'iagolirapasssos/PoliGlota-Studio';
const RELEASES = `https://github.com/${REPO}/releases`;
const KINDS = [
  { id: 'windows', name: 'Windows', sub: 'Windows 10 ou 11', icon: 'desktop_windows', files: [[/-windows\.exe$/, 'Baixar instalador']], help: 'Se o Windows mostrar "O Windows protegeu o computador", toque em Mais informações e em Executar assim mesmo.' },
  { id: 'mac', name: 'Mac', sub: 'macOS 13 ou mais novo, Intel e Apple Silicon', icon: 'laptop_mac', files: [[/-mac\.dmg$/, 'Baixar para Mac']], help: 'Na primeira vez, o Mac bloqueia. Abra Ajustes do Sistema, Privacidade e Segurança, e escolha Abrir Mesmo Assim.' },
  { id: 'linux', name: 'Linux', sub: 'Computadores de 64 bits', icon: 'terminal', files: [[/-linux\.deb$/, 'Ubuntu e Mint (.deb)'], [/-linux\.AppImage$/, 'Outros (AppImage)']], help: 'Para ouvir as frases, o sistema precisa do speech-dispatcher com vozes instaladas. O arquivo .deb instala junto.' },
  { id: 'android', name: 'Android', sub: 'Android 8 ou mais novo', icon: 'android', files: [[/-android\.apk$/, 'Baixar APK']], help: 'O Android pede permissão para instalar fora da Play Store. A voz e o microfone são os do aparelho.' },
  { id: 'ios', name: 'iPhone e iPad', sub: 'Pelo Safari, sem baixar nada', icon: 'phone_iphone', files: [[/-ios\.ipa$/, 'Arquivo IPA']], help: 'Abra este site no Safari, toque em Compartilhar e em Adicionar à Tela de Início. O app abre em tela cheia e funciona sem internet. O arquivo IPA é para quem tem conta de desenvolvedor da Apple: o iPhone não instala direto.' },
];

function mine() {
  const ua = navigator.userAgent;
  if (/Android/i.test(ua)) return 'android';
  if (/iPhone|iPad|iPod/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return 'ios';
  if (/Windows/i.test(ua)) return 'windows';
  if (/Macintosh/i.test(ua)) return 'mac';
  return /Linux/i.test(ua) ? 'linux' : '';
}
const size = (n) => `${Math.round(n / 1048576)} MB`;

export async function renderApps(root) {
  const here = mine();
  const list = [...KINDS].sort((a, b) => (b.id === here) - (a.id === here));
  root.innerHTML = `
    <section class="stack narrow">
      ${pageHead({ title: 'Aplicativos', sub: 'Grátis, com as mesmas lições do site', back: state.lang ? `#/${state.lang}` : '#/' })}
      <div class="units">${list.map((k) => `
        <details class="unit" name="apps" data-kind="${k.id}" ${k.id === here ? 'open' : ''}>
          <summary><span class="row-icon">${icon(k.icon)}</span><span class="grow"><strong>${k.name}</strong><span>${k.sub}</span></span>${icon('expand_more')}</summary>
          <div class="app-body"><div class="actions" data-files></div><p class="small">${escapeHtml(k.help)}</p></div>
        </details>`).join('')}</div>
      <p class="small">Nos aplicativos de computador, você responde montando a frase ou digitando. Para falar no microfone, use o site no Chrome ou no Edge, ou o aplicativo de celular.</p>
      <p class="small" data-version></p>
    </section>`;
  let release = null;
  let offline = false;
  try {
    const r = await fetch(`https://api.github.com/repos/${REPO}/releases/latest`);
    if (r.ok) release = await r.json();
    else if (r.status !== 404) offline = true;
  } catch { offline = true; }
  const assets = (release?.assets || []).filter((a) => String(a.browser_download_url).startsWith(`${RELEASES}/download/`));
  KINDS.forEach((k) => {
    const slot = root.querySelector(`[data-kind="${k.id}"] [data-files]`);
    const found = k.files.map(([re, label]) => ({ label, a: assets.find((x) => re.test(x.name)) })).filter((f) => f.a);
    slot.innerHTML = found.length
      ? found.map((f, i) => `<a class="btn ${i || k.id === 'ios' ? 'btn-soft' : 'btn-primary'}" href="${escapeHtml(f.a.browser_download_url)}">${icon('download')} ${f.label}, ${size(f.a.size)}</a>`).join('')
      : offline ? `<a class="btn btn-soft" href="${RELEASES}/latest" target="_blank" rel="noopener">${icon('open_in_new')} Ver no GitHub</a>` : k.id === 'ios' ? '' : '<p><strong>Ainda não lançado.</strong></p>';
  });
  if (release) {
    root.querySelector('[data-version]').innerHTML = `Versão ${escapeHtml(release.tag_name.replace(/^v/, ''))}. <a href="${RELEASES}/latest" target="_blank" rel="noopener">Todos os arquivos e a assinatura</a>, no GitHub.`;
  } else if (offline) showToast('Não consegui consultar os arquivos agora.', 'warn');
}
