import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import type { Channel, Listing, VoucherType, WalletItem } from '../types';
import { money } from '../lib/format';
import { useStrings } from '../lib/i18n';
import { deleteImage, saveImage, shrinkImage, useImage } from '../lib/images';
import { newId } from '../lib/useBoard';
import { listingFor, walletStatus, walletTotals, type WalletStatus } from '../lib/wallet';
import { ConfirmButton, Drawer, Expiry, Field, MoneyInput, Segmented, toneOf } from './bits';
import { Tilt } from './Tilt';

interface Props {
  items: WalletItem[];
  listings: Listing[];
  onAdd: () => void;
  onAddMany: (items: WalletItem[], allStored: boolean) => void;
  onEdit: (item: WalletItem) => void;
  onSell: (item: WalletItem) => void;
  onStopSelling: (listing: Listing) => void;
  onSold: (listing: Listing) => void;
  onUsed: (item: WalletItem, used: boolean) => void;
  onError: (message: string) => void;
}

const STATUSES: WalletStatus[] = ['held', 'forsale', 'sold', 'used', 'expired'];

export function blankItem(patch: Partial<WalletItem> = {}): WalletItem {
  return { id: newId(), brand: '', value: null, expires: '', type: 'gift_card', channel: 'both', secret: '', imageId: null, used: false, createdAt: new Date().toISOString(), ...patch };
}

export function Wallet(p: Props) {
  const s = useStrings();
  const [filter, setFilter] = useState<WalletStatus | 'all'>('all');
  const [busy, setBusy] = useState(false);
  const files = useRef<HTMLInputElement>(null);
  const totals = walletTotals(p.items, p.listings);
  const shown = p.items.filter((i) => filter === 'all' || walletStatus(i, p.listings) === filter);

  const addMany = async (e: ChangeEvent<HTMLInputElement>) => {
    const picked = [...(e.target.files ?? [])];
    e.target.value = '';
    setBusy(true);
    const made: WalletItem[] = [];
    let stored = true;
    for (const file of picked) {
      try {
        const blob = await shrinkImage(file);
        const id = newId();
        stored = (await saveImage(id, blob)) && stored;
        made.push(blankItem({ imageId: id }));
      } catch {
        p.onError(s.errors.image);
      }
    }
    setBusy(false);
    if (made.length) p.onAddMany(made, stored);
  };

  return (
    <section className="wallet" aria-labelledby="wallet-title">
      <header className="wallet-head">
        <div>
          <h1 id="wallet-title">{s.walletTitle}</h1>
          <p className="sub">{s.walletPrivate}</p>
        </div>
        <div className="actions">
          <button type="button" className="btn outline big" disabled={busy} onClick={() => files.current?.click()}>{s.addPhotos}</button>
          <button type="button" className="btn primary big" onClick={p.onAdd}>{s.addVoucher}</button>
          <input ref={files} id="bulk-photos" type="file" accept="image/*" multiple hidden onChange={addMany} />
        </div>
      </header>

      <dl className="pocket">
        <div className="pocket-main"><dt>{s.totalValue}</dt><dd>{money(totals.value)}</dd></div>
        <div><dt>{s.inWallet}</dt><dd>{totals.count}</dd></div>
        <div><dt>{s.forSaleCount}</dt><dd>{totals.forSale}</dd></div>
        <div><dt>{s.expiringMonth}</dt><dd>{totals.soon}</dd></div>
      </dl>

      {p.items.length === 0 ? (
        <div className="empty">
          <span className="ghost-card" aria-hidden="true" />
          <h3>{s.walletEmptyTitle}</h3>
          <p>{s.walletEmptyText}</p>
          <button type="button" className="btn primary" onClick={p.onAdd}>{s.addVoucher}</button>
        </div>
      ) : (
        <>
          <div className="chips wallet-filter" role="group" aria-label={s.filtersLabel}>
            {(['all', ...STATUSES] as const).map((k) => (
              <button key={k} type="button" aria-pressed={filter === k} onClick={() => setFilter(k)}>
                {k === 'all' ? s.walletAll : s.walletStatus[k]}
              </button>
            ))}
          </div>
          {shown.length === 0 ? (
            <p className="empty">{s.walletNone}</p>
          ) : (
            <ul className="deck">
              {shown.map((item) => <li key={item.id}><HeldCard item={item} {...p} /></li>)}
            </ul>
          )}
        </>
      )}
    </section>
  );
}

