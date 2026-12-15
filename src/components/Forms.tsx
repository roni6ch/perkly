import { useState, type FormEvent } from 'react';
import type { Channel, ContactMethod, Listing, VoucherType, WalletItem } from '../types';
import { discountPct, money } from '../lib/format';
import { addDays, addMonths, isoDate } from '../lib/dates';
import { validateListing, type Errors, type ListingDraft } from '../lib/validation';
import { newId } from '../lib/useBoard';
import { tagLabel, useStrings } from '../lib/i18n';
import { Drawer, Field, MoneyInput, Segmented, Stub } from './bits';

const TERM_TAGS = ['Partial use OK', 'Single use', 'No promo stacking', 'Select locations', 'ID required', 'Booking required'];

/** Wires an input to its error message for screen readers. */
const aria = (id: string, error?: string) => ({ id, 'aria-invalid': !!error, 'aria-describedby': error ? `${id}-error` : undefined });

function focusFirstError(form: HTMLFormElement) {
  requestAnimationFrame(() => form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
}

function ContactFields({ method, contact, error, onMethod, onContact }: {
  method: ContactMethod; contact: string; error?: string;
  onMethod: (m: ContactMethod) => void; onContact: (v: string) => void;
}) {
  const s = useStrings();
  return (
    <>
      <Segmented legend={s.contactBy} value={method} onChange={onMethod}
        options={[{ value: 'whatsapp', label: s.methods.whatsapp }, { value: 'email', label: s.methods.email }, { value: 'handle', label: s.methods.handle }]} />
      <Field id="contact" label={s.contactDetails} error={error} hint={s.contactHint}>
        <input {...aria('contact', error)} value={contact} dir="ltr" placeholder={s.placeholders[method]} onChange={(e) => onContact(e.target.value)} />
      </Field>
    </>
  );
}

const ME_KEY = 'stub-board:me';

/** The seller's details from last time, so listing from the wallet takes seconds. */
function loadMe(name: string): Pick<ListingDraft, 'seller' | 'contactMethod' | 'contact'> {
  try {
    const m = JSON.parse(window.localStorage.getItem(ME_KEY) ?? '');
    if (typeof m.seller === 'string' && typeof m.contact === 'string' && m.contactMethod in { whatsapp: 1, email: 1, handle: 1 }) return m;
  } catch { /* first listing */ }
  return { seller: name, contactMethod: 'whatsapp', contact: '' };
}

interface ListingFormProps {
  brands: string[];
  from?: WalletItem;
  sellerName?: string;
  onClose: () => void;
  onSubmit: (l: Listing) => void;
}

export function ListingForm({ brands, from, sellerName = '', onClose, onSubmit }: ListingFormProps) {
  const s = useStrings();
  const [d, setD] = useState<ListingDraft>(() => ({ brand: from?.brand ?? '', faceValue: from?.value ? String(from.value) : '', askingPrice: '', expires: from?.expires ?? '', terms: '', ...loadMe(sellerName) }));
  const [type, setType] = useState<VoucherType>(from?.type ?? 'gift_card');
  const [channel, setChannel] = useState<Channel>(from?.channel ?? 'both');
  const [tags, setTags] = useState<string[]>([]);
  const [tried, setTried] = useState(false);
  const found: Errors<ListingDraft> = tried ? validateListing(d) : {};
  const errors = Object.fromEntries(Object.entries(found).map(([k, v]) => [k, s.errors[v]])) as Partial<Record<keyof ListingDraft, string>>;
  const set = (patch: Partial<ListingDraft>) => setD((cur) => ({ ...cur, ...patch }));

  const face = Number(d.faceValue);
  const ask = Number(d.askingPrice);
  const priced = face > 0 && ask > 0 && ask <= face;

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setTried(true);
    if (Object.keys(validateListing(d)).length) return focusFirstError(e.currentTarget);
    try { window.localStorage.setItem(ME_KEY, JSON.stringify({ seller: d.seller.trim(), contactMethod: d.contactMethod, contact: d.contact.trim() })); } catch { /* optional */ }
    onSubmit({
      walletId: from?.id,
      id: newId(), brand: d.brand.trim(), faceValue: face, askingPrice: ask, expires: d.expires,
      type, channel, tags, terms: d.terms.trim(),
      seller: { name: d.seller.trim(), contactMethod: d.contactMethod, contact: d.contact.trim(), verified: false, trades: 0, rating: null },
      createdAt: new Date().toISOString(), sold: false, reportReason: null, source: 'you',
    });
  };

  return (
    <Drawer title={s.listVoucher} onClose={onClose}>
      <form className="form" noValidate onSubmit={submit}>
        <p className="note">{s.neverType}</p>

        <Field id="brand" label={s.brand} error={errors.brand}>
          <input {...aria('brand', errors.brand)} autoFocus={!from} dir="auto" list="brands" value={d.brand} onChange={(e) => set({ brand: e.target.value })} />
          <datalist id="brands">{brands.map((b) => <option key={b} value={b} />)}</datalist>
        </Field>

        <div className="pair">
          <Field id="face" label={s.faceLabel} error={errors.faceValue}>
            <MoneyInput {...aria('face', errors.faceValue)} value={d.faceValue} onChange={(e) => set({ faceValue: e.target.value })} />
          </Field>
          <Field id="ask" label={s.priceLabel} error={errors.askingPrice}>
            <MoneyInput {...aria('ask', errors.askingPrice)} value={d.askingPrice} onChange={(e) => set({ askingPrice: e.target.value })} />
          </Field>
        </div>

        <fieldset className="chips quick">
          <legend>{s.quickPrice}</legend>
          {[10, 20, 30, 40].map((p) => (
            <button key={p} type="button" disabled={!(face > 0)} aria-pressed={priced && discountPct(face, ask) === p}
              onClick={() => set({ askingPrice: String(Math.round(face * (100 - p)) / 100) })}>{s.pctOff(p)}</button>
          ))}
        </fieldset>

        <div className="preview" aria-live="polite">
          {priced ? (
            <>
              <Stub large pct={discountPct(face, ask)} />
              <span>{s.buyersSave} <b>{money(Math.round((face - ask) * 100) / 100)}</b></span>
            </>
          ) : (
            <span className="sub">{s.previewHint}</span>
          )}
        </div>

        <Field id="expires" label={s.expiryDate} error={errors.expires}>
          <input {...aria('expires', errors.expires)} type="date" min={isoDate(new Date())} max={isoDate(addDays(new Date(), 3650))} value={d.expires} onChange={(e) => set({ expires: e.target.value })} />
        </Field>
        <fieldset className="chips quick">
          <legend>{s.quickExpiry}</legend>
          {[1, 3, 6, 12].map((m) => {
            const date = isoDate(addMonths(new Date(), m));
            return <button key={m} type="button" aria-pressed={d.expires === date} onClick={() => set({ expires: date })}>{s.inMonths(m)}</button>;
          })}
        </fieldset>

        <Segmented legend={s.type} value={type} onChange={setType}
          options={[{ value: 'gift_card', label: s.types.gift_card }, { value: 'store_credit', label: s.types.store_credit }, { value: 'coupon', label: s.types.coupon }]} />

        <Segmented legend={s.where} value={channel} onChange={setChannel}
          options={[{ value: 'both', label: s.channels.both }, { value: 'online', label: s.channels.online }, { value: 'store', label: s.channels.store }]} />

        <fieldset className="chips">
          <legend>{s.restrictions}</legend>
          {TERM_TAGS.map((t) => (
            <button key={t} type="button" aria-pressed={tags.includes(t)} onClick={() => setTags((c) => (c.includes(t) ? c.filter((x) => x !== t) : [...c, t]))}>{tagLabel(s, t)}</button>
          ))}
        </fieldset>

        <Field id="terms" label={s.termsNotes} error={errors.terms}>
          <textarea {...aria('terms', errors.terms)} rows={3} dir="auto" value={d.terms} onChange={(e) => set({ terms: e.target.value })} />
        </Field>

        <Field id="seller" label={s.yourName} error={errors.seller}>
          <input {...aria('seller', errors.seller)} dir="auto" autoComplete="nickname" value={d.seller} onChange={(e) => set({ seller: e.target.value })} />
        </Field>

        <ContactFields method={d.contactMethod} contact={d.contact} error={errors.contact}
          onMethod={(contactMethod) => set({ contactMethod })} onContact={(contact) => set({ contact })} />

        <button type="submit" className="btn primary wide">{s.publish}</button>
      </form>
    </Drawer>
  );
}
