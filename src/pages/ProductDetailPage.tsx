import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  Minus,
  Plus,
  ShieldCheck,
  Truck,
  ZoomIn,
  X,
} from 'lucide-react';
import { ProductCard } from '../components/ProductCard';
import { useStore } from '../context/StoreContext';
import { buildWhatsAppLink, formatZar } from '../lib/utils';

export const ProductDetailPage: React.FC = () => {
  const { products, route, navigate, addToCart, storeSettings, trackAnalyticsEvent } = useStore();

  const product =
    products.find((p) => p.slug === route.slug) ||
    products[0];

  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [selectedSize, setSelectedSize] = useState<string>('');
  const [selectedColor, setSelectedColor] = useState<string>('');
  const [qty, setQty] = useState(1);
  const [validationError, setValidationError] = useState('');
  const [zoomOrigin, setZoomOrigin] = useState<{ x: number; y: number } | null>(null);
  const [mobileZoomOpen, setMobileZoomOpen] = useState(false);

  useEffect(() => {
    if (!product) return;
    setActiveImageIdx(0);
    setSelectedSize('');
    setSelectedColor('');
    setQty(1);
    setValidationError('');
    trackAnalyticsEvent('product_view', {
      productId: product.id,
      productName: product.name,
      category: product.category,
      value: product.price,
    });
  }, [product?.id, trackAnalyticsEvent]);

  if (!product) {
    return (
      <div className="max-w-4xl mx-auto px-6 py-20 text-center">
        <h1 className="font-serif text-3xl mb-4">Product not found</h1>
        <button
          type="button"
          onClick={() => navigate({ page: 'shop', category: 'All' })}
          className="px-6 py-2.5 bg-[#6E7F29] text-white rounded-lg text-sm font-medium cursor-pointer"
        >
          Back to Collection
        </button>
      </div>
    );
  }

  const activeSizeObj = product.sizes.find((s) => s.label === selectedSize);
  const effectivePrice = product.price + (activeSizeObj?.priceDelta || 0);
  const effectiveCompare =
    product.compareAtPrice && product.compareAtPrice > product.price
      ? product.compareAtPrice + (activeSizeObj?.priceDelta || 0)
      : null;
  const savingsPct = effectiveCompare
    ? Math.round(((effectiveCompare - effectivePrice) / effectiveCompare) * 100)
    : 0;

  const canPurchase = product.available && (product.madeToOrder || product.stock > 0);
  const stockText = product.madeToOrder
    ? 'Made to Order · 10–14 Working Days'
    : product.stock > 0
      ? product.stock <= 5
        ? `In Stock · ${product.stock} left`
        : 'In Stock · Ready for Dispatch'
      : 'Currently Out of Stock';

  const validateSelection = (): boolean => {
    if (!selectedColor || !selectedSize) {
      setValidationError('Please select both an upholstery colour and a size before continuing.');
      return false;
    }
    setValidationError('');
    return true;
  };

  const handleAddToCart = () => {
    if (!validateSelection()) return;
    addToCart(product, selectedSize, selectedColor, qty, true);
  };

  const handleBuyNow = () => {
    if (!validateSelection()) return;
    addToCart(product, selectedSize, selectedColor, qty, false);
    navigate({ page: 'checkout' });
  };

  const whatsappMessage = `Hello Lokife Furniture Outlets, I would like to enquire about the ${product.name}${
    selectedSize ? ` (${selectedSize})` : ''
  }${selectedColor ? ` in ${selectedColor}` : ''}.`;

  const related = products
    .filter((p) => p.id !== product.id && p.available)
    .sort((a, b) => (a.category === product.category ? -1 : 1) - (b.category === product.category ? -1 : 1))
    .slice(0, 4);

  const activeImgSrc = product.images[activeImageIdx] || product.images[0];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      {/* Breadcrumb */}
      <button
        type="button"
        onClick={() => navigate({ page: 'shop', category: product.category })}
        className="inline-flex items-center gap-2 text-xs font-medium text-[#1E1E1C]/65 hover:text-[#1E1E1C] mb-6 cursor-pointer"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        <span>Back to {product.category}</span>
      </button>

      {/* Contiguous Purchase Module: Gallery Left + Sticky Details Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
        {/* Gallery */}
        <div className="lg:col-span-7 space-y-4 lg:sticky lg:top-24">
          <div
            className="relative aspect-[4/3] rounded-2xl overflow-hidden bg-[#EFECE6] border border-[#1E1E1C]/10 cursor-zoom-in"
            onMouseMove={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              const x = ((e.clientX - rect.left) / rect.width) * 100;
              const y = ((e.clientY - rect.top) / rect.height) * 100;
              setZoomOrigin({ x, y });
            }}
            onMouseLeave={() => setZoomOrigin(null)}
            onClick={() => setMobileZoomOpen(true)}
          >
            <img
              src={activeImgSrc}
              alt={`${product.name} view ${activeImageIdx + 1}`}
              referrerPolicy="no-referrer"
              style={
                zoomOrigin
                  ? { transformOrigin: `${zoomOrigin.x}% ${zoomOrigin.y}%`, transform: 'scale(1.65)' }
                  : undefined
              }
              className="w-full h-full object-cover transition-transform duration-200 ease-out"
            />
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setMobileZoomOpen(true);
              }}
              aria-label="Open full-screen image zoom"
              className="absolute bottom-4 right-4 p-2.5 bg-[#F8F6F2]/90 rounded-lg text-[#1E1E1C] shadow-sm lg:hidden cursor-pointer"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
          </div>

          {product.images.length > 1 && (
            <div className="flex gap-3 overflow-x-auto pb-1">
              {product.images.map((img, idx) => (
                <button
                  key={`${img}-${idx}`}
                  type="button"
                  onClick={() => setActiveImageIdx(idx)}
                  className={`w-24 h-18 rounded-lg overflow-hidden border-2 transition-all shrink-0 cursor-pointer ${
                    activeImageIdx === idx
                      ? 'border-[#6E7F29]'
                      : 'border-transparent opacity-70 hover:opacity-100'
                  }`}
                >
                  <img
                    src={img}
                    alt={`${product.name} thumbnail ${idx + 1}`}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}

          {/* Craftsmanship Narrative & Specifications */}
          <div className="pt-6 space-y-6">
            {product.craftsmanshipStory && (
              <div className="bg-[#EFECE6]/70 rounded-xl p-6 border border-[#1E1E1C]/8">
                <h2 className="font-serif text-xl font-medium mb-2">Material & Craftsmanship</h2>
                <p className="text-sm text-[#1E1E1C]/80 leading-relaxed">
                  {product.craftsmanshipStory}
                </p>
              </div>
            )}

            {product.specs && (() => {
              const sizeSpecificDims =
                activeSizeObj?.dimensions &&
                activeSizeObj.dimensions !== 'Standard Lokife Showroom Proportions'
                  ? activeSizeObj.dimensions
                  : '';
              const specRows = [
                {
                  label: 'Dimensions',
                  value: sizeSpecificDims || product.specs.dimensions || activeSizeObj?.dimensions || '',
                },
                { label: 'Materials', value: product.specs.materials },
                { label: 'Approx. Weight', value: product.specs.weight },
                { label: 'Warranty', value: product.specs.warranty },
                { label: 'Lead Time', value: product.specs.leadTime },
                ...(product.specs.customSpecs || []),
              ].filter((row) => row.label?.trim() && row.value?.trim());

              if (specRows.length === 0) return null;

              return (
                <div className="bg-white rounded-xl border border-[#1E1E1C]/10 overflow-hidden">
                  <div className="px-6 py-4 border-b border-[#1E1E1C]/8">
                    <h2 className="font-serif text-lg font-medium">Specifications</h2>
                  </div>
                  <dl className="divide-y divide-[#1E1E1C]/8 text-sm">
                    {specRows.map((row, idx) => (
                      <div key={`${row.label}-${idx}`} className="px-6 py-3 grid grid-cols-3 gap-4">
                        <dt className="text-[#1E1E1C]/60 font-medium">{row.label}</dt>
                        <dd className="col-span-2 text-[#1E1E1C]">{row.value}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              );
            })()}
          </div>
        </div>

        {/* Purchase Module Right */}
        <div className="lg:col-span-5 bg-white border border-[#1E1E1C]/10 rounded-2xl p-6 sm:p-8 space-y-6">
          <div>
            <div className="flex items-center gap-2 text-xs text-[#1E1E1C]/60 mb-2">
              <span className="uppercase tracking-wider">{product.category}</span>
              <span aria-hidden="true">·</span>
              <span className={!product.madeToOrder && product.stock <= 3 ? 'text-[#B84A14] font-medium' : ''}>
                {stockText}
              </span>
            </div>
            <h1 className="font-serif text-3xl sm:text-4xl font-medium text-[#1E1E1C] leading-tight mb-4">
              {product.name}
            </h1>

            <div className="flex flex-wrap items-baseline gap-3 tabular-nums">
              <span className="text-2xl sm:text-3xl font-semibold text-[#1E1E1C]">
                {formatZar(effectivePrice)}
              </span>
              {effectiveCompare && (
                <>
                  <span className="text-base text-[#1E1E1C]/45 line-through">
                    {formatZar(effectiveCompare)}
                  </span>
                  <span className="px-2 py-0.5 bg-[#B84A14]/12 text-[#B84A14] text-xs font-semibold rounded">
                    Save {savingsPct}%
                  </span>
                </>
              )}
            </div>
          </div>

          <p className="text-sm text-[#1E1E1C]/80 leading-relaxed">{product.description}</p>

          {/* Colour / Fabric Swatches */}
          <div>
            <div className="flex items-center justify-between text-xs mb-2.5">
              <span className="font-semibold uppercase tracking-wider text-[#1E1E1C]/75">
                1. Colour & Upholstery
              </span>
              <span className="text-[#1E1E1C]/65">
                {selectedColor || 'Required'}
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {product.colors.map((c) => {
                const active = selectedColor === c.name;
                return (
                  <button
                    key={c.name}
                    type="button"
                    onClick={() => {
                      setSelectedColor(c.name);
                      setValidationError('');
                    }}
                    className={`flex items-center gap-3 p-3 rounded-xl border text-left transition-all cursor-pointer ${
                      active
                        ? 'border-[#1E1E1C] bg-[#EFECE6]/70 ring-1 ring-[#1E1E1C]'
                        : 'border-[#1E1E1C]/15 hover:border-[#1E1E1C]/40'
                    }`}
                  >
                    <span
                      className="w-6 h-6 rounded-full border border-[#1E1E1C]/20 shrink-0"
                      style={{ backgroundColor: c.hex }}
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#1E1E1C] truncate">{c.name}</p>
                      <p className="text-[11px] text-[#1E1E1C]/60 truncate">{c.fabric}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Size Selector */}
          <div>
            <div className="flex items-center justify-between text-xs mb-2.5">
              <span className="font-semibold uppercase tracking-wider text-[#1E1E1C]/75">
                2. Select Size
              </span>
              <span className="text-[#1E1E1C]/65">{selectedSize || 'Required'}</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {product.sizes.map((s) => {
                const active = selectedSize === s.label;
                const optionPrice = product.price + (s.priceDelta || 0);
                return (
                  <button
                    key={s.label}
                    type="button"
                    onClick={() => {
                      setSelectedSize(s.label);
                      setValidationError('');
                    }}
                    className={`p-3 rounded-xl border text-center transition-all cursor-pointer ${
                      active
                        ? 'border-[#6E7F29] bg-[#6E7F29]/10 ring-1 ring-[#6E7F29]'
                        : 'border-[#1E1E1C]/15 hover:border-[#1E1E1C]/40'
                    }`}
                  >
                    <p className="text-xs font-semibold text-[#1E1E1C]">{s.label}</p>
                    <p className="text-[11px] text-[#1E1E1C]/65 font-mono tabular-nums mt-0.5">
                      {formatZar(optionPrice)}
                    </p>
                  </button>
                );
              })}
            </div>
            {activeSizeObj && (
              <p className="text-xs text-[#1E1E1C]/60 mt-2">{activeSizeObj.dimensions}</p>
            )}
          </div>

          {validationError && (
            <div
              role="alert"
              className="p-3 rounded-lg bg-[#B84A14]/10 border border-[#B84A14]/30 text-xs font-medium text-[#B84A14]"
            >
              {validationError}
            </div>
          )}

          {/* Quantity + Actions */}
          <div className="space-y-3 pt-2">
            <div className="flex items-center gap-3">
              <div className="inline-flex items-center border border-[#1E1E1C]/20 rounded-lg bg-[#F8F6F2]">
                <button
                  type="button"
                  aria-label="Decrease quantity"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  className="px-3.5 py-3 text-[#1E1E1C]/75 hover:text-[#1E1E1C] cursor-pointer"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="px-3.5 text-sm font-mono tabular-nums">{qty}</span>
                <button
                  type="button"
                  aria-label="Increase quantity"
                  onClick={() => setQty((q) => Math.min(10, q + 1))}
                  className="px-3.5 py-3 text-[#1E1E1C]/75 hover:text-[#1E1E1C] cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              <button
                type="button"
                disabled={!canPurchase}
                onClick={handleAddToCart}
                className="flex-1 py-3 px-6 bg-[#6E7F29] text-white text-sm font-medium rounded-lg hover:bg-[#5c6b21] disabled:opacity-45 transition-colors cursor-pointer"
              >
                {canPurchase ? 'Add to Cart' : 'Unavailable'}
              </button>
            </div>

            <button
              type="button"
              disabled={!canPurchase}
              onClick={handleBuyNow}
              className="w-full py-3 px-6 bg-[#1E1E1C] text-[#F8F6F2] text-sm font-medium rounded-lg hover:bg-black disabled:opacity-45 transition-colors cursor-pointer"
            >
              Buy Now
            </button>

            <a
              href={buildWhatsAppLink(storeSettings.whatsapp, whatsappMessage)}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() =>
                trackAnalyticsEvent('whatsapp_click', {
                  productId: product.id,
                  productName: product.name,
                })
              }
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 border border-[#1E1E1C]/20 rounded-lg text-sm font-medium text-[#1E1E1C] hover:bg-[#EFECE6] transition-colors"
            >
              <img
                src="/assets/aistudio/whatsappicon_013dd74f.png"
                alt="WhatsApp"
                className="w-4.5 h-4.5 object-contain shrink-0"
              />
              <span>Enquire About This Piece on WhatsApp</span>
            </a>
          </div>

          <div className="pt-4 border-t border-[#1E1E1C]/10 grid grid-cols-2 gap-3 text-xs text-[#1E1E1C]/70">
            <div className="flex items-center gap-2">
              <Truck className="w-4 h-4 text-[#6E7F29] shrink-0" />
              <span>SA Delivery & Free Collection</span>
            </div>
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#6E7F29] shrink-0" />
              <span>Manual EFT Transfer Protected</span>
            </div>
          </div>
        </div>
      </div>

      {/* Related Products */}
      <motion.section
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
        className="mt-20 pt-14 border-t border-[#1E1E1C]/10"
      >
        <h2 className="font-serif text-2xl sm:text-3xl font-medium mb-8">You May Also Like</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {related.map((item) => (
            <ProductCard key={item.id} product={item} />
          ))}
        </div>
      </motion.section>

      {/* Mobile / Fullscreen Zoom Modal */}
      {mobileZoomOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#1E1E1C]/92 flex items-center justify-center p-4"
          onClick={() => setMobileZoomOpen(false)}
        >
          <button
            type="button"
            onClick={() => setMobileZoomOpen(false)}
            aria-label="Close zoom view"
            className="absolute top-5 right-5 p-2.5 bg-white/10 text-white rounded-full hover:bg-white/20 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
          <img
            src={activeImgSrc}
            alt={product.name}
            referrerPolicy="no-referrer"
            className="max-w-full max-h-[85vh] object-contain rounded-lg"
          />
        </div>
      )}
    </div>
  );
};
