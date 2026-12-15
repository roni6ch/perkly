// Finds each merchant's own logo (its touch icon or favicon) and caches it as a file.
// Only the merchant's website is contacted, once per missing logo, and nothing is searched
// or scraped from third-party image sites.
import { mkdir, readFile, writeFile, access } from 'node:fs/promises';
import path from 'node:path';

const MAX_BYTES = 400_000;
const UA = 'PerklyLogoFetcher/1.0 (fetches a merchant logo once for a listing board)';

const attrs = (tag) => Object.fromEntries(
  [...tag.matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)].map((m) => [m[1].toLowerCase(), m[2] ?? m[3]]),
);

/** Icon URLs declared in a page, best first: touch icons, then larger icons. SVG is skipped. */
export function parseIcons(html, base) {
  const found = [];
  for (const [tag] of html.matchAll(/<link\b[^>]*>/gi)) {
    const a = attrs(tag);
    const rel = (a.rel ?? '').toLowerCase().split(/\s+/);
    const touch = rel.includes('apple-touch-icon') || rel.includes('apple-touch-icon-precomposed');
    if (!touch && !rel.includes('icon')) continue;
    if (!a.href || /\.svg(\?|$)/i.test(a.href) || /svg/i.test(a.type ?? '')) continue;
    let url;
    try { url = new URL(a.href, base); } catch { continue; }
    if (!/^https?:$/.test(url.protocol)) continue;
    const size = Math.max(0, ...[...(a.sizes ?? '').matchAll(/(\d+)x\d+/g)].map((m) => Number(m[1])));
    found.push({ url: url.href, score: (touch ? 1000 : 0) + size });
  }
  const urls = found.sort((x, y) => y.score - x.score).map((f) => f.url);
  const origin = new URL(base).origin;
  return [...new Set([...urls, `${origin}/apple-touch-icon.png`, `${origin}/favicon.ico`])];
}

/** File type from the first bytes, or null if it isn't an image we accept. */
export function sniff(buf) {
  const hex = Buffer.from(buf.subarray(0, 12)).toString('hex');
  if (hex.startsWith('89504e47')) return 'png';
  if (hex.startsWith('ffd8ff')) return 'jpg';
  if (hex.startsWith('47494638')) return 'gif';
  if (hex.startsWith('52494646') && hex.slice(16, 24) === '57454250') return 'webp';
  if (hex.startsWith('00000100')) return 'ico';
  return null;
}

export const slug = (name) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'brand';

const get = (url) => fetch(url, { headers: { 'user-agent': UA }, signal: AbortSignal.timeout(10_000), redirect: 'follow' });

async function download(url) {
  const res = await get(url);
  if (!res.ok) return null;
  const buf = Buffer.from(await res.arrayBuffer());
  const ext = sniff(buf);
  return ext && buf.length <= MAX_BYTES ? { buf, ext } : null;
}

const exists = (p) => access(p).then(() => true, () => false);

/**
 * sites: { "Brand name": "domain.com" } (a full http(s) URL also works).
 * Only brands without a cached logo are fetched, unless refresh is set.
 */
export async function fetchLogos({ sites, outDir, refresh = false, delayMs = 600, log = console.log }) {
  await mkdir(outDir, { recursive: true });
  const manifestPath = path.join(outDir, 'manifest.json');
  let manifest = {};
  try { manifest = JSON.parse(await readFile(manifestPath, 'utf8')); } catch { /* first run */ }

  const result = { added: [], kept: [], failed: [] };
  for (const [brand, site] of Object.entries(sites)) {
    const key = brand.toLowerCase();
    if (!refresh && manifest[key] && await exists(path.join(outDir, manifest[key].file))) { result.kept.push(brand); continue; }
    const base = /^https?:\/\//.test(site) ? site : `https://${site}/`;
    let saved = null;
    try {
      const page = await get(base);
      const html = page.ok ? (await page.text()).slice(0, 400_000) : '';
      for (const url of parseIcons(html, page.url || base)) {
        try {
          const img = await download(url);
          if (img) { saved = { ...img, url }; break; }
        } catch { /* try the next candidate */ }
      }
    } catch (e) { log(`  ${brand}: ${e.message}`); }
    if (saved) {
      const file = `${slug(brand)}.${saved.ext}`;
      await writeFile(path.join(outDir, file), saved.buf);
      manifest[key] = { file, from: saved.url, fetched: new Date().toISOString().slice(0, 10) };
      result.added.push(brand);
    } else {
      result.failed.push(brand);
    }
    if (delayMs) await new Promise((r) => setTimeout(r, delayMs));
  }
  await writeFile(manifestPath, JSON.stringify(manifest, null, 2) + '\n');
  log(`Logos: ${result.added.length} added, ${result.kept.length} cached, ${result.failed.length} not found${result.failed.length ? ` (${result.failed.join(', ')})` : ''}`);
  return result;
}
