import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion, useScroll, useTransform } from 'motion/react';
import {
  Lock,
  Menu,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { buildWhatsAppLink, formatZar } from '../lib/utils';
import type { ProductCategory } from '../types';
import { BrandLogo } from './BrandLogo';
import { MediaImage } from './MediaImage';

const CATEGORIES: ProductCategory[] = [
  'Headboards',
  'Beds',
  'Lounge Furniture',
  'Dining Furniture',
  'Accessories',
];

export const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    route,
    navigate,
    cart,
    cartCount,
    cartSubtotal,
    isCartDrawerOpen,
    setCartDrawerOpen,
    updateCartQty,
    removeFromCart,
    storeSettings,
    trackAnalyticsEvent,
    toasts,
    dismissToast,
  } = useStore();

  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const { scrollY } = useScroll();
  const headerBackdropOpacity = useTransform(scrollY, [0, 80], [0.84, 0.98]);
  const logoScale = useTransform(scrollY, [0, 80], [1, 0.92]);
  const navTranslateY = useTransform(scrollY, [0, 80], [0, -1]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const isAdminRoute = route.page === 'admin';
  if (isAdminRoute) {
    return (
      <div className="min-h-screen bg-[#F8F6F2] text-[#1E1E1C]">
        {children}
        <ToastStack toasts={toasts} dismissToast={dismissToast} />
      </div>
    );
  }

  const whatsappGeneral = buildWhatsAppLink(
    storeSettings.whatsapp,
    'Hello Lokife Furniture Outlets, I would like assistance with your furniture collection.'
  );

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F6F2] text-[#1E1E1C]">
      {/* Animated Sticky Navigation (Strict 3-Zone Top Bar Contract, no special bar above nav) */}
      <motion.header
        initial={{ y: -24, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
        className={`no-print sticky top-0 z-30 border-b transition-shadow duration-300 ${
          scrolled
            ? 'border-[#1E1E1C]/12 shadow-sm'
            : 'border-[#1E1E1C]/6'
        }`}
      >
        {/* Smooth scroll-reactive frosted backdrop */}
        <motion.div
          aria-hidden="true"
          style={{ opacity: headerBackdropOpacity }}
          className="absolute inset-0 bg-[#F8F6F2] backdrop-blur-md pointer-events-none"
        />

        <motion.div
          style={{ y: navTranslateY }}
          className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-8"
        >
          {/* Zone 1: Brand Logo */}
          <motion.button
            type="button"
            style={{ scale: logoScale }}
            onClick={() => {
              setMobileMenuOpen(false);
              navigate({ page: 'home' });
            }}
            aria-label="Lokife Furniture Outlets Home"
            className="inline-flex items-center whitespace-nowrap shrink-0 cursor-pointer origin-left"
          >
            <BrandLogo className="w-[76px] sm:w-[88px]" />
          </motion.button>

          {/* Zone 2: 5 Concise Single-Line Nav Links (Categories removed, Custom Order added) */}
          <nav
            aria-label="Primary Navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-[#1E1E1C]/80"
          >
            <button
              type="button"
              onClick={() => navigate({ page: 'home' })}
              className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
                route.page === 'home'
                  ? 'border-[#6E7F29] text-[#1E1E1C]'
                  : 'border-transparent hover:text-[#1E1E1C]'
              }`}
            >
              Home
            </button>

            <button
              type="button"
              onClick={() => navigate({ page: 'shop', category: 'All' })}
              className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
                route.page === 'shop'
                  ? 'border-[#6E7F29] text-[#1E1E1C]'
                  : 'border-transparent hover:text-[#1E1E1C]'
              }`}
            >
              Shop
            </button>

            <button
              type="button"
              onClick={() => navigate({ page: 'custom-order' })}
              className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
                route.page === 'custom-order'
                  ? 'border-[#6E7F29] text-[#1E1E1C]'
                  : 'border-transparent hover:text-[#1E1E1C]'
              }`}
            >
              Custom Order
            </button>

            <button
              type="button"
              onClick={() => navigate({ page: 'track-order' })}
              className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
                route.page === 'track-order'
                  ? 'border-[#6E7F29] text-[#1E1E1C]'
                  : 'border-transparent hover:text-[#1E1E1C]'
              }`}
            >
              Track Order
            </button>

            <button
              type="button"
              onClick={() => navigate({ page: 'contact' })}
              className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
                route.page === 'contact'
                  ? 'border-[#6E7F29] text-[#1E1E1C]'
                  : 'border-transparent hover:text-[#1E1E1C]'
              }`}
            >
              Contact
            </button>
          </nav>

          {/* Zone 3: Cart Action + Mobile Menu */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setCartDrawerOpen(true)}
              aria-label="Open shopping bag"
              className="relative inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium text-[#1E1E1C] hover:bg-[#EFECE6] transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]"
            >
              <ShoppingBag className="w-4.5 h-4.5" />
              <span className="hidden sm:inline">Bag</span>
              <motion.span
                key={cartCount}
                initial={{ scale: 0.75 }}
                animate={{ scale: 1 }}
                transition={{ duration: 0.18 }}
                className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full bg-[#6E7F29] text-white text-[11px] font-mono tabular-nums"
              >
                {cartCount}
              </motion.span>
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle navigation menu"
              className="md:hidden p-2 rounded-lg text-[#1E1E1C] hover:bg-[#EFECE6] min-w-[44px] min-h-[44px] flex items-center justify-center cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </motion.div>

        {/* Mobile Menu */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.16 }}
              className="relative md:hidden border-t border-[#1E1E1C]/10 bg-[#F8F6F2] px-4 py-4 space-y-1"
            >
              {[
                { label: 'Home', action: () => navigate({ page: 'home' }) },
                { label: 'Shop Collection', action: () => navigate({ page: 'shop', category: 'All' }) },
                { label: 'Custom Order', action: () => navigate({ page: 'custom-order' }) },
                { label: 'Track My Order', action: () => navigate({ page: 'track-order' }) },
                { label: 'About Lokife', action: () => navigate({ page: 'about' }) },
                { label: 'Showroom & Contact', action: () => navigate({ page: 'contact' }) },
              ].map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    item.action();
                  }}
                  className="w-full text-left px-3 py-2.5 text-sm font-medium text-[#1E1E1C] hover:bg-[#EFECE6] rounded-lg cursor-pointer"
                >
                  {item.label}
                </button>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </motion.header>

      {/* Main Content */}
      <main className="flex-1">{children}</main>

      {/* Editorial Footer */}
      <motion.footer
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.1 }}
        transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
        className="no-print bg-[#1E1E1C] text-[#F8F6F2] pt-16 pb-10 border-t border-[#1E1E1C]"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10 pb-12 border-b border-white/10">
            <div>
              <div className="inline-flex items-center rounded-xl bg-[#F8F6F2] px-3 py-2 mb-4">
                <BrandLogo className="w-[138px]" />
              </div>
              <p className="text-sm text-[#D4A359] mb-3">{storeSettings.slogan}</p>
              <p className="text-sm text-white/70 leading-relaxed max-w-xs">
                Visit our showroom at 143 Transvaal Road · Nationwide SA delivery
              </p>
            </div>

            <div>
              <h3 className="text-xs tracking-[0.18em] uppercase text-[#D4A359] font-semibold mb-4">
                Showroom & Bespoke
              </h3>
              <ul className="space-y-2.5 text-sm text-white/75">
                <li>
                  <button
                    type="button"
                    onClick={() => navigate({ page: 'shop', category: 'All' })}
                    className="hover:text-white transition-colors cursor-pointer"
                  >
                    Shop All Furniture
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => navigate({ page: 'custom-order' })}
                    className="hover:text-white transition-colors text-[#D4A359] cursor-pointer"
                  >
                    Create Custom Order
                  </button>
                </li>
                {CATEGORIES.map((cat) => (
                  <li key={cat}>
                    <button
                      type="button"
                      onClick={() => navigate({ page: 'shop', category: cat })}
                      className="hover:text-white transition-colors cursor-pointer"
                    >
                      {cat}
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="text-xs tracking-[0.18em] uppercase text-[#D4A359] font-semibold mb-4">
                Client Care
              </h3>
              <ul className="space-y-2.5 text-sm text-white/75">
                <li>
                  <button
                    type="button"
                    onClick={() => navigate({ page: 'track-order' })}
                    className="hover:text-white transition-colors cursor-pointer"
                  >
                    Track My Order
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => navigate({ page: 'cart' })}
                    className="hover:text-white transition-colors cursor-pointer"
                  >
                    Shopping Bag
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => navigate({ page: 'about' })}
                    className="hover:text-white transition-colors cursor-pointer"
                  >
                    About Lokife
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => navigate({ page: 'contact' })}
                    className="hover:text-white transition-colors cursor-pointer"
                  >
                    Showroom & Contact
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => navigate({ page: 'admin' })}
                    className="inline-flex items-center gap-1.5 text-white/60 hover:text-[#D4A359] transition-colors cursor-pointer"
                  >
                    <Lock className="w-3.5 h-3.5" />
                    <span>Owner Dashboard</span>
                  </button>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-xs tracking-[0.18em] uppercase text-[#D4A359] font-semibold mb-4">
                Showroom
              </h3>
              <p className="text-sm text-white/85 mb-2">143 Transvaal Road, South Africa</p>
              <p className="text-xs text-white/60 leading-relaxed mb-4">
                {storeSettings.operatingHours}
              </p>
              <div className="space-y-2.5 text-sm">
                <a
                  href={`tel:${storeSettings.phone.replace(/\s+/g, '')}`}
                  className="block text-white hover:text-[#D4A359] transition-colors font-mono tabular-nums"
                >
                  Tel: {storeSettings.phone}
                </a>
                <a
                  href={whatsappGeneral}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => trackAnalyticsEvent('whatsapp_click', { productName: 'Footer WhatsApp' })}
                  className="inline-flex items-center gap-2 text-[#D4A359] hover:text-white transition-colors"
                >
                  <img
                    src="/assets/aistudio/whatsappicon_013dd74f.png"
                    alt="WhatsApp"
                    className="w-5 h-5 object-contain shrink-0"
                  />
                  <span>WhatsApp</span>
                </a>
              </div>
            </div>
          </div>

          <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-white/55">
            <p>© {new Date().getFullYear()} {storeSettings.businessName}. All rights reserved.</p>
            <div className="flex flex-wrap items-center gap-3 text-[11px] tracking-wider uppercase text-white/70">
              <span>Manual Bank Transfer</span>
              <span aria-hidden="true">·</span>
              <span>EFT Proof Verified</span>
              <span aria-hidden="true">·</span>
              <span>Nationwide SA Delivery</span>
            </div>
          </div>
        </div>
      </motion.footer>

      {/* Floating WhatsApp Quick-Chat Button */}
      <motion.a
        href={whatsappGeneral}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat on WhatsApp"
        onClick={() => trackAnalyticsEvent('whatsapp_click', { productName: 'Floating WhatsApp' })}
        initial={{ opacity: 0, scale: 0.85 }}
        animate={{ opacity: 1, scale: 1 }}
        whileHover={{ scale: 1.06 }}
        whileTap={{ scale: 0.96 }}
        transition={{ duration: 0.25 }}
        className="no-print fixed bottom-5 right-5 z-30 inline-flex items-center gap-2 px-3 py-2.5 rounded-full bg-white/95 backdrop-blur-sm border border-[#1E1E1C]/12 shadow-lg hover:shadow-xl transition-shadow"
      >
        <img
          src="/assets/aistudio/whatsappicon_013dd74f.png"
          alt="WhatsApp"
          className="w-6 h-6 object-contain shrink-0"
        />
        <span className="hidden sm:inline text-xs font-semibold text-[#1E1E1C] pr-1 whitespace-nowrap">
          WhatsApp
        </span>
      </motion.a>


      {/* Slide-Over Cart Drawer */}
      <AnimatePresence>
        {isCartDrawerOpen && (
          <div className="no-print fixed inset-0 z-50 flex justify-end">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setCartDrawerOpen(false)}
              className="fixed inset-0 bg-[#1E1E1C]/45 backdrop-blur-[2px]"
            />
            <motion.aside
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 300 }}
              className="relative w-full max-w-md bg-[#F8F6F2] h-full shadow-2xl flex flex-col z-10 border-l border-[#1E1E1C]/10"
              aria-label="Shopping Bag Drawer"
            >
              <div className="px-6 py-5 border-b border-[#1E1E1C]/10 flex items-center justify-between">
                <div>
                  <h2 className="font-serif text-xl font-semibold">Your Shopping Bag</h2>
                  <p className="text-xs text-[#1E1E1C]/60 tabular-nums">
                    {cartCount} {cartCount === 1 ? 'piece' : 'pieces'} selected
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setCartDrawerOpen(false)}
                  aria-label="Close shopping bag"
                  className="p-2 rounded-lg hover:bg-[#EFECE6] cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
                {cart.length === 0 ? (
                  <div className="text-center py-16">
                    <ShoppingBag className="w-10 h-10 mx-auto text-[#1E1E1C]/25 mb-4" />
                    <p className="font-serif text-lg mb-2">Your bag is currently empty</p>
                    <p className="text-sm text-[#1E1E1C]/65 mb-6">
                      Explore bespoke headboards, beds, and lounge pieces crafted for your home.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setCartDrawerOpen(false);
                        navigate({ page: 'shop', category: 'All' });
                      }}
                      className="px-5 py-2.5 bg-[#6E7F29] text-white text-sm font-medium rounded-lg hover:bg-[#5c6b21] transition-colors cursor-pointer"
                    >
                      Explore the Collection
                    </button>
                  </div>
                ) : (
                  cart.map((item) => (
                    <div
                      key={item.key}
                      className="flex gap-4 pb-5 border-b border-[#1E1E1C]/10 last:border-b-0"
                    >
                      <div className="w-22 h-20 rounded-lg overflow-hidden shrink-0">
                        <MediaImage src={item.image} alt={item.name} aspectClass="w-full h-full" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="font-medium text-sm text-[#1E1E1C] leading-snug truncate">
                            {item.name}
                          </h3>
                          <button
                            type="button"
                            aria-label={`Remove ${item.name}`}
                            onClick={() => removeFromCart(item.key)}
                            className="text-[#1E1E1C]/45 hover:text-[#B84A14] p-1 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                        <p className="text-xs text-[#1E1E1C]/60 mt-1">
                          {item.sizeLabel} · {item.colorName}
                        </p>
                        <div className="flex items-center justify-between mt-3">
                          <div className="inline-flex items-center border border-[#1E1E1C]/15 rounded-md bg-white">
                            <button
                              type="button"
                              aria-label="Decrease quantity"
                              onClick={() => updateCartQty(item.key, item.quantity - 1)}
                              className="px-2 py-1 text-[#1E1E1C]/75 hover:text-[#1E1E1C] cursor-pointer"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="px-2.5 text-xs font-mono tabular-nums">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              aria-label="Increase quantity"
                              onClick={() => updateCartQty(item.key, item.quantity + 1)}
                              className="px-2 py-1 text-[#1E1E1C]/75 hover:text-[#1E1E1C] cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <span className="text-sm font-semibold tabular-nums">
                            {formatZar(item.unitPrice * item.quantity)}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {cart.length > 0 && (
                <div className="p-6 bg-[#EFECE6] border-t border-[#1E1E1C]/10 space-y-4">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-[#1E1E1C]/75">Subtotal</span>
                    <span className="font-semibold text-base tabular-nums">
                      {formatZar(cartSubtotal)}
                    </span>
                  </div>
                  <p className="text-xs text-[#1E1E1C]/60">
                    Delivery or free showroom collection at 143 Transvaal Road selected at checkout.
                  </p>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setCartDrawerOpen(false);
                        navigate({ page: 'cart' });
                      }}
                      className="px-4 py-2.5 border border-[#1E1E1C]/25 bg-transparent text-[#1E1E1C] text-sm font-medium rounded-lg hover:bg-white transition-colors cursor-pointer"
                    >
                      View Cart
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setCartDrawerOpen(false);
                        navigate({ page: 'checkout' });
                      }}
                      className="px-4 py-2.5 bg-[#6E7F29] text-white text-sm font-medium rounded-lg hover:bg-[#5c6b21] transition-colors cursor-pointer"
                    >
                      Checkout
                    </button>
                  </div>
                </div>
              )}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      <ToastStack toasts={toasts} dismissToast={dismissToast} />
    </div>
  );
};

const ToastStack: React.FC<{
  toasts: Array<{ id: string; text: string; tone: 'success' | 'error' | 'info' }>;
  dismissToast: (id: string) => void;
}> = ({ toasts, dismissToast }) => (
  <div className="no-print fixed bottom-20 right-5 z-50 flex flex-col gap-2 max-w-sm">
    <AnimatePresence>
      {toasts.map((toast) => (
        <motion.div
          key={toast.id}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 8 }}
          className={`px-4 py-3 rounded-lg shadow-lg border text-sm flex items-center justify-between gap-3 ${
            toast.tone === 'error'
              ? 'bg-[#B84A14] text-white border-[#B84A14]'
              : toast.tone === 'success'
                ? 'bg-[#1E1E1C] text-[#F8F6F2] border-[#6E7F29]'
                : 'bg-[#1E1E1C] text-[#F8F6F2] border-white/15'
          }`}
        >
          <span>{toast.text}</span>
          <button
            type="button"
            onClick={() => dismissToast(toast.id)}
            aria-label="Dismiss notification"
            className="opacity-75 hover:opacity-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </motion.div>
      ))}
    </AnimatePresence>
  </div>
);
