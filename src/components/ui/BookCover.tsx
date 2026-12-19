import { useEffect, useState } from 'react';

interface BookCoverProps {
  cover?: Blob | null;
  title: string;
  className?: string;
}

export function BookCover({ cover, title, className = '' }: BookCoverProps) {
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!cover) {
      setUrl(null);
      return;
    }
    const objectUrl = URL.createObjectURL(cover);
    setUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [cover]);

  if (url) {
    return (
      <img
        src={url}
        alt={title}
        className={`object-cover rounded-[4px] border border-[var(--border)] ${className}`}
      />
    );
  }

  return (
    <div
      className={`rounded-[4px] border border-[var(--border)] flex items-end p-2 select-none ${className}`}
      style={{
        background: 'linear-gradient(135deg, var(--cover-a) 0%, var(--cover-b) 100%)',
      }}
      aria-label={title}
    >
      <span className="font-editorial text-[11px] leading-[14px] text-[var(--primary)] line-clamp-3">
        {title}
      </span>
    </div>
  );
}
