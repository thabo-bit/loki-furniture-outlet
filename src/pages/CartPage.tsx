import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, Minus, Plus, ShoppingBag, Tag, Trash2, X } from 'lucide-react';
import { MediaImage } from '../components/MediaImage';
import { useStore } from '../context/StoreContext';
import { formatZar } from '../lib/utils';

export const CartPage: React.FC = () => {
  const {
    cart,
    cartCount,
    cartSubtotal,
    appliedPromo,
    promoDiscount,
    storeSettings,
    updateCartQty,
    removeFromCart,
    applyPromoCode,
    removePromoCode,
    navigate,
  } = useStore();

  const [promoInput, setPromoInput] = useState('');
  const [promoFeedback, setPromoFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [deliveryPreview, setDeliveryPreview] = useState<'delivery' | 'collection'>('delivery');

  const estimatedDeliveryFee =
    deliveryPreview === 'collection'
      ? 0
      : cartSubtotal >= storeSettings.freeDeliveryThreshold
        ? 0
        : storeSettings.localDeliveryFee;

  const finalTotal = Math.max(0, cartSubtotal - promoDiscount + estimatedDeliveryFee);

  const handleApplyPromo = (e: React.FormEvent) => {
    e.preventDefault();
    const res = applyPromoCode(promoInput);
    setPromoFeedback({ ok: res.ok, text: res.message });
    if (res.ok) setPromoInput('');
  };

  if (cart.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-20 text-center">
        <div className="bg-[#EFECE6]/70 border border-[#1E1E1C]/10 rounded-2xl p-12">
          <ShoppingBag className="w-12 h-12 mx-auto text-[#1E1E1C]/30 mb-4" />
          <h1 className="font-serif text-3xl font-medium mb-3">Your Shopping Bag is Empty</h1>
          <p className="text-sm text-[#1E1E1C]/70 max-w-md mx-auto mb-7">
            Discover handcrafted upholstered headboards, solid timber beds, and lounge pieces curated
            for your home.
          </p>
          <button
            type="button"
            onClick={() => navigate({ page: 'shop', category: 'All' })}
            className="px-6 py-3 bg-[#6E7F29] text-white text-sm font-medium rounded-lg hover:bg-[#5c6b21] transition-colors cursor-pointer"
          >
            Continue Shopping
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
      <div className="mb-8 pb-6 border-b border-[#1E1E1C]/10 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs tracking-[0.18em] uppercase text-[#6E7F29] font-semibold mb-2">
            Order Review
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-medium">Shopping Cart</h1>
        </div>
        <p className="text-sm text-[#1E1E1C]/65 tabular-nums">
          {cartCount} {cartCount === 1 ? 'item' : 'items'} in your bag
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Line Items */}
        <div className="lg:col-span-8 space-y-4">
          <AnimatePresence initial={false}>
            {cart.map((item) => (
              <motion.div
                key={item.key}
                layout
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.2 }}
                className="bg-white border border-[#1E1E1C]/10 rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row gap-5 items-start sm:items-center"
              >
                <button
                  type="button"
                  onClick={() => navigate({ page: 'product', slug: item.slug })}
                  className="w-full sm:w-28 h-24 rounded-lg overflow-hidden shrink-0 cursor-pointer"
                >
                  <MediaImage src={item.image} alt={item.name} aspectClass="w-full h-full" />
                </button>

                <div className="flex-1 min-w-0">
                  <p className="text-[11px] uppercase tracking-wider text-[#1E1E1C]/55 mb-1">
                    {item.category}
                  </p>
                  <button
                    type="button"
                    onClick={() => navigate({ page: 'product', slug: item.slug })}
                    className="font-serif text-lg font-medium text-[#1E1E1C] hover:text-[#6E7F29] text-left cursor-pointer"
                  >
                    {item.name}
                  </button>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#1E1E1C]/70 mt-1.5">
                    <span>Size: {item.sizeLabel}</span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1.5">
                      <span
                        className="w-2.5 h-2.5 rounded-full border border-[#1E1E1C]/20"
                        style={{ backgroundColor: item.colorHex }}
                      />
                      {item.colorName}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{formatZar(item.unitPrice)} each</span>
                  </div>
                </div>

                <div className="flex items-center justify-between w-full sm:w-auto gap-5 pt-3 sm:pt-0 border-t sm:border-t-0 border-[#1E1E1C]/8">
                  <div className="inline-flex items-center border border-[#1E1E1C]/20 rounded-lg bg-[#F8F6F2]">
                    <button
                      type="button"
                      aria-label="Decrease quantity"
                      onClick={() => updateCartQty(item.key, item.quantity - 1)}
                      className="px-2.5 py-2 text-[#1E1E1C]/75 hover:text-[#1E1E1C] cursor-pointer"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="px-3 text-sm font-mono tabular-nums">{item.quantity}</span>
                    <button
                      type="button"
                      aria-label="Increase quantity"
                      onClick={() => updateCartQty(item.key, item.quantity + 1)}
                      className="px-2.5 py-2 text-[#1E1E1C]/75 hover:text-[#1E1E1C] cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="text-right">
                    <p className="text-base font-semibold tabular-nums">
                      {formatZar(item.unitPrice * item.quantity)}
                    </p>
                  </div>

                  <button
                    type="button"
                    aria-label={`Remove ${item.name}`}
                    onClick={() => removeFromCart(item.key)}
                    className="p-2 text-[#1E1E1C]/45 hover:text-[#B84A14] transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>

          <button
            type="button"
            onClick={() => navigate({ page: 'shop', category: 'All' })}
            className="inline-flex items-center gap-2 px-5 py-2.5 border border-[#1E1E1C]/25 text-sm font-medium rounded-lg hover:bg-[#EFECE6] transition-colors cursor-pointer"
          >
            Continue Shopping
          </button>
        </div>

        {/* Summary Card */}
        <aside className="lg:col-span-4 bg-[#EFECE6] border border-[#1E1E1C]/10 rounded-2xl p-6 space-y-6 lg:sticky lg:top-24">
          <h2 className="font-serif text-2xl font-medium">Order Summary</h2>

          {/* Promo Code */}
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-[#1E1E1C]/70 mb-2">
              Promo Code
            </p>
            {appliedPromo ? (
              <div className="flex items-center justify-between px-3.5 py-2.5 bg-white border border-[#6E7F29]/40 rounded-lg text-xs">
                <span className="inline-flex items-center gap-2 font-medium text-[#6E7F29]">
                  <Tag className="w-3.5 h-3.5" />
                  <span>{appliedPromo.code} applied</span>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    removePromoCode();
                    setPromoFeedback(null);
                  }}
                  aria-label="Remove promo code"
                  className="text-[#1E1E1C]/50 hover:text-[#B84A14] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <form onSubmit={handleApplyPromo} className="flex gap-2">
                <input
                  type="text"
                  value={promoInput}
                  onChange={(e) => setPromoInput(e.target.value)}
                  placeholder="Try LOKIFE10"
                  className="flex-1 px-3 py-2 bg-white border border-[#1E1E1C]/15 rounded-lg text-xs uppercase font-mono focus:outline-none focus:border-[#6E7F29]"
                />
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#1E1E1C] text-white text-xs font-medium rounded-lg hover:bg-black cursor-pointer"
                >
                  Apply
                </button>
              </form>
            )}
            {promoFeedback && (
              <p
                className={`text-xs mt-1.5 ${
                  promoFeedback.ok ? 'text-[#6E7F29]' : 'text-[#B84A14]'
                }`}
              >
                {promoFeedback.text}
              </p>
            )}
          </div>

          {/* Delivery Preview Toggle */}
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-[#1E1E1C]/70 mb-2">
              Fulfilment Estimate
            </p>
            <div className="grid grid-cols-2 gap-2 p-1 bg-white/70 rounded-lg border border-[#1E1E1C]/10">
              <button
                type="button"
                onClick={() => setDeliveryPreview('delivery')}
                className={`py-2 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  deliveryPreview === 'delivery'
                    ? 'bg-[#1E1E1C] text-white'
                    : 'text-[#1E1E1C]/75 hover:text-[#1E1E1C]'
                }`}
              >
                Local Delivery
              </button>
              <button
                type="button"
                onClick={() => setDeliveryPreview('collection')}
                className={`py-2 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  deliveryPreview === 'collection'
                    ? 'bg-[#1E1E1C] text-white'
                    : 'text-[#1E1E1C]/75 hover:text-[#1E1E1C]'
                }`}
              >
                Store Collection
              </button>
            </div>
          </div>

          <div className="space-y-3 text-sm pt-2 border-t border-[#1E1E1C]/10">
            <div className="flex justify-between">
              <span className="text-[#1E1E1C]/75">Subtotal</span>
              <span className="font-medium tabular-nums">{formatZar(cartSubtotal)}</span>
            </div>
            {promoDiscount > 0 && (
              <div className="flex justify-between text-[#6E7F29]">
                <span>Promo Discount ({appliedPromo?.code})</span>
                <span className="font-medium tabular-nums">−{formatZar(promoDiscount)}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-[#1E1E1C]/75">
                {deliveryPreview === 'collection'
                  ? 'Showroom Collection (143 Transvaal Rd)'
                  : 'Local Delivery'}
              </span>
              <span className="font-medium tabular-nums">
                {estimatedDeliveryFee === 0 ? 'Free' : formatZar(estimatedDeliveryFee)}
              </span>
            </div>
            {deliveryPreview === 'delivery' && estimatedDeliveryFee > 0 && (
              <p className="text-[11px] text-[#1E1E1C]/60">
                Free delivery on orders over {formatZar(storeSettings.freeDeliveryThreshold)}.
              </p>
            )}
          </div>

          <div className="pt-4 border-t border-[#1E1E1C]/15 flex items-baseline justify-between">
            <span className="font-medium text-base">Total (ZAR)</span>
            <span className="text-2xl font-bold tabular-nums">{formatZar(finalTotal)}</span>
          </div>

          <button
            type="button"
            onClick={() => navigate({ page: 'checkout' })}
            className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-6 bg-[#6E7F29] text-white text-sm font-medium rounded-lg hover:bg-[#5c6b21] transition-colors cursor-pointer"
          >
            <span>Proceed to Checkout</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </aside>
      </div>
    </div>
  );
};
