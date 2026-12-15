import { test } from 'node:test';
import assert from 'node:assert/strict';
import { discountPct } from '../src/lib/format';
import { addMonths, daysLeft, expiryStatus, isoDate } from '../src/lib/dates';
import { brandKey } from '../src/lib/brands';
import { DEFAULT_FILTERS, filterListings, isClosed } from '../src/lib/listings';
import { looksLikeCode, toWaNumber, validateListing } from '../src/lib/validation';
import { walletStatus, walletTotals } from '../src/lib/wallet';
import { parseBoard } from '../src/lib/storage';
import { refreshSamples, seedBoard } from '../src/data/seed';
import { accountFromCredential } from '../src/lib/auth';
import { STRINGS } from '../src/lib/i18n';
import { localizeListing } from '../src/data/samples.he';

const today = new Date(2026, 11, 12, 23, 30);
const { listings } = seedBoard(today);

test('discount is rounded down and never negative', () => {
  assert.equal(discountPct(200, 140), 30);
  assert.equal(discountPct(300, 201), 33);
  assert.equal(discountPct(100, 120), 0);
});

test('expiry counts calendar days, including across month and DST changes', () => {
  assert.equal(daysLeft('2026-12-12', today), 0);
  assert.equal(daysLeft('2027-04-01', today), 110);
  assert.equal(expiryStatus('2026-12-11', today).urgency, 'expired');
  assert.equal(STRINGS.he.timeLeft(2), 'נשארו יומיים');
  assert.equal(expiryStatus('2026-12-19', today).urgency, 'urgent');
});

test('sorting keeps closed listings last', () => {
  for (const sort of ['discount', 'newest', 'expiring'] as const) {
    const closed = filterListings(listings, { ...DEFAULT_FILTERS, sort }, today).map((l) => isClosed(l, today));
    assert.deepEqual(closed, [...closed].sort((a, b) => Number(a) - Number(b)));
  }
});

test('filters combine', () => {
  const got = filterListings(listings, { ...DEFAULT_FILTERS, minDiscount: 30, channel: 'online', hideClosed: true }, today);
  assert.deepEqual(got.map((l) => l.brand).sort(), ['Shilav', 'Terminal X']);
  assert.equal(filterListings(listings, { ...DEFAULT_FILTERS, query: 'zara receipt' }, today).length, 1);
});

test('code-like text is caught, ordinary terms are not', () => {
  for (const bad of ['6012 3456 7890 1234', 'code GIFT2024XY99', 'ABCD-1234-EFGH']) assert.ok(looksLikeCode(bad), bad);
  for (const ok of ['Valid at all branches', 'Expires 31/12/2027, min order 150', 'Sunday-to-Wednesday only']) assert.ok(!looksLikeCode(ok), ok);
  for (const l of listings) assert.ok(!looksLikeCode(l.terms));
});

test('form validation', () => {
  const ok = { brand: 'A', faceValue: '100', askingPrice: '80', expires: '2027-01-01', terms: '', seller: 'B', contactMethod: 'whatsapp' as const, contact: '052-123-4567' };
  assert.deepEqual(validateListing(ok, today), {});
  assert.ok(validateListing({ ...ok, askingPrice: '101' }, today).askingPrice);
  assert.ok(validateListing({ ...ok, expires: '2026-12-01' }, today).expires);
  assert.equal(toWaNumber('052-123-4567'), '972521234567');
  assert.equal(toWaNumber('+1 (415) 555-0100'), '14155550100');
});

test('both languages cover the same tags, reasons and checklist items', () => {
  for (const l of listings) for (const tag of l.tags) assert.ok(STRINGS.he.tags[tag], tag);
  assert.equal(STRINGS.he.buyerItems.length, STRINGS.en.buyerItems.length);
  assert.equal(STRINGS.he.sellerItems.length, STRINGS.en.sellerItems.length);
});

test('Hebrew sample view keeps ids', () => {
  const l = listings.map((x) => localizeListing(x, 'he'));
  assert.ok(l.every((x, i) => x.id === listings[i].id && /[\u0590-\u05FF]/.test(x.brand + x.terms)));
});

test('wallet status follows the linked listing', () => {
  const item = { id: 'w1', brand: 'A', value: 100, expires: '2027-01-01', type: 'gift_card' as const, channel: 'both' as const, secret: '', imageId: null, used: false, createdAt: '' };
  const listed = { ...listings[0], walletId: 'w1' };
  assert.equal(walletStatus(item, [], today), 'held');
  assert.equal(walletStatus(item, [listed], today), 'forsale');
  assert.equal(walletStatus(item, [{ ...listed, sold: true }], today), 'sold');
  assert.equal(walletStatus({ ...item, used: true }, [listed], today), 'used');
  assert.equal(walletStatus({ ...item, expires: '2026-01-01' }, [], today), 'expired');
  assert.equal(walletTotals([item, { ...item, id: 'w2', value: null }], [listed], today).value, 100);
});

test('corrupt storage falls back safely', () => {
  assert.equal(parseBoard('{nope'), null);
  assert.equal(parseBoard('{"listings":1}'), null);
  assert.deepEqual(parseBoard('{"listings":[{}],"wallet":[null]}'), { listings: [], wallet: [] });
  assert.deepEqual(parseBoard('{"listings":[],"wanted":[]}'), { listings: [], wallet: [] });
});

test('Google credential is accepted only for this app and while valid', () => {
  const token = (p: object) => `x.${Buffer.from(JSON.stringify(p)).toString('base64url')}.y`;
  const good = { iss: 'https://accounts.google.com', aud: 'app', sub: '42', name: 'נועה', email: 'n@example.com', picture: 'http://insecure', exp: 2_000_000_000 };
  assert.deepEqual(accountFromCredential(token(good), 'app', 0), { id: 'google:42', name: 'נועה', email: 'n@example.com', picture: '', provider: 'google' });
  assert.equal(accountFromCredential(token({ ...good, aud: 'other' }), 'app', 0), null);
  assert.equal(accountFromCredential(token({ ...good, exp: 1 }), 'app'), null);
  assert.equal(accountFromCredential('garbage', 'app'), null);
});

test('stored samples pick up new names and keep user changes', () => {
  const old = { listings: [{ ...listings[0], brand: 'Old name', sold: true }], wallet: [] };
  const [l] = refreshSamples(old).listings;
  assert.equal(l.brand, 'Cafe Cafe');
  assert.equal(l.sold, true);
});

test('adding months clamps to the end of shorter months', () => {
  assert.equal(isoDate(addMonths(new Date(2026, 0, 31), 1)), '2026-02-28');
  assert.equal(isoDate(addMonths(new Date(2026, 11, 15), 12)), '2027-12-15');
});

test('brand names match across languages for logos', () => {
  assert.equal(brandKey('קפה קפה'), 'cafe cafe');
  assert.equal(brandKey('  Zara '), 'zara');
});
