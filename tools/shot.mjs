// dev helper: node tools/shot.mjs "#/dashboard" out.png [lang=ar] [width=1280] [email]
import { chromium } from 'playwright-core';
const [hash, out, lang = 'ar', width = '1280', email = 'admin@example.com', base = 'http://localhost:3000'] = process.argv.slice(2);
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const p = await b.newPage({ viewport: { width: +width, height: 900 } });
p.on('pageerror', e => console.log('PAGEERROR', e.message));
p.on('console', m => m.type() === 'error' && console.log('CONSOLE', m.text()));
await p.addInitScript(l => localStorage.setItem('lang', l), lang);
await p.goto(base + '/' + (hash.startsWith('/') ? '' : ''));
await p.fill('input[name=email]', email); await p.fill('input[name=password]', 'Demo@12345'); await p.click('button.btn');
await p.waitForSelector('.sidebar');
await p.goto(base + '/' + hash); await p.reload();
await p.waitForTimeout(1500);
await p.screenshot({ path: out, fullPage: true });
await b.close();
