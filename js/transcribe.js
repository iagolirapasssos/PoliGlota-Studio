// PoliGlota Studio v4.1 — Live Radio & Local Audio Transcription via Whisper (Transformers.js)
// Uses Tab Audio Capture (getDisplayMedia) to bypass radio stream CORS restrictions completely client-side.

const TRANSFORMERS_CDN = 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.2';

let asrPipeline = null;
let loadedModelId = null;
let activeStream = null;
let captureLoopTimer = null;
let isTranscribing = false;
let isProcessingChunk = false;

export const WHISPER_MODELS = [
  { id: 'Xenova/whisper-tiny.en', label: 'Whisper Tiny EN (mais rápido — inglês)', englishOnly: true },
  { id: 'onnx-community/whisper-tiny', label: 'Whisper Tiny (multilíngue — leve)', englishOnly: false },
  { id: 'onnx-community/whisper-base', label: 'Whisper Base (multilíngue — mais preciso)', englishOnly: false },
];

export function isCaptureSupported() {
  return Boolean(navigator.mediaDevices && typeof navigator.mediaDevices.getDisplayMedia === 'function');
}

export function getTranscribeState() {
  return {
    running: isTranscribing,
    modelId: loadedModelId,
    ready: Boolean(asrPipeline),
  };
}

async function ensureModel(modelId, onProgress) {
  if (asrPipeline && loadedModelId === modelId) return asrPipeline;
  if (onProgress) onProgress({ status: 'import', message: 'Carregando motor Transformers.js...', pct: 5 });

  const mod = await import(/* @vite-ignore */ TRANSFORMERS_CDN);
  const { pipeline, env } = mod;
  if (env) {
    env.allowLocalModels = true;
    env.localModelPath = './models/';
    env.allowRemoteModels = true;
  }

  const opts = {
    progress_callback: (() => { let lastTs = 0; return (info) => {
      if (!onProgress) return;
      const now = Date.now();
      if (info.status === 'progress' && now - lastTs < 200) return;
      lastTs = now;
      if (info.status === 'progress' && typeof info.progress === 'number') {
        onProgress({
          status: 'download',
          message: `Baixando ${info.file || 'modelo'} (${Math.round(info.progress)}%)`,
          pct: Math.min(98, Math.max(8, Math.round(info.progress))),
        });
      } else if (info.status === 'ready') {
        onProgress({ status: 'ready', message: 'Modelo Whisper pronto no navegador!', pct: 100 });
      }
    }; })(),
  };

  // Probe WebGPU adapter explicitly before trying WebGPU; otherwise use WASM directly
  if ('gpu' in navigator && navigator.gpu) {
    try {
      const adapter = await navigator.gpu.requestAdapter();
      if (adapter) {
        asrPipeline = await pipeline('automatic-speech-recognition', modelId, { ...opts, device: 'webgpu', dtype: 'q4' });
        loadedModelId = modelId;
        return asrPipeline;
      }
    } catch {
      // Fallback to WASM below
    }
  }

  asrPipeline = await pipeline('automatic-speech-recognition', modelId, { ...opts, device: 'wasm', dtype: 'q8' });
  loadedModelId = modelId;
  return asrPipeline;
}

async function blobToFloat32Mono16k(blob) {
  const arrBuf = await blob.arrayBuffer();
  const decodeCtx = new (window.AudioContext || window.webkitAudioContext)();
  try {
    const decoded = await decodeCtx.decodeAudioData(arrBuf);
    const targetRate = 16000;
    const frameCount = Math.ceil(decoded.duration * targetRate);
    if (frameCount < 800) return null;
    const offlineCtx = new OfflineAudioContext(1, frameCount, targetRate);
    const src = offlineCtx.createBufferSource();
    src.buffer = decoded;
    src.connect(offlineCtx.destination);
    src.start(0);
    const rendered = await offlineCtx.startRendering();
    return rendered.getChannelData(0);
  } finally {
    decodeCtx.close().catch(() => {});
  }
}

function recordChunk(audioOnlyStream, durationMs = 5000) {
  return new Promise((resolve) => {
    const chunks = [];
    let mimeType = '';
    for (const candidate of ['audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus']) {
      if (MediaRecorder.isTypeSupported(candidate)) {
        mimeType = candidate;
        break;
      }
    }
    let rec;
    try {
      rec = new MediaRecorder(audioOnlyStream, mimeType ? { mimeType } : undefined);
    } catch {
      resolve(null);
      return;
    }
    rec.ondataavailable = (e) => { if (e.data && e.data.size > 0) chunks.push(e.data); };
    rec.onstop = () => {
      resolve(chunks.length ? new Blob(chunks, { type: rec.mimeType || 'audio/webm' }) : null);
    };
    rec.start();
    captureLoopTimer = setTimeout(() => {
      if (rec.state !== 'inactive') rec.stop();
    }, durationMs);
  });
}

