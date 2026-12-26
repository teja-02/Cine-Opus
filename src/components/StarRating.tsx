import { Star } from 'lucide-react';

interface StarRatingProps {
  value: number;
  onChange?: (rating: number) => void;
  size?: 'sm' | 'md' | 'lg';
  showEmpty?: boolean;
}

export default function StarRating({
  value = 0,
  onChange,
  size = 'sm',
  showEmpty = true,
}: StarRatingProps) {
  const interactive = typeof onChange === 'function';
  const sizeClass =
    size === 'lg' ? 'w-7 h-7' : size === 'md' ? 'w-4 h-4' : 'w-3.5 h-3.5';

  return (
    <div
      className={`inline-flex items-center shrink-0 ${interactive ? 'gap-1.5' : 'gap-0.5'}`}
      role={interactive ? 'radiogroup' : undefined}
      aria-label={interactive ? 'Rating' : `Rated ${value} out of 5`}
    >
      {[1, 2, 3, 4, 5].map((star) => {
        const filled = star <= value;
        if (!showEmpty && !filled) return null;

        if (interactive) {
          return (
            <button
              key={star}
              type="button"
              onClick={() => onChange(star)}
              aria-label={`Rate ${star} star${star > 1 ? 's' : ''}`}
              aria-checked={value === star}
              role="radio"
              className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg transition-transform duration-150 hover:scale-110 active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F5B400]"
            >
              <Star
                className={`${sizeClass} transition-colors duration-150 ${
                  filled
                    ? 'fill-[#F5B400] text-[#F5B400]'
                    : 'fill-transparent text-[#808080]'
                }`}
                strokeWidth={1.75}
              />
            </button>
          );
        }

        return (
          <Star
            key={star}
            className={`${sizeClass} ${
              filled
                ? 'fill-[#F5B400] text-[#F5B400]'
                : 'fill-transparent text-[#808080]/40'
            }`}
            strokeWidth={1.75}
          />
        );
      })}
    </div>
  );
}
