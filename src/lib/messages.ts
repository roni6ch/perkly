import type { Listing, PaymentMethod } from '../types';
import { formatDate } from './dates';
import { discountPct, money } from './format';
import type { Strings } from './i18n';

export function buyerMessage(s: Strings, l: Listing, pay: PaymentMethod): string {
  return s.buyerMessage({
    name: l.seller.name, brand: l.brand, type: s.types[l.type], face: money(l.faceValue), price: money(l.askingPrice),
    pct: discountPct(l.faceValue, l.askingPrice), date: formatDate(l.expires, s.locale), pay: s.payments[pay],
  });
}
