import { test } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { mkdtemp, readFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { parseIcons, sniff, fetchLogos } from '../scripts/logo-lib.mjs';

const PNG = Buffer.concat([Buffer.from('89504e470d0a1a0a', 'hex'), Buffer.alloc(64)]);

test('icon candidates are ranked: touch icons first, then size, never SVG', () => {
  const html = `<link rel="icon" href="/f16.png" sizes="16x16"><link rel="shortcut icon" href="/f64.png" sizes='64x64'>
    <link rel="apple-touch-icon" href="/t.png" sizes="180x180"><link rel="icon" href="/x.svg" type="image/svg+xml"><link rel="mask-icon" href="/m.svg">`;
  const urls = parseIcons(html, 'https://shop.example/en/');
  assert.deepEqual(urls.slice(0, 3), ['https://shop.example/t.png', 'https://shop.example/f64.png', 'https://shop.example/f16.png']);
  assert.ok(urls.includes('https://shop.example/favicon.ico') && !urls.some((u) => u.endsWith('.svg')));
});

test('file types are read from content, not the name', () => {
  assert.equal(sniff(PNG), 'png');
  assert.equal(sniff(Buffer.from('<html>not an image')), null);
});

test('fetches missing logos once, tolerates failures, and uses the cache after', async () => {
  const hits = {};
  const server = http.createServer((req, res) => {
    hits[req.url] = (hits[req.url] ?? 0) + 1;
    if (req.url === '/good/') { res.setHeader('content-type', 'text/html'); return res.end('<link rel="apple-touch-icon" href="/good/icon.png">'); }
    if (req.url === '/good/icon.png') return res.end(PNG);
    if (req.url === '/fake/') { res.setHeader('content-type', 'text/html'); return res.end('<link rel="icon" href="/fake/i.png">'); }
    if (req.url === '/fake/i.png') return res.end('<html>login wall</html>');
    res.statusCode = 404; res.end();
  }).listen(0);
  const port = server.address().port;
  const outDir = await mkdtemp(path.join(os.tmpdir(), 'logos-'));
  const sites = { 'Good Shop': `http://127.0.0.1:${port}/good/`, 'Fake Shop': `http://127.0.0.1:${port}/fake/`, 'Gone Shop': `http://127.0.0.1:${port}/gone/` };
  const quiet = () => {};

  const first = await fetchLogos({ sites, outDir, delayMs: 0, log: quiet });
  assert.deepEqual(first.added, ['Good Shop']);
  assert.deepEqual(first.failed.sort(), ['Fake Shop', 'Gone Shop']);
  const manifest = JSON.parse(await readFile(path.join(outDir, 'manifest.json'), 'utf8'));
  assert.equal(manifest['good shop'].file, 'good-shop.png');
  assert.deepEqual(await readFile(path.join(outDir, 'good-shop.png')), PNG);

  const before = hits['/good/'];
  const second = await fetchLogos({ sites, outDir, delayMs: 0, log: quiet });
  assert.deepEqual(second.kept, ['Good Shop']);
  assert.equal(hits['/good/'], before);
  server.close();
});
