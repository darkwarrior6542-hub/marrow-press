import { useEffect, useRef, useState } from 'react';
import { ImageOff } from 'lucide-react';
import type { FrameOption } from '../types';

interface PosterArtworkProps {
  imageUrl: string;
  title: string;
  frame?: FrameOption;
  fit?: 'contain' | 'cover';
  className?: string;
  priority?: boolean;
}

export function PosterArtwork({
  imageUrl,
  title,
  frame = 'unframed',
  fit = 'contain',
  className = '',
  priority = false,
}: PosterArtworkProps) {
  const [hasError, setHasError] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);
  const imgRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    setHasError(false);
    const el = imgRef.current;
    if (el && el.complete) {
      if (el.naturalWidth > 0) {
        setIsLoaded(true);
      } else {
        setIsLoaded(false);
      }
    } else {
      setIsLoaded(false);
    }
  }, [imageUrl]);

  const frameClasses =
    frame === 'studio-frame' || frame === 'matte-black'
      ? 'p-2.5 sm:p-3.5 bg-[#FAF8F5] ring-[8px] sm:ring-[10px] ring-[#181817] shadow-xl'
      : frame === 'natural-oak'
        ? 'p-2.5 sm:p-3.5 bg-[#FAF8F5] ring-[8px] sm:ring-[10px] ring-[#967751] shadow-xl'
        : '';

  if (imageUrl === 'svg:klangfarben') {
    return (
      <div
        className={`relative w-full h-full overflow-hidden bg-[#FAF8F5] flex items-center justify-center ${frameClasses} ${className}`}
      >
        <svg
          viewBox="0 0 360 480"
          className="w-full h-full block object-contain"
          role="img"
          aria-label={title}
        >
          <rect width="360" height="480" fill="#F4F0E8" />
          <line x1="36" y1="64" x2="324" y2="64" stroke="#24241F" strokeWidth="1.5" />
          <text
            x="36"
            y="50"
            fill="#24241F"
            fontSize="14"
            fontWeight="600"
            letterSpacing="2.5"
            fontFamily="sans-serif"
          >
            KLANGFARBEN NO. 04
          </text>
          <rect x="36" y="88" width="136" height="136" fill="#173D32" />
          <circle cx="252" cy="156" r="68" fill="#24241F" />
          <rect x="36" y="244" width="288" height="24" fill="#24241F" />
          <rect x="36" y="284" width="184" height="96" fill="#DED9CE" />
          <rect x="236" y="284" width="88" height="96" fill="#A58A61" opacity="0.88" />
          <line x1="36" y1="406" x2="324" y2="406" stroke="#24241F" strokeWidth="1" />
          <text
            x="36"
            y="432"
            fill="#524F47"
            fontSize="11"
            letterSpacing="1.6"
            fontFamily="monospace"
          >
            MARROW TYPE FOUNDRY · ZÜRICH GRID
          </text>
        </svg>
      </div>
    );
  }

  if (hasError || !imageUrl) {
    return (
      <div
        className={`relative w-full h-full bg-[#FAF8F5] border border-[#24241F]/8 flex flex-col items-center justify-center p-4 text-center text-[#524F47] ${frameClasses} ${className}`}
      >
        <div className="w-10 h-10 rounded-full bg-[#EAE6DC] flex items-center justify-center mb-2 text-[#736F66]">
          <ImageOff className="w-5 h-5" strokeWidth={1.5} />
        </div>
        <p className="font-editorial text-xs font-medium text-[#24241F] line-clamp-2 px-2">
          {title}
        </p>
        <span className="text-[10px] font-mono uppercase tracking-wider text-[#8C5E2A] mt-1">
          Vellum &amp; Frame Print
        </span>
      </div>
    );
  }

  return (
    <div
      className={`relative w-full h-full overflow-hidden bg-[#FAF8F5] flex items-center justify-center ${frameClasses} ${className}`}
    >
      {/* Skeleton Loading Placeholder to prevent blank white frame */}
      {!isLoaded && (
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[#EAE6DC] animate-pulse flex items-center justify-center"
        >
          <div className="w-8 h-8 rounded-full bg-[#DFD9CD] opacity-60" />
        </div>
      )}

      <img
        key={imageUrl}
        ref={imgRef}
        src={imageUrl}
        alt={title}
        loading={priority ? 'eager' : 'lazy'}
        decoding={priority ? 'sync' : 'async'}
        referrerPolicy="no-referrer"
        onLoad={() => setIsLoaded(true)}
        onError={() => setHasError(true)}
        className={`w-full h-full select-none transition-opacity duration-300 ${
          isLoaded ? 'opacity-100' : 'opacity-0'
        } ${
          fit === 'cover'
            ? 'object-cover object-center'
            : 'object-contain object-center'
        }`}
      />
    </div>
  );
}