function HeldCard({ item, listings, onEdit, onSell, onStopSelling, onSold, onUsed }: { item: WalletItem } & Props) {
  const s = useStrings();
  const photo = useImage(item.imageId);
  const status = walletStatus(item, listings);
  const listing = listingFor(item, listings);
  const closed = status === 'used' || status === 'sold' || status === 'expired';
  const name = item.brand || s.needsDetails;

  return (
    <Tilt>
      <article className={`card held tone${toneOf(item.brand)}${closed ? ' closed' : ''}`} data-id={item.id}>
        <div className="face front">
          <div className="plate">
            <button type="button" className="photo" onClick={() => onEdit(item)} aria-label={`${s.editVoucher}: ${name}`}>
              {photo ? <img src={photo} alt="" /> : <span>{s.noPhoto}</span>}
            </button>
            <div className="plate-head">
              <span className="kind">{s.types[item.type]}</span>
              <h3><bdi>{name}</bdi></h3>
            </div>
            <p className="amount">{item.value ? <b>{money(item.value)}</b> : <span>{s.noValue}</span>}</p>
            {closed && <span className="stamp">{s.walletStatus[status]}</span>}
          </div>
          <div className="slip">
            <div className="slip-row">
              <span className={`chip state ${status}`}>{s.walletStatus[status]}</span>
              {item.expires ? <Expiry date={item.expires} /> : <span className="sub">{s.noExpiry}</span>}
            </div>
            {status === 'forsale' && listing && <p className="asking">{s.askingFor(money(listing.askingPrice))}</p>}
            <div className="card-actions">
              {status === 'held' && (
                <>
                  <button type="button" className="btn primary" onClick={() => (item.brand ? onSell(item) : onEdit(item))}>{s.sell}</button>
                  <button type="button" className="btn outline" onClick={() => onUsed(item, true)}>{s.usedIt}</button>
                </>
              )}
              {status === 'forsale' && listing && (
                <>
                  <button type="button" className="btn primary" onClick={() => onSold(listing)}>{s.soldIt}</button>
                  <button type="button" className="btn outline" onClick={() => onStopSelling(listing)}>{s.stopSelling}</button>
                </>
              )}
              {status === 'used' && <button type="button" className="btn outline" onClick={() => onUsed(item, false)}>{s.restore}</button>}
              <button type="button" className="btn ghost" onClick={() => onEdit(item)}>{s.edit}</button>
            </div>
          </div>
        </div>
      </article>
    </Tilt>
  );
}

interface FormProps {
  item: WalletItem;
  isNew: boolean;
  brands: string[];
  onClose: () => void;
  onSave: (item: WalletItem, stored: boolean) => void;
  onDelete: () => void;
}

