import React from 'react';

export const LOGO_SRC = '/assets/aistudio/image_40575e1a.png';

interface BrandLogoProps {
  className?: string;
  alt?: string;
}

/**
 * Crops the centered ornament + "LOKIFE FURNITURE OUTLETS (PVT) LTD" mark cleanly
 * from the 640x640 white-background asset and blends seamlessly onto light surfaces.
 */
export const BrandLogo: React.FC<BrandLogoProps> = ({
  className = 'w-[88px]',
  alt = 'Lokife Furniture Outlets (Pvt) Ltd',
}) => {
  return (
    <span className={`relative block aspect-[1.58/1] overflow-hidden shrink-0 ${className}`}>
      <img
        src={LOGO_SRC}
        alt={alt}
        className="absolute max-w-none w-[128%] h-auto aspect-square -left-[13%] -top-[32.6%] mix-blend-multiply pointer-events-none select-none"
      />
    </span>
  );
};
