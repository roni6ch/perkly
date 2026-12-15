import { useState } from 'react';
import type { Listing } from '../types';
import { discountPct, money } from '../lib/format';
import { expiryStatus } from '../lib/dates';
import { ltr, tagLabel, useStrings } from '../lib/i18n';
import { isClosed } from '../lib/listings';
import { Expiry, Trust, toneOf } from './bits';
import { Tilt } from './Tilt';
import { BrandLogo } from './Brand';

interface Props {
  listings: Listing[];
  onOpen: (id: string) => void;
  onToggleSold: (l: Listing) => void;
}

export function MarketCards({ listings, onOpen, onToggleSold }: Props) {
  return (
    <ul className="deck">
      {listings.map((l) => <li key={l.id}><DealCard listing={l} onOpen={onOpen} onToggleSold={onToggleSold} /></li>)}
    </ul>
  );
}

function DealCard({ listing: l, onOpen, onToggleSold }: { listing: Listing } & Omit<Props, 'listings'>) {
  const s = useStrings();
  const [flipped, setFlipped] = useState(false);
  const closed = isClosed(l);
  const expired = expiryStatus(l.expires).urgency === 'expired';
  const tags = [...(l.channel === 'online' && !l.tags.includes('Online only') ? ['Online only'] : []), ...l.tags];

  return (
    <Tilt>
      <article className={`card deal tone${toneOf(l.brand)}${closed ? ' closed' : ''}${flipped ? ' flipped' : ''}`} data-id={l.id}>
        <div className="face front">
          <div className="plate">
            <div className="plate-head">
              <BrandLogo brand={l.brand} />
              <div className="plate-text">
                <span className="kind">{s.types[l.type]} · {s.channels[l.channel]}</span>
                <h3><button type="button" className="brand" onClick={() => onOpen(l.id)}><bdi>{l.brand}</bdi></button></h3>
              </div>
            </div>
            <span className="seal" aria-label={`${discountPct(l.faceValue, l.askingPrice)}% ${s.off}`}>
              <b>{ltr(`${discountPct(l.faceValue, l.askingPrice)}%`)}</b>
              <small>{s.off}</small>
            </span>
            <p className="amount"><b>{money(l.faceValue)}</b></p>
            {closed && <span className="stamp">{l.sold ? s.sold : s.expired}</span>}
          </div>
          <div className="slip">
            <div className="slip-row">
              <p className="pay"><span className="sub">{s.youPay}</span><b>{money(l.askingPrice)}</b></p>
              <Expiry date={l.expires} />
            </div>
            <div className="slip-row">
              <Trust seller={l.seller} />
              <button type="button" className="btn link" aria-expanded={flipped} onClick={() => setFlipped(true)}>{s.showTerms}</button>
            </div>
            {(l.source === 'you' || l.reportReason) && (
              <p className="flags">
                {l.source === 'you' && <span className="chip mine">{s.yours}</span>}
                {l.reportReason && <span className="chip flag">{s.underReview}</span>}
              </p>
            )}
            <div className="card-actions">
              <button type="button" className={`btn ${closed ? 'outline' : 'primary'}`} onClick={() => onOpen(l.id)}>
                {closed ? s.viewDetails : s.contactSeller}
              </button>
              <span className="status-toggle" role="group" aria-label={s.statusOf(l.brand)}>
                <button type="button" aria-pressed={!l.sold} disabled={expired} onClick={() => l.sold && onToggleSold(l)}>
                  {expired && !l.sold ? s.expired : s.available}
                </button>
                <button type="button" aria-pressed={l.sold} onClick={() => !l.sold && onToggleSold(l)}>{s.sold}</button>
              </span>
            </div>
          </div>
        </div>
        <div className="face back">
          <h3><bdi>{l.brand}</bdi></h3>
          {tags.length > 0 && <p className="tags">{tags.map((t) => <span key={t} className="tag">{tagLabel(s, t)}</span>)}</p>}
          <p className="back-text" dir="auto">{l.terms || s.noTerms}</p>
          <button type="button" className="btn outline" onClick={() => setFlipped(false)}>{s.backToCard}</button>
        </div>
      </article>
    </Tilt>
  );
}
