import { db } from '../db';
import type { Annotation, Book, ReadingProgress } from '../../types';

export const booksRepository = {
  async getAllBooks(): Promise<Book[]> {
    return db.books.orderBy('updatedAt').reverse().toArray();
  },

  async getBookById(id: string): Promise<Book | undefined> {
    return db.books.get(id);
  },

  async findByHash(fileHash: string): Promise<Book | undefined> {
    return db.books.where('fileHash').equals(fileHash).first();
  },

  async addBook(book: Book): Promise<string> {
    return db.books.add(book);
  },

  async deleteBook(id: string): Promise<void> {
    await db.transaction('rw', db.books, db.readingProgress, db.annotations, async () => {
      await db.books.delete(id);
      await db.readingProgress.where('bookId').equals(id).delete();
      await db.annotations.where('bookId').equals(id).delete();
    });
  },

  async getProgress(bookId: string): Promise<ReadingProgress | undefined> {
    return db.readingProgress.where('bookId').equals(bookId).first();
  },

  async getAllProgress(): Promise<ReadingProgress[]> {
    return db.readingProgress.orderBy('lastReadAt').reverse().toArray();
  },

  async saveProgress(progress: ReadingProgress): Promise<void> {
    await db.readingProgress.put(progress);
  },

  async getAnnotations(bookId: string): Promise<Annotation[]> {
    return db.annotations.where('bookId').equals(bookId).sortBy('createdAt');
  },

  async saveAnnotation(annotation: Annotation): Promise<void> {
    await db.annotations.put(annotation);
  },

  async deleteAnnotation(id: string): Promise<void> {
    await db.annotations.delete(id);
  },
};
