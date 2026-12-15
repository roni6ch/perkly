import type { BoardData, Listing, WalletItem } from '../types';

export const STORAGE_KEY = 'stub-board:v1';

const str = (v: unknown): v is string => typeof v === 'string';
const num = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

function isListing(v: any): v is Listing {
  return !!v && str(v.id) && str(v.brand) && num(v.faceValue) && num(v.askingPrice) && str(v.expires) &&
    str(v.createdAt) && str(v.terms) && Array.isArray(v.tags) && !!v.seller && str(v.seller.name);
}

function isWalletItem(v: any): v is WalletItem {
  return !!v && str(v.id) && str(v.brand) && (v.value === null || num(v.value)) && str(v.expires) && str(v.secret) && str(v.createdAt);
}

/** Returns null for missing or unreadable data. Bad records are dropped. */
export function parseBoard(raw: string | null): BoardData | null {
  if (!raw) return null;
  try {
    const d = JSON.parse(raw);
    if (!Array.isArray(d?.listings)) return null;
    // Data saved by earlier versions has no wallet.
    return { listings: d.listings.filter(isListing), wallet: Array.isArray(d.wallet) ? d.wallet.filter(isWalletItem) : [] };
  } catch {
    return null;
  }
}

export function loadBoard(): BoardData | null {
  try {
    return parseBoard(window.localStorage.getItem(STORAGE_KEY));
  } catch {
    return null;
  }
}

/** False when the browser refuses storage (private mode, blocked site data). */
export function saveBoard(data: BoardData): boolean {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}
