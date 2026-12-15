import { useCallback, useEffect, useState } from 'react';
import type { BoardData, Listing, WalletItem } from '../types';
import { refreshSamples, seedBoard } from '../data/seed';
import { deleteImage } from './images';
import { STORAGE_KEY, loadBoard, parseBoard, saveBoard } from './storage';

export function useBoard() {
  const [data, setData] = useState<BoardData>(() => {
    const stored = loadBoard();
    return stored ? refreshSamples(stored) : seedBoard();
  });
  const [persisted, setPersisted] = useState(true);

  useEffect(() => setPersisted(saveBoard(data)), [data]);

  // Keep other open tabs in step.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key !== STORAGE_KEY) return;
      const next = parseBoard(e.newValue);
      if (next) setData((cur) => (JSON.stringify(cur) === e.newValue ? cur : next));
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const addListing = useCallback((l: Listing) => setData((d) => ({ ...d, listings: [l, ...d.listings] })), []);
  const updateListing = useCallback(
    (id: string, patch: Partial<Listing>) =>
      setData((d) => ({ ...d, listings: d.listings.map((l) => (l.id === id ? { ...l, ...patch } : l)) })),
    [],
  );
  const removeListing = useCallback((id: string) => setData((d) => ({ ...d, listings: d.listings.filter((l) => l.id !== id) })), []);

  const addItems = useCallback((items: WalletItem[]) => setData((d) => ({ ...d, wallet: [...items, ...d.wallet] })), []);

  /** Saves a wallet item and carries the change into its listing, if it has one. */
  const saveItem = useCallback((item: WalletItem) => setData((d) => ({
    wallet: d.wallet.some((i) => i.id === item.id) ? d.wallet.map((i) => (i.id === item.id ? item : i)) : [item, ...d.wallet],
    listings: d.listings
      .filter((l) => !(item.used && l.walletId === item.id && !l.sold))
      .map((l) => l.walletId !== item.id || l.sold ? l : {
        ...l, brand: item.brand, type: item.type, channel: item.channel,
        expires: item.expires || l.expires,
        faceValue: item.value ?? l.faceValue,
        askingPrice: Math.min(l.askingPrice, item.value ?? l.faceValue),
      }),
  })), []);

  /** On sign-in, the account takes over vouchers saved without one (or by the demo profile). */
  const claimWallet = useCallback((owner: string) => setData((d) => {
    const free = (i: WalletItem) => !i.owner || (i.owner === 'demo' && owner !== 'demo');
    return d.wallet.some(free) ? { ...d, wallet: d.wallet.map((i) => (free(i) ? { ...i, owner } : i)) } : d;
  }), []);

  const removeItem = useCallback((item: WalletItem) => {
    if (item.imageId) void deleteImage(item.imageId);
    setData((d) => ({ wallet: d.wallet.filter((i) => i.id !== item.id), listings: d.listings.filter((l) => l.walletId !== item.id) }));
  }, []);

  /** Restores the samples and leaves the user's own listings and wallet alone. */
  const restoreSamples = useCallback(
    () => setData((d) => ({ ...d, listings: [...d.listings.filter((l) => l.source === 'you'), ...seedBoard().listings] })),
    [],
  );

  return { ...data, persisted, addListing, updateListing, removeListing, addItems, saveItem, removeItem, claimWallet, restoreSamples };
}

export const newId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
