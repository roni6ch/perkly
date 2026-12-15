import { englishBrand } from '../data/samples.he';

// The build embeds { "zara": "brands/zara.png" } (or a data: URI) for every logo it has.
declare global { interface Window { __PERKLY_BRANDS__?: Record<string, string> } }

export const brandKey = (name: string) => englishBrand(name).trim().toLowerCase();

export function logoFor(brand: string): string | undefined {
  const url = window.__PERKLY_BRANDS__?.[brandKey(brand)];
  return typeof url === 'string' && (/^data:image\/(png|jpeg|gif|webp|x-icon|vnd\.microsoft\.icon);base64,/.test(url) || /^brands\/[\w.-]+$/.test(url)) ? url : undefined;
}
