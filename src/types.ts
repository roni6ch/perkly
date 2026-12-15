export type VoucherType = 'gift_card' | 'store_credit' | 'coupon';
export type Channel = 'both' | 'online' | 'store';
export type ContactMethod = 'whatsapp' | 'email' | 'handle';
export type PaymentMethod = 'Bit' | 'PayBox' | 'Venmo' | 'Bank transfer';

export interface Seller {
  name: string;
  contactMethod: ContactMethod;
  /** Empty for sample listings, so nobody real is ever contacted. */
  contact: string;
  verified: boolean;
  trades: number;
  /** Share of positive ratings, 0-100. null until the seller has trades. */
  rating: number | null;
}

/**
 * A public listing. There is deliberately no field for the voucher code or
 * barcode: it is only ever exchanged privately between buyer and seller.
 */
export interface Listing {
  id: string;
  brand: string;
  faceValue: number;
  askingPrice: number;
  /** YYYY-MM-DD, valid through the end of that day. */
  expires: string;
  type: VoucherType;
  channel: Channel;
  tags: string[];
  terms: string;
  seller: Seller;
  createdAt: string;
  sold: boolean;
  reportReason: string | null;
  source: 'sample' | 'you';
  /** Set when the listing was created from a wallet item. */
  walletId?: string;
}

export type SortKey = 'discount' | 'newest' | 'expiring';

export interface Filters {
  query: string;
  minDiscount: number;
  type: VoucherType | 'any';
  channel: Channel | 'any';
  hideClosed: boolean;
  sort: SortKey;
}

/** A voucher the user holds. Private: nothing here is shown on the market. */
export interface WalletItem {
  id: string;
  brand: string;
  value: number | null;
  /** YYYY-MM-DD, or '' when there is no expiry date. */
  expires: string;
  type: VoucherType;
  channel: Channel;
  /** Code or note, for the owner's eyes only. */
  secret: string;
  /** Key of the photo in IndexedDB. */
  imageId: string | null;
  used: boolean;
  createdAt: string;
  /** Account that holds it. Missing on items saved before sign-in existed. */
  owner?: string;
}

export interface BoardData {
  listings: Listing[];
  wallet: WalletItem[];
}
