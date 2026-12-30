import { readFileSync, readdirSync } from 'node:fs';
import assert from 'node:assert/strict';
import { changes } from './indexnow.mjs';
import { origin, products, softwareId } from './app-gallery.mjs';

const files = new Set(readdirSync('dist', { recursive: true }).map(f => f.replaceAll('\\', '/')));
const read = file => readFileSync('dist/' + file, 'utf8');
const locations = xml => [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]);
const parsePath = url => {
  assert(url.startsWith(origin + '/'), 'External URL in sitemap: ' + url);
  const name = decodeURIComponent(new URL(url).pathname.slice(1));
  const file = url.endsWith('/') ? name + 'index.html' : name;
  assert(files.has(file), 'Missing or wrong-case asset: ' + url);
  return file;
};
const { key, pages } = JSON.parse(read('search-catalogue.json'));
assert.equal(read(key + '.txt').trim(), key);
const sitemaps = locations(read('sitemap.xml')).map(parsePath);
assert(sitemaps.includes('sitemap-images.xml'));
const listed = sitemaps.filter(name => name !== 'sitemap-images.xml').flatMap(name => locations(read(name)));
const indexable = new Set();
const titles = new Set();
const feed = read('feed.xml');
const feedEntries = new Set([...feed.matchAll(/<guid>([^<]+)<\/guid>/g)].map(m => m[1]));
const expectedPosts = new Set();
for (const file of [...files].filter(f => f.endsWith('.html'))) {
  const html = read(file);
  if (/name="robots" content="noindex/i.test(html)) {
    assert(file.endsWith('/404.html') || /http-equiv=["']refresh/i.test(html), 'Unexpected noindex: ' + file);
    continue;
  }
  const url = origin + '/' + file.replace(/(^|\/)index\.html$/, '$1');
  indexable.add(url);
  const title = html.match(/<title>([^<]+)<\/title>/i)?.[1]?.trim();
  assert(title && !titles.has(title), 'Missing or duplicate title: ' + file);
  titles.add(title);
  assert(html.includes(`rel="canonical" href="${url}"`), 'Canonical mismatch: ' + file);
  assert(html.includes('max-image-preview:large') && !/noimageindex/i.test(html), 'Preview blocked: ' + file);
  assert(/<meta\b(?=[^>]*name="description")(?=[^>]*content="[^"]+")[^>]*>/i.test(html), 'Missing description: ' + file);
  if (/^(guides|journal)\/(?!index\.html)/.test(file)) {
    expectedPosts.add(url);
    const [section, slug] = file.split('/');
    assert(read(section + '/index.html').includes(slug), 'Unlinked post: ' + file);
  }
}
assert.deepEqual(feedEntries, expectedPosts, 'Every article must be in the feed');
assert.equal(listed.length, new Set(listed).size, 'Duplicate page URL in sitemaps');
assert.deepEqual(new Set(listed), indexable, 'Update the sitemap for added or removed pages');
assert.deepEqual(new Set(Object.keys(pages)), indexable);
const images = read('sitemap-images.xml');
const imagePages = new Set(locations(images));
for (const page of imagePages) assert(indexable.has(page), 'Image attached to a noncanonical page: ' + page);
for (const [, src] of images.matchAll(/<image:loc>([^<]+)<\/image:loc>/g)) parsePath(src);
const gallery = read('apps/index.html');
assert(read('index.html').split('</head>')[0].includes('<meta name="msvalidate.01" content="23301A7798D979154FB44F50F713746D" />'),
  'Missing Bing Webmaster Tools verification tag on the homepage');
assert(read('index.html').includes('href="/apps/"'));
for (const [, url] of gallery.matchAll(/(?:href|src)="(\/[^"]+)"/g)) parsePath(origin + url);
for (const { route } of products) {
  const html = read(route + '/index.html');
  assert(html.includes(softwareId(route)) && html.includes(origin + '/#person'), 'Missing app identity: ' + route);
  assert(gallery.includes(`href="/${route}/"`), 'Missing app link: ' + route);
  assert(imagePages.has(origin + '/' + route + '/'), 'No product image entry: ' + route);
}
const [a,b,c,d] = Object.keys(pages);
assert.deepEqual(changes({[a]:1,[b]:1,[c]:1},{[a]:1,[b]:2,[d]:1}), [b,c,d]);
assert.throws(() => changes({}, {'https://example.org/':1}));
assert.throws(() => changes({}, {[origin + '/404.html']:1}));
assert.throws(() => changes({}, {[origin + '/?test']:1}));
assert.deepEqual(changes(pages,pages), []);
assert.equal(changes({},pages).length, listed.length);
console.log(`Search checks passed for ${listed.length} pages, ${products.length} apps and ${feedEntries.size} posts.`);
