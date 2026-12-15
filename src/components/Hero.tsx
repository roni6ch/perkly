import type { Listing } from '../types';
import { discountPct, money } from '../lib/format';
import { ltr, useStrings } from '../lib/i18n';
import { toneOf } from './bits';
import { Tilt } from './Tilt';

interface Props {
  deals: Listing[];
  stats: [label: string, value: string][];
  onOpen: (id: string) => void;
  onWallet: () => void;
  onSell: () => void;
}

export function Hero({ deals, stats, onOpen, onWallet, onSell }: Props) {
  const s = useStrings();
  return (
    <section className="hero">
      <div className="hero-copy">
        <h1>{s.heroTitle}</h1>
        <p>{s.heroText}</p>
        <div className="actions">
          <button type="button" className="btn primary big" onClick={onWallet}>{s.openWallet}</button>
          <button type="button" className="btn outline big" onClick={onSell}>{s.listVoucher}</button>
        </div>
        <dl className="stats">
          {stats.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
        </dl>
      </div>
      {deals.length > 0 && (
        <div className="stage" role="group" aria-label={s.topDeals}>
          <Tilt className="stage-tilt">
            <div className="fan">
              {deals.map((l, i) => (
                <button key={l.id} type="button" className={`floater f${i} tone${toneOf(l.brand)}`} onClick={() => onOpen(l.id)}>
                  <span className="floater-top">
                    <bdi>{l.brand}</bdi>
                    <span className="floater-pct">{ltr(`-${discountPct(l.faceValue, l.askingPrice)}%`)}</span>
                  </span>
                  <span className="chipmark" aria-hidden="true" />
                  <span className="floater-bottom">
                    <span>{s.types[l.type]}</span>
                    <b>{money(l.faceValue)}</b>
                  </span>
                </button>
              ))}
            </div>
          </Tilt>
        </div>
      )}
    </section>
  );
}
