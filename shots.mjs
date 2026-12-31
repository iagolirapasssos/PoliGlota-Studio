import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { writeFileSync, mkdirSync } from 'node:fs';
import { startRelay } from './tests/relay.mjs';
mkdirSync('shots', { recursive: true });
const srv = spawn('python3', ['-m', 'http.server', '8123'], { stdio: 'ignore' });
await startRelay(7777); await new Promise((r) => setTimeout(r, 1000));
const b = await chromium.launch(); const log = [];
async function set(name, viewport, st) {
  const c = await b.newContext({ viewport, locale: 'pt-BR' }); const p = await c.newPage(); p.setDefaultTimeout(5000);
  p.on('pageerror', (e) => log.push(`${name} ERRO ${e.message}`)); p.on('console', (m) => { if (m.type() === 'error') log.push(`${name} console ${m.text()}`); });
  await p.addInitScript((s) => { const W = window.WebSocket; window.WebSocket = class extends W { constructor() { super('ws://127.0.0.1:7777'); } }; if (s && !localStorage.getItem('poliglota_studio_v4')) localStorage.setItem('poliglota_studio_v4', JSON.stringify(s)); }, st);
  const shot = async (n) => { const over = await p.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth); if (over) log.push(`${name}-${n} passa da largura`); await p.screenshot({ path: `shots/${name}-${n}.jpg`, quality: 75, type: 'jpeg' }); };
  const to = async (h, n) => { await p.goto('http://localhost:8123/' + h); await p.waitForTimeout(700); if (n) await shot(n); };
  try {
    await p.goto('http://localhost:8123/'); await p.waitForTimeout(700); await shot('0inicio');
    await to('#/es', '1es'); await p.click('#hdr-lang'); await p.waitForTimeout(300); await shot('1troca'); await p.keyboard.press('Escape');
    await to('#/es/lesson/comer-2', '2licao'); await to('#/es/lab', '2lab');
    await to('#/poly', '3poly'); await p.click('[data-n="4"]'); await p.waitForTimeout(200); await shot('3poly4');
    await p.click('.poly-setup .btn-primary'); await p.waitForTimeout(700); await shot('4ouvir');
    await p.click('[data-next]'); await p.waitForTimeout(300); await shot('5palavras'); await p.click('[data-next]');
    const seen = new Set();
    for (let i = 0; i < 40 && !(await p.$('[data-start]')); i++) {
      const t = await p.textContent('.exercise h2'); const k = t.split(' ')[0]; if (!seen.has(k)) { seen.add(k); await shot('6' + k.replace(/\W/g, '')); }
      if (await p.$('.option')) await p.click('.option'); else { while (await p.$('.tiles .tile:not([disabled])')) await p.click('.tiles .tile:not([disabled])'); await p.click('[data-ok]'); }
      if (i === 2) { await p.waitForTimeout(300); await shot('6resp'); }
      await p.click('.ex-result button'); await p.waitForTimeout(50);
    }
    await shot('7conversa'); await p.click('[data-start]'); await p.waitForTimeout(1200); await shot('8chat');
    for (let i = 0; i < 6 && !(await p.$('.avatar.done')); i++) { if (await p.$('[data-act="skip"]')) await p.click('[data-act="skip"]').catch(() => {}); await p.waitForTimeout(3500); if (i === 0) await shot('8chat2'); }
    await p.waitForTimeout(500); await shot('9fim'); await to('#/poly', '9lista');
  } catch (e) { log.push(`${name} ação ${e.message.split('\n').slice(0, 3)}`); await shot('falha'); }
  await c.close();
}
await Promise.all([set('m', { width: 390, height: 800 }, null), set('d', { width: 1280, height: 800 }, null), set('mn', { width: 390, height: 800 }, { theme: 'dark' }), set('mc', { width: 360, height: 740 }, { contrast: true, fontScale: 1.4, spacing: true })]);
writeFileSync('shots/log.txt', log.join('\n')); await b.close(); srv.kill(); process.exit(0);