function cleanWhisperText(text) {
  const t = String(text || '').trim();
  if (!t) return '';
  // Skip common silence hallucinations
  if (/^(\[.*\]|\(.*\)|\.+|\s*)$/.test(t)) return '';
  return t;
}

export async function startTabTranscription({
  modelId = 'Xenova/whisper-tiny.en',
  language = 'english',
  chunkMs = 5000,
  onProgress,
  onStatus,
  onSegment,
  onError,
} = {}) {
  if (isTranscribing) return;
  if (!isCaptureSupported()) {
    onError?.('Seu navegador não suporta captura de áudio da aba (use Chrome ou Edge no desktop).');
    return;
  }

  try {
    await ensureModel(modelId, onProgress);
  } catch (err) {
    onError?.(`Não foi possível carregar o Whisper: ${err.message || 'verifique sua conexão'}`);
    return;
  }

  let displayStream;
  try {
    onStatus?.('Selecione a aba atual e marque "Compartilhar áudio da guia"...');
    displayStream = await navigator.mediaDevices.getDisplayMedia({
      video: true,
      audio: true,
      selfBrowserSurface: 'include',
    });
  } catch {
    onError?.('Captura cancelada pelo usuário.');
    return;
  }

  const audioTracks = displayStream.getAudioTracks();
  if (!audioTracks.length) {
    displayStream.getTracks().forEach((t) => t.stop());
    onError?.('Nenhum áudio foi compartilhado. Ao selecionar a guia, ative a opção "Compartilhar áudio".');
    return;
  }

  // Stop unneeded video track immediately so we only process audio
  displayStream.getVideoTracks().forEach((t) => t.stop());
  const audioOnlyStream = new MediaStream(audioTracks);
  activeStream = audioOnlyStream;
  isTranscribing = true;
  onStatus?.('Escutando e transcrevendo ao vivo...');

  audioTracks[0].addEventListener('ended', () => {
    stopTabTranscription();
    onStatus?.('Legenda ao vivo encerrada.');
  });

  const modelMeta = WHISPER_MODELS.find((m) => m.id === modelId);

  (async function loop() {
    while (isTranscribing && activeStream) {
      const blob = await recordChunk(audioOnlyStream, chunkMs);
      if (!isTranscribing) break;
      if (!blob || blob.size < 1500) continue;
      if (isProcessingChunk) continue;
      isProcessingChunk = true;
      try {
        // Yield briefly to keep UI responsive on CPU/WASM
        await new Promise((r) => setTimeout(r, 80));
        const pcm = await blobToFloat32Mono16k(blob);
        if (pcm) {
          const opts = { chunk_length_s: 30, stride_length_s: 5, return_timestamps: false };
          if (!modelMeta?.englishOnly && language && language !== 'auto') {
            opts.language = language;
            opts.task = 'transcribe';
          }
          const out = await asrPipeline(pcm, opts);
          const clean = cleanWhisperText(out?.text);
          if (clean) onSegment?.({ text: clean, time: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' }) });
        }
      } catch (err) {
        console.warn('Whisper chunk error:', err);
      } finally {
        isProcessingChunk = false;
        await new Promise((r) => setTimeout(r, 1000));
      }
    }
  })();
}

export function stopTabTranscription() {
  isTranscribing = false;
  if (captureLoopTimer) {
    clearTimeout(captureLoopTimer);
    captureLoopTimer = null;
  }
  if (activeStream) {
    activeStream.getTracks().forEach((t) => t.stop());
    activeStream = null;
  }
}

export async function transcribeLocalFile(file, { modelId = 'onnx-community/whisper-tiny', language = 'auto', onProgress, onStatus } = {}) {
  await ensureModel(modelId, onProgress);
  onStatus?.(`Decodificando ${file.name}...`);
  const pcm = await blobToFloat32Mono16k(file);
  if (!pcm) throw new Error('Arquivo de áudio inválido ou muito curto.');
  onStatus?.('Transcrevendo áudio com Whisper...');
  const modelMeta = WHISPER_MODELS.find((m) => m.id === modelId);
  const opts = { chunk_length_s: 30, stride_length_s: 5, return_timestamps: true };
  if (!modelMeta?.englishOnly && language && language !== 'auto') {
    opts.language = language;
    opts.task = 'transcribe';
  }
  const out = await asrPipeline(pcm, opts);
  onStatus?.('Transcrição concluída!');
  return {
    text: cleanWhisperText(out?.text),
    chunks: Array.isArray(out?.chunks) ? out.chunks : [],
  };
}
