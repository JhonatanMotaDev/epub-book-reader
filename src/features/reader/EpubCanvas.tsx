import { useEffect, useRef, useState } from 'react';
import ePub, { type Book as EpubBook, type Rendition, type Contents } from 'epubjs';
import type { Annotation, FontFamily, ThemeMode, TocChapter } from '../../types';

export interface SelectionPayload {
  cfiRange: string;
  text: string;
  rect: { top: number; left: number; width: number; height: number };
}

interface EpubCanvasProps {
  bookId: string;
  file: Blob;
  initialCfi?: string;
  fontFamily: FontFamily;
  fontSize: number;
  theme: ThemeMode;
  annotations: Annotation[];
  onRelocated: (payload: { cfi: string; percentage: number; chapterTitle?: string }) => void;
  onTocLoaded: (toc: TocChapter[]) => void;
  onSelected: (payload: SelectionPayload | null) => void;
  onReady?: (controls: {
    next: () => void;
    prev: () => void;
    goTo: (target: string) => void;
  }) => void;
  onError?: (message: string) => void;
}

const THEME_STYLES: Record<ThemeMode, { bg: string; color: string }> = {
  auto: { bg: '#F8FAFD', color: '#182536' },
  light: { bg: '#F8FAFD', color: '#182536' },
  sepia: { bg: '#F6F1E7', color: '#2C241B' },
  dark: { bg: '#09090B', color: '#FAFAFA' },
};

const HIGHLIGHT_CSS_COLORS: Record<string, string> = {
  highlight: 'rgba(250, 204, 21, 0.32)',
  'accent-soft': 'rgba(56, 189, 248, 0.30)',
  'soft-blue': 'rgba(74, 222, 128, 0.30)',
};

