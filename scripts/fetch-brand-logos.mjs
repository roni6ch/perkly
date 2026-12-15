// npm run logos            fetch logos that are missing
// npm run logos -- --refresh   fetch everything again
import { readFile } from 'node:fs/promises';
import { fetchLogos } from './logo-lib.mjs';

const sites = JSON.parse(await readFile(new URL('./brand-sites.json', import.meta.url), 'utf8'));
await fetchLogos({ sites, outDir: 'public/brands', refresh: process.argv.includes('--refresh') });
