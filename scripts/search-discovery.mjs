import { readFile, readdir, writeFile, mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { origin, products, gallery, author, softwareId, xml } from './app-gallery.mjs';
import { socialImagePath } from './social-surfaces.mjs';

const ld = /(<script\b[^>]*type=["']application\/ld\+json["'][^>]*>)([\s\S]*?)(<\/script>)/gi;
const key = '4c94e06b7ec06fba15746f9423cd80ac'; // Public IndexNow site verification file
const text = (dir, name) => readFile(join(dir, name), 'utf8');
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const jsonNodes = data => data['@graph'] ?? [data];
const appTypes = new Set(['SoftwareApplication', 'MobileApplication', 'SoftwareSourceCode']);

export async function writeGallery(root) {
  const home = await text(root, 'index.html');
  const list = JSON.parse(home.match(/id="app-promo-playlist">([\s\S]*?)<\/script>/)[1]);
  await mkdir(join(root, 'apps'), { recursive: true });
  await writeFile(join(root, 'apps/index.html'), gallery(list));
}

// Tie product pages to the same author and identifiers as the portfolio.
// Do not rewrite the homepage, official photo or article graphs.
function identifyApp(html, product) {
  const url = origin + '/' + product.route + '/';
  let matched = false;
  const result = html.replace(ld, (tag, start, source, end) => {
    const data = JSON.parse(source);
    const app = jsonNodes(data).find(item => appTypes.has(item['@type']));
    if (!app) return tag;
    matched = true;
    app['@id'] = softwareId(product.route);
    app.url = url;
    app.author = { ...app.author, ...author };
    app.isPartOf = { '@id': origin + '/#website' };
    app.image ||= origin + '/' + socialImagePath(product);
    return start + JSON.stringify(data).replaceAll('<', '\\u003c') + end;
  });
  if (!matched) throw Error('Missing product structured data on ' + url);
  return result;
}

function imageList(html, page, product) {
  const images = new Set();
  const add = source => {
    if (!source || !/\.(webp|png|avif|jpe?g|gif)(?:\?|$)/i.test(source)) return;
    const u = new URL(source, page);
    if (u.origin !== origin || /\/(?:apple-touch-icon|favicon|google-play-store-badge|linkedin|br-mark-192)\b/.test(u.pathname)) return;
    // Keep the name search focused on personal photos. The gallery lists app media.
    if (page === origin + '/' && !u.pathname.startsWith('/assets/social/baishalya-') &&
        !u.pathname.startsWith('/assets/images/baishalya-')) return;
    if (!product && page !== origin + '/apps/' && /\/devdesk-logo-\d+\.png$/.test(u.pathname)) return;
    images.add(u.origin + u.pathname);
  };
  for (const [tag] of html.matchAll(/<(?:img|video|source)\b[^>]*>/gi)) {
    for (const [, source] of tag.matchAll(/\s(?:src|poster|data-src)=["']([^"']+)["']/gi)) add(source);
    const set = tag.match(/\ssrcset=["']([^"']+)["']/i)?.[1];
    if (set) for (const candidate of set.split(',')) add(candidate.trim().split(/\s+/)[0]);
  }
  for (const [, src] of html.matchAll(/"poster"\s*:\s*"(\/assets\/app-promos\/[^"]+)"/g)) add(src);
  if (product) {
    add('/' + socialImagePath(product));
    for (const [, , raw] of html.matchAll(ld)) {
      const app = jsonNodes(JSON.parse(raw)).find(item => appTypes.has(item['@type']));
      if (typeof app?.image === 'string') add(app.image);
    }
  }
  if (product?.route === 'surveycam') {
    for (const [, name] of html.matchAll(/data-template="([\w-]+)"/g)) add('assets/watermark-' + name + '.png');
    add('assets/site-progress.jpg');
  }
  return [...images].sort();
}

function feed(posts) {
  posts.sort((a, b) => b.date.localeCompare(a.date) || a.url.localeCompare(b.url));
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
<channel><title>Baishalya Roul · Guides and engineering journal</title>
<link>${origin}/</link><description>Software guides, practical examples and engineering notes from Baisalya.</description>
<language>en</language><atom:link href="${origin}/feed.xml" rel="self" type="application/rss+xml"/>
${posts.map(p => `<item><title>${xml(p.title)}</title><link>${xml(p.url)}</link><guid>${xml(p.url)}</guid><pubDate>${new Date(p.date).toUTCString()}</pubDate><description>${xml(p.description)}</description></item>`).join('\n')}
</channel></rss>
`;
}

export async function publishDiscovery(root) {
  const files = (await readdir(root, {recursive: true})).map(p => p.replaceAll('\\', '/')).sort();
  const posts = [], blocks = [], fingerprints = {};
  const digests = new Map();
  await writeFile(join(root, key + '.txt'), key + '\n');
  for (const file of files.filter(name => name.endsWith('.html'))) {
    let html = await text(root, file);
    if (/name="robots" content="noindex/i.test(html)) continue;
    const url = origin + '/' + file.replace(/(^|\/)index\.html$/, '$1');
    const product = products.find(p => file === p.route + '/index.html');
    if (product) {
      html = identifyApp(html, product);
      const map = product.route + '/sitemap.xml';
      const source = await text(root, map);
      // The product identity markup changed on this date. Keep newer editorial dates.
      const updated = source.replace(/<url>[\s\S]*?<\/url>/g, block => block.includes('<loc>' + url + '</loc>')
        ? block.replace(/<lastmod>(\d{4}-\d{2}-\d{2})<\/lastmod>/, (tag, date) =>
            date < '2026-12-30' ? '<lastmod>2026-12-30</lastmod>' : tag)
        : block);
      if (source !== updated) await writeFile(join(root, map), updated);
    }
    if (/^(guides|journal)\/(?!index\.html)/.test(file)) {
      const article = [...html.matchAll(ld)].flatMap(m => jsonNodes(JSON.parse(m[2])))
        .find(n => ['Article', 'BlogPosting'].includes(n['@type']));
      if (!article?.headline || !article.description || !Number.isFinite(Date.parse(article.datePublished)))
        throw Error('Missing article data for feed: ' + file);
      posts.push({ title: article.headline, description: article.description, date: article.datePublished, url });
    }
    if (file === 'index.html' || /^(journal|guides|apps)\//.test(file)) {
      html = html.replace('</head>', '<link rel="alternate" type="application/rss+xml" title="Baisalya guides and journal" href="/feed.xml">\n</head>');
    }
    await writeFile(join(root, file), html);
    const images = imageList(html, url, product);
    if (images.length) blocks.push(`  <url><loc>${xml(url)}</loc>
${images.map(src => `    <image:image><image:loc>${xml(src)}</image:loc></image:image>`).join('\n')}
  </url>`);
    const checksums = [];
    for (const image of images) {
      const name = decodeURIComponent(new URL(image).pathname.slice(1));
      if (!files.includes(name)) throw Error(`Missing image ${name} on ${file}`);
      if (!digests.has(name)) digests.set(name, hash(await readFile(join(root, name))));
      checksums.push([image, digests.get(name)]);
    }
    fingerprints[url] = hash(JSON.stringify([html.replaceAll('\r\n','\n'), checksums]));
  }
  await writeFile(join(root, 'feed.xml'), feed(posts));
  await writeFile(join(root, 'sitemap-images.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${blocks.join('\n')}
</urlset>
`);
  await writeFile(join(root, 'search-catalogue.json'), JSON.stringify({ key, pages: fingerprints }, null, 2) + '\n');
  console.log(`Discovery: ${Object.keys(fingerprints).length} pages, ${digests.size} images on ${blocks.length} pages, ${posts.length} feed items.`);
}
