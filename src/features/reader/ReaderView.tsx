import { useCallback, useRef, useState } from 'react';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  StickyNote,
  Trash2,
  Type,
  X,
} from 'lucide-react';
import type {
  Annotation,
  Book,
  FontFamily,
  HighlightColor,
  ReaderPreferences,
  ThemeMode,
  TocChapter,
} from '../../types';
import { EpubCanvas, type SelectionPayload } from './EpubCanvas';
import { ProgressBar } from '../../components/ui/ProgressBar';
import { ReadingAppearance } from '../appearance/ReadingAppearance';
import { SelectionToolbar } from '../annotations/SelectionToolbar';
import { NewNoteView } from '../annotations/NewNoteView';

interface ReaderViewProps {
  book: Book;
  initialCfi?: string;
  initialPercentage?: number;
  preferences: ReaderPreferences;
  annotations: Annotation[];
  onBack: () => void;
  onSaveProgress: (cfi: string, percentage: number, chapterTitle?: string) => void;
  onUpdatePreferences: (prefs: Partial<Omit<ReaderPreferences, 'id'>>) => void;
  onSaveAnnotation: (ann: Omit<Annotation, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }) => Promise<void>;
  onDeleteAnnotation: (id: string) => Promise<void>;
}

export function ReaderView({
  book,
  initialCfi,
  initialPercentage = 0,
  preferences,
  annotations,
  onBack,
  onSaveProgress,
  onUpdatePreferences,
  onSaveAnnotation,
  onDeleteAnnotation,
}: ReaderViewProps) {
  const [percentage, setPercentage] = useState(initialPercentage);
  const [toc, setToc] = useState<TocChapter[]>([]);
  const [currentHref, setCurrentHref] = useState<string>('');
  const [appearanceOpen, setAppearanceOpen] = useState(false);
  const [mobileNotesOpen, setMobileNotesOpen] = useState(false);
  const [selection, setSelection] = useState<SelectionPayload | null>(null);
  const [noteDraft, setNoteDraft] = useState<{
    id?: string;
    cfiRange: string;
    selectedText: string;
    content?: string;
  } | null>(null);
  const [renderError, setRenderError] = useState<string | null>(null);

  const controlsRef = useRef<{
    next: () => void;
    prev: () => void;
    goTo: (target: string) => void;
  } | null>(null);

  const handleRelocated = useCallback(
    (payload: { cfi: string; percentage: number; chapterTitle?: string }) => {
      setPercentage(payload.percentage);
      onSaveProgress(payload.cfi, payload.percentage, payload.chapterTitle);
    },
    [onSaveProgress]
  );

  const handleHighlight = async (color: HighlightColor) => {
    if (!selection) return;
    await onSaveAnnotation({
      bookId: book.id,
      type: 'highlight',
      locator: selection.cfiRange,
      selectedText: selection.text,
      color,
    });
    setSelection(null);
  };

  const handleCopy = async () => {
    if (!selection) return;
    try {
      await navigator.clipboard.writeText(selection.text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = selection.text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setSelection(null);
  };

  return (
    <div
      className="h-screen flex flex-col bg-[var(--bg)] text-[var(--text)] overflow-hidden"
      data-theme={preferences.theme}
    >
      {/* Mobile Header (68px) / Desktop App Bar (74px) */}
      <header className="h-[68px] lg:h-[74px] px-[20px] lg:px-[24px] border-b border-[var(--border)] bg-[var(--surface)] flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to library"
            className="w-[44px] h-[44px] rounded-[9px] border border-[var(--border)] bg-[var(--surface)] flex items-center justify-center text-[var(--text)] shrink-0"
            data-testid="reader-back-button"
          >
            <ArrowLeft className="w-[20px] h-[20px]" />
          </button>
          <span className="font-editorial text-[16px] lg:text-[18px] text-[var(--text)] truncate">
            {book.title}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setAppearanceOpen((v) => !v)}
            aria-label="Reading appearance"
            className="w-[44px] h-[44px] rounded-[9px] border border-[var(--border)] bg-[var(--surface)] flex items-center justify-center text-[var(--text)]"
            data-testid="appearance-button"
          >
            <Type className="w-[20px] h-[20px]" />
          </button>
          <button
            type="button"
            onClick={() => setMobileNotesOpen(true)}
            aria-label="Open notes"
            className="lg:hidden w-[44px] h-[44px] rounded-[9px] border border-[var(--border)] bg-[var(--surface)] flex items-center justify-center text-[var(--text)]"
          >
            <StickyNote className="w-[20px] h-[20px]" />
          </button>
        </div>
      </header>

      {/* Desktop Status Bar (62px) */}
      <div className="hidden lg:flex h-[62px] px-[24px] border-b border-[var(--border)] bg-[var(--bg)] items-center justify-between shrink-0">
        <span className="text-ui-body text-[var(--text-muted)]">
          {book.authors.join(', ')}
        </span>
        <div className="flex items-center gap-3 w-[240px]">
          <ProgressBar percentage={percentage} />
          <span className="text-ui-caption text-[var(--text-muted)] w-[36px] text-right">
            {percentage}%
          </span>
        </div>
      </div>

      {/* Main 3-Column Area on Desktop / Single Column on Mobile */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        {/* Desktop Chapters Sidebar (238px) */}
        <aside className="hidden lg:flex w-[238px] p-[19px] border-r border-[var(--border)] bg-[var(--surface)] flex-col gap-[20px] overflow-y-auto shrink-0">
          <span className="text-ui-overline text-[var(--text-muted)]">Chapters</span>
          <div className="flex flex-col gap-[6px]">
            {toc.length === 0 ? (
              <p className="text-ui-caption text-[var(--text-muted)]">No chapters listed</p>
            ) : (
              toc.map((ch) => {
                const active = currentHref === ch.href;
                return (
                  <button
                    key={ch.id || ch.href}
                    type="button"
                    onClick={() => {
                      setCurrentHref(ch.href);
                      controlsRef.current?.goTo(ch.href);
                    }}
                    className={`min-h-[44px] px-3 py-2 rounded-[7px] text-left text-[13px] leading-[18px] ${
                      active
                        ? 'bg-[var(--accent-soft)] text-[var(--primary)] font-semibold'
                        : 'text-[var(--text)] hover:bg-[var(--surface-alt)]'
                    }`}
                  >
                    {ch.label}
                  </button>
                );
              })
            )}
          </div>
        </aside>

        {/* Center Reading Column */}
        <main className="flex-1 min-w-0 flex flex-col items-center justify-center relative bg-[var(--bg)]">
          {renderError ? (
            <div className="p-6 text-center text-ui-body text-[var(--text-muted)]">
              {renderError}
            </div>
          ) : (
            <div className="w-full h-full px-[26px] lg:px-0 lg:max-w-[590px] py-4 relative">
              <EpubCanvas
                bookId={book.id}
                file={book.file}
                initialCfi={initialCfi}
                fontFamily={preferences.fontFamily}
                fontSize={preferences.fontSize}
                theme={preferences.theme}
                annotations={annotations}
                onRelocated={handleRelocated}
                onTocLoaded={setToc}
                onSelected={setSelection}
                onReady={(ctrls) => {
                  controlsRef.current = ctrls;
                }}
                onError={setRenderError}
              />
            </div>
          )}

          {/* Desktop Prev / Next Floating Controls */}
          <button
            type="button"
            onClick={() => controlsRef.current?.prev()}
            aria-label="Previous page"
            className="hidden lg:flex fixed left-[258px] top-1/2 -translate-y-1/2 w-[44px] h-[44px] rounded-[24px] border border-[var(--border)] bg-[var(--surface)] items-center justify-center text-[var(--text)]"
            data-testid="desktop-prev-page"
          >
            <ChevronLeft className="w-[18px] h-[18px]" />
          </button>
          <button
            type="button"
            onClick={() => controlsRef.current?.next()}
            aria-label="Next page"
            className="hidden lg:flex fixed right-[365px] top-1/2 -translate-y-1/2 w-[44px] h-[44px] rounded-[24px] border border-[var(--border)] bg-[var(--surface)] items-center justify-center text-[var(--text)]"
            data-testid="desktop-next-page"
          >
            <ChevronRight className="w-[18px] h-[18px]" />
          </button>
        </main>

        {/* Desktop Notes Panel (345px) */}
        <aside className="hidden lg:flex w-[345px] p-[22px] border-l border-[var(--border)] bg-[var(--surface)] flex-col gap-4 overflow-y-auto shrink-0">
          <h2 className="text-notes-panel-title text-[var(--text)]">Notes</h2>
          {annotations.length === 0 ? (
            <p className="text-ui-body text-[var(--text-muted)]">
              Select any passage to highlight or add a note.
            </p>
          ) : (
            <div className="flex flex-col gap-3">
              {annotations.map((ann) => (
                <div
                  key={ann.id}
                  className="p-3 rounded-[10px] border border-[var(--border)] bg-[var(--bg)] flex flex-col gap-2"
                >
                  <button
                    type="button"
                    onClick={() => controlsRef.current?.goTo(ann.locator)}
                    className="text-left"
                  >
                    <p className="text-quote-linked text-[var(--text)] border-l-2 border-[var(--primary)] pl-2.5">
                      “{ann.selectedText}”
                    </p>
                  </button>
                  {ann.content && (
                    <p className="text-[13px] leading-[21px] text-[var(--text)]">
                      {ann.content}
                    </p>
                  )}
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => onDeleteAnnotation(ann.id)}
                      aria-label="Delete annotation"
                      className="w-[36px] h-[36px] rounded-[9px] flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text)]"
                    >
                      <Trash2 className="w-[16px] h-[16px]" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </aside>
      </div>

      {/* Mobile Footer (66px) */}
      <footer className="lg:hidden h-[66px] px-[20px] border-t border-[var(--border)] bg-[var(--surface)] flex items-center gap-3 shrink-0">
        <button
          type="button"
          onClick={() => controlsRef.current?.prev()}
          aria-label="Previous page"
          className="w-[44px] h-[44px] rounded-[9px] border border-[var(--border)] bg-[var(--surface)] flex items-center justify-center text-[var(--text)] shrink-0"
          data-testid="mobile-prev-page"
        >
          <ChevronLeft className="w-[18px] h-[18px]" />
        </button>

        <div className="flex-1 flex flex-col gap-1">
          <ProgressBar percentage={percentage} />
          <span className="text-ui-caption text-[var(--text-muted)] text-center">
            {percentage}%
          </span>
        </div>

        <button
          type="button"
          onClick={() => controlsRef.current?.next()}
          aria-label="Next page"
          className="w-[44px] h-[44px] rounded-[9px] border border-[var(--border)] bg-[var(--surface)] flex items-center justify-center text-[var(--text)] shrink-0"
          data-testid="mobile-next-page"
        >
          <ChevronRight className="w-[18px] h-[18px]" />
        </button>
      </footer>

      {/* Selection Toolbar */}
      {selection && (
        <SelectionToolbar
          selection={selection}
          onHighlight={handleHighlight}
          onAddNote={() => {
            setNoteDraft({
              cfiRange: selection.cfiRange,
              selectedText: selection.text,
            });
            setSelection(null);
          }}
          onCopy={handleCopy}
        />
      )}

      {/* Reading Appearance (Bottom Sheet on Mobile / Popover on Desktop) */}
      <ReadingAppearance
        open={appearanceOpen}
        onClose={() => setAppearanceOpen(false)}
        fontFamily={preferences.fontFamily}
        fontSize={preferences.fontSize}
        theme={preferences.theme}
        onChangeFontFamily={(fontFamily: FontFamily) => onUpdatePreferences({ fontFamily })}
        onChangeFontSize={(fontSize: number) => onUpdatePreferences({ fontSize })}
        onChangeTheme={(theme: ThemeMode) => onUpdatePreferences({ theme })}
      />

      {/* Mobile Notes Drawer */}
      {mobileNotesOpen && (
        <div className="lg:hidden fixed inset-0 z-50 bg-[var(--bg)] flex flex-col">
          <header className="h-[68px] px-[20px] border-b border-[var(--border)] bg-[var(--surface)] flex items-center justify-between">
            <h2 className="text-notes-panel-title text-[var(--text)]">Notes</h2>
            <button
              type="button"
              onClick={() => setMobileNotesOpen(false)}
              aria-label="Close notes"
              className="w-[44px] h-[44px] rounded-[9px] border border-[var(--border)] bg-[var(--surface)] flex items-center justify-center"
            >
              <X className="w-[20px] h-[20px]" />
            </button>
          </header>
          <div className="flex-1 overflow-y-auto p-5 flex flex-col gap-3">
            {annotations.length === 0 ? (
              <p className="text-ui-body text-[var(--text-muted)]">
                No highlights or notes yet.
              </p>
            ) : (
              annotations.map((ann) => (
                <div
                  key={ann.id}
                  className="p-3 rounded-[10px] border border-[var(--border)] bg-[var(--surface)] flex flex-col gap-2"
                >
                  <button
                    type="button"
                    onClick={() => {
                      setMobileNotesOpen(false);
                      controlsRef.current?.goTo(ann.locator);
                    }}
                    className="text-left"
                  >
                    <p className="text-quote-linked text-[var(--text)] border-l-2 border-[var(--primary)] pl-2.5">
                      “{ann.selectedText}”
                    </p>
                  </button>
                  {ann.content && (
                    <p className="text-[13px] leading-[21px] text-[var(--text)]">
                      {ann.content}
                    </p>
                  )}
                  <div className="flex items-center justify-between pt-1">
                    <span className="text-[11px] text-[var(--text-muted)]">
                      {ann.chapterTitle ?? ann.type}
                    </span>
                    <button
                      type="button"
                      onClick={() => onDeleteAnnotation(ann.id)}
                      aria-label="Delete annotation"
                      className="text-[11px] text-[var(--text-muted)] hover:text-red-600"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* New Note View */}
      {noteDraft && (
        <NewNoteView
          selectedText={noteDraft.selectedText}
          initialContent={noteDraft.content}
          onBack={() => setNoteDraft(null)}
          onSave={async (content) => {
            await onSaveAnnotation({
              id: noteDraft.id,
              bookId: book.id,
              type: 'note',
              locator: noteDraft.cfiRange,
              selectedText: noteDraft.selectedText,
              content,
              color: 'highlight',
            });
            setNoteDraft(null);
          }}
        />
      )}
    </div>
  );
}
