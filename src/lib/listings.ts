import type { Filters, Listing } from '../types';
import { daysLeft } from './dates';
import { discountPct } from './format';

export const DEFAULT_FILTERS: Filters = {
  query: '',
  minDiscount: 0,
  type: 'any',
  channel: 'any',
  hideClosed: false,
  sort: 'discount',
};

export function isClosed(l: Listing, today: Date = new Date()): boolean {
  return l.sold || daysLeft(l.expires, today) < 0;
}

/** Every word of the query must appear somewhere in the text. */
function matches(query: string, ...fields: string[]): boolean {
  const hay = fields.join(' ').toLocaleLowerCase();
  return query.toLocaleLowerCase().split(/\s+/).filter(Boolean).every((word) => hay.includes(word));
}

export function filterListings(all: Listing[], f: Filters, today: Date = new Date(), label: (tag: string) => string = (t) => t): Listing[] {
  const newest = (a: Listing, b: Listing) => b.createdAt.localeCompare(a.createdAt);
  const compare: Record<Filters['sort'], (a: Listing, b: Listing) => number> = {
    discount: (a, b) => discountPct(b.faceValue, b.askingPrice) - discountPct(a.faceValue, a.askingPrice) || newest(a, b),
    newest,
    expiring: (a, b) => a.expires.localeCompare(b.expires) || newest(a, b),
  };
  return all
    .filter(
      (l) =>
        matches(f.query, l.brand, l.terms, l.tags.map(label).join(' ')) &&
        discountPct(l.faceValue, l.askingPrice) >= f.minDiscount &&
        (f.type === 'any' || l.type === f.type) &&
        (f.channel === 'any' || l.channel === f.channel) &&
        !(f.hideClosed && isClosed(l, today)),
    )
    // Sold and expired listings always sink below live ones.
    .sort((a, b) => Number(isClosed(a, today)) - Number(isClosed(b, today)) || compare[f.sort](a, b));
}
