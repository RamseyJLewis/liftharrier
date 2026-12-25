// The main journeys of the preview and the scoring page, using standard WebDriver commands only.
// Usage: node scripts/cross-browser-check.mjs firefox|safari|chrome
// Uses the browser and driver already on the machine; no package install. Chrome is for trying this
// script locally. CI covers Chrome more deeply in browser-check.mjs. Scores here are synthetic.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { once } from 'node:events';
import { mkdir, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { homedir, tmpdir } from 'node:os';
import { extname, join } from 'node:path';
import { RUBRIC } from '../demo/rubric.mjs';
import { buildCorpus } from '../evaluation/corpus.mjs';
import { reviewPage } from '../evaluation/review-page.mjs';
import { buildPreview } from './build-preview.mjs';

const browser = process.argv[2];
if (!['firefox', 'safari', 'chrome'].includes(browser)) throw Error('Choose firefox, safari or chrome.');
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.png': 'image/png' };
const TAB = '\uE004', OPTION = '\uE00A', ENTER = '\uE007';
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));

async function freePort() {
  const probe = createServer().listen(0, '127.0.0.1');
  await once(probe, 'listening');
  const { port } = probe.address();
  probe.close(); await once(probe, 'close');
  return port;
}

const tmp = await mkdtemp(join(tmpdir(), `lift-${browser}-`));
const preview = join(tmp, 'preview'), ownDownloads = join(tmp, 'downloads');
// Safari always saves to the user's Downloads folder, so only run it on a fresh CI machine.
const downloads = browser === 'safari' ? join(homedir(), 'Downloads') : ownDownloads;
let server, driver, session, base, socket;
async function command(method, path, body) {
  const response = await fetch(base + path, { method, headers: { 'Content-Type': 'application/json' }, body: body && JSON.stringify(body), signal: AbortSignal.timeout(60_000) });
  const { value } = await response.json();
  if (!response.ok) throw Error(`WebDriver ${method} ${path}: ${String(value?.message ?? response.status).slice(0, 600)}`);
  return value;
}

// Traffic other than the loopback pages goes to a closed port. This is not network isolation.
const OPTIONS = {
  safari: {},
  chrome: { webSocketUrl: true, 'goog:chromeOptions': {
    args: ['--headless=new', '--no-first-run', '--disable-background-networking', '--proxy-server=http://127.0.0.1:9', '--proxy-bypass-list=127.0.0.1', '--user-data-dir=' + join(tmp, 'profile')],
    prefs: { 'download.default_directory': downloads, 'download.prompt_for_download': false }, ...(process.env.CHROME_BIN && { binary: process.env.CHROME_BIN })
  } },
  firefox: { webSocketUrl: true, 'moz:firefoxOptions': { args: ['-headless'], prefs: {
    'browser.download.folderList': 2, 'browser.download.dir': downloads, 'browser.helperApps.neverAsk.saveToDisk': 'application/json,text/markdown,text/csv',
    'network.proxy.type': 1, 'network.proxy.http': '127.0.0.1', 'network.proxy.http_port': 9, 'network.proxy.ssl': '127.0.0.1', 'network.proxy.ssl_port': 9, 'network.proxy.no_proxies_on': '127.0.0.1'
  } } }
};
const inFolder = (folder, name) => folder ? join(folder, name) : name;
const DRIVERS = {
  safari: port => ['safaridriver', ['--port', port]],
  firefox: port => [process.env.GECKODRIVER_BIN || inFolder(process.env.GECKOWEBDRIVER, 'geckodriver'), ['--host', '127.0.0.1', '--port', port]],
  chrome: port => [process.env.CHROMEDRIVER_BIN || inFolder(process.env.CHROMEWEBDRIVER, 'chromedriver'), ['--port=' + port, '--allowed-ips=127.0.0.1']]
};

// The browser's own record of every request from its pages, also blocked and failed ones, over
// WebDriver BiDi. The list grows as requests happen. Safari's driver does not offer this.
async function requestLog(address) {
  const requests = [];
  socket = new WebSocket(address);
  await once(socket, 'open');
  const subscribed = new Promise((resolve, reject) => {
    socket.addEventListener('message', ({ data }) => {
      const message = JSON.parse(data);
      if (message.method === 'network.beforeRequestSent') requests.push(message.params.request.url);
      if (message.id === 1) message.type === 'error' ? reject(Error('Request log: ' + message.message)) : resolve();
    });
    socket.addEventListener('close', () => reject(Error('Request log closed')));
  });
  socket.send(JSON.stringify({ id: 1, method: 'session.subscribe', params: { events: ['network.beforeRequestSent'] } }));
  await subscribed;
  return requests;
}

