import { chromium } from 'playwright-core';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const p = await b.newPage({ viewport: { width: 900, height: 900 }, deviceScaleFactor: 1 });
await p.goto('file:///tmp/brand/out/assets.html');
await p.evaluate(() => document.fonts.ready);
await p.waitForTimeout(400);
const shots = [
  ['#i512', '/tmp/brand/out/icon-512.png'],
  ['#i192', '/tmp/brand/out/icon-192.png'],
  ['#i180', '/tmp/brand/out/apple-touch-icon.png'],
  ['#i48', '/tmp/brand/out/favicon-48.png'],
  ['#i32', '/tmp/brand/out/favicon-32.png'],
  ['#i16', '/tmp/brand/out/favicon-16.png'],
  ['#lock', '/tmp/brand/out/lockup-light.png'],
  ['#lockdark', '/tmp/brand/out/lockup-dark.png'],
];
for (const [sel, path] of shots) await p.locator(sel).screenshot({ path, omitBackground: true });
await b.close();
console.log('assets rendered');
