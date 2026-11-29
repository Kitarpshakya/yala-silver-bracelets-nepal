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
// Write safety (every save replaces the WHOLE catalog doc):
// - Writes are blocked until the catalog has been read successfully
//   (`status === 'ok'`). If the read failed, the storefront still shows the
//   default collection, but the admin can't save it over the real one.
// - Saves run one at a time through a queue, and each one is built from the
//   snapshot as it stands when its turn comes — so two quick SAVEs (or a save
//   plus an upload) can't race and drop each other's changes.
// - Each save carries the doc's `rev`; the server refuses it (409) if the
//   catalog changed elsewhere since, and we surface that as 'conflict'.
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
import type { CatalogStatus, Item, Rate, SaveState } from '../types';

interface CatalogValue {
  items: Item[];
  images: Record<string, string>;
  rate: Rate;
  status: CatalogStatus;
  saveState: SaveState;
  dirtyIds: string[];
  reload: () => void;
  addItem: () => void;
  updateItem: (id: string, field: string, value: unknown) => void;
  deleteItem: (id: string) => void;
  saveItem: (id: string) => void;
  saveAll: () => void;
  revertItem: (id: string) => void;
  uploadImage: (slotId: string, dataUrl: string) => Promise<void>;
}

const CatalogContext = createContext<CatalogValue | null>(null);

/** Builds the next items list from the saved snapshot; null = nothing to save. */
type BuildItems = (saved: Item[]) => Item[] | null;

