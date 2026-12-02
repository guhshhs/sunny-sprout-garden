// Takes the 4 make.fun screenshots with Playwright + the installed Chromium:
// waits for window.__shotReady, captures 1280x720 JPEG (quality 80) into
// the project's screenshots/ dir, and prints each file's size.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const SHOTS = [
  ['1-start.jpg', '?shot=start&seed=1'],
  ['2-play.jpg', '?shot=play&seed=1'],
  ['3-play2.jpg', '?shot=play&seed=7'],
  ['4-end.jpg', '?shot=end&seed=1'],
];
const OUT = '/home/hatch/workspace/goals/make-fun/gardening-game/screenshots';

(async () => {
  const browser = await chromium.launch({ executablePath: '/tmp/pw/chrome-headless-shell-linux64/chrome-headless-shell' });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  page.on('console', (m) => { if (m.type() === 'error') console.log('CONSOLE ERROR:', m.text()); });
  page.on('pageerror', (e) => console.log('PAGE ERROR:', String(e)));
  for (const [name, q] of SHOTS) {
    await page.goto(`http://localhost:8080/${q}`, { waitUntil: 'load' });
    try {
      await page.waitForFunction(() => window.__shotReady === true, null, { timeout: 10000 });
    } catch { console.log(name, 'shotReady TIMEOUT — capturing anyway'); }
    await page.waitForTimeout(300);
    const file = path.join(OUT, name);
    await page.screenshot({ path: file, type: 'jpeg', quality: 80 });
    console.log(name, fs.statSync(file).size, 'bytes');
  }
  await browser.close();
  console.log('done');
})().catch((e) => { console.error(e); process.exit(1); });
