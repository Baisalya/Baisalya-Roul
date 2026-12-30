import { appendFile, readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { setTimeout as wait } from 'node:timers/promises';

const site = 'https://baisalya.com';
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const publicPage = url => {
  const parsed = new URL(url);
  if (parsed.origin !== site || url !== site + parsed.pathname ||
      !/^\/(?:[\w-]+\/)*(?:[\w.-]+\.html)?$/.test(parsed.pathname) || /\/(?:404|index)\.html$/.test(url)) {
    throw Error('Noncanonical IndexNow target: ' + url);
  }
  return url;
};

export function changes(previous, current) {
  return [...new Set([...Object.keys(previous), ...Object.keys(current)])]
    .filter(url => previous[url] !== current[url]).map(publicPage);
}

async function live(file) {
  return fetch(site + '/' + file + '?release=' + Date.now(), {
    redirect: 'error', signal: AbortSignal.timeout(15000), cache: 'no-store',
  });
}

async function prepare() {
  const data = await readFile('dist/search-catalogue.json');
  const current = JSON.parse(data);
  const response = await live('search-catalogue.json');
  let urls;
  if (response.ok) {
    const previous = await response.json();
    if (!previous.pages || !Object.keys(previous.pages).length) throw Error('Invalid previous catalogue');
    urls = changes(previous.pages, current.pages);
  } else if (response.status === 404) {
    // First deployment only. Compare against the actual previous build to avoid submitting unchanged pages.
    const oldRelease = await live('release-manifest.json');
    if (!oldRelease.ok) throw Error('Previous manifest unavailable');
    const before = new Map((await oldRelease.json()).files.map(f => [f.path, f.sha256]));
    const after = new Map(JSON.parse(await readFile('dist/release-manifest.json', 'utf8')).files.map(f => [f.path, f.sha256]));
    urls = Object.keys(current.pages).map(publicPage).filter(url => {
      const file = url.slice(site.length + 1) + (url.endsWith('/') ? 'index.html' : '');
      return before.get(file) !== after.get(file);
    });
  } else throw Error('Cannot compare old site: ' + response.status);
  const plan = JSON.stringify({ digest: digest(data), urls });
  if (process.env.GITHUB_OUTPUT) await appendFile(process.env.GITHUB_OUTPUT, 'plan=' + plan + '\n');
  console.log(`IndexNow plan: ${urls.length} changed pages`);
}

async function send() {
  const plan = JSON.parse(process.env.INDEXNOW_PLAN);
  const urlList = plan.urls.map(publicPage);
  if (!urlList.length) return console.log('No public page changes. Skipping IndexNow.');
  if (urlList.length > 10000) throw Error('Split IndexNow request before submission');
  // Wait for Pages to serve this exact release before contacting participating engines.
  for (let attempt = 0; attempt < 6; attempt++) {
    if (attempt) await wait(10000);
    const response = await live('search-catalogue.json');
    if (!response.ok) continue;
    const bytes = Buffer.from(await response.arrayBuffer());
    if (digest(bytes) !== plan.digest) continue;
    const {key} = JSON.parse(bytes);
    if (!/^[a-f0-9]{32}$/.test(key)) throw Error('Invalid public verification key');
    const proof = await live(key + '.txt');
    if (!proof.ok || (await proof.text()).trim() !== key) continue;
    const result = await fetch('https://api.indexnow.org/indexnow', {
      method: 'POST', headers: {'Content-Type': 'application/json; charset=utf-8'},
      signal: AbortSignal.timeout(25000), redirect: 'error',
      body: JSON.stringify({host: 'baisalya.com', key, keyLocation: site + '/' + key + '.txt', urlList}),
    });
    if (![200, 202].includes(result.status)) throw Error('IndexNow HTTP ' + result.status + ' ' + (await result.text()).slice(0,200));
    console.log(`IndexNow HTTP ${result.status} for ${urlList.length} pages. Receipt does not confirm indexing.`);
    return;
  }
  throw Error('Current release or public verification file unavailable. No submission sent.');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (process.argv[2] === 'prepare') await prepare();
  else if (process.argv[2] === 'send') await send();
  else throw Error('Specify prepare or send');
}
