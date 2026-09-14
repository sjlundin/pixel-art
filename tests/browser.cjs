// tests/browser.cjs - open the built game in real Chrome through Playwright.
//
//   const { launch, openGame, shotDir } = require('../browser.cjs');
//   const browser = await launch();
//   const page = await browser.newPage({ viewport: { width: 1440, height: 810 } });
//   await openGame(page, 'rerolls');          // http://rerolls.test/demo/index.html?dbg=1&headless=1
//
// The repository is served from a fake origin (`<name>.test`) so saves, reloads and relative links behave
// as they do on a real server. `?dbg=1` exposes window.__MS, `?headless=1` keeps the game from starting
// its requestAnimationFrame loop, so a suite advances the simulation itself with __MS.tick() and nothing
// moves between two screenshots. Both flags live in src/game/boot.js; no page source is patched here.
//
// Needs `npm install` (Playwright), Python and Chrome. Builds a private game automatically, even when
// this suite is run directly. The runner shares one snapshot and output directory across its suites.
const fs = require('node:fs'), path = require('node:path');
const { chromium } = require('playwright');
const { gamePath, shotDir } = require('./session.cjs');
const { createRandom, defaultSeed } = require('./random.cjs');
const root = path.resolve(__dirname, '..');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.cjs': 'text/javascript', '.json': 'application/json',
  '.png': 'image/png', '.gif': 'image/gif', '.css': 'text/css', '.svg': 'image/svg+xml' };

function launch(opts = {}) {
  return chromium.launch({ channel: 'chrome', headless: true, ...opts });
}

async function serveRepo(page, host) {
  await page.addInitScript({ content: `Math.random = (${createRandom.toString()})(${JSON.stringify(defaultSeed)});` });
  let snapshot;
  await page.route(`http://${host}/**`, route => {
    const url = new URL(route.request().url());
    let rel = decodeURIComponent(url.pathname);
    if (rel.endsWith('/')) rel += 'index.html';
    if (rel === '/demo/index.html') {
      snapshot = snapshot || fs.readFileSync(gamePath());
      return route.fulfill({ status: 200, contentType: 'text/html', body: snapshot });
    }
    const file = path.resolve(root, '.' + rel);
    if (!file.startsWith(root + path.sep) || !fs.existsSync(file) || fs.statSync(file).isDirectory())
      return route.fulfill({ status: 404, contentType: 'text/plain', body: 'not found: ' + rel });
    return route.fulfill({ status: 200, contentType: MIME[path.extname(file)] || 'application/octet-stream', body: fs.readFileSync(file) });
  });
}

async function openGame(page, name, { query = 'dbg=1&headless=1', path: pagePath = '/demo/index.html', onboarding = false } = {}) {
  // General gameplay suites use an existing garden; onboarding suites exercise a truly empty file.
  if(!onboarding)await page.addInitScript(()=>{
    if(!localStorage.getItem('meadow_file_1'))localStorage.setItem('meadow_file_1',JSON.stringify({book:{version:1}}));
  });
  gamePath(); // Build before navigation so a build error surfaces immediately, not as a page timeout.
  await serveRepo(page, name + '.test');
  await page.goto(`http://${name}.test${pagePath}?${query}`);
  await waitForGame(page);
}

function waitForGame(page) {
  return page.waitForFunction(() => window.__MS && document.getElementById('loading').hidden);
}

module.exports = { launch, openGame, serveRepo, waitForGame, shotDir, root };
