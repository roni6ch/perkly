import type { Listing, WalletItem } from '../types';
import { daysLeft } from './dates';

export type WalletStatus = 'held' | 'forsale' | 'sold' | 'used' | 'expired';

export const listingFor = (item: WalletItem, listings: Listing[]) => listings.find((l) => l.walletId === item.id);

/** Sale state lives on the listing, so the wallet and market can't disagree. */
export function walletStatus(item: WalletItem, listings: Listing[], today: Date = new Date()): WalletStatus {
  if (item.used) return 'used';
  const listing = listingFor(item, listings);
  if (listing?.sold) return 'sold';
  if (item.expires && daysLeft(item.expires, today) < 0) return 'expired';
  return listing ? 'forsale' : 'held';
}

export function walletTotals(items: WalletItem[], listings: Listing[], today: Date = new Date()) {
  const owned = items.filter((i) => ['held', 'forsale'].includes(walletStatus(i, listings, today)));
  return {
    value: owned.reduce((sum, i) => sum + (i.value ?? 0), 0),
    count: owned.length,
    forSale: owned.filter((i) => walletStatus(i, listings, today) === 'forsale').length,
    soon: owned.filter((i) => i.expires && daysLeft(i.expires, today) <= 30).length,
  };
}
