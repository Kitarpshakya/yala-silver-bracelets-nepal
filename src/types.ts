export interface Item {
  id: string;
  name: string;
  weight: number; // grams
  purity: number; // percent, e.g. 92.5
  jyala: number;  // making charge, NPR
  sizes: string[];
  desc: string;
}

export interface Rate {
  tola: number;
  tenGram: number;
  live: boolean;
}

export interface CatalogDoc {
  items: Item[] | null;
  images: Record<string, string>;
}

export type SaveState = 'idle' | 'saving' | 'saved' | 'error';
