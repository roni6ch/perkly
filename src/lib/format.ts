import { ltr } from './i18n';

export function money(amount: number): string {
  return ltr('₪' + amount.toLocaleString('en-US', { maximumFractionDigits: 2 }));
}

/** Rounded down, so a badge never overstates the saving. */
export function discountPct(faceValue: number, askingPrice: number): number {
  if (!(faceValue > 0) || !(askingPrice >= 0) || askingPrice > faceValue) return 0;
  return Math.floor(((faceValue - askingPrice) / faceValue) * 100 + 1e-9);
}
