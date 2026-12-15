import { useRef, useState } from 'react';
import type { ContactMethod, Listing, PaymentMethod } from '../types';
import { discountPct, money } from '../lib/format';
import { reasonLabel, tagLabel, useStrings } from '../lib/i18n';
import { expiryStatus } from '../lib/dates';
import { buyerMessage } from '../lib/messages';
import { toWaNumber } from '../lib/validation';
import { ConfirmButton, CopyButton, Drawer, Expiry, Stub, Trust } from './bits';
import { BrandMark } from './Brand';

const PAYMENTS: PaymentMethod[] = ['Bit', 'PayBox', 'Venmo', 'Bank transfer'];
// Stored in English, shown translated.
const REPORT_REASONS = ['Looks like a scam', 'Already used or invalid', 'Not transferable', 'A code or barcode is exposed', 'Something else'];

function Outreach({ initial, method, contact, sample }: { initial: string; method: ContactMethod; contact: string; sample: boolean }) {
  const s = useStrings();
  const [text, setText] = useState(initial);
  const area = useRef<HTMLTextAreaElement>(null);
  const wa = method === 'whatsapp'
    ? `https://wa.me/${contact ? toWaNumber(contact) : ''}?text=${encodeURIComponent(text)}`
    : null;
  return (
    <div className="outreach">
      <textarea id="outreach-text" ref={area} rows={6} dir="auto" aria-label={s.messageLabel} value={text} onChange={(e) => setText(e.target.value)} />
      <div className="actions">
        <CopyButton text={text} label={s.copy} onFail={() => area.current?.select()} />
        {wa && <a className="btn outline" href={wa} target="_blank" rel="noopener noreferrer">{s.whatsapp}</a>}
      </div>
      {sample ? (
        <p className="hint">{s.sampleContact}</p>
      ) : (
        <p className="contact-line">
          <span>{s.contactKind[method]}:</span> <bdi className="selectable" dir="ltr">{contact}</bdi>
        </p>
      )}
    </div>
  );
}

interface Props {
  listing: Listing;
  onClose: () => void;
  onUpdate: (patch: Partial<Listing>) => void;
  onDelete: () => void;
}

export function ContactPanel({ listing: l, onClose, onUpdate, onDelete }: Props) {
  const s = useStrings();
  const [pay, setPay] = useState<PaymentMethod>('Bit');
  const [reporting, setReporting] = useState(false);
  const expired = expiryStatus(l.expires).urgency === 'expired';
  const closed = l.sold || expired;

  return (
    <Drawer title={closed ? s.listingDetails : s.contactSeller} onClose={onClose}>
      <div className="summary">
        <BrandMark brand={l.brand} />
        <div className="summary-main">
          <h3><bdi>{l.brand}</bdi></h3>
          <p className="sub">{s.types[l.type]} · {s.channels[l.channel]}</p>
        </div>
        <Stub large pct={discountPct(l.faceValue, l.askingPrice)} muted={closed} />
      </div>

      <dl className="facts">
        <div><dt>{s.youPay}</dt><dd>{money(l.askingPrice)}</dd></div>
        <div><dt>{s.voucherValue}</dt><dd>{money(l.faceValue)}</dd></div>
        <div><dt>{s.youSave}</dt><dd>{money(Math.round((l.faceValue - l.askingPrice) * 100) / 100)}</dd></div>
        <div><dt>{s.colExpires}</dt><dd><Expiry date={l.expires} /></dd></div>
      </dl>

      <section>
        <h4>{s.terms}</h4>
        {l.tags.length > 0 && <p className="tags">{l.tags.map((t) => <span key={t} className="tag">{tagLabel(s, t)}</span>)}</p>}
        <p dir="auto">{l.terms || s.noTerms}</p>
        <p className="note">{s.neverShown}</p>
      </section>

      <section className="seller-box">
        <Trust seller={l.seller} />
      </section>

      {closed ? (
        <p className="banner">{l.sold ? s.isSold : s.isExpired}</p>
      ) : (
        <>
          <section>
            <h4>{s.checklist}</h4>
            <div className="checklists">
              {[[s.buyerTitle, s.buyerItems] as const, [s.sellerTitle, s.sellerItems] as const].map(([title, items], g) => (
                <fieldset key={g}>
                  <legend>{title}</legend>
                  {items.map((item, i) => (
                    <label className="check" key={item}>
                      <input type="checkbox" id={`check-${g}-${i}`} />
                      <span>{item}</span>
                    </label>
                  ))}
                </fieldset>
              ))}
            </div>
            <p className="note">{s.noPayments}</p>
          </section>

          <section>
            <h4>{s.yourMessage}</h4>
            <fieldset className="segmented">
              <legend>{s.payWith}</legend>
              {PAYMENTS.map((p) => <button key={p} type="button" aria-pressed={pay === p} onClick={() => setPay(p)}>{s.payments[p]}</button>)}
            </fieldset>
            <Outreach key={pay} initial={buyerMessage(s, l, pay)} method={l.seller.contactMethod} contact={l.seller.contact} sample={l.source === 'sample'} />
          </section>
        </>
      )}

      <section className="drawer-foot">
        <div className="actions">
          {!(expired && !l.sold) && (
            <button type="button" className="btn outline" onClick={() => onUpdate({ sold: !l.sold })}>
              {l.sold ? s.markAvailable : s.markSold}
            </button>
          )}
          {l.source === 'you' && <ConfirmButton label={s.deleteListing} confirm={s.deleteListingConfirm} onConfirm={onDelete} />}
          {l.reportReason ? (
            <button type="button" className="btn ghost" onClick={() => onUpdate({ reportReason: null })}>{s.withdraw}</button>
          ) : (
            <button type="button" className="btn ghost danger" aria-expanded={reporting} onClick={() => setReporting(!reporting)}>{s.report}</button>
          )}
        </div>
        {l.reportReason && <p className="banner warn" role="status">{s.flagged(reasonLabel(s, l.reportReason))}</p>}
        {reporting && !l.reportReason && (
          <fieldset className="report">
            <legend>{s.whatsWrong}</legend>
            {REPORT_REASONS.map((r) => (
              <button key={r} type="button" className="btn outline" onClick={() => { onUpdate({ reportReason: r }); setReporting(false); }}>{reasonLabel(s, r)}</button>
            ))}
          </fieldset>
        )}
      </section>
    </Drawer>
  );
}
