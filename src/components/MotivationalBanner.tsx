import React from 'react';
import { MOTIVATIONAL_QUOTES } from '../data/initialWardrobe';

interface MotivationalBannerProps {
  isDark?: boolean;
}

export const MotivationalBanner: React.FC<MotivationalBannerProps> = ({ isDark = false }) => {
  const today = new Date();
  const startOfYear = new Date(today.getFullYear(), 0, 0);
  const diff = today.getTime() - startOfYear.getTime();
  const dayOfYear = Math.floor(diff / (1000 * 60 * 60 * 24));
  const quoteOfTheDay =
    MOTIVATIONAL_QUOTES[dayOfYear % MOTIVATIONAL_QUOTES.length] || MOTIVATIONAL_QUOTES[0];

  return (
    <div
      className={`border-t pt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs transition-colors duration-200 ${
        isDark ? 'border-indigo-950/70 text-slate-400' : 'border-indigo-100 text-slate-500'
      }`}
    >
      <p className="font-serif italic text-xs sm:text-sm text-indigo-900/80 dark:text-indigo-200/80">
        &ldquo;{quoteOfTheDay.quote}&rdquo;
      </p>
      <span className="text-[11px] font-medium flex-shrink-0">
        — {quoteOfTheDay.author}
      </span>
    </div>
  );
};
