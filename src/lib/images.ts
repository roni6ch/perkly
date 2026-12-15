// Photos live in IndexedDB, which holds far more than localStorage. They never
// leave the browser and are never attached to a market listing.
import { useEffect, useState } from 'react';

const memory = new Map<string, Blob>();
let opening: Promise<IDBDatabase> | null = null;

function open(): Promise<IDBDatabase> {
  return (opening ??= new Promise((resolve, reject) => {
    const req = indexedDB.open('stub-wallet', 1);
    req.onupgradeneeded = () => req.result.createObjectStore('images');
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  }));
}

function run<T>(mode: IDBTransactionMode, work: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return open().then((db) => new Promise<T>((resolve, reject) => {
    const tx = db.transaction('images', mode);
    const req = work(tx.objectStore('images'));
    tx.oncomplete = () => resolve(req.result);
    tx.onabort = tx.onerror = () => reject(tx.error);
  }));
}

/** False when the photo could only be kept for this visit. */
export async function saveImage(id: string, blob: Blob): Promise<boolean> {
  try {
    await run('readwrite', (s) => s.put(blob, id));
    return true;
  } catch {
    memory.set(id, blob);
    return false;
  }
}

export async function deleteImage(id: string): Promise<void> {
  memory.delete(id);
  try { await run('readwrite', (s) => s.delete(id)); } catch { /* nothing stored */ }
}

async function loadImage(id: string): Promise<Blob | null> {
  const kept = memory.get(id);
  if (kept) return kept;
  try { return (await run<Blob | undefined>('readonly', (s) => s.get(id))) ?? null; } catch { return null; }
}

export function useImage(id: string | null): string | null {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    let made: string | null = null;
    let gone = false;
    setUrl(null);
    if (id) loadImage(id).then((blob) => {
      if (blob && !gone) setUrl((made = URL.createObjectURL(blob)));
    });
    return () => { gone = true; if (made) URL.revokeObjectURL(made); };
  }, [id]);
  return url;
}

/** Re-encodes a photo to a modest JPEG. Rejects for files the browser can't decode. */
export function shrinkImage(file: File, max = 1400): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
      const ctx = canvas.getContext('2d')!;
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('encode'))), 'image/jpeg', 0.85);
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('decode')); };
    img.src = url;
  });
}
