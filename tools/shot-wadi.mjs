import { chromium } from 'playwright-core';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const p = await b.newPage({ viewport: { width: 1300, height: 700 }, deviceScaleFactor: 2 });
await p.goto('file:///tmp/brand/wadi-out/sheet.html');
await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(500);
await p.screenshot({ path: '/downloads/wadi-sheet.png', fullPage: true });
const p2 = await b.newPage({ viewport: { width: 900, height: 1000 }, deviceScaleFactor: 1, omitBackground: true });
await p2.goto('file:///tmp/brand/wadi-out/assets.html');
await p2.evaluate(() => document.fonts.ready); await p2.waitForTimeout(500);
for (const [id,f] of [['lock','lockup-light.png'],['lockdark','lockup-dark.png'],['stack','lockup-stack.png'],['lockar','lockup-ar.png'],['lockardark','lockup-ar-dark.png'],['i512','icon-512.png'],['i192','icon-192.png'],['i180','apple-touch-icon.png'],['i48','favicon-48.png'],['i32','favicon-32.png'],['i16','favicon-16.png']]) {
  await p2.locator('#'+id).screenshot({ path: '/tmp/brand/wadi-out/'+f });
}
console.log('done'); await b.close();
