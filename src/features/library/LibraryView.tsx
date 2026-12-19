import { useRef, useState } from 'react';
import { BookOpen, Plus, Search, Trash2, StickyNote } from 'lucide-react';
import type { Annotation, Book, ReadingProgress } from '../../types';
import { BookCover } from '../../components/ui/BookCover';
import { ProgressBar } from '../../components/ui/ProgressBar';

interface LibraryViewProps {
  books: Book[];
  progressMap: Record<string, ReadingProgress>;
  allAnnotations: Annotation[];
  onImportFile: (file: File) => Promise<void>;
  onOpenBook: (bookId: string) => void;
  onDeleteBook: (bookId: string) => Promise<void>;
  onDeleteAnnotation: (id: string) => Promise<void>;
  isImporting: boolean;
  importError: string | null;
}

export function LibraryView({
  books,
  progressMap,
  allAnnotations,
  onImportFile,
  onOpenBook,
  onDeleteBook,
  onDeleteAnnotation,
  isImporting,
  importError,
}: LibraryViewProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<'library' | 'notes'>('library');

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      await onImportFile(file);
    }
    e.target.value = '';
  };

  const filteredBooks = books.filter((b) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      b.title.toLowerCase().includes(q) ||
      b.authors.some((a) => a.toLowerCase().includes(q))
    );
  });

  // Most recently read book for Continue Reading
  const continueBook =
    books.length > 0
      ? [...books].sort((a, b) => {
          const pa = progressMap[a.id]?.lastReadAt ?? a.updatedAt;
          const pb = progressMap[b.id]?.lastReadAt ?? b.updatedAt;
          return pb - pa;
        })[0]
      : null;

  const savedReads = continueBook
    ? filteredBooks.filter((b) => b.id !== continueBook.id)
    : filteredBooks;

  const bookTitleMap = Object.fromEntries(books.map((b) => [b.id, b.title]));

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg)] text-[var(--text)]">
      <input
        ref={fileInputRef}
        type="file"
        accept=".epub,application/epub+zip"
        className="hidden"
        onChange={handleFileChange}
        data-testid="epub-file-input"
      />

      {/* Header */}
      <header className="h-[80px] pt-[20px] pb-[16px] px-[24px] max-w-[960px] w-full mx-auto flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="text-wordmark text-[var(--primary)]">Margin.</span>
        </div>

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={isImporting}
          className="h-[44px] px-4 rounded-[24px] bg-[var(--primary)] text-white text-[13px] font-semibold flex items-center gap-2 disabled:opacity-60"
          data-testid="add-book-button"
        >
          <Plus className="w-[18px] h-[18px]" />
          <span>{isImporting ? 'Importing...' : 'Add'}</span>
        </button>
      </header>

      {/* Main Content */}
      <main className="flex-1 px-[24px] pb-[88px] max-w-[960px] w-full mx-auto flex flex-col gap-[22px]">
        {importError && (
          <div
            role="alert"
            className="p-3 rounded-[10px] border border-[var(--border)] bg-[var(--surface)] text-[13px] text-[var(--text)]"
          >
            {importError}
          </div>
        )}

        {activeTab === 'library' ? (
          <>
            <div>
              <h1 className="text-library-title text-[var(--text)]">Library</h1>
            </div>

            {books.length > 0 && (
              <div className="relative">
                <Search className="w-[18px] h-[18px] text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search books or authors"
                  className="w-full h-[44px] pl-10 pr-4 rounded-[12px] border border-[var(--border)] bg-[var(--surface)] text-[14px] text-[var(--text)] placeholder:text-[var(--text-muted)]"
                />
              </div>
            )}

            {books.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center py-16 px-6 border border-[var(--border)] rounded-[15px] bg-[var(--surface)]">
                <div className="w-12 h-12 rounded-[9px] bg-[var(--soft-blue)] flex items-center justify-center mb-4">
                  <BookOpen className="w-6 h-6 text-[var(--primary)]" />
                </div>
                <h2 className="text-section-title text-[var(--text)] mb-2">
                  Your library is empty
                </h2>
                <p className="text-ui-body text-[var(--text-muted)] max-w-[300px] mb-6">
                  Import an EPUB file from your device to start reading offline.
                </p>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="h-[44px] px-6 rounded-[24px] bg-[var(--primary)] text-white text-[14px] font-semibold"
                >
                  Import EPUB
                </button>
              </div>
            ) : (
              <>
                {/* Continue Reading */}
                {continueBook && !searchQuery && (
                  <section className="flex flex-col gap-3">
                    <span className="text-ui-overline text-[var(--text-muted)]">
                      Continue Reading
                    </span>
                    <div className="p-[14px] rounded-[15px] border border-[var(--border)] bg-[var(--surface)] flex gap-4">
                      <BookCover
                        cover={continueBook.cover}
                        title={continueBook.title}
                        className="w-[85px] h-[108px] shrink-0"
                      />
                      <div className="flex-1 min-w-0 flex flex-col justify-between">
                        <div>
                          <h2 className="text-book-card text-[var(--text)] line-clamp-2">
                            {continueBook.title}
                          </h2>
                          <p className="text-ui-caption text-[var(--text-muted)] mt-1 truncate">
                            {continueBook.authors.join(', ')}
                          </p>
                        </div>

                        <div className="flex flex-col gap-2 mt-2">
                          <div className="flex items-center justify-between text-ui-caption text-[var(--text-muted)]">
                            <span>Progress</span>
                            <span>{progressMap[continueBook.id]?.percentage ?? 0}%</span>
                          </div>
                          <ProgressBar percentage={progressMap[continueBook.id]?.percentage ?? 0} />
                          <button
                            type="button"
                            onClick={() => onOpenBook(continueBook.id)}
                            className="mt-1 h-[44px] w-full rounded-[24px] bg-[var(--primary)] text-white text-[13px] font-semibold"
                            data-testid="resume-reading-button"
                          >
                            Resume Reading
                          </button>
                        </div>
                      </div>
                    </div>
                  </section>
                )}

                {/* Saved Reads */}
                <section className="flex flex-col gap-2">
                  <span className="text-ui-overline text-[var(--text-muted)]">
                    Saved Reads
                  </span>
                  {savedReads.length === 0 && searchQuery ? (
                    <p className="text-ui-body text-[var(--text-muted)] py-4">
                      No books match your search.
                    </p>
                  ) : (
                    <div className="flex flex-col divide-y divide-[var(--border)] border border-[var(--border)] rounded-[10px] bg-[var(--surface)] px-3">
                      {(searchQuery ? filteredBooks : savedReads).map((book) => {
                        const pct = progressMap[book.id]?.percentage ?? 0;
                        return (
                          <div
                            key={book.id}
                            className="min-h-[58px] py-[7px] flex items-center gap-[11px]"
                          >
                            <button
                              type="button"
                              onClick={() => onOpenBook(book.id)}
                              className="flex-1 min-w-0 flex items-center gap-[11px] text-left"
                            >
                              <BookCover
                                cover={book.cover}
                                title={book.title}
                                className="w-[44px] h-[44px] shrink-0"
                              />
                              <div className="flex-1 min-w-0">
                                <div className="font-editorial text-[15px] leading-[20px] text-[var(--text)] truncate">
                                  {book.title}
                                </div>
                                <div className="text-ui-caption text-[var(--text-muted)] truncate">
                                  {book.authors.join(', ')} · {pct}%
                                </div>
                              </div>
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteBook(book.id)}
                              aria-label={`Remove ${book.title}`}
                              className="w-[44px] h-[44px] rounded-[9px] flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text)]"
                            >
                              <Trash2 className="w-[18px] h-[18px]" />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </section>
              </>
            )}
          </>
        ) : (
          <section className="flex flex-col gap-4">
            <h1 className="text-library-title text-[var(--text)]">Notes</h1>
            {allAnnotations.length === 0 ? (
              <div className="p-8 rounded-[10px] border border-[var(--border)] bg-[var(--surface)] text-center text-ui-body text-[var(--text-muted)]">
                No highlights or notes yet. Select text while reading to add one.
              </div>
            ) : (
              <div className="flex flex-col gap-6">
                {Object.entries(
                  allAnnotations.reduce<Record<string, Annotation[]>>((acc, ann) => {
                    (acc[ann.bookId] ??= []).push(ann);
                    return acc;
                  }, {})
                ).map(([bookId, bookAnnotations]) => (
                  <div key={bookId} className="flex flex-col gap-2.5">
                    <div className="flex items-center justify-between px-1">
                      <h2 className="text-[14px] font-semibold text-[var(--text)]">
                        {bookTitleMap[bookId] ?? 'Book'}
                      </h2>
                      <span className="text-[12px] text-[var(--text-muted)]">
                        {bookAnnotations.length}{' '}
                        {bookAnnotations.length === 1 ? 'item' : 'items'}
                      </span>
                    </div>
                    <div className="flex flex-col gap-2">
                      {bookAnnotations.map((ann) => (
                        <div
                          key={ann.id}
                          className="p-4 rounded-[10px] border border-[var(--border)] bg-[var(--surface)] flex flex-col gap-2"
                        >
                          <button
                            type="button"
                            onClick={() => onOpenBook(ann.bookId)}
                            className="text-left flex flex-col gap-2"
                          >
                            <p className="text-quote-linked text-[var(--text)] border-l-2 border-[var(--primary)] pl-3">
                              “{ann.selectedText}”
                            </p>
                            {ann.content && (
                              <p className="text-ui-body text-[var(--text)]">{ann.content}</p>
                            )}
                          </button>
                          <div className="flex items-center justify-between pt-1">
                            <span className="text-[11px] text-[var(--text-muted)]">
                              {ann.chapterTitle ?? ann.type}
                            </span>
                            <button
                              type="button"
                              onClick={() => onDeleteAnnotation(ann.id)}
                              aria-label="Delete annotation"
                              className="text-[12px] font-medium text-[var(--text-muted)] hover:text-red-600 px-2 py-1 rounded-[6px]"
                            >
                              Delete
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}
      </main>

      {/* Bottom Tab Bar (66px) */}
      <nav
        aria-label="Primary"
        className="fixed bottom-0 left-0 right-0 h-[66px] pt-[7px] pb-[10px] px-[24px] bg-[var(--surface)] border-t border-[var(--border)] flex justify-center"
      >
        <div className="w-full max-w-[960px] grid grid-cols-2 gap-[8px]">
          <button
            type="button"
            onClick={() => setActiveTab('library')}
            className={`h-[44px] rounded-[24px] flex items-center justify-center gap-2 text-[13px] ${
              activeTab === 'library'
                ? 'bg-[var(--accent-soft)] text-[var(--primary)] font-semibold'
                : 'text-[var(--text-muted)]'
            }`}
          >
            <BookOpen className="w-[20px] h-[20px]" />
            <span>Library</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('notes')}
            className={`h-[44px] rounded-[24px] flex items-center justify-center gap-2 text-[13px] ${
              activeTab === 'notes'
                ? 'bg-[var(--accent-soft)] text-[var(--primary)] font-semibold'
                : 'text-[var(--text-muted)]'
            }`}
          >
            <StickyNote className="w-[20px] h-[20px]" />
            <span>Notes</span>
          </button>
        </div>
      </nav>
    </div>
  );
}
