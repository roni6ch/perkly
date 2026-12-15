import { useEffect, useLayoutEffect, useState } from 'react';
import { STRINGS, type Lang } from './i18n';

export type Theme = 'light' | 'dark';

const LANG_KEY = 'stub-board:lang';
const THEME_KEY = 'stub-board:theme';

function read(key: string): string | null {
  try { return window.localStorage.getItem(key); } catch { return null; }
}
function write(key: string, value: string) {
  try { window.localStorage.setItem(key, value); } catch { /* preference lasts for this visit only */ }
}

/** The theme on screen when the user hasn't picked one: the host's attribute, else the system. */
function ambientTheme(): Theme {
  const attr = document.documentElement.getAttribute('data-theme');
  if (attr === 'light' || attr === 'dark') return attr;
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function usePrefs() {
  const [lang, setLang] = useState<Lang>(() => (read(LANG_KEY) === 'en' ? 'en' : 'he'));
  const [chosen, setChosen] = useState<Theme | null>(() => {
    const v = read(THEME_KEY);
    return v === 'light' || v === 'dark' ? v : null;
  });
  const [ambient, setAmbient] = useState<Theme>(ambientTheme);
  const theme = chosen ?? ambient;

  useLayoutEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = STRINGS[lang].dir;
  }, [lang]);

  useLayoutEffect(() => {
    if (chosen) document.documentElement.setAttribute('data-theme', chosen);
  }, [chosen]);

  // Until the user picks, keep the toggle in step with the system and the host.
  useEffect(() => {
    if (chosen) return;
    const update = () => setAmbient(ambientTheme());
    const media = window.matchMedia?.('(prefers-color-scheme: dark)');
    media?.addEventListener('change', update);
    const observer = new MutationObserver(update);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    return () => { media?.removeEventListener('change', update); observer.disconnect(); };
  }, [chosen]);

  return {
    lang,
    theme,
    toggleLang: () => { const next = lang === 'he' ? 'en' : 'he'; write(LANG_KEY, next); setLang(next); },
    toggleTheme: () => { const next = theme === 'dark' ? 'light' : 'dark'; write(THEME_KEY, next); setChosen(next); },
  };
}