export function CatalogProvider({ children }: { children: ReactNode }) {
  const { adminKey, authed } = useAuth();
  const [items, setItems] = useState<Item[]>(DEFAULT_ITEMS);
  const [images, setImages] = useState<Record<string, string>>({});
  const [rate, setRate] = useState<Rate>(FALLBACK_RATE);
  const [status, setStatus] = useState<CatalogStatus>('loading');
  const [saveState, setSaveState] = useState<SaveState>('idle');
  // Last-persisted items — the baseline drafts are diffed against.
  const [savedItems, setSavedItems] = useState<Item[]>(DEFAULT_ITEMS);

  // Latest values for the stable callbacks below. The save queue also writes
  // savedRef / imagesRef / revRef directly, so a queued save sees the previous
  // save's result before React has re-rendered.
  const itemsRef = useRef(items);
  itemsRef.current = items;
  const imagesRef = useRef(images);
  imagesRef.current = images;
  const savedRef = useRef(savedItems);
  savedRef.current = savedItems;
  const keyRef = useRef(adminKey);
  keyRef.current = adminKey;
  const statusRef = useRef<CatalogStatus>('loading');
  const revRef = useRef(0);
  const queueRef = useRef<Promise<unknown>>(Promise.resolve());
  const loadSeqRef = useRef(0);

  // live silver rate
  useEffect(() => { fetchRate().then((d) => { if (d) setRate(d); }); }, []);

  // shared catalog (the storefront falls back to the default collection when it
  // is empty or unreachable — but only an empty one unlocks admin writes).
  // Visitors get the CDN-cached copy; a logged-in admin always reads fresh, and
  // logging in re-reads (reload's identity changes with `authed`), so the rev
  // the CMS writes against is never a cached one.
  const reload = useCallback(() => {
    const seq = ++loadSeqRef.current;
    statusRef.current = 'loading';
    setStatus('loading');
    fetchCatalog(authed).then((doc) => {
      if (seq !== loadSeqRef.current) return; // a newer load superseded this one
      if (!doc) {
        statusRef.current = 'error';
        setStatus('error');
        return;
      }
      const loaded = doc.items && doc.items.length ? doc.items : DEFAULT_ITEMS;
      itemsRef.current = loaded;
      savedRef.current = loaded;
      imagesRef.current = doc.images;
      revRef.current = doc.rev;
      setItems(loaded);
      setSavedItems(loaded);
      setImages(doc.images);
      setSaveState('idle');
      statusRef.current = 'ok';
      setStatus('ok');
    });
  }, [authed]);
  useEffect(reload, [reload]);

  const savedById = new Map(savedItems.map((x) => [x.id, JSON.stringify(x)]));
  const dirtyIds = items.filter((x) => savedById.get(x.id) !== JSON.stringify(x)).map((x) => x.id);

  const persist = useCallback((build: BuildItems): Promise<boolean> => {
    const run = async () => {
      if (statusRef.current !== 'ok') { setSaveState('error'); return false; }
      const nextItems = build(savedRef.current);
      if (!nextItems) return true;
      setSaveState('saving');
      const result = await saveCatalog({ items: nextItems, images: imagesRef.current, rev: revRef.current }, keyRef.current());
      if (result.ok) {
        revRef.current = result.rev;
        savedRef.current = nextItems;
        setSavedItems(nextItems);
        setSaveState('saved');
        return true;
      }
      setSaveState(result.conflict ? 'conflict' : 'error');
      return false;
    };
    const next = queueRef.current.then(run, run);
    queueRef.current = next.catch(() => {});
    return next;
  }, []);

  // Draft-only mutations — nothing hits the network until an explicit save.
  const updateItem = useCallback((id: string, field: string, value: unknown) =>
    setItems((prev) => prev.map((x) => (x.id === id ? ({ ...x, [field]: value } as Item) : x))), []);

  // New items go to the FRONT so they're immediately visible in the admin grid
  // and lead the storefront collection once saved.
  const addItem = useCallback(() =>
    setItems((prev) => [{ id: 'item-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7), name: 'New Bracelet', weight: 20, purity: 92.5, jyala: 2000, sizes: ['S', 'M', 'L'], desc: '' }, ...prev]), []);

  // Persist one item's draft (as it was when SAVE was pressed) on top of the
  // snapshot, so other items' pending drafts stay unsaved.
  const saveItem = useCallback((id: string) => {
    const current = itemsRef.current.find((x) => x.id === id);
    if (!current) return;
    persist((saved) => (saved.some((x) => x.id === id) ? saved.map((x) => (x.id === id ? current : x)) : [...saved, current]));
  }, [persist]);

  const saveAll = useCallback(() => { persist(() => itemsRef.current); }, [persist]);

  const revertItem = useCallback((id: string) => {
    const snapshot = savedRef.current.find((x) => x.id === id);
    setItems((prev) => (snapshot ? prev.map((x) => (x.id === id ? snapshot : x)) : prev.filter((x) => x.id !== id)));
  }, []);

  // Deleting is immediate (the card is gone from the site right away). A never-
  // saved item is only removed locally — decided when the save's turn comes, in
  // case a queued save is about to add it.
  const deleteItem = useCallback((id: string) => {
    if (statusRef.current !== 'ok') { setSaveState('error'); return; }
    setItems((prev) => prev.filter((x) => x.id !== id));
    persist((saved) => (saved.some((x) => x.id === id) ? saved.filter((x) => x.id !== id) : null));
  }, [persist]);

  const uploadImage = useCallback(async (slotId: string, dataUrl: string) => {
    if (statusRef.current !== 'ok') { setSaveState('error'); return; }
    try {
      const url = await uploadImageApi(slotId, dataUrl, keyRef.current());
      const nextImages = { ...imagesRef.current, [slotId]: url };
      imagesRef.current = nextImages;
      setImages(nextImages);
      await persist((saved) => saved);
    } catch (e) {
      setSaveState('error');
    }
  }, [persist]);

  // Consumers see sample imagery under any slot the admin hasn't filled yet;
  // `images` state stays raw so dummy paths are never persisted to the catalog.
  const mergedImages = { ...DEFAULT_IMAGES, ...images };

  return (
    <CatalogContext.Provider value={{ items, images: mergedImages, rate, status, saveState, dirtyIds, reload, addItem, updateItem, deleteItem, saveItem, saveAll, revertItem, uploadImage }}>
      {children}
    </CatalogContext.Provider>
  );
}

export function useCatalog() {
  const ctx = useContext(CatalogContext);
  if (!ctx) throw new Error('useCatalog must be used within <CatalogProvider>');
  return ctx;
}
