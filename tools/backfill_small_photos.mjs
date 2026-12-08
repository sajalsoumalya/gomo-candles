// One-off: give existing product and offer photos a small 320 px copy ("sm"), like new uploads get.
// Adds files and an `sm` field only; nothing is deleted or changed otherwise.
//   node tools/backfill_small_photos.mjs           (dry run: lists what would be done)
//   node tools/backfill_small_photos.mjs --apply   (does it)
// Needs worker/.secrets (Firebase service account + S3 keys) and `cwebp` on the PATH.
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { tmpdir } from 'node:os';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const APPLY = process.argv.includes('--apply');
const env = {};
for (const line of readFileSync(join(ROOT, 'worker/wrangler.toml'), 'utf8').split('\n')) {
  const m = /^([A-Z][A-Z0-9_]*)\s*=\s*"([^"]*)"/.exec(line.trim()); if (m) env[m[1]] = m[2];
}
for (const raw of readFileSync(join(ROOT, 'worker/.secrets'), 'utf8').split(/\r?\n/)) {
  const line = raw.trim(); if (!line || line.startsWith('#')) continue;
  const i = line.indexOf('='); if (i < 1) continue;
  let v = line.slice(i + 1).trim(); if ((v.startsWith("'") && v.endsWith("'")) || (v.startsWith('"') && v.endsWith('"'))) v = v.slice(1, -1);
  if (v) env[line.slice(0, i).trim()] = v.replace(/\\\$/g, '$');
}
const { db } = await import(join(ROOT, 'worker/src/db.js'));
const { s3 } = await import(join(ROOT, 'worker/src/s3.js'));
const d = db(env), store = s3(env);
const API = 'https://gomo-api.soumalya9862.workers.dev';
const tmp = mkdtempSync(join(tmpdir(), 'gomo-sm-'));
let done = 0, skipped = 0;

for (const coll of ['products', 'offers']) {
  const rows = (await d.get(coll)) || {};
  for (const [rid, row] of Object.entries(rows)) {
    const imgs = row?.images; if (!imgs) continue;
    for (const [idx, img] of Object.entries(imgs)) {
      if (!img?.id || !img.thumb || img.sm) { skipped++; continue; }
      const smKey = img.thumb.replace(/\/thumb\.[a-z]+$/, '/sm.webp');
      console.log(`${APPLY ? 'add' : 'would add'} ${coll}/${rid} #${idx} → ${smKey}`);
      if (!APPLY) continue;
      const src = await fetch(`${API}/media/${img.thumb.split('/').map(encodeURIComponent).join('/')}`);
      if (!src.ok) { console.log('  skip: could not download', src.status); continue; }
      const inF = join(tmp, `${img.id}-in`), outF = join(tmp, `${img.id}.webp`);
      writeFileSync(inF, Buffer.from(await src.arrayBuffer()));
      execFileSync('cwebp', ['-quiet', '-q', '78', '-resize', '320', '0', inF, '-o', outF]);
      const body = readFileSync(outF);
      await store.putObject(smKey, body, { contentType: 'image/webp', contentLength: body.length, cacheControl: 'public, max-age=31536000, immutable' });
      await d.patch(`${coll}/${rid}/images/${idx}`, { sm: smKey });
      if (await d.get(`media/${img.id}`)) await d.patch(`media/${img.id}/variants/sm`, { key: smKey, type: 'image/webp', size: body.length, done: true });
      console.log(`  ok (${(body.length / 1024).toFixed(1)} KB)`);
      done++;
    }
  }
}
rmSync(tmp, { recursive: true, force: true });
console.log(APPLY ? `done: ${done} added, ${skipped} already fine` : 'dry run only — add --apply to do it');
