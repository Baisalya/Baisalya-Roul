import { socialSurfaces } from './social-surfaces.mjs';

export const products = socialSurfaces.filter(item => item.route);
export const origin = 'https://baisalya.com';
export const softwareId = route => origin + '/' + route + '/#' + (route === 'sitesnap' ? 'source' : 'software');
export const author = { '@type': 'Person', '@id': origin + '/#person', name: 'Baishalya Roul',
  alternateName: ['Baisalya', 'Baisalya Roul', 'Baishalya'], url: origin + '/' };

const exhibits = {
  devdesk: ['devdesk/assets/img/graph-reference.jpg', 'Local knowledge graph in DevDesk',
    'Follow the links around a note to recover the test and the decision behind a release.',
    '/guides/devdesk-linked-notes.html', 'Try the linked notes exercise'],
  surveycam: ['surveycam/assets/watermark-map.png', 'SurveyCam map pin watermark sample',
    'Keep a location stamp with the field photo, then put the same viewpoint from two visits into a report.',
    '/surveycam/assets/sample-site-report.pdf', 'View a sample report (PDF)'],
  'shoppilot-erp': ['shoppilot-erp/assets/erp-laptop-mockup.webp', 'ShopPilot ERP on a laptop',
    'Follow a sale from the counter to the stock count. Practise with a three-product ledger before using your own records.',
    '/guides/stock-count.html', 'Reconcile a sample ledger'],
  'construction-erp': ['construction-erp/assets/images/dpr-guide-showcase.webp', 'Construction ERP daily progress reporting',
    'Connect daily site updates with project records and keep a reference for the next shift.',
    '/construction-erp/manual.html', 'Read the operations manual'],
  EduSheet: ['EduSheet/assets/images/edusheet-campaign-banner.png', 'EduSheet teacher workspace overview',
    'Prepare a short assessment, then use the skills behind incorrect answers to plan the next lesson.',
    '/guides/exit-ticket.html', 'Try a three-question assessment'],
  paperaid: ['paperaid/assets/paperaid-og.png', 'PaperAid document and photo tools',
    'Organise photos of receipts in reading order, check for missing slips and build a packet for review.',
    '/guides/receipt-packet.html', 'Plan a receipt packet'],
  'notivault-website': ['notivault-website/public/og-deleted-message.png', 'NotiVault notification history overview',
    'Review what an Android notification can preserve and why earlier messages may be unavailable.',
    '/guides/notification-history-limits.html', 'Check capture limits'],
  sitesnap: ['assets/images/sitesnap-logo.png', 'SiteSnap open-source field camera logo',
    'Explore the field camera project behind SurveyCam and practise matching a previous camera angle on a return visit.',
    '/guides/repeat-photo-points.html', 'Plan a repeat photograph'],
  'brightquest-kids': ['brightquest-kids/assets/images/brightquest-og.png', 'BrightQuest Kids learning app overview',
    'Explore the learning activities and check setup and support information for families.',
    '/brightquest-kids/support.html', 'Open family support'],
  'friction-atlas': ['friction-atlas/assets/img/bots/aster-01/wave-poster.webp', 'Aster companion in Friction Atlas',
    'Explore the companions for a habits and focus workspace. See how they respond to different session states.',
    '/friction-atlas/bots.html', 'Meet the companions'],
};

export const xml = s => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');

export function gallery(playlist) {
  const items = Object.entries(exhibits).map(([route, [image, caption, text, link, action]]) => {
    const product = products.find(item => item.route === route);
    if (!product) throw Error('Unregistered app gallery route ' + route);
    const name = route === 'shoppilot-erp' ? 'ShopPilot ERP' : product.name;
    const videos = playlist.filter(item => item.href === '/' + route + '/' && item.type === 'video');
    const logo = route === 'surveycam' ? 'assets/images/App_logo.png' : product.logo.replace(/^[^/]+\//, route === 'sitesnap' ? 'assets/' : route + '/');
    return { route, name, logo, image, caption, text, link, action, videos };
  });
  const title = 'Apps by Baishalya Roul (Baisalya) • Product gallery and demos';
  const summary = 'Explore DevDesk, SurveyCam, ShopPilot, EduSheet and more software by Baishalya Roul. See images, watch product demos and follow practical guides.';
  const collection = {
    '@context': 'https://schema.org', '@type': 'CollectionPage', url: origin + '/apps/',
    name: title, description: summary, author, isPartOf: { '@id': origin + '/#website' },
    mainEntity: { '@type': 'ItemList', itemListElement: items.map(({route, name, image, caption}, i) => ({
      '@type': 'ListItem', position: i + 1, item: { '@id': softwareId(route), name, url: origin + '/' + route + '/',
        image: { '@type': 'ImageObject', contentUrl: origin + '/' + image, caption } },
    })) },
  };
  const cards = items.map(({route, name, logo, image, caption, text, link, action, videos}) => `
    <article id="${route}">
      <a class="art" href="/${image}"><img src="/${image}" alt="${xml(caption)}" loading="lazy" decoding="async"></a>
      <div class="copy"><h2><a href="/${route}/"><img src="/${logo}" loading="lazy" alt="" width="36" height="36">${xml(name)} ↗</a></h2><p>${xml(text)}</p>
      <a href="${link}">${xml(action)}</a>
      ${videos.length ? `<details><summary>Watch demos (${videos.length})</summary>${videos.map(v => `
        <a class="movie" href="${xml(v.src)}"><img src="${xml(v.poster)}" loading="lazy" alt="${xml(name)} video preview">
        <span lang="${xml(v.lang)}">${xml(v.title)}</span><small>${v.lang === 'hi' ? 'Hindi' : 'English'} ▷</small></a>`).join('')}</details>` : ''}
      </div>
    </article>`).join('');
  return `<!doctype html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title}</title><meta name="description" content="${summary}"><meta name="author" content="Baishalya Roul">
<link rel="stylesheet" href="/guides/guides.css"><link rel="stylesheet" href="/assets/app-gallery.css">
<script type="application/ld+json">${JSON.stringify(collection)}</script>
</head><body>
<a class="skip" href="#main">Skip to content</a>
<header><div class="wrap header-inner"><a class="brand" href="/"><img src="/assets/brand/br-mark-192.png" width="44" height="44" alt="">Baisalya</a>
<nav aria-label="Main"><a href="/guides/">Tools &amp; guides</a><a href="/journal/">Journal</a><a href="/brand/">Official photos</a></nav></div></header>
<main id="main" class="wrap"><div class="hero"><span class="eyebrow">Product gallery</span><h1>Apps by <a rel="author" href="/">Baishalya Roul</a></h1>
<p class="lede">Open an image for a closer look. Select the app name for platform availability, release details and official downloads.</p>
<nav aria-label="Jump to app">${items.map(i=>`<a href="#${i.route}">${xml(i.name)}</a>`).join('')}</nav></div>
<div class="gallery">${cards}</div></main>
<footer><div class="wrap"><a href="/">Baishalya Roul · Baisalya</a><a href="/privacy.html">Privacy</a></div></footer>
</body></html>`;
}
