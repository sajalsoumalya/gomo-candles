// "HOW ARE YOU?" campaign share images (square link preview + square feed post).
//   node tools/build_campaign_og.mjs
// Output: assets/og/how-are-you-1200x1200.jpg (og:image), assets/social/how-are-you-post-1080x1080.jpg (Instagram/Facebook post)
import { writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { launch } from './cdp.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const file = (p) => 'file://' + join(ROOT, p);

const html = (S) => `<!doctype html><html><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Oswald:wght@600&family=DM+Sans:wght@400;500&family=Cormorant+Garamond:ital,wght@1,500&display=swap" rel="stylesheet">
<style>
*{margin:0;padding:0;box-sizing:border-box}
body{width:${S}px;height:${S}px;overflow:hidden;background:#120d09;color:#fbf8f4;font-family:'DM Sans',sans-serif;position:relative}
.g1{position:absolute;width:${S * 1.1}px;height:${S * 1.1}px;left:-${S * .45}px;top:-${S * .5}px;border-radius:50%;background:radial-gradient(circle,rgba(185,166,224,.42),transparent 62%)}
.g2{position:absolute;width:${S}px;height:${S}px;right:-${S * .42}px;bottom:-${S * .45}px;border-radius:50%;background:radial-gradient(circle,rgba(196,122,72,.55),transparent 62%)}
.wrap{position:absolute;inset:0;padding:${S * .075}px;display:flex;flex-direction:column}
.top{display:flex;justify-content:space-between;align-items:center}
.brand{display:flex;align-items:center;gap:${S * .012}px;font:600 ${S * .03}px Oswald;letter-spacing:.04em}
.brand img{width:${S * .045}px;height:${S * .045}px;filter:invert(1)}
.tag{font:600 ${S * .022}px Oswald;letter-spacing:.18em;color:#e9b86a}
.main{display:flex;gap:${S * .05}px;align-items:center;flex:1}
.txt{flex:1.15}
.chat{display:flex;flex-direction:column;gap:${S * .012}px;margin-bottom:${S * .035}px}
.b{font-size:${S * .024}px;padding:${S * .012}px ${S * .02}px;border-radius:${S * .022}px;width:max-content}
.b1{background:rgba(255,255,255,.12);border-bottom-left-radius:6px}
.b2{background:#3a5f8f;border-bottom-right-radius:6px;margin-left:${S * .08}px;text-decoration:line-through;text-decoration-color:rgba(255,255,255,.7);opacity:.85}
h1{font:600 ${S * .105}px/0.95 Oswald;text-transform:uppercase}
em{display:block;font:italic 500 ${S * .1}px/1.05 'Cormorant Garamond';color:#e9b86a;text-transform:none}
.line{text-wrap:balance;font:italic 500 ${S * .034}px 'Cormorant Garamond';color:#b9a6e0;margin-top:${S * .03}px}
.ph{flex:1;aspect-ratio:3/4;border-radius:${S * .03}px;overflow:hidden;position:relative;box-shadow:0 ${S * .03}px ${S * .06}px -${S * .03}px rgba(0,0,0,.9)}
.ph img{width:100%;height:100%;object-fit:cover}
.ph:after{content:"";position:absolute;inset:0;background:linear-gradient(transparent 55%,rgba(12,8,5,.85))}
.ph p{position:absolute;left:${S * .022}px;right:${S * .022}px;bottom:${S * .022}px;z-index:1;font:italic 500 ${S * .026}px/1.2 'Cormorant Garamond'}
.foot{display:flex;justify-content:space-between;align-items:center;border-top:1px solid rgba(251,248,244,.22);padding-top:${S * .03}px}
.cta{background:#9c5530;border-radius:999px;padding:${S * .015}px ${S * .03}px;font:500 ${S * .022}px 'DM Sans'}
.url{font-size:${S * .02}px;opacity:.7}
</style></head><body>
<div class="g1"></div><div class="g2"></div>
<div class="wrap">
  <div class="top"><div class="brand"><img src="${file('assets/brand/gomo-logo.svg')}">GoMo</div><div class="tag">#BEYONDIMFINE</div></div>
  <div class="main">
    <div class="txt">
      <div class="chat"><div class="b b1">Hey! How are you? 😊</div><div class="b b2">I'm fine 🙂</div></div>
      <h1>How are you?<em>No, really.</em></h1>
      <p class="line">Everyone asks. Nobody really knows.</p>
    </div>
    <div class="ph"><img src="${file('assets/img/candle-desk-800.webp')}"><p>A little ritual. A little time. A little more you.</p></div>
  </div>
  <div class="foot"><span class="cta">Take the 2-minute check-in</span><span class="url">gomo.earthenbeauty.in/how-are-you</span></div>
</div></body></html>`;

const b = await launch();
for (const [S, out] of [[1200, 'assets/og/how-are-you-1200x1200.jpg'], [1080, 'assets/social/how-are-you-post-1080x1080.jpg']]) {
  const tmp = join('/tmp', `hay-og-${S}.html`);
  writeFileSync(tmp, html(S));
  await b.viewport(S, S);
  await b.goto('file://' + tmp, 2500);
  await b.eval('document.fonts.ready.then(()=>true)');
  await b.eval('Promise.all([...document.images].map(i => i.complete ? 0 : new Promise(r => { i.onload = i.onerror = r; })))');
  const r = await b.send('Page.captureScreenshot', { format: 'jpeg', quality: 88, clip: { x: 0, y: 0, width: S, height: S, scale: 1 } });
  writeFileSync(join(ROOT, out), Buffer.from(r.data, 'base64'));
  console.log('wrote', out);
}
await b.close();
process.exit(0);
