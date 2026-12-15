import type { ContactMethod } from '../types';
import { daysLeft } from './dates';
import type { ErrorKey } from './i18n';

/**
 * Heuristic guard against someone pasting a redeemable code into public text:
 * 12+ digits (optionally grouped), or an 8+ character token mixing letters and
 * several digits, or dash-grouped blocks such as ABCD-1234-EFGH.
 */
export function looksLikeCode(text: string): boolean {
  if (/(?:\d[ -]?){11,}\d/.test(text)) return true;
  if (/\b(?=[A-Z0-9-]*\d)(?=[A-Z0-9-]*[A-Z])[A-Z0-9]{3,}(?:-[A-Z0-9]{3,}){2,}\b/i.test(text)) return true;
  return (text.match(/\b[A-Z0-9]{8,}\b/gi) ?? []).some((t) => /[a-z]/i.test(t) && (t.match(/\d/g)?.length ?? 0) >= 3);
}

export function contactError(method: ContactMethod, value: string): ErrorKey | null {
  const v = value.trim();
  if (!v) return 'contactMissing';
  if (method === 'whatsapp' && !/^\+?[\d\s()-]{9,17}$/.test(v)) return 'phone';
  if (method === 'email' && !/^\S+@\S+\.\S+$/.test(v)) return 'email';
  return null;
}

/** wa.me needs international digits. A leading 0 is read as an Israeli number. */
export function toWaNumber(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (phone.trim().startsWith('+')) return digits;
  return digits.startsWith('0') ? '972' + digits.slice(1) : digits;
}

export interface ListingDraft {
  brand: string;
  faceValue: string;
  askingPrice: string;
  expires: string;
  terms: string;
  seller: string;
  contactMethod: ContactMethod;
  contact: string;
}

export type Errors<T> = Partial<Record<keyof T, ErrorKey>>;

export function validateListing(d: ListingDraft, today: Date = new Date()): Errors<ListingDraft> {
  const e: Errors<ListingDraft> = {};
  const face = Number(d.faceValue);
  const ask = Number(d.askingPrice);
  if (!d.brand.trim()) e.brand = 'brand';
  else if (looksLikeCode(d.brand)) e.brand = 'codes';
  if (!(face > 0)) e.faceValue = 'face';
  if (!(ask > 0)) e.askingPrice = 'price';
  else if (face > 0 && ask > face) e.askingPrice = 'priceHigh';
  if (!d.expires) e.expires = 'expiryMissing';
  else if (daysLeft(d.expires, today) < 0) e.expires = 'expiryPast';
  if (looksLikeCode(d.terms)) e.terms = 'codes';
  if (!d.seller.trim()) e.seller = 'seller';
  else if (looksLikeCode(d.seller)) e.seller = 'codes';
  const c = contactError(d.contactMethod, d.contact);
  if (c) e.contact = c;
  return e;
}
