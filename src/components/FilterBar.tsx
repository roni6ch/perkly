import type { Filters, SortKey } from '../types';
import { ltr, useStrings } from '../lib/i18n';
import { Segmented } from './bits';

interface Props {
  filters: Filters;
  onChange: (patch: Partial<Filters>) => void;
  onClear: () => void;
  dirty: boolean;
}

const DISCOUNTS = [0, 10, 20, 30, 40];

export function FilterBar({ filters: f, onChange, onClear, dirty }: Props) {
  const s = useStrings();
  return (
    <section className="filters" aria-label={s.filtersLabel}>
      <div className="filters-top">
        <input
          id="search" type="search" className="search" dir="auto"
          placeholder={s.search}
          aria-label={s.search}
          value={f.query} onChange={(e) => onChange({ query: e.target.value })}
        />
        <label className="select">
            <span>{s.sort}</span>
            <select id="sort" value={f.sort} onChange={(e) => onChange({ sort: e.target.value as SortKey })}>
              <option value="discount">{s.sortDiscount}</option>
              <option value="newest">{s.sortNewest}</option>
              <option value="expiring">{s.sortExpiring}</option>
            </select>
          </label>
      </div>
      <div className="filters-row">
        <Segmented inline legend={s.minDiscount} value={String(f.minDiscount)}
          options={DISCOUNTS.map((d) => ({ value: String(d), label: d === 0 ? s.any : ltr(`${d}%+`) }))}
          onChange={(v) => onChange({ minDiscount: Number(v) })} />
        <Segmented inline legend={s.type} value={f.type}
          options={[
            { value: 'any', label: s.allTypes }, { value: 'gift_card', label: s.types.gift_card },
            { value: 'store_credit', label: s.types.store_credit }, { value: 'coupon', label: s.types.coupon },
          ]}
          onChange={(type) => onChange({ type })} />
        <Segmented inline legend={s.redeem} value={f.channel}
          options={[
            { value: 'any', label: s.anywhere }, { value: 'both', label: s.channels.both },
            { value: 'online', label: s.channels.online }, { value: 'store', label: s.channels.store },
          ]}
          onChange={(channel) => onChange({ channel })} />
        <label className="check">
          <input id="hide-closed" type="checkbox" checked={f.hideClosed} onChange={(e) => onChange({ hideClosed: e.target.checked })} />
          {s.hideClosed}
        </label>
        {dirty && <button type="button" className="btn link" onClick={onClear}>{s.clearFilters}</button>}
      </div>
    </section>
  );
}
