// Real merchant names, invented offers and people: nothing here is a real listing or a merchant's policy. Dates are relative to the first visit so the
// expiry states stay meaningful whenever the app is opened.
import type { BoardData, Channel, Listing, VoucherType } from '../types';
import { addDays, isoDate } from '../lib/dates';

type Row = [
  brand: string, face: number, ask: number, expiresIn: number, type: VoucherType, channel: Channel,
  tags: string[], terms: string, seller: string, verified: boolean, trades: number, rating: number | null,
  listedDaysAgo: number, sold?: boolean,
];

const ROWS: Row[] = [
  ['Cafe Cafe', 200, 140, 92, 'gift_card', 'store', ['Partial use OK'], 'For sit-down or takeaway. Ask the branch before ordering.', 'Noa L.', true, 14, 100, 1],
  ['Zara', 500, 325, 19, 'store_credit', 'both', ['No promo stacking'], 'Credit note from a return. I still have the original receipt.', 'Daniel K.', true, 31, 97, 2],
  ['Fox', 300, 240, 210, 'gift_card', 'both', ['Partial use OK'], 'Digital gift card, received as a work holiday gift.', 'Maya R.', true, 8, 100, 0],
  ['Golda', 120, 75, 6, 'coupon', 'store', ['Single use', 'Select locations'], 'Ice cream voucher. Check with me which branches accept it.', 'Itai S.', false, 2, 100, 3],
  ['Terminal X', 250, 150, 44, 'store_credit', 'online', ['Online only', 'No promo stacking'], 'Site credit, one code per order.', 'Shira B.', true, 22, 95, 4],
  ['KSP', 150, 120, 320, 'gift_card', 'both', [], 'Unused gift card. I can show the balance before you pay.', 'Omer T.', true, 47, 98, 5],
  ['Steimatzky', 100, 85, 150, 'gift_card', 'both', ['Partial use OK'], 'Birthday present I will not use.', 'Tamar G.', false, 0, null, 0],
  ['Aroma', 120, 75, 27, 'coupon', 'store', ['Partial use OK'], 'Drinks card with ten cups left.', 'Yonatan A.', true, 5, 100, 6],
  ['Golf Home', 800, 600, 75, 'store_credit', 'both', ['ID required'], 'The credit is in my name, so I will call the store to transfer it first.', 'Rotem D.', true, 11, 91, 8],
  ['Shilav', 350, 210, 3, 'coupon', 'online', ['Online only', 'Single use'], 'Baby products coupon. One order, unused value is lost.', 'Lior M.', false, 1, 100, 1],
  ['Castro', 180, 144, 120, 'gift_card', 'store', [], 'Paper voucher, can meet in Tel Aviv.', 'Gal P.', true, 19, 100, 9, true],
  ['Renuar', 200, 150, -4, 'gift_card', 'both', [], 'Gift card from a birthday.', 'Adi C.', false, 3, 67, 30],
];

export function seedBoard(today: Date = new Date()): BoardData {
  const listings: Listing[] = ROWS.map(
    ([brand, faceValue, askingPrice, expiresIn, type, channel, tags, terms, name, verified, trades, rating, listed, sold], i) => ({
      id: `sample-${i + 1}`,
      brand, faceValue, askingPrice, type, channel, tags, terms,
      expires: isoDate(addDays(today, expiresIn)),
      seller: { name, verified, trades, rating, contactMethod: 'whatsapp', contact: '' },
      createdAt: new Date(addDays(today, -listed).getTime() - i * 60_000).toISOString(),
      sold: !!sold,
      reportReason: null,
      source: 'sample',
    }),
  );

  return { listings, wallet: [] };
}

/**
 * Brings stored sample listings up to date with the current samples, keeping what
 * the user did to them (sold, reported) and their original dates.
 */
export function refreshSamples(data: BoardData): BoardData {
  const fresh = new Map(seedBoard().listings.map((l) => [l.id, l]));
  return {
    ...data,
    listings: data.listings.map((l) => {
      const f = l.source === 'sample' ? fresh.get(l.id) : undefined;
      return f ? { ...f, sold: l.sold, reportReason: l.reportReason, expires: l.expires, createdAt: l.createdAt } : l;
    }),
  };
}
