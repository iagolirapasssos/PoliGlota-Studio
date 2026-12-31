// PoliGlota Studio v4.1.1 — Online Radio Player (Radio Browser API, keyless, CORS-friendly)
const RADIO_NODES = [
  'https://de1.api.radio-browser.info/json',
  'https://fi1.api.radio-browser.info/json',
];

let audioEl = null;
let currentStation = null;
let onRadioError = null;

export function setRadioErrorHandler(fn) {
  onRadioError = fn;
}

function ensureAudio() {
  if (!audioEl) {
    audioEl = new Audio();
    audioEl.preload = 'none';
    audioEl.volume = 0.7;
    audioEl.addEventListener('error', () => {
      if (currentStation && onRadioError) {
        onRadioError(`A estação "${currentStation.name}" bloqueou a reprodução ou está fora do ar. Tente outra estação.`);
      }
      updateRadioBar();
    });
    audioEl.addEventListener('playing', updateRadioBar);
    audioEl.addEventListener('pause', updateRadioBar);
  }
  return audioEl;
}

export async function searchRadios({ language = 'english', tag = 'pop', name = '', limit = 18 } = {}) {
  const params = new URLSearchParams({
    hidebroken: 'true',
    order: 'clickcount',
    reverse: 'true',
    limit: String(limit),
  });
  if (language) params.set('language', language);
  if (tag) params.set('tag', tag);
  if (name) params.set('name', name);

  for (const node of RADIO_NODES) {
    try {
      const res = await fetch(`${node}/stations/search?${params.toString()}`);
      if (!res.ok) continue;
      const list = await res.json();
      if (Array.isArray(list) && list.length) {
        return list
          .filter((s) => s.url_resolved || s.url)
          .map((s) => ({
            uuid: s.stationuuid || '',
            name: s.name || 'Estação sem nome',
            lang: s.language || language,
            tag: (s.tags || tag).split(',').slice(0, 3).join(', '),
            country: s.countrycode || '',
            url: s.url_resolved || s.url,
          }));
      }
    } catch {}
  }
  return [];
}

export function getCurrentStation() {
  return currentStation;
}

export function playStation(station) {
  const el = ensureAudio();
  currentStation = station;
  el.src = station.url;
  el.play().catch(() => {
    if (onRadioError) onRadioError(`Não foi possível tocar "${station.name}". Tente outra estação.`);
  });
  if (station.uuid) {
    fetch(`${RADIO_NODES[0]}/url/${encodeURIComponent(station.uuid)}`).catch(() => {});
  }
  updateRadioBar();
}

export function toggleRadio() {
  if (!audioEl || !currentStation) return;
  if (audioEl.paused) audioEl.play().catch(() => {});
  else audioEl.pause();
  updateRadioBar();
}

export function stopRadio() {
  if (audioEl) {
    audioEl.pause();
    audioEl.src = '';
  }
  currentStation = null;
  updateRadioBar();
}

export function setRadioVolume(vol) {
  const el = ensureAudio();
  el.volume = Math.max(0, Math.min(1, Number(vol) || 0.7));
}

export function updateRadioBar() {
  const bar = document.getElementById('radio-bar');
  const title = document.getElementById('radio-bar-title');
  const meta = document.getElementById('radio-bar-meta');
  const toggle = document.getElementById('radio-bar-toggle');
  if (!bar) return;
  if (!currentStation) {
    bar.classList.remove('show');
    return;
  }
  bar.classList.add('show');
  if (title) title.textContent = currentStation.name;
  if (meta) meta.textContent = `${currentStation.country || 'INTL'} · ${currentStation.tag || 'música'}`;
  if (toggle) {
    const paused = !audioEl || audioEl.paused;
    toggle.innerHTML = `<span class="ms ms-sm" aria-hidden="true">${paused ? 'play_arrow' : 'pause'}</span> ${paused ? 'Tocar' : 'Pausar'}`;
  }
}

export function initRadioBar() {
  const toggle = document.getElementById('radio-bar-toggle');
  const close = document.getElementById('radio-bar-close');
  const vol = document.getElementById('radio-volume');
  if (toggle) toggle.addEventListener('click', toggleRadio);
  if (close) close.addEventListener('click', stopRadio);
  if (vol) vol.addEventListener('input', (e) => setRadioVolume(e.target.value));
}
