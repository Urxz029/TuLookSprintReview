import React, { useState } from 'react';
import { Shirt } from 'lucide-react';
import { safeImageSrc } from '../utils/security';

interface SafeImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  fallbackLabel?: string;
  accentColor?: string;
}

export const SafeImage: React.FC<SafeImageProps> = ({
  src,
  alt,
  className = '',
  fallbackLabel,
  accentColor,
  ...rest
}) => {
  const [failed, setFailed] = useState(false);
  const sanitized = safeImageSrc(src);

  if (!sanitized || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center p-3 text-center bg-gradient-to-br from-indigo-950 via-slate-900 to-rose-950 text-white/90 ${className}`}
        style={
          accentColor
            ? {
                backgroundImage: `linear-gradient(135deg, ${accentColor}dd, #1E1B4B)`,
              }
            : undefined
        }
        role="img"
        aria-label={alt || fallbackLabel || 'Imagen de moda'}
      >
        <Shirt className="w-6 h-6 opacity-80 mb-1" />
        {(fallbackLabel || alt) && (
          <span className="text-[10px] font-medium leading-tight line-clamp-2 opacity-90">
            {fallbackLabel || alt}
          </span>
        )}
      </div>
    );
  }

  return (
    <img
      src={sanitized}
      alt={alt || ''}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
      {...rest}
    />
  );
};
