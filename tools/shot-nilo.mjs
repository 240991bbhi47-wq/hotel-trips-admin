import { chromium } from 'playwright-core';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const p = await b.newPage({ viewport: { width: 1000, height: 700 }, deviceScaleFactor: 2 });
await p.goto('file:///tmp/brand/nilo-out/sheet.html');
await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(400);
await p.screenshot({ path: '/downloads/nilo-sheet.png', fullPage: true });
const p2 = await b.newPage({ viewport: { width: 700, height: 900 }, deviceScaleFactor: 1 });
await p2.goto('file:///tmp/brand/nilo-out/assets.html');
await p2.evaluate(() => document.fonts.ready); await p2.waitForTimeout(400);
for (const [id, f] of [['i512','icon-512.png'],['i192','icon-192.png'],['i180','apple-touch-icon.png'],['i48','favicon-48.png'],['i32','favicon-32.png'],['i16','favicon-16.png'],['lock','lockup-light.png'],['lockdark','lockup-dark.png']]) {
  await p2.locator('#' + id).screenshot({ path: '/tmp/brand/nilo-out/' + f });
}
console.log('done');
await b.close();
