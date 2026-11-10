import React from 'react';
import { Star } from 'lucide-react';

interface StarRatingProps {
  rating: number; // 1 to 5
  maxRating?: number;
  interactive?: boolean;
  onRatingChange?: (newRating: number) => void;
  size?: 'sm' | 'md' | 'lg';
}

export const StarRating: React.FC<StarRatingProps> = ({
  rating,
  maxRating = 5,
  interactive = false,
  onRatingChange,
  size = 'md',
}) => {
  const iconSizes = {
    sm: 'w-3.5 h-3.5',
    md: 'w-5 h-5',
    lg: 'w-6 h-6',
  };

  return (
    <div className="flex items-center gap-1">
      {Array.from({ length: maxRating }, (_, idx) => {
        const starValue = idx + 1;
        const isFilled = starValue <= Math.round(rating);

        if (interactive) {
          return (
            <button
              key={idx}
              type="button"
              onClick={() => onRatingChange?.(starValue)}
              className="focus:outline-hidden transform hover:scale-110 transition-transform p-0.5"
            >
              <Star
                className={`${iconSizes[size]} ${
                  isFilled
                    ? 'text-amber-400 fill-amber-400'
                    : 'text-slate-300 hover:text-amber-200'
                }`}
              />
            </button>
          );
        }

        return (
          <Star
            key={idx}
            className={`${iconSizes[size]} ${
              isFilled ? 'text-amber-400 fill-amber-400' : 'text-slate-200'
            }`}
          />
        );
      })}
    </div>
  );
};
