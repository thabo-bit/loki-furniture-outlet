import React, { useState } from 'react';

interface MediaImageProps {
  src?: string;
  alt: string;
  className?: string;
  imgClassName?: string;
  zoomOnHover?: boolean;
  aspectClass?: string;
}

export const MediaImage: React.FC<MediaImageProps> = ({
  src,
  alt,
  className = '',
  imgClassName = '',
  zoomOnHover = false,
  aspectClass = 'aspect-[4/3]',
}) => {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`relative overflow-hidden bg-gradient-to-br from-[#EFECE6] via-[#E6E1D7] to-[#DDD5C7] flex flex-col items-center justify-center p-6 text-center ${aspectClass} ${className}`}
        role="img"
        aria-label={alt}
      >
        <svg
          viewBox="0 0 64 48"
          className="w-12 h-9 text-[#1E1E1C]/30 mb-3"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.4"
          aria-hidden="true"
        >
          <rect x="6" y="10" width="52" height="22" rx="3" />
          <path d="M6 26h52M14 10v16M24 10v16M32 10v16M40 10v16M50 10v16" />
          <path d="M12 32v8M52 32v8" />
        </svg>
        <span className="font-serif text-xs text-[#1E1E1C]/65 max-w-[18ch] leading-snug">
          {alt}
        </span>
      </div>
    );
  }

  return (
    <div className={`relative overflow-hidden bg-[#EFECE6] ${aspectClass} ${className}`}>
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        loading="lazy"
        onError={() => setFailed(true)}
        className={`w-full h-full object-cover transition-transform duration-500 ease-out ${
          zoomOnHover ? 'group-hover:scale-[1.04]' : ''
        } ${imgClassName}`}
      />
    </div>
  );
};
