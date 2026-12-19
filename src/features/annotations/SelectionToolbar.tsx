import { Copy, Highlighter, StickyNote } from 'lucide-react';
import type { HighlightColor } from '../../types';
import type { SelectionPayload } from '../reader/EpubCanvas';

interface SelectionToolbarProps {
  selection: SelectionPayload;
  onHighlight: (color: HighlightColor) => void;
  onAddNote: () => void;
  onCopy: () => void;
}

const COLORS: { id: HighlightColor; label: string; swatch: string }[] = [
  { id: 'highlight', label: 'Amber', swatch: '#FACC15' },
  { id: 'accent-soft', label: 'Sky Blue', swatch: '#38BDF8' },
  { id: 'soft-blue', label: 'Mint', swatch: '#4ADE80' },
];

export function SelectionToolbar({
  selection,
  onHighlight,
  onAddNote,
  onCopy,
}: SelectionToolbarProps) {
  const vw = typeof window !== 'undefined' ? window.innerWidth : 390;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 844;
  const isMobile = vw < 768;
  const selectionBottom = selection.rect.top + selection.rect.height;
  // On mobile, place below the selection (or above bottom bar) so it never collides with the native OS Copy/Select All menu above the text
  const top = isMobile
    ? Math.min(vh - 124, Math.max(76, selectionBottom + 14))
    : Math.max(76, selection.rect.top - 56);
  const left = isMobile
    ? Math.max(12, Math.round((vw - 260) / 2))
    : Math.min(Math.max(12, selection.rect.left), vw - 270);

  return (
    <div
      style={{ top: `${top}px`, left: `${left}px` }}
      className="fixed z-40 h-[44px] px-2 rounded-[24px] border border-[var(--border)] bg-[var(--surface)] flex items-center gap-1"
      role="toolbar"
      aria-label="Text selection actions"
      data-testid="selection-toolbar"
    >
      <button
        type="button"
        onClick={() => onHighlight('highlight')}
        aria-label="Highlight"
        className="h-[36px] px-2.5 rounded-[18px] flex items-center gap-1.5 text-[12px] font-semibold text-[var(--text)] hover:bg-[var(--surface-alt)]"
        data-testid="highlight-button"
      >
        <Highlighter className="w-[16px] h-[16px] text-[var(--primary)]" />
        <span>Highlight</span>
      </button>

      <div className="flex items-center gap-1 px-1 border-x border-[var(--border)]">
        {COLORS.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => onHighlight(c.id)}
            aria-label={`Highlight ${c.label}`}
            className="w-[22px] h-[22px] rounded-full border border-[var(--border)]"
            style={{ backgroundColor: c.swatch }}
          />
        ))}
      </div>

      <button
        type="button"
        onClick={onAddNote}
        aria-label="Add note"
        className="h-[36px] px-2.5 rounded-[18px] flex items-center gap-1.5 text-[12px] font-semibold text-[var(--text)] hover:bg-[var(--surface-alt)]"
        data-testid="add-note-button"
      >
        <StickyNote className="w-[16px] h-[16px] text-[var(--primary)]" />
        <span>Note</span>
      </button>

      <button
        type="button"
        onClick={onCopy}
        aria-label="Copy"
        className="w-[36px] h-[36px] rounded-[18px] flex items-center justify-center text-[var(--text)] hover:bg-[var(--surface-alt)]"
        data-testid="copy-button"
      >
        <Copy className="w-[16px] h-[16px]" />
      </button>
    </div>
  );
}
