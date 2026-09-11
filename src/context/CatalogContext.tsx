// Shared catalog state (items, images, live rate) plus the admin mutations that
// persist the whole doc to Vercel Blob. Consumed by both the storefront and the
// /admin CMS so they stay in sync within a session.
//
// Editing model: item field edits are LOCAL DRAFTS until explicitly saved
// (saveItem / saveAll). `savedItems` holds the last-persisted snapshot; an item
// is "dirty" when it differs from that snapshot. Deletes and image uploads
// persist immediately — but always against the snapshot's items, so a pending
// draft never rides along with an unrelated write.
//
// All mutation callbacks are identity-stable (useCallback over refs) so the
// admin's memoized item cards don't re-render when an unrelated card changes —
// this matters once the collection grows to dozens of items.
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { DEFAULT_ITEMS } from '../data/defaultItems';
import { DEFAULT_IMAGES } from '../data/defaultImages';
import { FALLBACK_RATE } from '../constants';
import { fetchCatalog, fetchRate, saveCatalog, uploadImage as uploadImageApi } from '../lib/api';
import { useAuth } from './AuthContext';
import type { Item, Rate, SaveState } from '../types';

interface CatalogValue {
  items: Item[];
  images: Record<string, string>;
  rate: Rate;
  saveState: SaveState;
  dirtyIds: string[];
  addItem: () => void;
  updateItem: (id: string, field: string, value: unknown) => void;
  deleteItem: (id: string) => void;
  saveItem: (id: string) => void;
  saveAll: () => void;
  revertItem: (id: string) => void;
  uploadImage: (slotId: string, dataUrl: string) => Promise<void>;
}

const CatalogContext = createContext<CatalogValue | null>(null);

export function CatalogProvider({ children }: { children: ReactNode }) {
  const { adminKey } = useAuth();
  const [items, setItems] = useState<Item[]>(DEFAULT_ITEMS);
  const [images, setImages] = useState<Record<string, string>>({});
  const [rate, setRate] = useState<Rate>(FALLBACK_RATE);
  const [saveState, setSaveState] = useState<SaveState>('idle');
  // Last-persisted items — the baseline drafts are diffed against.
  const [savedItems, setSavedItems] = useState<Item[]>(DEFAULT_ITEMS);

  // Latest values for the stable callbacks below.
  const itemsRef = useRef(items);
  itemsRef.current = items;
  const imagesRef = useRef(images);
  imagesRef.current = images;
  const savedRef = useRef(savedItems);
  savedRef.current = savedItems;
  const keyRef = useRef(adminKey);
  keyRef.current = adminKey;

  // live silver rate
  useEffect(() => { fetchRate().then((d) => { if (d) setRate(d); }); }, []);

  // shared catalog (falls back to the default collection when empty/unreachable)
  useEffect(() => {
    fetchCatalog().then((doc) => {
      const loaded = Array.isArray(doc?.items) && doc.items.length ? doc.items : DEFAULT_ITEMS;
      setItems(loaded);
      setSavedItems(loaded);
      setImages(doc?.images || {});
    });
  }, []);

  const savedById = new Map(savedItems.map((x) => [x.id, JSON.stringify(x)]));
  const dirtyIds = items.filter((x) => savedById.get(x.id) !== JSON.stringify(x)).map((x) => x.id);

  const persist = useCallback(async (nextItems: Item[], nextImages: Record<string, string>) => {
    setSaveState('saving');
    const ok = await saveCatalog({ items: nextItems, images: nextImages }, keyRef.current());
    if (ok) setSavedItems(nextItems);
    setSaveState(ok ? 'saved' : 'error');
  }, []);

  // Draft-only mutations — nothing hits the network until an explicit save.
  const updateItem = useCallback((id: string, field: string, value: unknown) =>
    setItems((prev) => prev.map((x) => (x.id === id ? ({ ...x, [field]: value } as Item) : x))), []);

  // New items go to the FRONT so they're immediately visible in the admin grid
  // and lead the storefront collection once saved.
  const addItem = useCallback(() =>
    setItems((prev) => [{ id: 'item-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7), name: 'New Bracelet', weight: 20, purity: 92.5, jyala: 2000, sizes: ['S', 'M', 'L'], desc: '' }, ...prev]), []);

  // Persist one item's draft: apply it on top of the snapshot so other items'
  // pending drafts stay unsaved.
  const saveItem = useCallback((id: string) => {
    const current = itemsRef.current.find((x) => x.id === id);
    if (!current) return;
    const saved = savedRef.current;
    const exists = saved.some((x) => x.id === id);
    persist(exists ? saved.map((x) => (x.id === id ? current : x)) : [...saved, current], imagesRef.current);
  }, [persist]);

  const saveAll = useCallback(() => persist(itemsRef.current, imagesRef.current), [persist]);

  const revertItem = useCallback((id: string) => {
    const snapshot = savedRef.current.find((x) => x.id === id);
    setItems((prev) => (snapshot ? prev.map((x) => (x.id === id ? snapshot : x)) : prev.filter((x) => x.id !== id)));
  }, []);

  // Deleting is immediate (the card is gone from the site right away). A never-
  // saved item is only removed locally.
  const deleteItem = useCallback((id: string) => {
    setItems((prev) => prev.filter((x) => x.id !== id));
    if (savedRef.current.some((x) => x.id === id)) persist(savedRef.current.filter((x) => x.id !== id), imagesRef.current);
  }, [persist]);

  const uploadImage = useCallback(async (slotId: string, dataUrl: string) => {
    try {
      const url = await uploadImageApi(slotId, dataUrl, keyRef.current());
      const nextImages = { ...imagesRef.current, [slotId]: url };
      setImages(nextImages);
      persist(savedRef.current, nextImages);
    } catch (e) {
      setSaveState('error');
    }
  }, [persist]);

  // Consumers see sample imagery under any slot the admin hasn't filled yet;
  // `images` state stays raw so dummy paths are never persisted to the catalog.
  const mergedImages = { ...DEFAULT_IMAGES, ...images };

  return (
    <CatalogContext.Provider value={{ items, images: mergedImages, rate, saveState, dirtyIds, addItem, updateItem, deleteItem, saveItem, saveAll, revertItem, uploadImage }}>
      {children}
    </CatalogContext.Provider>
  );
}

export function useCatalog() {
  const ctx = useContext(CatalogContext);
  if (!ctx) throw new Error('useCatalog must be used within <CatalogProvider>');
  return ctx;
}
