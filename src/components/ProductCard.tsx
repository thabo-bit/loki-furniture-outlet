import React from 'react';
import { Eye, ShoppingBag } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatZar } from '../lib/utils';
import type { Product } from '../types';
import { MediaImage } from './MediaImage';

interface ProductCardProps {
  product: Product;
  onQuickView?: (product: Product) => void;
}

export const ProductCard: React.FC<ProductCardProps> = ({ product, onQuickView }) => {
  const { navigate, addToCart } = useStore();

  const onSale = Boolean(product.compareAtPrice && product.compareAtPrice > product.price);
  const stockLabel = product.madeToOrder
    ? 'Made to Order'
    : product.stock > 0
      ? product.stock <= 3
        ? `In Stock · ${product.stock} left`
        : 'In Stock'
      : 'Out of Stock';

  const handleDirectAdd = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!product.available || (!product.madeToOrder && product.stock <= 0)) return;
    const defaultSize = product.sizes[0]?.label || 'Standard';
    const defaultColor = product.colors[0]?.name || 'Default';
    addToCart(product, defaultSize, defaultColor, 1, true);
  };

  return (
    <article
      onClick={() => navigate({ page: 'product', slug: product.slug })}
      className="group cursor-pointer flex flex-col bg-white border border-[#1E1E1C]/8 rounded-xl overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
    >
      <div className="relative">
        <MediaImage
          src={product.images[0]}
          alt={product.name}
          aspectClass="aspect-[4/3]"
          zoomOnHover
        />

        {/* Single clean corner tag (max 1 tag) */}
        {onSale ? (
          <span className="absolute top-3 left-3 px-2.5 py-1 bg-[#B84A14] text-white text-[11px] font-medium tracking-wider uppercase rounded">
            Sale
          </span>
        ) : product.isNew ? (
          <span className="absolute top-3 left-3 px-2.5 py-1 bg-[#6E7F29] text-white text-[11px] font-medium tracking-wider uppercase rounded">
            New
          </span>
        ) : null}

        {/* Quick-view & quick-add affordances */}
        <div className="absolute bottom-3 right-3 flex items-center gap-2 opacity-95 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity duration-200">
          {onQuickView && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onQuickView(product);
              }}
              aria-label={`Quick view ${product.name}`}
              className="p-2.5 bg-[#F8F6F2]/95 text-[#1E1E1C] rounded-lg shadow-sm hover:bg-white transition-colors cursor-pointer"
            >
              <Eye className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            disabled={!product.available || (!product.madeToOrder && product.stock <= 0)}
            onClick={handleDirectAdd}
            aria-label={`Add ${product.name} to bag`}
            className="p-2.5 bg-[#6E7F29] text-white rounded-lg shadow-sm hover:bg-[#5c6b21] disabled:opacity-40 transition-colors cursor-pointer"
          >
            <ShoppingBag className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between">
        <div>
          <div className="flex items-center gap-2 text-xs text-[#1E1E1C]/60 mb-1.5">
            <span className="uppercase tracking-wider">{product.category}</span>
            <span aria-hidden="true">·</span>
            <span
              className={
                !product.madeToOrder && product.stock <= 3 && product.stock > 0
                  ? 'text-[#B84A14] font-medium'
                  : ''
              }
            >
              {stockLabel}
            </span>
          </div>

          <h3 className="font-serif text-lg font-medium text-[#1E1E1C] leading-snug mb-3 group-hover:text-[#6E7F29] transition-colors">
            {product.name}
          </h3>
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-[#1E1E1C]/8">
          <div className="flex items-baseline gap-2.5 tabular-nums">
            <span className="text-[15px] font-semibold text-[#1E1E1C]">
              {formatZar(product.price)}
            </span>
            {onSale && product.compareAtPrice && (
              <span className="text-xs text-[#1E1E1C]/45 line-through">
                {formatZar(product.compareAtPrice)}
              </span>
            )}
          </div>

          {/* Subtle fabric swatch dots */}
          <div className="flex items-center gap-1" aria-label="Available upholstery shades">
            {product.colors.slice(0, 3).map((c) => (
              <span
                key={c.name}
                title={c.name}
                className="w-3 h-3 rounded-full border border-[#1E1E1C]/20"
                style={{ backgroundColor: c.hex }}
              />
            ))}
          </div>
        </div>
      </div>
    </article>
  );
};