export function WalletForm({ item, isNew, brands, onClose, onSave, onDelete }: FormProps) {
  const s = useStrings();
  const [brand, setBrand] = useState(item.brand);
  const [value, setValue] = useState(item.value ? String(item.value) : '');
  const [expires, setExpires] = useState(item.expires);
  const [type, setType] = useState<VoucherType>(item.type);
  const [channel, setChannel] = useState<Channel>(item.channel);
  const [secret, setSecret] = useState(item.secret);
  const [reveal, setReveal] = useState(false);
  const [picked, setPicked] = useState<{ blob: Blob; url: string } | null>(null);
  const [removed, setRemoved] = useState(false);
  const [photoError, setPhotoError] = useState('');
  const [brandError, setBrandError] = useState('');
  const [saving, setSaving] = useState(false);
  const stored = useImage(removed || picked ? null : item.imageId);
  const preview = picked?.url ?? stored;

  const pick = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const blob = await shrinkImage(file);
      if (picked) URL.revokeObjectURL(picked.url);
      setPicked({ blob, url: URL.createObjectURL(blob) });
      setRemoved(false);
      setPhotoError('');
    } catch {
      setPhotoError(s.errors.image);
    }
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!brand.trim()) return setBrandError(s.errors.brand);
    setSaving(true);
    let imageId = removed ? null : item.imageId;
    let ok = true;
    if (picked) {
      imageId = newId();
      ok = await saveImage(imageId, picked.blob);
    }
    if (item.imageId && item.imageId !== imageId) await deleteImage(item.imageId);
    onSave({ ...item, brand: brand.trim(), value: Number(value) > 0 ? Number(value) : null, expires, type, channel, secret: secret.trim(), imageId }, ok);
  };

  return (
    <Drawer title={isNew ? s.addVoucher : s.editVoucher} onClose={onClose}>
      <form className="form" noValidate onSubmit={submit}>
        <p className="note">{s.walletPrivate}</p>

        <div className="field">
          <span className="label">{s.photo}</span>
          <label className={`dropzone${preview ? ' has' : ''}`} htmlFor="photo">
            {preview ? <img src={preview} alt={s.photo} /> : <span>{s.choosePhoto}</span>}
          </label>
          <input id="photo" className="sr" type="file" accept="image/*" onChange={pick} />
          {photoError ? <p className="error" role="alert">{photoError}</p> : <p className="hint">{s.photoHint}</p>}
          {preview && (
            <div className="actions">
              <label className="btn outline" htmlFor="photo">{s.replacePhoto}</label>
              <button type="button" className="btn ghost" onClick={() => { setPicked(null); setRemoved(true); }}>{s.removePhoto}</button>
            </div>
          )}
        </div>

        <Field id="w-brand" label={s.brand} error={brandError}>
          <input id="w-brand" aria-invalid={!!brandError} dir="auto" list="w-brands" value={brand} onChange={(e) => { setBrand(e.target.value); setBrandError(''); }} />
          <datalist id="w-brands">{brands.map((b) => <option key={b} value={b} />)}</datalist>
        </Field>

        <div className="pair">
          <Field id="w-value" label={s.valueOptional}>
            <MoneyInput id="w-value" value={value} onChange={(e) => setValue(e.target.value)} />
          </Field>
          <Field id="w-expires" label={s.expiryOptional}>
            <input id="w-expires" type="date" value={expires} onChange={(e) => setExpires(e.target.value)} />
          </Field>
        </div>

        <Segmented legend={s.type} value={type} onChange={setType}
          options={[{ value: 'gift_card', label: s.types.gift_card }, { value: 'store_credit', label: s.types.store_credit }, { value: 'coupon', label: s.types.coupon }]} />
        <Segmented legend={s.where} value={channel} onChange={setChannel}
          options={[{ value: 'both', label: s.channels.both }, { value: 'online', label: s.channels.online }, { value: 'store', label: s.channels.store }]} />

        <Field id="w-secret" label={s.secret}>
          <span className="secret">
            <input id="w-secret" dir="ltr" autoComplete="off" type={reveal ? 'text' : 'password'} value={secret} onChange={(e) => setSecret(e.target.value)} />
            <button type="button" className="btn outline" aria-pressed={reveal} onClick={() => setReveal(!reveal)}>{reveal ? s.conceal : s.reveal}</button>
          </span>
        </Field>

        <button type="submit" className="btn primary wide big" disabled={saving}>{s.save}</button>
        {!isNew && <ConfirmButton label={s.deleteVoucher} confirm={s.deleteListingConfirm} onConfirm={onDelete} className="btn ghost danger" />}
      </form>
    </Drawer>
  );
}
