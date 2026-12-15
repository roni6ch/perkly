import { useEffect, useState } from 'react';
import type { Filters, Listing, WalletItem } from './types';
import { useBoard } from './lib/useBoard';
import { DEFAULT_FILTERS, filterListings, isClosed } from './lib/listings';
import { discountPct, money } from './lib/format';
import { daysLeft } from './lib/dates';
import { I18nContext, STRINGS, tagLabel } from './lib/i18n';
import { usePrefs } from './lib/usePrefs';
import { localizeListing } from './data/samples.he';
import { FilterBar } from './components/FilterBar';
import { ListingTable } from './components/ListingTable';
import { MarketCards } from './components/MarketCards';
import { Hero } from './components/Hero';
import { Wallet, WalletForm, blankItem } from './components/Wallet';
import { ContactPanel } from './components/ContactPanel';
import { ListingForm } from './components/Forms';
import { AccountPanel, Avatar } from './components/Account';
import { useAccount, type Account } from './lib/auth';
import { ConfirmButton } from './components/bits';

type Page = 'market' | 'wallet';
type View = 'cards' | 'list';
type Panel =
  | { kind: 'listing'; id: string }
  | { kind: 'sell'; from?: WalletItem }
  | { kind: 'item'; item: WalletItem; isNew: boolean }
  | { kind: 'account'; then?: 'add' }
  | null;
type Toast = { text: string; undo?: () => void; key: number } | null;

const VIEW_KEY = 'stub-board:view';
const pageFromHash = (): Page => (window.location.hash === '#wallet' ? 'wallet' : 'market');
const savedView = (): View => {
  try { return window.localStorage.getItem(VIEW_KEY) === 'list' ? 'list' : 'cards'; } catch { return 'cards'; }
};

