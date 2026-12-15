import { Fragment, useState } from 'react';
import type { Listing } from '../types';
import { discountPct, money } from '../lib/format';
import { daysSince, expiryStatus } from '../lib/dates';
import { tagLabel, useStrings } from '../lib/i18n';
import { isClosed } from '../lib/listings';
import { Expiry, Stub, Trust } from './bits';
import { BrandMark } from './Brand';

interface Props {
  listings: Listing[];
  onOpen: (id: string) => void;
  onToggleSold: (l: Listing) => void;
}

export function ListingTable({ listings, onOpen, onToggleSold }: Props) {
  const s = useStrings();
  const [expanded, setExpanded] = useState<string | null>(null);
  return (
    <div className="table-wrap">
      <table className="board">
        <thead>
          <tr>
            <th scope="col">{s.colMerchant}</th>
            <th scope="col">{s.colPrice}</th>
            <th scope="col">{s.colExpires}</th>
            <th scope="col">{s.colTerms}</th>
            <th scope="col">{s.colSeller}</th>
            <th scope="col"><span className="sr">{s.colActions}</span></th>
          </tr>
        </thead>
        <tbody>
          {listings.map((l) => {
            const closed = isClosed(l);
            const expired = expiryStatus(l.expires).urgency === 'expired';
            const open = expanded === l.id;
            return (
              <Fragment key={l.id}>
                <tr className={`row${closed ? ' closed' : ''}${open ? ' open' : ''}`} data-id={l.id}>
                  <td className="c-brand">
                    <BrandMark brand={l.brand} />
                    <span className="brand-text">
                      <button type="button" className="brand" onClick={() => onOpen(l.id)}><bdi>{l.brand}</bdi></button>
                      <span className="sub">
                        {s.listed(s.ago(daysSince(l.createdAt)))}
                        {l.source === 'you' && <span className="chip mine">{s.yours}</span>}
                        {l.sold && <span className="chip sold">{s.sold}</span>}
                        {l.reportReason && <span className="chip flag">{s.underReview}</span>}
                      </span>
                    </span>
                  </td>
                  <td className="c-price">
                    <Stub pct={discountPct(l.faceValue, l.askingPrice)} muted={closed} />
                    <span className="price">
                      <b>{money(l.askingPrice)}</b>
                      <span className="sub">{s.forValue(money(l.faceValue))}</span>
                    </span>
                  </td>
                  <td className="c-expiry"><Expiry date={l.expires} /></td>
                  <td className="c-terms">
                    <span className="tags">
                      <span className="tag type">{s.types[l.type]}</span>
                      {l.channel === 'both' && <span className="tag">{s.channels.both}</span>}
                      {l.channel === 'online' && !l.tags.includes('Online only') && <span className="tag">{s.channels.online}</span>}
                      {l.tags.map((t) => <span key={t} className="tag">{tagLabel(s, t)}</span>)}
                    </span>
                    <button type="button" className="btn link" aria-expanded={open} onClick={() => setExpanded(open ? null : l.id)}>
                      {open ? s.hideTerms : s.fullTerms}
                    </button>
                  </td>
                  <td className="c-seller"><Trust seller={l.seller} /></td>
                  <td className="c-actions">
                    <button type="button" className={`btn ${closed ? 'outline' : 'primary'}`} onClick={() => onOpen(l.id)}>
                      {closed ? s.viewDetails : s.contactSeller}
                    </button>
                    <span className="status-toggle" role="group" aria-label={s.statusOf(l.brand)}>
                      <button type="button" aria-pressed={!l.sold} disabled={expired} onClick={() => l.sold && onToggleSold(l)}>
                        {expired && !l.sold ? s.expired : s.available}
                      </button>
                      <button type="button" aria-pressed={l.sold} onClick={() => !l.sold && onToggleSold(l)}>{s.sold}</button>
                    </span>
                  </td>
                </tr>
                {open && (
                  <tr className="terms-row">
                    <td colSpan={6}>
                      <p dir="auto">{l.terms || s.noTerms}</p>
                    </td>
                  </tr>
                )}
              </Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
