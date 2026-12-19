import { useState } from 'react';
import { ArrowLeft } from 'lucide-react';

interface NewNoteViewProps {
  selectedText: string;
  initialContent?: string;
  chapterTitle?: string;
  onSave: (content: string) => Promise<void>;
  onBack: () => void;
}

export function NewNoteView({
  selectedText,
  initialContent = '',
  chapterTitle,
  onSave,
  onBack,
}: NewNoteViewProps) {
  const [content, setContent] = useState(initialContent);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim()) return;
    setSaving(true);
    setError(null);
    try {
      await onSave(content.trim());
    } catch {
      setError('Could not save note. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-[var(--bg)] text-[var(--text)] overflow-y-auto">
      <div className="max-w-[640px] mx-auto px-[24px] py-5 flex flex-col gap-[25px]">
        <header className="flex items-center justify-between">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to reader"
            className="w-[44px] h-[44px] rounded-[9px] border border-[var(--border)] bg-[var(--surface)] flex items-center justify-center text-[var(--text)]"
          >
            <ArrowLeft className="w-[20px] h-[20px]" />
          </button>
        </header>

        <h1 className="text-new-note-title text-[var(--text)]">New Note</h1>

        <div className="p-4 rounded-[10px] border border-[var(--border)] bg-[var(--surface)] flex flex-col gap-2">
          {chapterTitle && (
            <span className="text-ui-overline text-[var(--text-muted)]">{chapterTitle}</span>
          )}
          <blockquote className="text-quote-linked text-[var(--text)] border-l-2 border-[var(--primary)] pl-3 m-0">
            “{selectedText}”
          </blockquote>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-[25px]">
          <div className="flex flex-col gap-2">
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Write your thoughts..."
              className="w-full min-h-[150px] p-[14px] rounded-[10px] border border-[var(--border)] bg-[var(--surface)] text-[15px] leading-[23px] text-[var(--text)] placeholder:text-[var(--text-muted)] resize-y"
              autoFocus
              data-testid="note-textarea"
            />
            <p className="text-ui-caption text-[var(--text-muted)]">
              Your notes stay private to your library.
            </p>
          </div>

          {error && (
            <p role="alert" className="text-[13px] text-[var(--text)]">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={saving || !content.trim()}
            className="h-[48px] w-full rounded-[24px] bg-[var(--primary)] text-white text-[14px] font-semibold disabled:opacity-50"
            data-testid="save-note-button"
          >
            {saving ? 'Saving...' : 'Save Note'}
          </button>
        </form>
      </div>
    </div>
  );
}