export function App() {
  const board = useBoard();
  const { lang, theme, toggleLang, toggleTheme } = usePrefs();
  const { account, signIn, signOut } = useAccount();
  const s = STRINGS[lang];
  const [page, setPage] = useState<Page>(pageFromHash);
  const [view, setView] = useState<View>(savedView);
  const [filters, setFilters] = useState<Filters>(DEFAULT_FILTERS);
  const [panel, setPanel] = useState<Panel>(null);
  const [toast, setToast] = useState<Toast>(null);

  useEffect(() => {
    const onHash = () => setPage(pageFromHash());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 6000);
    return () => clearTimeout(t);
  }, [toast]);

  const { claimWallet } = board;
  useEffect(() => { if (account) claimWallet(account.id); }, [account, claimWallet]);

  const notify = (text: string, undo?: () => void) => setToast({ text, undo, key: Date.now() });
  const go = (next: Page) => {
    setPage(next);
    try { window.history.replaceState(null, '', `#${next}`); } catch { /* sandboxed */ }
    window.scrollTo(0, 0);
  };
  const pickView = (next: View) => {
    setView(next);
    try { window.localStorage.setItem(VIEW_KEY, next); } catch { /* this visit only */ }
  };

  // Screens work on the localized view; updates go back to stored records by id.
  const all = board.listings.map((l) => localizeListing(l, lang));
  const shown = filterListings(all, filters, new Date(), (t) => tagLabel(s, t));
  const live = all.filter((l) => !isClosed(l));
  const byDiscount = [...live].sort((a, b) => discountPct(b.faceValue, b.askingPrice) - discountPct(a.faceValue, a.askingPrice));
  const mine = account ? board.wallet.filter((i) => i.owner === account.id) : [];
  const brands = [...new Set([...all.map((l) => l.brand), ...mine.map((i) => i.brand)])].filter(Boolean).sort();
  const newItem = () => setPanel({ kind: 'item', item: blankItem({ owner: account?.id }), isNew: true });
  const finishSignIn = (a: Account) => {
    const then = panel?.kind === 'account' ? panel.then : undefined;
    signIn(a);
    notify(s.welcome(a.name));
    setPanel(then === 'add' ? { kind: 'item', item: blankItem({ owner: a.id }), isNew: true } : null);
  };
  // "Sort" is a view preference, so it doesn't count as an active filter.
  const dirty = (Object.keys(DEFAULT_FILTERS) as (keyof Filters)[]).some((k) => k !== 'sort' && filters[k] !== DEFAULT_FILTERS[k]);
  const clear = () => setFilters((f) => ({ ...DEFAULT_FILTERS, sort: f.sort }));

  const toggleSold = (l: Listing) => {
    board.updateListing(l.id, { sold: !l.sold });
    notify(l.sold ? s.markedAvailable(l.brand) : s.markedSold(l.brand), () => board.updateListing(l.id, { sold: l.sold }));
  };
  const open = (id: string) => setPanel({ kind: 'listing', id });
  const active = panel?.kind === 'listing' ? all.find((l) => l.id === panel.id) : undefined;
  const close = () => setPanel(null);

  return (
    <I18nContext.Provider value={s}>
    <div className="app">
      <header className="top">
        <button type="button" className="logo" onClick={() => go('market')}>
          <span className="logo-mark" aria-hidden="true"><i /><i /><i>%</i></span>
          <span><b>Perkly</b><small>{s.tagline}</small></span>
        </button>
        <nav className="nav" aria-label={s.mainNav}>
          <button type="button" aria-current={page === 'market' ? 'page' : undefined} onClick={() => go('market')}>{s.navMarket}</button>
          <button type="button" aria-current={page === 'wallet' ? 'page' : undefined} onClick={() => go('wallet')}>
            {s.navWallet} {mine.length > 0 && <span className="count">{mine.length}</span>}
          </button>
        </nav>
        <div className="prefs">
          <button type="button" className="btn outline" id="lang-toggle" lang={lang === 'he' ? 'en' : 'he'} onClick={() => { setToast(null); setFilters((f) => ({ ...f, query: '' })); toggleLang(); }}>{s.switchLang}</button>
          <button type="button" className="btn outline icon" id="theme-toggle" aria-label={theme === 'dark' ? s.toLight : s.toDark} title={theme === 'dark' ? s.toLight : s.toDark} onClick={toggleTheme}>
            <ThemeIcon dark={theme === 'dark'} />
          </button>
          <button type="button" className="avatar-btn" id="account" aria-label={account ? `${s.account}: ${account.name}` : s.signIn} title={account ? account.name : s.signIn} onClick={() => setPanel({ kind: 'account' })}>
            <Avatar key={account?.picture} account={account} />
          </button>
        </div>
      </header>

      {!board.persisted && <p className="banner warn" role="alert">{s.storageBlocked}</p>}

      <main>
        {page === 'market' ? (
          <>
            <Hero
              deals={byDiscount.slice(0, 3)}
              stats={[
                [s.liveListings, String(live.length)],
                [s.endingWeek, String(live.filter((l) => daysLeft(l.expires) <= 7).length)],
                [s.savingsOffer, money(Math.round(live.reduce((sum, l) => sum + l.faceValue - l.askingPrice, 0)))],
              ]}
              onOpen={open}
              onWallet={() => { go('wallet'); if (account) newItem(); else setPanel({ kind: 'account', then: 'add' }); }}
              onSell={() => setPanel({ kind: 'sell' })}
            />

            <FilterBar filters={filters} dirty={dirty} onClear={clear} onChange={(p) => setFilters((f) => ({ ...f, ...p }))} />

            <div className="result-bar">
              <p aria-live="polite">{s.showing(shown.length, all.length)}</p>
              <fieldset className="segmented">
                <legend className="sr">{s.viewAs}</legend>
                <button type="button" aria-pressed={view === 'cards'} onClick={() => pickView('cards')}>{s.viewCards}</button>
                <button type="button" aria-pressed={view === 'list'} onClick={() => pickView('list')}>{s.viewList}</button>
              </fieldset>
            </div>

            {shown.length === 0 ? (
              <div className="empty">
                <span className="ghost-card" aria-hidden="true" />
                <h3>{all.length === 0 ? s.nothingYet : s.noMatches}</h3>
                <p>{s.emptyMarket}</p>
                {dirty && <button type="button" className="btn outline" onClick={clear}>{s.clearFilters}</button>}
              </div>
            ) : view === 'cards' ? (
              <MarketCards listings={shown} onOpen={open} onToggleSold={toggleSold} />
            ) : (
              <ListingTable listings={shown} onOpen={open} onToggleSold={toggleSold} />
            )}
          </>
        ) : !account ? (
          <div className="empty locked">
            <span className="ghost-card" aria-hidden="true" />
            <h1>{s.walletTitle}</h1>
            <p>{s.signInWhy}</p>
            <button type="button" className="btn primary big" onClick={() => setPanel({ kind: 'account' })}>{s.signIn}</button>
          </div>
        ) : (
          <Wallet
            items={mine}
            listings={board.listings}
            onAdd={newItem}
            onAddMany={(items, stored) => { board.addItems(items.map((i) => ({ ...i, owner: account.id }))); notify(stored ? s.photosAdded(items.length) : s.photoSessionOnly); }}
            onEdit={(item) => setPanel({ kind: 'item', item, isNew: false })}
            onSell={(from) => setPanel({ kind: 'sell', from })}
            onStopSelling={(l) => { board.removeListing(l.id); notify(s.stoppedSelling(l.brand), () => board.addListing(l)); }}
            onSold={toggleSold}
            onUsed={(item, used) => board.saveItem({ ...item, used })}
            onError={notify}
          />
        )}
      </main>

      <footer className="foot">
        <p>{s.footBoard}</p>
        <p>{s.footDemo}</p>
        {page === 'market' && <ConfirmButton label={s.reset} confirm={s.resetConfirm} onConfirm={() => { board.restoreSamples(); clear(); notify(s.resetDone); }} />}
      </footer>

      {active && (
        <ContactPanel
          listing={active}
          onClose={close}
          onUpdate={(patch) => board.updateListing(active.id, patch)}
          onDelete={() => { board.removeListing(active.id); close(); notify(s.listingDeleted); }}
        />
      )}
      {panel?.kind === 'item' && (
        <WalletForm
          item={panel.item}
          isNew={panel.isNew}
          brands={brands}
          onClose={close}
          onSave={(item, stored) => { board.saveItem(item); close(); notify(stored ? s.itemSaved : s.photoSessionOnly); }}
          onDelete={() => { board.removeItem(panel.item); close(); notify(s.itemDeleted); }}
        />
      )}
      {panel?.kind === 'sell' && (
        <ListingForm brands={brands} from={panel.from} sellerName={account?.name} onClose={close} onSubmit={(l) => {
          board.addListing(l);
          if (!panel.from) { setFilters({ ...DEFAULT_FILTERS, sort: 'newest' }); go('market'); }
          close();
          notify(s.listingLive(l.brand));
        }} />
      )}

      {panel?.kind === 'account' && (
        <AccountPanel account={account} theme={theme} onSignIn={finishSignIn} onSignOut={() => { signOut(); close(); notify(s.signedOut); }} onClose={close} />
      )}

      <div className="toast-area" role="status">
        {toast && (
          <div className="toast" key={toast.key}>
            <span>{toast.text}</span>
            {toast.undo && <button type="button" className="btn link" onClick={() => { toast.undo!(); setToast(null); }}>{s.undo}</button>}
          </div>
        )}
      </div>
    </div>
    </I18nContext.Provider>
  );
}

function ThemeIcon({ dark }: { dark: boolean }) {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      {dark ? (
        <><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M19.1 4.9l-1.4 1.4M6.3 17.7l-1.4 1.4" /></>
      ) : (
        <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
      )}
    </svg>
  );
}
