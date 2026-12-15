const DAY = 86_400_000;

/** Calendar date of `d` in the viewer's time zone, as YYYY-MM-DD. */
export function isoDate(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function addDays(from: Date, days: number): Date {
  const d = new Date(from);
  d.setDate(d.getDate() + days);
  return d;
}

/** Whole calendar days from today to `iso`. 0 = today, negative = past. */
export function addMonths(from: Date, months: number): Date {
  const d = new Date(from);
  const day = d.getDate();
  d.setDate(1);
  d.setMonth(d.getMonth() + months);
  d.setDate(Math.min(day, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()));
  return d;
}

export function daysLeft(iso: string, today: Date = new Date()): number {
  const toUtc = (s: string) => {
    const [y, m, d] = s.split('-').map(Number);
    return Date.UTC(y, m - 1, d);
  };
  return Math.round((toUtc(iso) - toUtc(isoDate(today))) / DAY);
}

export function formatDate(iso: string, locale: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(locale, { day: 'numeric', month: 'short', year: 'numeric' });
}

export type Urgency = 'expired' | 'urgent' | 'soon' | 'ok';

export function expiryStatus(iso: string, today: Date = new Date()): { urgency: Urgency; days: number } {
  const days = daysLeft(iso, today);
  return { days, urgency: days < 0 ? 'expired' : days <= 7 ? 'urgent' : days <= 30 ? 'soon' : 'ok' };
}

/** Whole calendar days since a timestamp. */
export function daysSince(isoTime: string, now: Date = new Date()): number {
  return -daysLeft(isoDate(new Date(isoTime)), now);
}
