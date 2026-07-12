// Shared catalog state (items, images, live rate) plus the admin mutations that
// persist the whole doc to Vercel Blob. Consumed by both the storefront and the
// /admin CMS so they stay in sync within a session.
import { createContext, useContext, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { DEFAULT_ITEMS } from '../data/defaultItems';
import { FALLBACK_RATE } from '../constants';
import { fetchCatalog, fetchRate, saveCatalog, uploadImage as uploadImageApi } from '../lib/api';
import { useAuth } from './AuthContext';
import type { Item, Rate, SaveState } from '../types';

interface CatalogValue {
  items: Item[];
  images: Record<string, string>;
  rate: Rate;
  saveState: SaveState;
  addItem: () => void;
  updateItem: (id: string, field: string, value: unknown) => void;
  deleteItem: (id: string) => void;
  uploadImage: (slotId: string, dataUrl: string) => Promise<void>;
}

const CatalogContext = createContext<CatalogValue | null>(null);

export function CatalogProvider({ children }: { children: ReactNode }) {
  const { adminKey } = useAuth();
  const [items, setItems] = useState<Item[]>(DEFAULT_ITEMS);
  const [images, setImages] = useState<Record<string, string>>({});
  const [rate, setRate] = useState<Rate>(FALLBACK_RATE);
  const [saveState, setSaveState] = useState<SaveState>('idle');

  // live silver rate
  useEffect(() => { fetchRate().then((d) => { if (d) setRate(d); }); }, []);

  // shared catalog (falls back to the default collection when empty/unreachable)
  useEffect(() => {
    fetchCatalog().then((doc) => {
      const loaded = Array.isArray(doc?.items) && doc.items.length ? doc.items : DEFAULT_ITEMS;
      setItems(loaded);
      setImages(doc?.images || {});
    });
  }, []);

  async function persist(nextItems: Item[], nextImages: Record<string, string>) {
    setSaveState('saving');
    const ok = await saveCatalog({ items: nextItems, images: nextImages }, adminKey());
    setSaveState(ok ? 'saved' : 'error');
  }

  function saveItems(next: Item[]) {
    setItems(next);
    persist(next, images);
  }

  const updateItem = (id: string, field: string, value: unknown) =>
    saveItems(items.map((x) => (x.id === id ? ({ ...x, [field]: value } as Item) : x)));

  const addItem = () =>
    saveItems([...items, { id: 'item-' + Date.now(), name: 'New Bracelet', weight: 20, purity: 92.5, jyala: 2000, sizes: ['S', 'M', 'L'], desc: '' }]);

  const deleteItem = (id: string) => saveItems(items.filter((x) => x.id !== id));

  async function uploadImage(slotId: string, dataUrl: string) {
    try {
      const url = await uploadImageApi(slotId, dataUrl, adminKey());
      const nextImages = { ...images, [slotId]: url };
      setImages(nextImages);
      persist(items, nextImages);
    } catch (e) {
      setSaveState('error');
    }
  }

  return (
    <CatalogContext.Provider value={{ items, images, rate, saveState, addItem, updateItem, deleteItem, uploadImage }}>
      {children}
    </CatalogContext.Provider>
  );
}

export function useCatalog() {
  const ctx = useContext(CatalogContext);
  if (!ctx) throw new Error('useCatalog must be used within <CatalogProvider>');
  return ctx;
}
