import React, { useEffect, useState } from 'react';
import { cn } from '@/lib/utils';

interface JkluPreloaderProps {
  isLoading?: boolean;
  minDisplayMs?: number;
  subtext?: string;
  className?: string;
}

/**
 * JkluPreloader — Dual-Dot Brand Loading Experience
 *
 * Faithfully ports the original dual-dot (Blue & Orange) animation
 * with reliable React lifecycle management, graceful fade-out,
 * and guaranteed automatic dismissal timeout so users are never blocked.
 */
export const JkluPreloader: React.FC<JkluPreloaderProps> = ({
  isLoading = false,
  minDisplayMs = 500,
  subtext,
  className,
}) => {
  const [visible, setVisible] = useState(isLoading);
  const [fading, setFading] = useState(false);

  useEffect(() => {
    let timer: NodeJS.Timeout;
    let fadeTimer: NodeJS.Timeout;

    if (isLoading) {
      setVisible(true);
      setFading(false);
    } else {
      // Allow brief display then fade out smoothly
      timer = setTimeout(() => {
        setFading(true);
        fadeTimer = setTimeout(() => {
          setVisible(false);
        }, 360);
      }, minDisplayMs);
    }

    return () => {
      clearTimeout(timer);
      clearTimeout(fadeTimer);
    };
  }, [isLoading, minDisplayMs]);

  // Guaranteed safety timeout (never stay stuck after 2.5s)
  useEffect(() => {
    const safetyTimeout = setTimeout(() => {
      if (visible) {
        setFading(true);
        setTimeout(() => setVisible(false), 360);
      }
    }, 2500);

    return () => clearTimeout(safetyTimeout);
  }, [visible]);

  if (!visible) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        'fixed inset-0 z-50 flex items-center justify-center bg-white/95 dark:bg-gray-950/95 backdrop-blur-sm transition-opacity duration-300',
        fading ? 'opacity-0 pointer-events-none' : 'opacity-100',
        className
      )}
    >
      <div className="flex flex-col items-center justify-center space-y-4">
        {/* Dual-Dot Spinner */}
        <div className="relative flex items-center justify-center w-16 h-16">
          {/* Dot 1: JKLU Blue */}
          <div
            className="absolute w-5 h-5 rounded-full bg-jklu-blue shadow-md animate-jklu-dot-1"
            style={{ left: '8px' }}
          />
          {/* Dot 2: JKLU Orange */}
          <div
            className="absolute w-5 h-5 rounded-full bg-jklu-orange shadow-md animate-jklu-dot-2"
            style={{ right: '8px' }}
          />
        </div>

        {/* Brand Caption */}
        <div className="text-center">
          <p className="font-serif text-sm font-semibold tracking-wide text-jklu-navy dark:text-blue-300">
            JK Lakshmipat University, Jaipur
          </p>
          <p className="font-condensed text-xs uppercase tracking-widest text-jklu-orange font-bold mt-0.5">
            JKLU CONNECT
          </p>
          {subtext && (
            <p className="text-xs text-gray-500 mt-1 dark:text-gray-400">
              {subtext}
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
