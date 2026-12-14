// Builds the GoMo Journal: journal/index.html, journal/<slug>.html and journal/feed.xml from tools/journal-posts.mjs.
// Static HTML on purpose: Google (Search and Discover) reads it without running any JavaScript.
//   node tools/build_journal.mjs      (part of `npm run build` / `npm run deploy:shop`)
import { writeFileSync, mkdirSync, rmSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { POSTS, AUTHOR } from './journal-posts.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SITE = 'https://gomo.earthenbeauty.in';
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = (d) => new Date(d + 'T00:00:00+05:30').toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Kolkata' });
const img = (p, size) => `/assets/journal/${p.image}-${size === 'lg' ? '1600.jpg' : '800.webp'}`;
const posts = [...POSTS].sort((a, b) => (a.date < b.date ? 1 : -1));
const ld = (o) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`;

const head = ({ title, desc, url, image, type = 'website', extra = '' }) => `<!-- Designed & Developed by BotB · https://botb.cloud -->
<!doctype html>
<html lang="en-IN">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(desc)}" />
  <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1" />
  <meta name="keywords" content="evil eye candle, scented candle India, aromatherapy candle, nazar candle, evil eye charm, wardrobe freshener, lavender linen mist, pillow mist, handmade candles Kolkata, candle gift set, Diwali gifts, housewarming gift" />
  <meta name="geo.region" content="IN-WB" />
  <meta name="geo.placename" content="Kolkata, West Bengal, India" />
  <meta name="geo.position" content="22.5726;88.3639" />
  <meta name="ICBM" content="22.5726, 88.3639" />
  <script src="/assets/analytics.js"></script>
  <link rel="canonical" href="${url}" />
  <link rel="alternate" type="application/rss+xml" title="GoMo Journal" href="${SITE}/journal/feed.xml" />
  <meta property="og:site_name" content="GoMo Candles" />
  <meta property="og:type" content="${type}" />
  <meta property="og:title" content="${esc(title)}" />
  <meta property="og:description" content="${esc(desc)}" />
  <meta property="og:url" content="${url}" />
  <meta property="og:image" content="${image}" />
  <meta property="og:image:width" content="1600" />
  <meta property="og:image:height" content="900" />
  <meta property="og:locale" content="en_IN" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${esc(title)}" />
  <meta name="twitter:description" content="${esc(desc)}" />
  <meta name="twitter:image" content="${image}" />
  <meta name="theme-color" content="#1d1915" />
  <link rel="icon" href="/favicon.ico" sizes="any" />
  <link rel="icon" href="/assets/brand/favicon.svg" type="image/svg+xml" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Oswald:wght@600;700&family=DM+Sans:opsz,wght@9..40,400;9..40,600&display=swap" rel="stylesheet" media="print" onload="this.media='all'" />
  <link rel="stylesheet" href="/journal/journal.css" />
  ${extra}
</head>`;

const top = `<header class="j-top"><a href="/" class="j-brand"><img src="/assets/brand/gomo-logo.svg" alt="GoMo Candles" width="40" height="40"></a>
  <nav><a href="/shop">Shop</a><a href="/journal/">Journal</a><a href="/story/">Our Story</a></nav></header>`;
const foot = `<footer class="j-foot"><p>GoMo Candles · A brand by Earthen Beauty, Kolkata</p><p><a href="/shop">Shop</a> · <a href="/journal/">Journal</a> · <a href="/shipping-policy">Shipping</a> · <a href="/privacy-policy">Privacy</a></p></footer>`;
const card = (p) => `<a class="j-card" href="/journal/${p.slug}">
    <img src="${img(p)}" alt="${esc(p.imageAlt)}" width="800" height="450" loading="lazy" decoding="async">
    <span class="j-cat">${esc(p.category)} · ${p.readMins} min read</span><h3>${esc(p.title)}</h3><p>${esc(p.description)}</p></a>`;

const outDir = join(ROOT, 'journal');
if (existsSync(outDir)) for (const f of ['index.html', 'feed.xml', ...POSTS.map((p) => p.slug + '.html')]) rmSync(join(outDir, f), { force: true });
mkdirSync(outDir, { recursive: true });

// ---------------- articles
for (const p of posts) {
  const url = `${SITE}/journal/${p.slug}`;
  const image = SITE + img(p, 'lg');
  const article = {
    '@context': 'https://schema.org', '@type': 'BlogPosting', headline: p.title, description: p.description,
    image: [image], datePublished: p.date + 'T09:00:00+05:30', dateModified: (p.updated || p.date) + 'T09:00:00+05:30',
    author: { '@type': 'Person', name: AUTHOR.name, jobTitle: 'Founder', worksFor: { '@type': 'Organization', name: 'Earthen Beauty' } },
    publisher: { '@type': 'Organization', name: 'GoMo Candles', logo: { '@type': 'ImageObject', url: `${SITE}/assets/brand/icon-512.png` } },
    mainEntityOfPage: url, articleSection: p.category, inLanguage: 'en-IN',
  };
  const crumbs = { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: SITE + '/' },
    { '@type': 'ListItem', position: 2, name: 'Journal', item: SITE + '/journal/' },
    { '@type': 'ListItem', position: 3, name: p.title, item: url },
  ] };
  const more = posts.filter((x) => x.slug !== p.slug).slice(0, 3);
  const html = `${head({ title: p.seoTitle || `${p.title} · GoMo Journal`, desc: p.description, url, image, type: 'article',
    extra: `<meta property="article:published_time" content="${p.date}T09:00:00+05:30" />\n  <meta property="article:author" content="${esc(AUTHOR.name)}" />\n  <meta property="article:section" content="${esc(p.category)}" />\n  <link rel="preload" as="image" href="${img(p, 'lg')}" fetchpriority="high" />\n  ${ld(article)}\n  ${ld(crumbs)}` })}
