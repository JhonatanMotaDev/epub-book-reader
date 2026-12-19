import { Check, Minus, Plus, X } from 'lucide-react';
import type { FontFamily, ThemeMode } from '../../types';

interface ReadingAppearanceProps {
  open: boolean;
  onClose: () => void;
  fontFamily: FontFamily;
  fontSize: number;
  theme: ThemeMode;
  onChangeFontFamily: (font: FontFamily) => void;
  onChangeFontSize: (size: number) => void;
  onChangeTheme: (theme: ThemeMode) => void;
}

const THEMES: { id: ThemeMode; label: string; bg: string; fg: string }[] = [
  { id: 'auto', label: 'Auto', bg: 'linear-gradient(135deg, #F8FAFD 50%, #09090B 50%)', fg: '#182536' },
  { id: 'light', label: 'Light', bg: '#F8FAFD', fg: '#182536' },
  { id: 'sepia', label: 'Sepia', bg: '#F6F1E7', fg: '#2C241B' },
  { id: 'dark', label: 'Dark', bg: '#09090B', fg: '#FAFAFA' },
];

export function ReadingAppearance({
  open,
  onClose,
  fontFamily,
  fontSize,
  theme,
  onChangeFontFamily,
  onChangeFontSize,
  onChangeTheme,
}: ReadingAppearanceProps) {
  if (!open) return null;

  const content = (
    <div className="flex flex-col gap-5">
      <div className="flex items-center justify-between">
        <h2 className="text-sheet-title text-[var(--text)]">Reading Appearance</h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close appearance settings"
          className="w-[44px] h-[44px] rounded-[9px] border border-[var(--border)] bg-[var(--surface)] flex items-center justify-center text-[var(--text)]"
        >
          <X className="w-[20px] h-[20px]" />
        </button>
      </div>

      {/* Font Family */}
      <div className="flex flex-col gap-2">
        <span className="text-ui-overline text-[var(--text-muted)]">Typeface</span>
        <div className="grid grid-cols-2 gap-2">
          {(
            [
              { id: 'lora', label: 'Lora', sample: 'Aa', fontClass: 'font-editorial' },
              { id: 'inter', label: 'Inter', sample: 'Aa', fontClass: 'font-ui' },
            ] as const
          ).map((opt) => {
            const selected = fontFamily === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onChangeFontFamily(opt.id)}
                className={`h-[48px] px-3 rounded-[11px] bg-[var(--surface)] flex items-center justify-between ${
                  selected
                    ? 'border-2 border-[var(--primary)]'
                    : 'border border-[var(--border)]'
                }`}
              >
                <span className={`${opt.fontClass} text-[16px] text-[var(--text)]`}>
                  {opt.label}
                </span>
                {selected && <Check className="w-[16px] h-[16px] text-[var(--primary)]" />}
              </button>
            );
          })}
        </div>
      </div>

      {/* Font Size Stepper */}
      <div className="flex flex-col gap-2">
        <span className="text-ui-overline text-[var(--text-muted)]">Text Size</span>
        <div className="flex items-center justify-between p-1.5 rounded-[10px] border border-[var(--border)] bg-[var(--surface)]">
          <button
            type="button"
            onClick={() => onChangeFontSize(Math.max(14, fontSize - 1))}
            aria-label="Decrease font size"
            className="w-[44px] h-[44px] rounded-[9px] border border-[var(--border)] bg-[var(--surface-alt)] flex items-center justify-center text-[var(--text)]"
          >
            <Minus className="w-[18px] h-[18px]" />
          </button>
          <span className="text-[14px] font-semibold text-[var(--text)]" data-testid="font-size-value">
            {fontSize}px
          </span>
          <button
            type="button"
            onClick={() => onChangeFontSize(Math.min(28, fontSize + 1))}
            aria-label="Increase font size"
            className="w-[44px] h-[44px] rounded-[9px] border border-[var(--border)] bg-[var(--surface-alt)] flex items-center justify-center text-[var(--text)]"
          >
            <Plus className="w-[18px] h-[18px]" />
          </button>
        </div>
      </div>

      {/* Theme */}
      <div className="flex flex-col gap-2">
        <span className="text-ui-overline text-[var(--text-muted)]">Theme</span>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {THEMES.map((t) => {
            const selected = theme === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => onChangeTheme(t.id)}
                style={{ background: t.bg, color: t.fg }}
                className={`h-[48px] px-3 rounded-[12px] flex items-center justify-between text-[13px] font-semibold ${
                  selected
                    ? 'border-2 border-[var(--primary)]'
                    : 'border border-[var(--border)]'
                }`}
              >
                <span>{t.label}</span>
                {selected && <Check className="w-[16px] h-[16px]" />}
              </button>
            );
          })}
        </div>
      </div>

      {/* Preview */}
      <div className="p-3 rounded-[10px] border border-[var(--border)] bg-[var(--bg)]">
        <p
          className={fontFamily === 'lora' ? 'font-editorial' : 'font-ui'}
          style={{
            fontSize: `${fontSize}px`,
            lineHeight: 1.55,
            color: 'var(--text)',
          }}
        >
          Reading is a quiet conversation across time.
        </p>
      </div>
    </div>
  );

  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-label="Reading Appearance">
      {/* Backdrop */}
      <div className="fixed inset-0 bg-black/25" onClick={onClose} />

      {/* Mobile Bottom Sheet */}
      <div
        className="lg:hidden fixed bottom-0 left-0 right-0 bg-[var(--surface)] border-t border-[var(--border)] rounded-t-[26px] px-[22px] pt-[8px] pb-[24px] max-h-[85vh] overflow-y-auto"
      >
        <div className="w-[34px] h-[4px] rounded-full bg-[var(--border)] mx-auto mb-4" />
        {content}
      </div>

      {/* Desktop Popover */}
      <div
        className="hidden lg:block fixed top-[82px] right-[24px] w-[350px] bg-[var(--surface)] border border-[var(--border)] rounded-[15px] p-5"
      >
        {content}
      </div>
    </div>
  );
}
