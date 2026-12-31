// A voz dos celulares, com plugins falsos: fim da fala, cancelamento, permissões, silêncio e pausas longas.
import assert from 'node:assert/strict';
const { nativeSynth, nativeRecognition, isApp } = await import('../js/native.js');
assert.equal(isApp, false);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// Falar
let calls = [];
const synth = nativeSynth({
  getSupportedVoices: async () => ({ voices: [{ voiceURI: 'en-net', lang: 'en-US', localService: false }, { voiceURI: 'en-1', lang: 'en-US', localService: true }, { voiceURI: 'ko-net', lang: 'ko-KR', localService: false }] }),
  speak: (o) => { calls.push(o); return wait(20); },
  stop: async () => { calls.push('stop'); },
});
await synth.load();
assert.deepEqual(synth.getVoices().map((v) => [v.name, v.index]), [['en-1', 1], ['ko-net', 2]]);
let log = [];
const say = (text) => synth.speak({ text, lang: 'en-US', voice: synth.getVoices()[0], onend: () => log.push(`fim ${text}`), onerror: () => log.push(`corte ${text}`) });
say('a'); await wait(40); say('b'); synth.cancel(); say('c'); await wait(40); synth.cancel();
assert.deepEqual(log, ['fim a', 'corte b', 'fim c']);
assert.equal(calls[0].voice, 1);
assert.equal(calls.filter((c) => c === 'stop').length, 1, 'só para o que está falando');

// Ouvir
function hear(plugin, kind, setup = {}) {
  const Rec = nativeRecognition({ checkPermissions: async () => ({ speechRecognition: 'granted' }), stop: async () => {}, ...plugin }, kind);
  const r = Object.assign(new Rec(), { lang: 'en-US', maxAlternatives: 4, ...setup });
  const got = [];
  const end = new Promise((ok) => {
    r.onresult = (e) => got.push(e.results.map((x) => [x.isFinal, [...x].map((a) => a.transcript).join('/')]));
    r.onerror = (e) => got.push(e.error);
    r.onend = () => ok(got);
  });
  r.start();
  return { r, end };
}
assert.deepEqual(await hear({ start: async () => ({ matches: ['hello', 'yellow'] }) }, 'android').end, [[[true, 'hello/yellow']]]);
assert.deepEqual(await hear({ start: async () => { throw new Error('No match'); } }, 'android').end, ['no-speech']);
assert.deepEqual(await hear({ checkPermissions: async () => ({ speechRecognition: 'prompt' }), requestPermissions: async () => ({ speechRecognition: 'denied' }) }, 'android').end, ['not-allowed']);
const parts = [['good'], ['morning']];
const long = await hear({ start: async () => { if (!parts.length) throw new Error('No speech input'); return { matches: parts.shift() }; } }, 'android', { continuous: true }).end;
assert.deepEqual(long.at(-1), [[true, 'good'], [true, 'morning']]);
const slow = hear({ start: () => wait(50).then(() => ({ matches: ['tarde'] })) }, 'android');
await wait(5); slow.r.abort();
assert.deepEqual(await slow.end, []);
await wait(60);

let partial;
const ios = hear({ start: async () => {}, stop: async () => { partial({ matches: ['good morning', 'good warning'] }); }, addListener: async (_, fn) => { partial = fn; return { remove() {} }; } }, 'ios');
await wait(10); partial({ matches: ['good'] });
const heard = await ios.end;
assert.deepEqual(heard.at(-1), [[false, 'good morning/good warning']], 'no iPhone, o silêncio encerra a fala');
console.log('Tudo certo: voz e microfone dos celulares.');
process.exit(0);