try {
  await buildPreview(preview); await mkdir(ownDownloads);
  const pages = new Map([['review.html', await reviewPage(buildCorpus('core'))]]);
  for (const name of await readdir(preview)) if (name !== 'preview-manifest.json') pages.set(name, await readFile(join(preview, name)));
  // Loads one picture from outside, to prove that the request log would show it.
  pages.set('control.html', '<!doctype html><title>Control</title><img src="http://outside.invalid/control.png" alt="">');
  const served = [];
  server = createServer((request, response) => {
    served.push(request.url);
    const name = request.url === '/' ? 'index.html' : request.url.slice(1);
    if (!pages.has(name)) return response.writeHead(404).end();
    response.writeHead(200, { 'Content-Type': MIME[extname(name)], 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' }).end(pages.get(name));
  }).listen(0, '127.0.0.1');
  await once(server, 'listening');
  const url = `http://127.0.0.1:${server.address().port}/`;

  // The bytes sent to the browser are the package's bytes, and the package holds nothing else.
  const { files } = JSON.parse(await readFile(join(preview, 'preview-manifest.json'), 'utf8'));
  assert.deepEqual((await readdir(preview)).sort(), [...files.map(f => f.name), 'preview-manifest.json'].sort());
  for (const { name, sha256 } of files) {
    const bytes = Buffer.from(await (await fetch(url + name)).arrayBuffer());
    assert.equal(createHash('sha256').update(bytes).digest('hex'), sha256, 'Served file differs from the package: ' + name);
  }

  const port = await freePort();
  base = 'http://127.0.0.1:' + port;
  driver = spawn(...DRIVERS[browser](String(port)), { stdio: browser === 'safari' ? 'inherit' : 'ignore' });
  let failed = null; driver.once('error', error => { failed = error; });
  for (let i = 0; ; i++) {
    if (failed) throw failed;
    if (await command('GET', '/status').then(status => status.ready, () => false)) break;
    if (i > 100) throw Error('The browser driver did not start');
    await pause(100);
  }
  const created = await command('POST', '/session', { capabilities: { alwaysMatch: { browserName: browser, ...OPTIONS[browser] } } });
  session = '/session/' + created.sessionId;
  const requests = browser === 'safari' ? null : await requestLog(created.capabilities.webSocketUrl);

  const run = (script, ...args) => command('POST', session + '/execute/sync', { script, args });
  const element = async selector => Object.values(await command('POST', session + '/element', { using: 'css selector', value: selector }))[0];
  const click = async selector => command('POST', `${session}/element/${await element(selector)}/click`, {});
  const text = selector => run('return document.querySelector(arguments[0]).textContent', selector);
  const count = selector => run('return document.querySelectorAll(arguments[0]).length', selector);
  const disabled = selector => run('return document.querySelector(arguments[0]).disabled', selector);
  const choose = (selector, value) => run('const e = document.querySelector(arguments[0]); e.value = arguments[1]; e.dispatchEvent(new Event("change", { bubbles: true }))', selector, value);
  const press = (...keys) => command('POST', session + '/actions', { actions: [{ type: 'key', id: 'keyboard', actions: [...keys.map(value => ({ type: 'keyDown', value })), ...keys.toReversed().map(value => ({ type: 'keyUp', value }))] }] });
  // Drivers can return before the page has reacted, so wait for the state.
  const until = async (check, message) => {
    for (let i = 0; i < 60; i++) { if (await check()) return; await pause(100); }
    throw Error(message);
  };
  const download = async (selector, name) => {
    await click(selector);
    let body = '';
    await until(async () => (body = await readFile(join(downloads, name), 'utf8').catch(() => '')) !== '', 'No download: ' + name);
    return body;
  };
  const evidence = process.env.BROWSER_EVIDENCE_DIR;
  if (evidence) await mkdir(evidence);
  const capture = async name => { if (evidence) await writeFile(join(evidence, `${name}-${browser}.png`), Buffer.from(await command('GET', session + '/screenshot'), 'base64'), { flag: 'wx' }); };
  const narrow = async name => {
    // Desktop windows have a minimum width, so this is not a phone or zoom check.
    await command('POST', session + '/window/rect', { width: 600, height: 900 });
    const layout = await run('return { width: innerWidth, content: document.documentElement.scrollWidth }');
    assert.ok(layout.width < 1000 && layout.content <= layout.width + 1, name + ' ' + JSON.stringify(layout));
    await capture(name + '-narrow');
    await command('POST', session + '/window/rect', { width: 1280, height: 900 });
  };
  // Checks everything requested since the last call against the only addresses that a page may use.
  const ownRequestsOnly = async (page, allowed) => {
    const own = name => allowed.has(name.slice(url.length)) && name.startsWith(url);
    const names = await run('return performance.getEntriesByType("resource").map(entry => entry.name)');
    assert.deepEqual(names.filter(name => !own(name) && !name.startsWith('blob:' + url)), [], page + ' resource timing');
    assert.deepEqual(served.splice(0).filter(path => !allowed.has(path.slice(1))), [], page + ' server log');
    if (!requests) return;
    await pause(1000); // A late request still counts.
    // Firefox also lists data: addresses, which hold their own content and reach no server.
    const seen = requests.splice(0).filter(name => !name.startsWith('data:'));
    assert.ok(seen.some(own), page + ': the request log is empty');
    assert.deepEqual(seen.filter(name => !own(name) && !name.startsWith('blob:' + url)), [], page + ' request log');
  };

  // The preview: brief, approval, drafts and all three exports.
  await command('POST', session + '/url', { url });
  // A driver can report the page as loaded before the script has run. The script draws these choices.
  await until(async () => await count('#elementFields select') > 0, 'The preview script did not start');
  await run('document.querySelector("#preview").previousElementSibling.querySelector("select:last-of-type").focus()');
  // By default Safari's Tab key skips buttons, and Option+Tab reaches them.
  await until(async () => {
    if (await run('return document.activeElement.id') === 'preview') return true;
    await (browser === 'safari' ? press(OPTION, TAB) : press(TAB));
    return false;
  }, 'Tab did not reach the preview button');
  await press(ENTER);
  await until(async () => !await disabled('#approved'), 'Enter did not preview the brief');
  assert.equal(await disabled('#generate'), true);
  await click('#approved'); await click('#generate');
  await until(async () => await count('#ideas article') === 3, 'No drafts');
  assert.match(await text('#status'), /no AI call/);
  assert.equal(JSON.parse(await download('#export', 'liftharrier-draft.json')).mode, 'offline-template');
  assert.match(await download('#exportReview', 'liftharrier-review.md'), /UNREVIEWED/);
  const brief = await download('#ideas article:nth-child(2) .idea-export', 'liftharrier-experiment-brief.md');
  assert.match(brief, /^# LiftHarrier — Experiment brief/);
  assert.match(brief, /Selected idea 2 of 3; /);
  assert.match(brief, /Status: UNREVIEWED/);
  assert.equal((brief.match(/- \[ \]/g) || []).length, RUBRIC.length);
  await capture('preview'); await narrow('preview');
  await choose('#goal', 'lead');
  assert.equal(await count('#ideas article'), 0); assert.equal(await count('#ideas .idea-export'), 0); assert.equal(await disabled('#export'), true);
  await ownRequestsOnly('Preview', new Set(['', ...files.map(f => f.name)]));

  // The scoring page: score one idea, save it, start again and continue from the file.
  const keys = RUBRIC.map(r => r.key), checked = () => count('#scores input:checked');
  const openReview = async () => { await command('POST', session + '/url', { url: url + 'review.html' }); await until(async () => await count('#scores input') === keys.length * 3, 'The scoring page script did not start'); };
  await openReview();
  for (const key of keys) await click('#' + key + '2');
  assert.match(await text('#progressText'), /^1 of 39 /);
  const file = 'liftharrier-review-core-R1-progress.csv', saved = await download('#save', file);
  await capture('scoring'); await narrow('scoring');
  await openReview();
  assert.equal(await checked(), 0);
  if (browser === 'safari') {
    // Safari's driver cannot read a file that it chose, so pass the same contents as an in-memory file.
    // Choosing a real file in Safari stays a manual check.
    await run('const data = new DataTransfer(), input = document.querySelector("#load"); data.items.add(new File([arguments[0]], arguments[1], { type: "text/csv" })); input.files = data.files; input.dispatchEvent(new Event("change", { bubbles: true }))', saved, file);
  } else await command('POST', `${session}/element/${await element('#load')}/value`, { text: join(downloads, file) });
  await until(async () => await text('#status') === 'Progress file opened.', 'The progress file did not open');
  assert.match(await text('#progressText'), /^1 of 39 /);
  assert.equal(await text('#position'), 'Idea 2 of 39');
  await click('#previous');
  assert.equal(await checked(), keys.length);
  // This page has no icon, so a browser may ask its server for the usual one.
  await ownRequestsOnly('Scoring page', new Set(['review.html', 'favicon.ico']));

  if (requests) {
    await command('POST', session + '/url', { url: url + 'control.html' });
    await until(async () => requests.includes('http://outside.invalid/control.png'), 'The request log missed an outside request');
  }
  console.log(`${browser} ${created.capabilities.browserVersion}: drafts, all three exports, scoring, saving, continuing and narrow layout passed.${browser === 'safari' ? ' Not checked: choosing a real file, and the browser\'s own request log.' : ' The request log held only own files, and showed the outside control request.'}`);
} finally {
  socket?.close();
  if (session) await command('DELETE', session).catch(() => {});
  driver?.kill();
  server?.close();
  await rm(tmp, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
}
