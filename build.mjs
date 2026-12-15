// Bundles the app into one self-contained page.
//   dist/index.html  - open directly in a browser or host anywhere (logos load from dist/brands/)
//   dist/page.html   - same content without the document skeleton, logos embedded (for the artifact viewer)
import { build } from 'esbuild';
import { cp, mkdir, readFile, writeFile } from 'node:fs/promises';

const js = await build({
  entryPoints: ['src/main.tsx'], bundle: true, minify: true, write: false, format: 'iife', jsx: 'automatic',
  define: { 'process.env.NODE_ENV': '"production"' }, legalComments: 'none',
});
const css = await readFile('src/styles.css', 'utf8');
const script = js.outputFiles[0].text.replace(/<\/(script)/gi, '<\\/$1');

// Logos found by `npm run logos`. Missing or unreadable means cards use the monogram.
let manifest = {};
try { manifest = JSON.parse(await readFile('public/brands/manifest.json', 'utf8')); } catch { /* no logos yet */ }
const MIME = { png: 'image/png', jpg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', ico: 'image/x-icon' };
const linked = {};
const embedded = {};
for (const [key, { file }] of Object.entries(manifest)) {
  const bytes = await readFile(`public/brands/${file}`).catch(() => null);
  if (!bytes) continue;
  linked[key] = `brands/${file}`;
  if (bytes.length < 60_000) embedded[key] = `data:${MIME[file.split('.').pop()]};base64,${bytes.toString('base64')}`;
}
const brandScript = (map) => `<script>window.__PERKLY_BRANDS__=${JSON.stringify(map).replace(/</g, '\\u003c')}</script>\n`;

const make = (map) => `<title>Perkly</title>
<meta name="claude:search" content="Perkly is a Hebrew and English marketplace for selling unused gift cards, store credit and coupons at a discount, drawn as 3D tilting cards. Includes a private wallet for voucher photos, search and filters, and a contact drawer. Payments happen outside the app.">
<meta name="claude:viewport-fit-sides" content="cover">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Assistant:wght@400;500;600;700&family=Rubik:wght@600;700;800;900&display=swap">
<style>
${css}</style>
<div id="root"></div>
${brandScript(map)}<script>${script}</script>
`;

const clientId = (process.env.GOOGLE_CLIENT_ID ?? '').replace(/[^\w.-]/g, '');
await mkdir('dist', { recursive: true });
await cp('public', 'dist', { recursive: true });
await writeFile('dist/page.html', make(embedded));
await writeFile('dist/index.html', `<!doctype html>\n<html lang="he" dir="rtl">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<!-- Google sign-in: set the GOOGLE_CLIENT_ID environment variable when building, or paste the ID below. The site must be served over http/https. -->
<meta name="perkly:google-client-id" content="${clientId}">\n</head>\n<body>\n${make(linked)}</body>\n</html>\n`);
console.log(`Built dist/index.html (${Object.keys(linked).length} logos)`);