export function EpubCanvas({
  bookId,
  file,
  initialCfi,
  fontFamily,
  fontSize,
  theme,
  annotations,
  onRelocated,
  onTocLoaded,
  onSelected,
  onReady,
  onError,
}: EpubCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const bookRef = useRef<EpubBook | null>(null);
  const renditionRef = useRef<Rendition | null>(null);
  const currentCfiRef = useRef<string | undefined>(initialCfi);
  const isReadyRef = useRef(false);
  const [slideOffset, setSlideOffset] = useState(0);
  const [isTransitioning, setIsTransitioning] = useState(false);

  const callbacksRef = useRef({ onRelocated, onTocLoaded, onSelected, onReady, onError });
  callbacksRef.current = { onRelocated, onTocLoaded, onSelected, onReady, onError };
  const fileRef = useRef(file);
  fileRef.current = file;
  const themeRef = useRef<ThemeMode>(theme);
  themeRef.current = theme;

  // Initialize EPUB.js book & rendition
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    let destroyed = false;
    let book: EpubBook | null = null;

    async function init() {
      try {
        const buffer = await fileRef.current.arrayBuffer();
        if (destroyed) return;

        book = ePub(buffer);
        bookRef.current = book;

        const rendition = book.renderTo(el!, {
          width: '100%',
          height: '100%',
          flow: 'paginated',
          spread: 'none',
          manager: 'default',
          allowScriptedContent: true,
        });
        renditionRef.current = rendition;

        // Register themes
        (Object.keys(THEME_STYLES) as ThemeMode[]).forEach((t) => {
          rendition.themes.register(t, {
            body: {
              background: `${THEME_STYLES[t].bg} !important`,
              color: `${THEME_STYLES[t].color} !important`,
              'line-height': '1.55 !important',
              margin: '0 !important',
              padding: '0 !important',
            },
            '*, p, div, span, li, blockquote, h1, h2, h3, h4, h5, h6, a': {
              color: `${THEME_STYLES[t].color} !important`,
            },
            img: {
              'max-width': '100% !important',
              height: 'auto !important',
            },
          });
        });

        const animateTurn = (direction: 'next' | 'prev') => {
          const width = containerRef.current?.clientWidth || window.innerWidth || 390;
          const targetX = direction === 'next' ? -width : width;
          setIsTransitioning(true);
          setSlideOffset(targetX);

          const navPromise = direction === 'next' ? rendition.next() : rendition.prev();
          Promise.all([
            navPromise.catch(() => {}),
            new Promise((resolve) => setTimeout(resolve, 220)),
          ]).finally(() => {
            setIsTransitioning(false);
            setSlideOffset(0);
          });
        };

        const triggerNext = () => animateTurn('next');
        const triggerPrev = () => animateTurn('prev');

        // Hook into iframe content for swipe gestures & keyboard
        rendition.hooks.content.register((contents: Contents) => {
          const doc = contents.document;
          if (doc?.head) {
            let styleEl = doc.getElementById('margin-theme-override') as HTMLStyleElement | null;
            if (!styleEl) {
              styleEl = doc.createElement('style');
              styleEl.id = 'margin-theme-override';
              doc.head.appendChild(styleEl);
            }
            const activeTheme = themeRef.current;
            styleEl.textContent = `html, body, body * { color: ${THEME_STYLES[activeTheme].color} !important; } html, body { background-color: ${THEME_STYLES[activeTheme].bg} !important; }`;
          }
          let startX = 0;
          let startY = 0;
          let startTime = 0;
          let currentDx = 0;
          let tracking = false;
          let horizontalLocked = false;

          doc.addEventListener(
            'touchstart',
            (e: TouchEvent) => {
              if (e.touches.length !== 1) return;
              startX = e.touches[0].clientX;
              startY = e.touches[0].clientY;
              startTime = performance.now();
              currentDx = 0;
              tracking = true;
              horizontalLocked = false;
              setIsTransitioning(false);
            },
            { passive: true }
          );

          doc.addEventListener(
            'touchmove',
            (e: TouchEvent) => {
              if (!tracking || e.touches.length !== 1) return;
              const sel = doc.getSelection();
              if (sel && sel.toString().trim().length > 0) {
                tracking = false;
                setSlideOffset(0);
                return;
              }

              const dx = e.touches[0].clientX - startX;
              const dy = e.touches[0].clientY - startY;

              if (!horizontalLocked) {
                if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy) * 1.15) {
                  horizontalLocked = true;
                } else if (Math.abs(dy) > 12) {
                  tracking = false;
                  return;
                } else {
                  return;
                }
              }

              currentDx = dx;
              setSlideOffset(dx);
            },
            { passive: true }
          );

          const finishTouch = () => {
            if (!tracking) return;
            tracking = false;

            if (!horizontalLocked) {
              setSlideOffset(0);
              return;
            }

            const width = containerRef.current?.clientWidth || window.innerWidth || 390;
            const elapsed = Math.max(1, performance.now() - startTime);
            const velocity = Math.abs(currentDx) / elapsed; // px/ms
            const shouldTurn = Math.abs(currentDx) > width * 0.22 || velocity > 0.45;

            if (shouldTurn) {
              animateTurn(currentDx < 0 ? 'next' : 'prev');
            } else {
              setIsTransitioning(true);
              setSlideOffset(0);
              setTimeout(() => setIsTransitioning(false), 200);
            }
          };

          doc.addEventListener('touchend', finishTouch, { passive: true });
          doc.addEventListener('touchcancel', finishTouch, { passive: true });

          doc.addEventListener('keydown', (e: KeyboardEvent) => {
            if (e.key === 'ArrowRight') triggerNext();
            if (e.key === 'ArrowLeft') triggerPrev();
          });

          doc.addEventListener('selectionchange', () => {
            const sel = doc.getSelection();
            if (!sel || sel.isCollapsed || !sel.toString().trim()) {
              callbacksRef.current.onSelected(null);
            }
          });
        });

        rendition.on('selected', (cfiRange: string, contents: Contents) => {
          const sel = contents.window.getSelection();
          const text = sel?.toString().trim() ?? '';
          if (!text) {
            callbacksRef.current.onSelected(null);
            return;
          }
          const range = sel?.getRangeAt(0);
          const rect = range?.getBoundingClientRect();
          const iframeRect = el?.querySelector('iframe')?.getBoundingClientRect();
          if (rect && iframeRect) {
            callbacksRef.current.onSelected({
              cfiRange,
              text,
              rect: {
                top: iframeRect.top + rect.top,
                left: iframeRect.left + rect.left,
                width: rect.width,
                height: rect.height,
              },
            });
          }
        });

        rendition.on('relocated', (location: { start: { cfi: string; href: string } }) => {
          const cfi = location?.start?.cfi;
          if (!cfi) return;
          currentCfiRef.current = cfi;

          let percentage = 0;
          try {
            if (book?.locations && book.locations.length() > 0) {
              percentage = Math.round(book.locations.percentageFromCfi(cfi) * 100);
            }
          } catch {
            percentage = 0;
          }

          callbacksRef.current.onRelocated({
            cfi,
            percentage,
          });
        });

        await book.ready;
        if (destroyed) return;

        // Generate locations for accurate percentage
        book.locations.generate(1024).catch(() => {});

        const nav = await book.loaded.navigation;
        if (!destroyed && nav?.toc) {
          callbacksRef.current.onTocLoaded(
            nav.toc.map((item) => ({
              id: item.id,
              href: item.href,
              label: item.label.trim(),
            }))
          );
        }

        await rendition.display(initialCfi || undefined);
        if (destroyed) return;
        isReadyRef.current = true;

        callbacksRef.current.onReady?.({
          next: triggerNext,
          prev: triggerPrev,
          goTo: (target: string) => rendition.display(target),
        });
      } catch (err) {
        console.error('Failed to render EPUB:', err);
        callbacksRef.current.onError?.('Unable to render this EPUB book.');
      }
    }

    init();

    return () => {
      destroyed = true;
      isReadyRef.current = false;
      renditionRef.current?.destroy();
      bookRef.current?.destroy();
      renditionRef.current = null;
      bookRef.current = null;
    };
  }, [bookId]);

  // Apply typography & theme changes without resetting book
  useEffect(() => {
    const rendition = renditionRef.current;
    if (!rendition) return;

    const fontStack =
      fontFamily === 'lora'
        ? "'Lora', Georgia, serif"
        : "'Inter', -apple-system, BlinkMacSystemFont, sans-serif";

    rendition.themes.select(theme);
    rendition.themes.override('color', THEME_STYLES[theme].color);
    rendition.themes.override('background', THEME_STYLES[theme].bg);
    rendition.themes.font(fontStack);
    rendition.themes.fontSize(`${fontSize}px`);

    try {
      const contentsList = rendition.getContents() as unknown as Contents[];
      contentsList?.forEach((c) => {
        c.addStylesheetRules(
          {
            'html, body, body *': { color: `${THEME_STYLES[theme].color} !important` },
            'html, body': { background: `${THEME_STYLES[theme].bg} !important` },
          },
          'margin-theme'
        );
        const doc = c.document;
        if (doc?.head) {
          let styleEl = doc.getElementById('margin-theme-override') as HTMLStyleElement | null;
          if (!styleEl) {
            styleEl = doc.createElement('style');
            styleEl.id = 'margin-theme-override';
            doc.head.appendChild(styleEl);
          }
          styleEl.textContent = `html, body, body * { color: ${THEME_STYLES[theme].color} !important; } html, body { background-color: ${THEME_STYLES[theme].bg} !important; }`;
        }
      });
    } catch {
      // Ignore if contents not yet ready
    }

    if (isReadyRef.current && currentCfiRef.current) {
      rendition.display(currentCfiRef.current).catch(() => {});
    }
  }, [fontFamily, fontSize, theme]);

  const renderedHighlightsRef = useRef<string[]>([]);

  // Sync annotations/highlights
  useEffect(() => {
    const rendition = renditionRef.current;
    if (!rendition) return;

    renderedHighlightsRef.current.forEach((locator) => {
      try {
        rendition.annotations.remove(locator, 'highlight');
      } catch {
        // Ignore invalid CFI on current spine
      }
    });

    const nextLocators: string[] = [];
    annotations.forEach((ann) => {
      try {
        rendition.annotations.highlight(
          ann.locator,
          {},
          undefined,
          'margin-highlight',
          {
            fill: HIGHLIGHT_CSS_COLORS[ann.color] ?? HIGHLIGHT_CSS_COLORS.highlight,
            'fill-opacity': '0.32',
            'mix-blend-mode': 'multiply',
            'pointer-events': 'none',
          }
        );
        nextLocators.push(ann.locator);
      } catch {
        // Ignore invalid CFI on current spine
      }
    });
    renderedHighlightsRef.current = nextLocators;
  }, [annotations]);

  // Desktop keyboard navigation on outer window
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        document.activeElement?.tagName === 'TEXTAREA' ||
        document.activeElement?.tagName === 'INPUT'
      ) {
        return;
      }
      if (e.key === 'ArrowRight') renditionRef.current?.next();
      if (e.key === 'ArrowLeft') renditionRef.current?.prev();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const width = containerRef.current?.clientWidth || 390;
  const progress = Math.max(-1, Math.min(1, slideOffset / width));
  const tiltDeg = progress * -8;
  const hasShadow = Math.abs(slideOffset) > 2;

  return (
    <div
      ref={containerRef}
      className="w-full h-full overflow-hidden select-text"
      style={{
        transform: `perspective(1200px) translate3d(${slideOffset}px, 0, 0) rotateY(${tiltDeg}deg)`,
        transformOrigin: slideOffset <= 0 ? 'left center' : 'right center',
        transition: isTransitioning
          ? 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1), box-shadow 220ms ease-out'
          : 'none',
        boxShadow: hasShadow
          ? `${slideOffset < 0 ? '12px' : '-12px'} 0 28px -8px rgba(0, 0, 0, 0.18)`
          : 'none',
        willChange: 'transform',
      }}
      data-testid="epub-canvas"
    />
  );
}
