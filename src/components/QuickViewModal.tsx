import React, { useEffect, useState } from 'react';
import { ArrowRight, Minus, Plus, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatZar } from '../lib/utils';
import type { Product } from '../types';
import { MediaImage } from './MediaImage';

interface QuickViewModalProps {
  product: Product | null;
  onClose: () => void;
}

export const QuickViewModal: React.FC<QuickViewModalProps> = ({ product, onClose }) => {
  const { addToCart, navigate, trackAnalyticsEvent } = useStore();
  const [selectedSize, setSelectedSize] = useState<string>('');
  const [selectedColor, setSelectedColor] = useState<string>('');
  const [qty, setQty] = useState(1);
  const [error, setError] = useState('');

  useEffect(() => {
    if (product) {
      setSelectedSize(product.sizes[0]?.label || '');
      setSelectedColor(product.colors[0]?.name || '');
      setQty(1);
      setError('');
      trackAnalyticsEvent('quick_view', {
        productId: product.id,
        productName: product.name,
        category: product.category,
        value: product.price,
      });
    }
  }, [product, trackAnalyticsEvent]);

  if (!product) return null;

  const sizeObj = product.sizes.find((s) => s.label === selectedSize);
  const effectivePrice = product.price + (sizeObj?.priceDelta || 0);
  const canOrder = product.available && (product.madeToOrder || product.stock > 0);

  const handleAdd = () => {
    if (!selectedSize || !selectedColor) {
      setError('Please select both a size and upholstery colour.');
      return;
    }
    setError('');
    addToCart(product, selectedSize, selectedColor, qty, true);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1E1E1C]/55 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-[#F8F6F2] rounded-2xl max-w-3xl w-full overflow-hidden shadow-2xl border border-[#1E1E1C]/10 grid grid-cols-1 md:grid-cols-2"
      >
        <div className="bg-[#EFECE6]">
          <MediaImage src={product.images[0]} alt={product.name} aspectClass="aspect-[4/3] md:h-full" />
        </div>

        <div className="p-6 sm:p-7 flex flex-col justify-between gap-5">
          <div>
            <div className="flex items-start justify-between gap-4 mb-2">
              <p className="text-xs uppercase tracking-[0.16em] text-[#1E1E1C]/60">
                {product.category}
              </p>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close quick view"
                className="p-1.5 rounded-lg hover:bg-[#EFECE6] cursor-pointer"
              >
                <X className="w-4.5 h-4.5" />
              </button>
            </div>

            <h2 className="font-serif text-2xl font-semibold text-[#1E1E1C] mb-2">
              {product.name}
            </h2>

            <div className="flex items-baseline gap-3 mb-4 tabular-nums">
              <span className="text-xl font-semibold text-[#1E1E1C]">
                {formatZar(effectivePrice)}
              </span>
              {product.compareAtPrice && product.compareAtPrice > product.price && (
                <span className="text-sm text-[#1E1E1C]/45 line-through">
                  {formatZar(product.compareAtPrice + (sizeObj?.priceDelta || 0))}
                </span>
              )}
            </div>

            <p className="text-sm text-[#1E1E1C]/75 leading-relaxed mb-5 line-clamp-3">
              {product.description}
            </p>

            {/* Colour Swatches */}
            <div className="mb-4">
              <p className="text-xs font-medium text-[#1E1E1C]/80 mb-2">
                Upholstery: <span className="text-[#1E1E1C]">{selectedColor || 'Choose'}</span>
              </p>
              <div className="flex flex-wrap gap-2">
                {product.colors.map((c) => {
                  const active = selectedColor === c.name;
                  return (
                    <button
                      key={c.name}
                      type="button"
                      onClick={() => setSelectedColor(c.name)}
                      className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs transition-colors cursor-pointer ${
                        active
                          ? 'border-[#1E1E1C] bg-white font-medium'
                          : 'border-[#1E1E1C]/15 bg-[#EFECE6]/60 hover:bg-white'
                      }`}
                    >
                      <span
                        className="w-3.5 h-3.5 rounded-full border border-[#1E1E1C]/20"
                        style={{ backgroundColor: c.hex }}
                      />
                      <span>{c.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Size Selector */}
            <div className="mb-4">
              <p className="text-xs font-medium text-[#1E1E1C]/80 mb-2">Size</p>
              <div className="flex flex-wrap gap-2">
                {product.sizes.map((s) => {
                  const active = selectedSize === s.label;
                  const optionPrice = product.price + (s.priceDelta || 0);
                  return (
                    <button
                      key={s.label}
                      type="button"
                      onClick={() => setSelectedSize(s.label)}
                      className={`px-3.5 py-2 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                        active
                          ? 'border-[#6E7F29] bg-[#6E7F29]/10 text-[#1E1E1C]'
                          : 'border-[#1E1E1C]/15 bg-white hover:border-[#1E1E1C]/40'
                      }`}
                    >
                      <span>{s.label}</span>
                      {product.sizes.length > 1 && (
                        <span className="ml-1.5 font-mono text-[11px] text-[#1E1E1C]/65">
                          · {formatZar(optionPrice)}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {error && <p className="text-xs text-[#B84A14] font-medium mb-2">{error}</p>}
          </div>

          <div className="space-y-3 pt-3 border-t border-[#1E1E1C]/10">
            <div className="flex items-center gap-3">
              <div className="inline-flex items-center border border-[#1E1E1C]/20 rounded-lg bg-white">
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  className="px-3 py-2.5 text-[#1E1E1C]/75 hover:text-[#1E1E1C] cursor-pointer"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="px-3 text-sm font-mono tabular-nums">{qty}</span>
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.min(10, q + 1))}
                  className="px-3 py-2.5 text-[#1E1E1C]/75 hover:text-[#1E1E1C] cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              <button
                type="button"
                disabled={!canOrder}
                onClick={handleAdd}
                className="flex-1 py-2.5 px-5 bg-[#6E7F29] text-white text-sm font-medium rounded-lg hover:bg-[#5c6b21] disabled:opacity-50 transition-colors cursor-pointer"
              >
                {canOrder ? 'Add to Bag' : 'Currently Unavailable'}
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                onClose();
                navigate({ page: 'product', slug: product.slug });
              }}
              className="w-full inline-flex items-center justify-center gap-1.5 text-xs font-medium text-[#1E1E1C]/75 hover:text-[#1E1E1C] py-1 cursor-pointer"
            >
              <span>View Full Craftsmanship & Specifications</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
