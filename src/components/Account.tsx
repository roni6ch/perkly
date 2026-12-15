import { useEffect, useRef, useState, type FormEvent } from 'react';
import { accountFromCredential, googleClientId, type Account } from '../lib/auth';
import { useStrings } from '../lib/i18n';
import { Drawer, Field } from './bits';

export function Avatar({ account, large }: { account: Account | null; large?: boolean }) {
  const [broken, setBroken] = useState(false);
  const letter = account ? Array.from(account.name.trim())[0]?.toUpperCase() : '';
  return (
    <span className={`avatar${account ? ' in' : ''}${large ? ' large' : ''}`} aria-hidden="true">
      {account?.picture && !broken ? (
        <img src={account.picture} alt="" referrerPolicy="no-referrer" onError={() => setBroken(true)} />
      ) : letter ? letter : (
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <circle cx="12" cy="8" r="4" /><path d="M4 21c1.5-4 4.5-6 8-6s6.500 2 8 6" />
        </svg>
      )}
    </span>
  );
}

/** Google draws its own button, so users can tell it is the real one. */
function GoogleButton({ clientId, theme, onAccount }: { clientId: string; theme: 'light' | 'dark'; onAccount: (a: Account) => void }) {
  const s = useStrings();
  const box = useRef<HTMLDivElement>(null);
  const done = useRef(onAccount);
  done.current = onAccount;
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const render = () => {
      const id = (window as any).google?.accounts.id;
      if (!id || !box.current) return setFailed(true);
      id.initialize({
        client_id: clientId,
        callback: (r: { credential: string }) => {
          const a = accountFromCredential(r.credential, clientId);
          if (a) done.current(a);
          else setFailed(true);
        },
      });
      id.renderButton(box.current, { theme: theme === 'dark' ? 'filled_black' : 'outline', size: 'large', shape: 'pill', width: 280, locale: s.dir === 'rtl' ? 'he' : 'en' });
    };
    if ((window as any).google?.accounts) return render();
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.onload = render;
    script.onerror = () => { script.remove(); setFailed(true); };
    document.head.appendChild(script);
  }, [clientId, theme, s.dir]);

  return (
    <>
      <div ref={box} className="google-slot" />
      {failed && <p className="error" role="alert">{s.googleFailed}</p>}
    </>
  );
}

interface Props {
  account: Account | null;
  theme: 'light' | 'dark';
  onSignIn: (a: Account) => void;
  onSignOut: () => void;
  onClose: () => void;
}

export function AccountPanel({ account, theme, onSignIn, onSignOut, onClose }: Props) {
  const s = useStrings();
  const [name, setName] = useState('');
  const [missing, setMissing] = useState(false);
  const clientId = googleClientId();

  const demo = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return setMissing(true);
    onSignIn({ id: 'demo', name: name.trim(), email: '', picture: '', provider: 'demo' });
  };

  return (
    <Drawer title={account ? s.account : s.signIn} onClose={onClose}>
      {account ? (
        <>
          <div className="profile">
            <Avatar account={account} large />
            <div>
              <h3><bdi>{account.name}</bdi></h3>
              <p className="sub">{account.provider === 'google' ? <bdi dir="ltr">{account.email}</bdi> : s.demoProfile}</p>
            </div>
          </div>
          <p className="note">{s.sessionNote}</p>
          <button type="button" className="btn outline big" onClick={onSignOut}>{s.signOut}</button>
        </>
      ) : clientId ? (
        <>
          <p>{s.signInWhy}</p>
          <GoogleButton clientId={clientId} theme={theme} onAccount={onSignIn} />
          <p className="note">{s.sessionNote}</p>
        </>
      ) : (
        <form className="form" noValidate onSubmit={demo}>
          <p>{s.signInWhy}</p>
          <p className="banner">{s.googleOff}</p>
          <Field id="demo-name" label={s.yourName} error={missing ? s.errors.seller : undefined}>
            <input id="demo-name" dir="auto" aria-invalid={missing} autoComplete="nickname" value={name} onChange={(e) => { setName(e.target.value); setMissing(false); }} />
          </Field>
          <button type="submit" className="btn primary wide big">{s.demoStart}</button>
          <p className="note">{s.sessionNote}</p>
        </form>
      )}
    </Drawer>
  );
}
