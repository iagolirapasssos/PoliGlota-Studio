// PoliGlota Studio — conversa com os retransmissores Nostr.
// Adaptado do Sigilo (src/core/transport.js e src/core/config.js, de Francisco Iago Lira Passos):
// mesma rede sem servidor próprio. Lá as mensagens vão cifradas; aqui as notas são públicas e anônimas.
import { AbstractSimplePool, finalizeEvent, getPublicKey, verifyEvent } from './vendor/nostr.js';

export { finalizeEvent, getPublicKey };

export const DEFAULT_RELAYS = [
  'wss://relay.damus.io',
  'wss://nos.lol',
  'wss://relay.primal.net',
  'wss://nostr.mom',
];

export class Transport {
  /** `accept` descarta o que não interessa antes da conferência da assinatura, que é a parte cara. */
  constructor({ relays = DEFAULT_RELAYS, accept = () => true } = {}) {
    this.relays = [...new Set(relays)];
    this.page = null;
    const checked = new Map(); // a mesma nota vem de vários retransmissores: confere a assinatura uma vez
    this.pool = new AbstractSimplePool({
      verifyEvent: (e) => {
        if (this.page && Number.isFinite(e.created_at)) this.page.oldest = Math.min(this.page.oldest, e.created_at);
        if (!accept(e)) return false;
        const whole = JSON.stringify([e.pubkey, e.created_at, e.kind, e.tags, e.content, e.sig]);
        if (checked.get(e.id) === whole) return true;
        const ok = verifyEvent(e);
        if (ok) checked.set(e.id, whole);
        return ok;
      },
    });
  }

  /** Envia e devolve quantos retransmissores aceitaram. */
  async publish(event) {
    const results = await Promise.allSettled(this.pool.publish(this.relays, event, { maxWait: 8000 }));
    return results.filter((r) => r.status === 'fulfilled').length;
  }

  /** Uma página de um retransmissor. `oldest` conta até o que foi descartado, para saber onde continuar. */
  async query(relay, filter, maxWait = 6000) {
    this.page = { oldest: Infinity };
    const events = await this.pool.querySync([relay], filter, { maxWait });
    return { events, oldest: this.page.oldest };
  }

  destroy() {
    try { this.pool.destroy(); } catch { /* já fechado */ }
  }
}
