import { useCallback, useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../database/db';
import { booksRepository } from '../database/repositories/booksRepository';
import { preferencesRepository } from '../database/repositories/preferencesRepository';
import { EpubImportError, importEpubFile } from '../services/epub/importEpub';
import { LibraryView } from '../features/library/LibraryView';
import { ReaderView } from '../features/reader/ReaderView';
import type { Annotation, ReaderPreferences, ReadingProgress } from '../types';

export function App() {
  const [activeBookId, setActiveBookId] = useState<string | null>(null);
  const [isImporting, setIsImporting] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const [preferences, setPreferences] = useState<ReaderPreferences>({
    id: 'default',
    fontFamily: 'lora',
    fontSize: typeof window !== 'undefined' && window.innerWidth >= 1024 ? 20 : 18,
    theme: 'auto',
  });
  const [systemPrefersDark, setSystemPrefersDark] = useState<boolean>(() =>
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-color-scheme: dark)').matches
      : false
  );

  useEffect(() => {
    preferencesRepository.get().then(setPreferences).catch(() => {});
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (e: MediaQueryListEvent) => setSystemPrefersDark(e.matches);
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, []);

  const resolvedTheme =
    preferences.theme === 'auto'
      ? systemPrefersDark
        ? 'dark'
        : 'light'
      : preferences.theme;

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', resolvedTheme);
  }, [resolvedTheme]);

  const books = useLiveQuery(() => booksRepository.getAllBooks(), [], []);
  const allProgress = useLiveQuery(() => booksRepository.getAllProgress(), [], []);
  const allAnnotations = useLiveQuery(() => db.annotations.orderBy('createdAt').reverse().toArray(), [], []);

  const progressMap: Record<string, ReadingProgress> = Object.fromEntries(
    allProgress.map((p) => [p.bookId, p])
  );

  const activeBook = activeBookId ? books.find((b) => b.id === activeBookId) : undefined;
  const activeBookAnnotations = activeBookId
    ? allAnnotations.filter((a) => a.bookId === activeBookId)
    : [];

  const handleImportFile = async (file: File) => {
    setIsImporting(true);
    setImportError(null);
    try {
      const { book } = await importEpubFile(file);
      setActiveBookId(book.id);
    } catch (err) {
      if (err instanceof EpubImportError) {
        setImportError(err.message);
      } else {
        setImportError('Failed to import EPUB file.');
      }
    } finally {
      setIsImporting(false);
    }
  };

  const handleSaveProgress = useCallback(
    (cfi: string, percentage: number, chapterTitle?: string) => {
      if (!activeBookId) return;
      booksRepository
        .saveProgress({
          id: `progress-${activeBookId}`,
          bookId: activeBookId,
          locator: cfi,
          percentage,
          chapterTitle,
          lastReadAt: Date.now(),
        })
        .catch((err) => console.error('Failed to save progress:', err));
    },
    [activeBookId]
  );

  const handleUpdatePreferences = async (prefs: Partial<Omit<ReaderPreferences, 'id'>>) => {
    const next = await preferencesRepository.save(prefs);
    setPreferences(next);
  };

  const handleSaveAnnotation = async (
    ann: Omit<Annotation, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }
  ) => {
    const now = Date.now();
    await booksRepository.saveAnnotation({
      id: ann.id ?? crypto.randomUUID(),
      bookId: ann.bookId,
      type: ann.type,
      locator: ann.locator,
      selectedText: ann.selectedText,
      content: ann.content,
      color: ann.color,
      chapterTitle: ann.chapterTitle,
      createdAt: now,
      updatedAt: now,
    });
  };

  if (activeBook) {
    const prog = progressMap[activeBook.id];
    return (
      <ReaderView
        book={activeBook}
        initialCfi={prog?.locator}
        initialPercentage={prog?.percentage ?? 0}
        preferences={{ ...preferences, theme: resolvedTheme }}
        annotations={activeBookAnnotations}
        onBack={() => setActiveBookId(null)}
        onSaveProgress={handleSaveProgress}
        onUpdatePreferences={handleUpdatePreferences}
        onSaveAnnotation={handleSaveAnnotation}
        onDeleteAnnotation={(id) => booksRepository.deleteAnnotation(id)}
      />
    );
  }

  return (
    <LibraryView
      books={books}
      progressMap={progressMap}
      allAnnotations={allAnnotations}
      onImportFile={handleImportFile}
      onOpenBook={(id) => setActiveBookId(id)}
      onDeleteBook={(id) => booksRepository.deleteBook(id)}
      onDeleteAnnotation={(id) => booksRepository.deleteAnnotation(id)}
      isImporting={isImporting}
      importError={importError}
    />
  );
}

export default App;
