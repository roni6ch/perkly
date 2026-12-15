import { useState } from 'react';
import { logoFor } from '../lib/brands';
import { Monogram } from './bits';

/** The merchant's own logo on a white tile, or nothing when there isn't one. */
export function BrandLogo({ brand }: { brand: string }) {
  const url = logoFor(brand);
  const [broken, setBroken] = useState<string | null>(null);
  if (!url || broken === url) return null;
  return (
    <span className="logo-tile">
      <img src={url} alt="" loading="lazy" onError={() => setBroken(url)} />
    </span>
  );
}

export function BrandMark({ brand }: { brand: string }) {
  return logoFor(brand) ? <BrandLogo brand={brand} /> : <Monogram name={brand} />;
}
