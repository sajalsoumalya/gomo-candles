// Minified copies of the shop scripts for the live site (index.html loads the .min.js files).
// Edit the readable files (assets/shop.js, account.js, location.js); `npm run build` refreshes the .min.js copies.
// The local preview server (tools/serve.mjs) serves the readable file for any .min.js request, so local testing never
// needs a rebuild.
import { execFileSync } from 'node:child_process';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const FILES = [['assets/shop.js', 'iife'], ['assets/location.js', 'iife'], ['assets/account.js', 'esm']];
for (const [f, format] of FILES) {
  const out = f.replace(/\.js$/, '.min.js');
  // no bundling: account.js keeps its Firebase imports from gstatic; shop.js / location.js stay plain scripts
  execFileSync('npx', ['-y', 'esbuild@0.24', join(ROOT, f), `--outfile=${join(ROOT, out)}`, '--minify', '--target=es2019', ...(format === 'esm' ? ['--format=esm'] : []), '--log-level=warning'], { stdio: 'inherit' });
  console.log(`minified ${f} → ${out}`);
}
