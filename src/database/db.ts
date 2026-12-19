import Dexie, { type Table } from 'dexie';
import type {
  Book,
  ReadingProgress,
  Annotation,
  Collection,
  ReaderPreferences,
} from '../types';

export class MarginDatabase extends Dexie {
  books!: Table<Book, string>;
  readingProgress!: Table<ReadingProgress, string>;
  annotations!: Table<Annotation, string>;
  collections!: Table<Collection, string>;
  preferences!: Table<ReaderPreferences, string>;

  constructor() {
    super('MarginDB');
    this.version(1).stores({
      books: 'id, title, fileHash, importedAt, updatedAt',
      readingProgress: 'id, &bookId, lastReadAt',
      annotations: 'id, bookId, type, locator, createdAt',
      collections: 'id, name',
      preferences: 'id',
    });
  }
}

export const db = new MarginDatabase();