<body>
${top}
<main class="j-wrap">
  <nav class="j-crumbs" aria-label="Breadcrumb"><a href="/">Home</a> / <a href="/journal/">Journal</a></nav>
  <article class="j-article">
    <p class="j-cat">${esc(p.category)} · ${p.readMins} min read</p>
    <h1>${esc(p.title)}</h1>
    <p class="j-lead">${esc(p.description)}</p>
    <p class="j-by">By <b>${esc(AUTHOR.name)}</b>, ${esc(AUTHOR.role)} · <time datetime="${p.date}">${fmt(p.date)}</time></p>
    <figure class="j-hero"><img src="${img(p, 'lg')}" alt="${esc(p.imageAlt)}" width="1600" height="900" fetchpriority="high" decoding="async"></figure>
    <div class="j-body">${p.body}</div>
    <aside class="j-cta"><div><b>Bring the ritual home</b><span>Handcrafted in Kolkata · free delivery when you pay online</span></div><a class="j-btn" href="${p.product.href}">${esc(p.product.label)} →</a></aside>
  </article>
  <section class="j-more"><h2>More from the Journal</h2><div class="j-grid">${more.map(card).join('')}</div></section>
</main>
${foot}
</body>
</html>
`;
  writeFileSync(join(outDir, p.slug + '.html'), html);
}

// ---------------- index
const indexUrl = `${SITE}/journal/`;
const list = { '@context': 'https://schema.org', '@type': 'Blog', name: 'GoMo Journal', url: indexUrl,
  description: 'Candle care, calm evening rituals, the meaning of the Evil Eye and thoughtful gifting, from GoMo Candles in Kolkata.',
  blogPost: posts.map((p) => ({ '@type': 'BlogPosting', headline: p.title, url: `${SITE}/journal/${p.slug}`, datePublished: p.date, image: SITE + img(p, 'lg') })) };
writeFileSync(join(outDir, 'index.html'), `${head({ title: 'GoMo Journal: Candle Care, Calm Rituals & the Evil Eye', desc: list.description, url: indexUrl, image: SITE + img(posts[0], 'lg'), extra: ld(list) })}
<body>
${top}
<main class="j-wrap">
  <header class="j-intro"><p class="j-cat">The GoMo Journal</p><h1>Small rituals for calmer days</h1><p class="j-lead">${esc(list.description)}</p></header>
  <div class="j-grid j-grid-lg">${posts.map(card).join('')}</div>
</main>
${foot}
</body>
</html>
`);

// ---------------- RSS (lets Google and readers "follow" the Journal)
const rss = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:media="http://search.yahoo.com/mrss/">
<channel>
  <title>GoMo Journal</title><link>${indexUrl}</link><description>${esc(list.description)}</description><language>en-in</language>
  <atom:link href="${SITE}/journal/feed.xml" rel="self" type="application/rss+xml" />
${posts.map((p) => `  <item><title>${esc(p.title)}</title><link>${SITE}/journal/${p.slug}</link><guid>${SITE}/journal/${p.slug}</guid>
    <pubDate>${new Date(p.date + 'T09:00:00+05:30').toUTCString()}</pubDate><description>${esc(p.description)}</description>
    <media:content url="${SITE + img(p, 'lg')}" medium="image" width="1600" height="900" /></item>`).join('\n')}
</channel>
</rss>
`;
writeFileSync(join(outDir, 'feed.xml'), rss);
console.log(`journal: ${posts.length} posts + index + feed`);
