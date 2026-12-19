export type FontFamily = 'lora' | 'inter';
export type ThemeMode = 'auto' | 'light' | 'sepia' | 'dark';

export interface Book {
  id: string;
  title: string;
  authors: string[];
  description?: string;
  cover?: Blob | null;
  file: Blob;
  fileHash: string;
  importedAt: number;
  updatedAt: number;
}

export interface ReadingProgress {
  id: string;
  bookId: string;
  locator: string; // EPUB CFI
  percentage: number; // 0..100
  chapterTitle?: string;
  lastReadAt: number;
}

export type AnnotationType = 'highlight' | 'note';

export type HighlightColor = 'highlight' | 'accent-soft' | 'soft-blue';

export interface Annotation {
  id: string;
  bookId: string;
  type: AnnotationType;
  locator: string; // EPUB CFI range
  selectedText: string;
  content?: string;
  color: HighlightColor;
  chapterTitle?: string;
  createdAt: number;
  updatedAt: number;
}

export interface Collection {
  id: string;
  name: string;
  bookIds: string[];
}

export interface ReaderPreferences {
  id: string; // 'default'
  fontFamily: FontFamily;
  fontSize: number; // px, default 18 mobile / 20 desktop
  theme: ThemeMode;
}

export interface TocChapter {
  id: string;
  href: string;
  label: string;
  subitems?: TocChapter[];
}
