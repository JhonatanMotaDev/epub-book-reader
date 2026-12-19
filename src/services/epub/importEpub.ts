import ePub from 'epubjs';
import { booksRepository } from '../../database/repositories/booksRepository';
import type { Book } from '../../types';

export class EpubImportError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'EpubImportError';
  }
}

async function computeFileHash(buffer: ArrayBuffer): Promise<string> {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const hashBuffer = await crypto.subtle.digest('SHA-256', buffer);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
  }
  return `${buffer.byteLength}-${Date.now()}`;
}

export async function requestPersistentStorage(): Promise<void> {
  try {
    if (navigator.storage && navigator.storage.persist) {
      await navigator.storage.persist();
    }
  } catch {
    // Non-critical if browser denies persistent storage
  }
}

export async function importEpubFile(file: File): Promise<{ book: Book; duplicate: boolean }> {
  if (!file.name.toLowerCase().endsWith('.epub')) {
    throw new EpubImportError('Please select a valid .epub file.');
  }

  const buffer = await file.arrayBuffer();
  const fileHash = await computeFileHash(buffer);

  const existing = await booksRepository.findByHash(fileHash);
  if (existing) {
    return { book: existing, duplicate: true };
  }

  let bookInstance: ReturnType<typeof ePub> | null = null;
  try {
    bookInstance = ePub(buffer.slice(0));
    await bookInstance.ready;

    const metadata = await bookInstance.loaded.metadata;
    let coverBlob: Blob | null = null;

    try {
      const coverUrl = await bookInstance.coverUrl();
      if (coverUrl) {
        const res = await fetch(coverUrl);
        coverBlob = await res.blob();
      }
    } catch {
      coverBlob = null;
    }

    const now = Date.now();
    const title = metadata.title?.trim() || file.name.replace(/\.epub$/i, '');
    const authors = metadata.creator
      ? metadata.creator.split(',').map((a) => a.trim()).filter(Boolean)
      : ['Unknown author'];

    const book: Book = {
      id: crypto.randomUUID(),
      title,
      authors,
      description: metadata.description || undefined,
      cover: coverBlob,
      file: new Blob([buffer], { type: 'application/epub+zip' }),
      fileHash,
      importedAt: now,
      updatedAt: now,
    };

    await booksRepository.addBook(book);
    await requestPersistentStorage();

    return { book, duplicate: false };
  } catch (err) {
    if (err instanceof DOMException && err.name === 'QuotaExceededError') {
      throw new EpubImportError('Not enough storage space to save this book.');
    }
    console.error('EPUB import error:', err);
    throw new EpubImportError('Could not read this EPUB file. It may be corrupted or unsupported.');
  } finally {
    bookInstance?.destroy();
  }
}
