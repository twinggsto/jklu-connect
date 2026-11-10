import React from 'react';
import { cn } from '@/lib/utils';

interface PlaceholderLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showSubtitle?: boolean;
  className?: string;
}

/**
 * Official JKLU Emblem and Wordmark Component
 *
 * Requirements:
 * - Uses the authentic user-supplied emblem (orange flame & blue lotus)
 * - Cleaned stray corner noise, preserved authentic shape, colors, and proportions
 * - Balanced spacing beside "JKLU CONNECT"
 * - No heavy decorative enclosing boxes
 * - Crisp, responsive sizing across mobile and desktop
 */
export const PlaceholderLogo: React.FC<PlaceholderLogoProps> = ({
  size = 'md',
  showSubtitle = true,
  className,
}) => {
  const logoHeights = {
    sm: 'h-10 sm:h-11',
    md: 'h-12 sm:h-14',
    lg: 'h-16 sm:h-20',
  }[size];

  const titleSizes = {
    sm: 'text-base sm:text-lg',
    md: 'text-xl sm:text-2xl',
    lg: 'text-2xl sm:text-3xl',
  }[size];

  const subtitleSizes = {
    sm: 'text-[9px] sm:text-[10px]',
    md: 'text-[10px] sm:text-[11px]',
    lg: 'text-xs',
  }[size];

  return (
    <div className={cn('flex items-center gap-2.5 sm:gap-3 select-none', className)}>
      <img
        src="/images/jklu-emblem.png"
        alt="JK Lakshmipat University Emblem"
        className={cn('w-auto object-contain flex-shrink-0 aspect-[247/171]', logoHeights)}
        loading="eager"
        decoding="async"
      />

      <div className="flex flex-col justify-center border-l border-zinc-200/90 pl-2.5 sm:pl-3">
        <span
          className={cn(
            'font-heading font-extrabold tracking-tight text-zinc-900 leading-none',
            titleSizes
          )}
        >
          <span className="text-[#0036A1]">JKLU </span>
          <span className="text-[#D94E28]">CONNECT</span>
        </span>
        {showSubtitle && (
          <span
            className={cn(
              'font-sans font-medium tracking-wider text-zinc-500 uppercase mt-1 leading-tight',
              subtitleSizes
            )}
          >
            Alumni & Student Network
          </span>
        )}
      </div>
    </div>
  );
};

export default PlaceholderLogo;
