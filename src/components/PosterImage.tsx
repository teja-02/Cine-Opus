import { useEffect, useState } from 'react';
import { Film } from 'lucide-react';

interface PosterImageProps {
  posterUrl: string | null | undefined;
  title: string;
  releaseYear?: number | null;
  className?: string;
  compact?: boolean;
}

export default function PosterImage({
  posterUrl,
  title,
  releaseYear,
  className = '',
  compact = false,
}: PosterImageProps) {
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [posterUrl]);

  if (!posterUrl || hasError) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-surface text-center select-none border-border-subtle ${
          compact ? 'p-1' : 'p-4'
        } ${className}`}
      >
        <Film
          className={`${compact ? 'w-4 h-4' : 'w-6 h-6 mb-2.5'} text-text-muted shrink-0`}
          strokeWidth={1.5}
        />
        {!compact && (
          <>
            <p className="text-xs font-semibold text-text-primary line-clamp-3 leading-snug">
              {title || 'Untitled'}
            </p>
            {releaseYear ? (
              <span className="mt-1 text-[11px] text-text-muted tabular-nums">
                {releaseYear}
              </span>
            ) : null}
          </>
        )}
      </div>
    );
  }

  return (
    <img
      src={posterUrl}
      alt={title || 'Movie poster'}
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className={`object-cover bg-surface ${className}`}
    />
  );
}
