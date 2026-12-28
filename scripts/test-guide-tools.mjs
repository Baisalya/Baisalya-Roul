import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { coordinate, formatDMS, photoPDF } from '../guides/tool-core.js';
import QRCode from '../guides/vendor/qr.js';
import { tools, workshops, engineering } from './practical-guides.mjs';

assert.equal(coordinate('20 15 36 N', 'lat'), 20.26);
assert.equal(coordinate('0° 15′ 0″ S', 'lat'), -0.25);
assert.equal(coordinate('180 0 0 W', 'lon'), -180);
assert.equal(formatDMS(12.9999999, 'lat'), '13° 0′ 0.00″ N');
for (const invalid of ['91', '90 1 0 N', '22 60 0 S', '20 0 60 N', '11 21 3 E', 'NaN', '']) {
  assert.throws(() => coordinate(invalid, 'lat'));
}
for (const length of [1, 32, 500]) {
  const code = new QRCode(-1, 0);
  code.addData('a'.repeat(length));
  code.make();
  assert.equal(code.getModuleCount() % 4, 1);
  assert(code.isDark(0, 0));
}

const jpeg = new Blob([await readFile('devdesk/assets/img/graph-reference.jpg')]);
const pdf = photoPDF([{ width: 1916, height: 1017, jpeg }, { width: 1916, height: 1017, jpeg }]);
const bytes = Buffer.from(await pdf.arrayBuffer()).toString('latin1');
const start = Number(bytes.match(/startxref\s+(\d+)\s+%%EOF\s*$/)[1]);
const rows = bytes.slice(start).split('\n');
assert.deepEqual(rows.slice(0, 2), ['xref', '0 9']);
for (let i = 1; i <= 8; i++) {
  const offset = Number(rows[i + 2].slice(0, 10));
  assert(bytes.startsWith(i + ' 0 obj', offset));
}
const hub = await readFile('guides/index.html', 'utf8');
const sitemap = await readFile('sitemap-pages.xml', 'utf8');
for (const item of [...tools, ...workshops, ...engineering]) {
  const file = item.slug + '.html';
  const page = (await readFile('guides/' + file, 'utf8')).replaceAll('\r\n', '\n');
  assert(hub.includes('href="' + file + '"') && sitemap.includes('/guides/' + file + '</loc>'), file);
  assert(page.includes(item.body) && page.includes(item.tool), file);
  assert(!page.includes('data-ad-unit'), file);
  if (item.tool) assert(page.includes('type="module" src="/guides/tools.js"'), file);
}
console.log('Guide discovery, GPS bounds, QR generation and PDF byte offsets passed.');
