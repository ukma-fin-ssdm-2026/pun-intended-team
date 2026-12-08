// Written with the help of Claude
// PERF-002: Largest Contentful Paint of the web app's catalog on 10 Mbit/s, with an empty HTTP cache on each run.
// REFRESH_TOKEN=<nearby.refreshToken of a signed-in account> npm start
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import puppeteer from 'puppeteer-core';
import lighthouse from 'lighthouse';
import desktopConfig from 'lighthouse/core/config/desktop-config.js';

const WEB_URL = process.env.WEB_URL || 'https://nearbystaging.app/';
const RUNS = Number(process.env.RUNS || 10);
const CHROME_PATH = process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const REFRESH_TOKEN = process.env.REFRESH_TOKEN;

if (!REFRESH_TOKEN) {
  console.error('REFRESH_TOKEN is not set: sign in on the web app and copy nearby.refreshToken from its localStorage');
  process.exit(1);
}

const config = {
  ...desktopConfig,
  settings: {
    ...desktopConfig.settings,
    onlyCategories: ['performance'],
    // Keeps the session in localStorage; the HTTP cache is cleared before each run instead.
    disableStorageReset: true,
    throttlingMethod: 'devtools',
    throttling: {
      rttMs: 40,
      requestLatencyMs: 40,
      throughputKbps: 10 * 1024,
      downloadThroughputKbps: 10 * 1024,
      uploadThroughputKbps: 10 * 1024,
      cpuSlowdownMultiplier: 1,
    },
  },
};

const out = fs.mkdtempSync(path.join(os.tmpdir(), 'catalog-lcp-'));
const browser = await puppeteer.launch({
  executablePath: CHROME_PATH,
  headless: true,
  userDataDir: path.join(out, 'chrome-profile'),
  defaultViewport: null,
});
const page = await browser.newPage();

// Without a session the app opens the onboarding, and the guest choice is not kept across a reload.
await page.goto(WEB_URL, { waitUntil: 'networkidle0' });
await page.evaluate((token) => localStorage.setItem('nearby.refreshToken', token), REFRESH_TOKEN);
await page.goto(WEB_URL, { waitUntil: 'networkidle0' });
if (new URL(page.url()).pathname !== '/') {
  await browser.close();
  console.error(`The app opened ${page.url()}, not the catalog: is the refresh token valid?`);
  process.exit(1);
}

const cdp = await page.createCDPSession();
const results = [];
for (let run = 1; run <= RUNS; run++) {
  await cdp.send('Network.clearBrowserCache');
  const { lhr } = await lighthouse(WEB_URL, { output: 'json' }, config, page);
  fs.writeFileSync(path.join(out, `run-${run}.json`), JSON.stringify(lhr));
  const requests = lhr.audits['network-requests'].details.items;
  const events = requests.find((r) => r.url.includes('/api/v1/events?') && r.resourceType === 'Fetch');
  const element = lhr.audits['lcp-breakdown-insight'].details?.items?.find((item) => item.type === 'node');
  const result = {
    run,
    url: lhr.finalDisplayedUrl,
    fcpMs: Math.round(lhr.audits['first-contentful-paint'].numericValue),
    lcpMs: Math.round(lhr.audits['largest-contentful-paint'].numericValue),
    eventsMs: events && [Math.round(events.networkRequestTime), Math.round(events.networkEndTime)],
    lcpElement: element?.snippet.slice(0, 80),
  };
  results.push(result);
  console.log(JSON.stringify(result));
}
await browser.close();

const lcp = results.map((r) => r.lcpMs).sort((a, b) => a - b);
console.log(`LCP: median ${lcp[Math.floor((lcp.length - 1) / 2)]} ms, slowest ${lcp.at(-1)} ms`);
console.log(`Lighthouse reports: ${out}`);
