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
  asOf?: string; // ISO date of the scrape; present on server responses
}

export interface CatalogDoc {
  items: Item[] | null;
  images: Record<string, string>;
}

export type SaveState = 'idle' | 'saving' | 'saved' | 'error';

export interface InstagramPost {
  id: string;
  image: string;
  permalink: string;
  caption: string;
}
