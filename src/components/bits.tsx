import { useEffect, useId, useRef, useState, type InputHTMLAttributes, type ReactNode } from 'react';
import { expiryStatus, formatDate } from '../lib/dates';
import { ltr, useStrings } from '../lib/i18n';
import type { Seller } from '../types';

/** One of six card materials, fixed per brand. */
export const toneOf = (name: string) => [...name.trim().toLowerCase()].reduce((h, c) => (Math.imul(h, 17) + c.charCodeAt(0)) >>> 0, 31) % 6;

export function Monogram({ name }: { name: string }) {
  const letters = name.split(/\s+/).filter((w) => /^[\p{L}\p{N}]/u.test(w)).slice(0, 2).map((w) => Array.from(w)[0]).join('').toUpperCase();
  return <span className={`mono tone${toneOf(name)}`} aria-hidden="true">{letters || '?'}</span>;
}

/** The discount, drawn as the torn-off stub of a voucher. */
export function Stub({ pct, muted, large }: { pct: number; muted?: boolean; large?: boolean }) {
  const s = useStrings();
  const tier = muted ? 'off' : pct >= 35 ? 'hot' : pct >= 20 ? 'good' : 'mild';
  return (
    <span className={`stub ${tier}${large ? ' large' : ''}`}>
      <b>{ltr(`${pct}%`)}</b>
      <small>{s.off}</small>
    </span>
  );
}

export function Expiry({ date }: { date: string }) {
  const s = useStrings();
  const { urgency, days } = expiryStatus(date);
  return (
    <span className={`expiry ${urgency}`}>
      <span className="expiry-date">{formatDate(date, s.locale)}</span>
      <span className="expiry-left">{days < 0 ? s.expired : days === 0 ? s.expiresToday : s.timeLeft(days)}</span>
    </span>
  );
}

export function Trust({ seller }: { seller: Seller }) {
  const s = useStrings();
  return (
    <span className="trust">
      <span className="trust-name">
        <bdi>{seller.name}</bdi>
        {seller.verified && (
          <span className="verified" title={s.verifiedTitle}>
            <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
              <path fill="currentColor" d="M8 0l2 1.7 2.6-.1.7 2.5 2.2 1.5-.9 2.4.9 2.4-2.2 1.5-.7 2.5-2.6-.1L8 16l-2-1.700-2.600.100-.700-2.500L.500 10.400 1.400 8 .500 5.600l2.200-1.500.700-2.500 2.600.100z" />
              <path fill="none" stroke="var(--surface)" strokeWidth="1.8" d="M4.8 8.2l2.2 2.2 4.2-4.4" />
            </svg>
            <span className="sr">{s.verified}</span>
          </span>
        )}
      </span>
      <span className="trust-meta">
        {seller.trades > 0 ? s.trades(seller.trades, seller.rating) : s.newSeller}
      </span>
    </span>
  );
}

/** Native modal dialog: focus trapping and Esc come with it. */
export function Drawer({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const s = useStrings();
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!;
    if (!d.open) d.showModal();
  }, []);
  return (
    <dialog ref={ref} className="drawer" aria-label={title} onClose={onClose} onClick={(e) => e.target === ref.current && ref.current.close()}>
      <div className="drawer-inner">
        <header className="drawer-head">
          <h2>{title}</h2>
          <button type="button" className="btn ghost icon" aria-label={s.close} onClick={() => ref.current?.close()}>✕</button>
        </header>
        <div className="drawer-body">{children}</div>
      </div>
    </dialog>
  );
}

export function CopyButton({ text, label, onFail }: { text: string; label: string; onFail?: () => void }) {
  const s = useStrings();
  const [state, setState] = useState<'idle' | 'ok' | 'fail'>('idle');
  useEffect(() => {
    if (state === 'idle') return;
    const t = setTimeout(() => setState('idle'), 2500);
    return () => clearTimeout(t);
  }, [state]);
  const copy = () => {
    const fail = () => { setState('fail'); onFail?.(); };
    try {
      navigator.clipboard.writeText(text).then(() => setState('ok'), fail);
    } catch {
      fail();
    }
  };
  return (
    <button type="button" className="btn primary" onClick={copy} aria-live="polite">
      {state === 'ok' ? s.copied : state === 'fail' ? s.copyFailed : label}
    </button>
  );
}

/** Two-step button, because the artifact viewer has no confirm() dialog. */
export function ConfirmButton({ label, confirm, onConfirm, className = 'btn ghost' }: { label: string; confirm: string; onConfirm: () => void; className?: string }) {
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    if (!armed) return;
    const t = setTimeout(() => setArmed(false), 3500);
    return () => clearTimeout(t);
  }, [armed]);
  return (
    <button type="button" className={className} onClick={() => (armed ? (setArmed(false), onConfirm()) : setArmed(true))}>
      {armed ? confirm : label}
    </button>
  );
}

export function Field({ id, label, error, hint, children }: { id: string; label: string; error?: string; hint?: ReactNode; children: ReactNode }) {
  return (
    <div className={`field${error ? ' invalid' : ''}`}>
      <label htmlFor={id}>{label}</label>
      {children}
      {error ? <p className="error" id={`${id}-error`} role="alert">{error}</p> : hint ? <p className="hint">{hint}</p> : null}
    </div>
  );
}

/** A toggle bar for choosing one of a few options. */
export function Segmented<T extends string>({ legend, value, options, onChange, inline }: {
  legend: string; value: T; options: { value: T; label: string }[]; onChange: (v: T) => void; inline?: boolean;
}) {
  const id = useId();
  return (
    <div className={`seg${inline ? ' inline' : ''}`}>
      <span className="seg-label" id={id}>{legend}</span>
      <div className="seg-track" role="group" aria-labelledby={id}>
        {options.map((o) => (
          <button key={o.value} type="button" aria-pressed={value === o.value} onClick={() => onChange(o.value)}>{o.label}</button>
        ))}
      </div>
    </div>
  );
}

/** Number input with the shekel sign built in. */
export function MoneyInput(props: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <span className="affix">
      <span className="affix-sym" aria-hidden="true">₪</span>
      <input type="number" min="1" step="any" inputMode="decimal" {...props} />
    </span>
  );
}
