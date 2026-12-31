// Notas de ponta a ponta com um retransmissor local: várias pessoas, troca, retirada, sem internet e lixo na rede.
import assert from 'node:assert/strict';
import { startRelay } from './relay.mjs';
import { finalizeEvent, generateSecretKey } from 'nostr-tools/pure';

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };
let online = true;
Object.defineProperty(globalThis, 'navigator', { value: { get onLine() { return online; } }, configurable: true });

const relay = await startRelay();
const { state } = await import('../js/state.js');
const R = await import('../js/ratings.js');
R.useRelays([relay.url, 'ws://127.0.0.1:9']); // o segundo está fora do ar, e isso não pode atrapalhar
const now = () => Math.floor(Date.now() / 1000);

const key = R.lessonKey('en', 'comer-1');
const known = new Set([key, R.unitKey('en', 'comer')]);

// Dar, trocar e retirar a nota
assert.equal(await R.rate(key, 3), true);
assert.equal(await R.rate(key, 5), true);
assert.equal(relay.events.length, 1, 'a nota nova substitui a antiga');
assert.deepEqual(R.scoreOf(key), { count: 1, average: 5 });
assert.equal(state.ratings[key].sent, true);
await R.rate(R.unitKey('en', 'comer'), 4);
assert.equal(new Set(relay.events.map((e) => e.pubkey)).size, 2, 'cada nota usa uma chave própria');
assert(!JSON.stringify(relay.events).includes(state.raterSeed), 'o segredo não sai do aparelho');

// Outras pessoas e eventos que não valem
const vote = (value, extra = {}, sk = generateSecretKey()) => finalizeEvent({ kind: 30078, created_at: now() - 100, content: '', tags: [['d', `poliglota-studio:${key}`], ['t', 'poliglota-studio-en'], ['rating', String(value)]], ...extra }, sk);
const forged = { ...vote(1), sig: '0'.repeat(128) };
relay.events.push(...Array.from({ length: 620 }, (_, i) => vote(i % 2 ? 4 : 2, { created_at: now() - 100 - i })));
relay.events.push(forged, vote(9), vote(-1), vote('x'), vote(1, { created_at: now() + 9999 }),
  vote(1, { tags: [['d', 'poliglota-studio:en:l:nao-existe'], ['t', 'poliglota-studio-en'], ['rating', '1']] }));
assert.equal(await R.loadRatings('en', known), true);
assert.equal(R.scoreOf(key).count, 621, 'lê mais de uma página e descarta o que é falso');
assert(Math.abs(R.scoreOf(key).average - (620 * 3 + 5) / 621) < 1e-9);
assert.equal(R.scoreOf('en:l:nao-existe').count, 0);
await R.rate(key, 0);
assert.equal(R.scoreOf(key).count, 620, 'nota retirada sai da conta');

// Sem internet: guarda e envia depois
online = false;
const fr = R.lessonKey('fr', 'comer-2');
assert.equal(await R.rate(fr, 2), false);
assert.equal(state.ratings[fr].sent, false);
assert.equal(R.myRating(fr), 2);
state.ratings[fr].at -= 9 * 86400;
online = true;
assert.equal(await R.sendPending(), true);
const sent = relay.events.find((e) => e.tags[0][1].endsWith(fr));
assert(sent.created_at >= now() - 5, 'nota atrasada chega com a hora do envio');

// Desligado: nada sai nem entra
state.ratingsOff = true;
const before = relay.stats.published;
await R.rate(fr, 5);
assert.equal(await R.loadRatings('fr', new Set([fr])), false);
assert.equal(relay.stats.published, before);
assert.equal(R.rateHtml(fr, 'esta lição'), '');

await relay.close();
console.log('Tudo certo: notas dadas, trocadas, retiradas, somadas e enviadas depois, sem aceitar notas falsas.');
process.exit(0);
