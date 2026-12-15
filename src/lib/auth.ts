// Sign in with Google (Google Identity Services). It runs only when the page is
// served over http(s) and has a client ID:
//   <meta name="perkly:google-client-id" content="....apps.googleusercontent.com">
// Without one, a clearly labelled demo profile stands in. Either way this is a
// browser-only session: it separates wallets on screen but protects nothing.
// Real authorization needs a server that verifies the Google ID token.
import { useCallback, useState } from 'react';

export interface Account {
  id: string;
  name: string;
  email: string;
  picture: string;
  provider: 'google' | 'demo';
}

const KEY = 'perkly:account';

export function googleClientId(): string {
  const id = document.querySelector<HTMLMetaElement>('meta[name="perkly:google-client-id"]')?.content.trim() ?? '';
  return /^https?:$/.test(window.location.protocol) ? id : '';
}

/** Reads the profile out of a Google ID token. Returns null if it isn't one meant for this app. */
export function accountFromCredential(credential: string, clientId: string, now = Date.now()): Account | null {
  try {
    const body = credential.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const bytes = Uint8Array.from(atob(body), (c) => c.charCodeAt(0));
    const p = JSON.parse(new TextDecoder().decode(bytes));
    const issuer = p.iss === 'https://accounts.google.com' || p.iss === 'accounts.google.com';
    if (!issuer || p.aud !== clientId || !p.sub || !(p.exp * 1000 > now)) return null;
    return {
      id: `google:${p.sub}`, name: String(p.name ?? p.email ?? ''), email: String(p.email ?? ''),
      picture: String(p.picture ?? '').startsWith('https://') ? p.picture : '', provider: 'google',
    };
  } catch {
    return null;
  }
}

function load(): Account | null {
  try {
    const a = JSON.parse(window.localStorage.getItem(KEY) ?? '');
    return typeof a?.id === 'string' && typeof a?.name === 'string' ? a : null;
  } catch {
    return null;
  }
}

export function useAccount() {
  const [account, setAccount] = useState<Account | null>(load);
  const signIn = useCallback((a: Account) => {
    try { window.localStorage.setItem(KEY, JSON.stringify(a)); } catch { /* this visit only */ }
    setAccount(a);
  }, []);
  const signOut = useCallback(() => {
    try { window.localStorage.removeItem(KEY); } catch { /* nothing stored */ }
    (window as any).google?.accounts.id.disableAutoSelect();
    setAccount(null);
  }, []);
  return { account, signIn, signOut };
}
