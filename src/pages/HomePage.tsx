import React, { useEffect, useRef, useState } from 'react';
import {
  AnimatePresence,
  motion,
  useMotionValueEvent,
  useScroll,
  useTransform,
} from 'motion/react';
import { doc, setDoc } from 'firebase/firestore';
import {
  ArrowRight,
  Award,
  ChevronLeft,
  ChevronRight,
  Clock,
  HeartHandshake,
  MapPin,
  Palette,
  Phone,
  Ruler,
  Sparkles,
  Star,
  Truck,
} from 'lucide-react';
import { ProductCard } from '../components/ProductCard';
import { QuickViewModal } from '../components/QuickViewModal';
import {
  HERO_IMAGE,
  IMG_BOUCLE_SOFA,
  IMG_LEATHER_CHAIR,
  IMG_LINEN_BED,
  IMG_OLIVE_HEADBOARD,
  SHOWROOM_IMAGE,
} from '../data/seedCatalog';
import { useStore } from '../context/StoreContext';
import { db } from '../lib/firebase';
import { buildWhatsAppLink, generateSafeId } from '../lib/utils';
import type { Product } from '../types';

const CUSTOM_HIGHLIGHTS = [
  {
    title: 'Vertical-Channel Headboards',
    detail: 'Custom height & plush velvet upholstery',
    image: IMG_OLIVE_HEADBOARD,
  },
  {
    title: 'Upholstered Sanctuary Beds',
    detail: 'Reinforced solid timber frames in Double to Extra-Length King',
    image: IMG_LINEN_BED,
  },
  {
    title: 'Curved Bouclé Lounge Seating',
    detail: 'Tailored lengths & soft organic silhouettes',
    image: IMG_BOUCLE_SOFA,
  },
  {
    title: 'Full-Grain Leather Accents',
    detail: 'Kiln-dried oak arms & hand-rubbed hides',
    image: IMG_LEATHER_CHAIR,
  },
];

const EASE_LUXURY = [0.16, 1, 0.3, 1] as const;

export const HomePage: React.FC = () => {
  const { products, reviews, storeSettings, navigate, trackAnalyticsEvent, pushToast } = useStore();
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);
  const [reviewIdx, setReviewIdx] = useState(0);
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterStatus, setNewsletterStatus] = useState<'idle' | 'saving' | 'done'>('idle');
  const [hasScrolledHero, setHasScrolledHero] = useState(false);
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(max-width: 767px)').matches : false
  );

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)');
    const onChange = (e: MediaQueryListEvent) => setIsMobile(e.matches);
    setIsMobile(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const heroRef = useRef<HTMLElement | null>(null);
  const { scrollY } = useScroll();

  useMotionValueEvent(scrollY, 'change', (latest) => {
    const scrolled = latest > 22;
    if (scrolled !== hasScrolledHero) {
      setHasScrolledHero(scrolled);
    }
  });

  // Stage 1 text disappears immediately as scrolling starts (0px -> 22px)
  const initialCopyOpacity = useTransform(scrollY, [0, 22], [1, 0]);
  const initialCopyY = useTransform(scrollY, [0, 22], [0, -20]);

  // Center hero image zooms smoothly out after initial text fades (20px -> 440px)
  const centerFrameScale = useTransform(scrollY, [0, 20, 440], [1, 1, 0.42]);
  const centerFrameY = useTransform(scrollY, [0, 20, 440], [0, 0, 64]);
  const centerImgScale = useTransform(scrollY, [0, 440], [1.12, 1]);
  const centerBorderOpacity = useTransform(scrollY, [40, 260], [0, 1]);

  // Mobile-specific top-fitted bounds so hero image sits cleanly at top above the 4 thumbnails
  const mobileTop = useTransform(scrollY, [0, 20, 440], [0, 0, 12]);
  const mobileSide = useTransform(scrollY, [0, 20, 440], [0, 0, 12]);
  const mobileBottom = useTransform(scrollY, [0, 20, 440], [0, 0, 124]);
  const mobileRadius = useTransform(scrollY, [0, 20, 220], [0, 0, 16]);

  // Flanking showroom images enter cleanly around the zoomed-out center image
  const galleryOpacity = useTransform(scrollY, [90, 340], [0, 1]);
  const leftColX = useTransform(scrollY, [90, 420], [-48, 0]);
  const rightColX = useTransform(scrollY, [90, 420], [48, 0]);
  const mobileStripY = useTransform(scrollY, [90, 420], [32, 0]);

  // Stage 2 editorial title sits cleanly above the gallery without covering any images (desktop)
  const revealTitleOpacity = useTransform(scrollY, [110, 320], [0, 1]);
  const revealTitleY = useTransform(scrollY, [110, 340], [18, 0]);
  const revealTitleScale = useTransform(scrollY, [110, 340], [0.97, 1]);

  const availableProducts = products.filter((p) => p.available);
  const featuredProducts = availableProducts.filter((p) => p.featured).slice(0, 4);
  const saleProducts = availableProducts
    .filter((p) => p.compareAtPrice && p.compareAtPrice > p.price)
    .slice(0, 4);

  const activeReview = reviews[reviewIdx % Math.max(1, reviews.length)];

  const handleNewsletterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newsletterEmail.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleaned)) {
      pushToast('Please enter a valid email address.', 'error');
      return;
    }
    setNewsletterStatus('saving');
    try {
      const id = generateSafeId('sub');
      await setDoc(doc(db, 'newsletterSubscribers', id), {
        id,
        email: cleaned,
        createdAt: new Date().toISOString(),
      });
      setNewsletterStatus('done');
      setNewsletterEmail('');
      pushToast('Welcome to the Lokife Showroom Journal.', 'success');
    } catch {
      setNewsletterStatus('idle');
      pushToast('Unable to subscribe right now. Please try again.', 'error');
    }
  };

  const whatsappHero = buildWhatsAppLink(
    storeSettings.whatsapp,
    'Hello Lokife Furniture Outlets, I would like to enquire about your showroom collection or a custom order.'
  );

  return (
    <div>
      {/* 1. Scroll-Driven Zoom-Out & Multi-Image Reveal Hero */}
      <section ref={heroRef} className="relative h-[180vh] bg-[#1E1E1C]">
        <div className="sticky top-14 sm:top-16 h-[calc(100dvh-3.5rem)] sm:h-[calc(100dvh-4rem)] overflow-hidden bg-[#1E1E1C]">
          {/* Stage 2 Editorial Header Strip (Desktop only — hidden on mobile view) */}
          <motion.div
            style={{
              opacity: revealTitleOpacity,
              y: revealTitleY,
              scale: revealTitleScale,
            }}
            className={`hidden md:block relative z-30 pt-5 sm:pt-7 px-4 sm:px-8 max-w-4xl mx-auto text-center ${
              hasScrolledHero ? 'pointer-events-auto' : 'pointer-events-none'
            }`}
          >
            <p className="text-[11px] tracking-[0.22em] uppercase text-[#D4A359] font-semibold mb-1.5">
              Style • Comfort • Quality for Your Home
            </p>
            <h2 className="font-serif text-2xl sm:text-4xl lg:text-[2.5rem] font-medium text-[#F8F6F2] leading-[1.14] mb-2 [text-wrap:balance]">
              Tailored Silhouettes Crafted to Your Measure
            </h2>
            <p className="text-xs sm:text-sm text-[#F8F6F2]/75 mb-4">
              143 Transvaal Road, South Africa · Nationwide SA delivery
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => navigate({ page: 'custom-order' })}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#6E7F29] text-white text-xs sm:text-sm font-medium rounded-lg hover:bg-[#5c6b21] transition-colors cursor-pointer whitespace-nowrap"
              >
                <span>Design Custom Order</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <a
                href={whatsappHero}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() =>
                  trackAnalyticsEvent('whatsapp_click', { productName: 'Hero Zoom Gallery' })
                }
                className="inline-flex items-center gap-2 px-4 py-2.5 border border-[#F8F6F2]/30 text-[#F8F6F2] text-xs sm:text-sm font-medium rounded-lg hover:bg-white/10 transition-colors whitespace-nowrap"
              >
                <img
                  src="/assets/aistudio/whatsappicon_013dd74f.png"
                  alt="WhatsApp"
                  className="w-4.5 h-4.5 object-contain shrink-0"
                />
                <span>WhatsApp</span>
              </a>
            </div>
          </motion.div>

          {/* Desktop Flanking Showroom Images (Left & Right columns, completely unobstructed) */}
          <motion.div
            style={{ opacity: galleryOpacity }}
            className="hidden md:flex absolute inset-x-0 bottom-5 top-[185px] z-10 pointer-events-none px-6 lg:px-10 max-w-7xl mx-auto items-center justify-between"
          >
            <motion.div style={{ x: leftColX }} className="w-[22%] h-full flex flex-col justify-center gap-4">
              <div className="relative aspect-[4/3] rounded-2xl overflow-hidden border border-white/15 shadow-2xl">
                <img
                  src={IMG_OLIVE_HEADBOARD}
                  alt="Olive Vertical-Channel Headboard"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-x-0 bottom-0 p-3 bg-gradient-to-t from-black/75 to-transparent">
                  <p className="text-[11px] font-medium text-[#F8F6F2]">Fluted Velvet Headboards</p>
                </div>
              </div>
              <div className="relative aspect-[4/3] rounded-2xl overflow-hidden border border-white/15 shadow-2xl">
                <img
                  src={IMG_BOUCLE_SOFA}
                  alt="Curved Ivory Bouclé Sofa"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-x-0 bottom-0 p-3 bg-gradient-to-t from-black/75 to-transparent">
                  <p className="text-[11px] font-medium text-[#F8F6F2]">Curved Bouclé Seating</p>
                </div>
              </div>
            </motion.div>

            <motion.div style={{ x: rightColX }} className="w-[22%] h-full flex flex-col justify-center gap-4">
              <div className="relative aspect-[4/3] rounded-2xl overflow-hidden border border-white/15 shadow-2xl">
                <img
                  src={IMG_LINEN_BED}
                  alt="Upholstered Sand Linen Bed Frame"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-x-0 bottom-0 p-3 bg-gradient-to-t from-black/75 to-transparent">
                  <p className="text-[11px] font-medium text-[#F8F6F2]">Sanctuary Bed Frames</p>
                </div>
              </div>
              <div className="relative aspect-[4/3] rounded-2xl overflow-hidden border border-white/15 shadow-2xl">
                <img
                  src={IMG_LEATHER_CHAIR}
                  alt="Cognac Leather Accent Chair"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-x-0 bottom-0 p-3 bg-gradient-to-t from-black/75 to-transparent">
                  <p className="text-[11px] font-medium text-[#F8F6F2]">Solid Timber & Leather</p>
                </div>
              </div>
            </motion.div>
          </motion.div>

          {/* Mobile 4-Image Showcase Strip below Center Image */}
          <motion.div
            style={{ opacity: galleryOpacity, y: mobileStripY }}
            className="md:hidden absolute inset-x-3 bottom-4 z-10 pointer-events-none grid grid-cols-4 gap-2"
          >
            {[
              { src: IMG_OLIVE_HEADBOARD, alt: 'Olive Headboard' },
              { src: IMG_LINEN_BED, alt: 'Linen Bed' },
              { src: IMG_BOUCLE_SOFA, alt: 'Bouclé Sofa' },
              { src: IMG_LEATHER_CHAIR, alt: 'Leather Chair' },
            ].map((img) => (
              <div key={img.alt} className="aspect-square rounded-xl overflow-hidden border border-white/15 shadow-lg">
                <img src={img.src} alt={img.alt} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
              </div>
            ))}
          </motion.div>

          {/* Center Hero Image Frame (Fits top cleanly on mobile, zooms to center focal point on desktop) */}
          <motion.div
            style={
              isMobile
                ? {
                    top: mobileTop,
                    left: mobileSide,
                    right: mobileSide,
                    bottom: mobileBottom,
                    borderRadius: mobileRadius,
                  }
                : {
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    scale: centerFrameScale,
                    y: centerFrameY,
                  }
            }
            className={`absolute z-10 overflow-hidden shadow-2xl pointer-events-none ${
              isMobile ? '' : 'rounded-2xl'
            }`}
          >
            <motion.img
              style={{ scale: centerImgScale }}
              src={HERO_IMAGE}
              alt="Lokife Furniture Outlets sunlit showroom bedroom featuring Olive Vertical-Channel Headboard"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover object-center"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#1E1E1C]/82 via-[#1E1E1C]/20 to-transparent" />
            <motion.div
              style={{ opacity: centerBorderOpacity }}
              className="absolute inset-0 rounded-2xl ring-2 ring-white/20 pointer-events-none"
            />
          </motion.div>

          {/* Stage 1 Copy: Immediate on landing, disappears as soon as user starts scrolling */}
          <motion.div
            style={{ opacity: initialCopyOpacity, y: initialCopyY }}
            className={`absolute inset-x-0 bottom-0 z-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-10 sm:pb-14 pt-20 ${
              hasScrolledHero ? 'pointer-events-none' : 'pointer-events-auto'
            }`}
          >
            <div className="max-w-2xl">
              <p className="text-xs tracking-[0.2em] uppercase text-[#D4A359] font-medium mb-3">
                143 Transvaal Road, South Africa
              </p>
              <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl font-medium text-[#F8F6F2] leading-[1.08] tracking-tight mb-4 [text-wrap:balance]">
                Quietly Luxurious Furniture Crafted for Warm Living
              </h1>
              <p className="text-sm sm:text-base text-[#F8F6F2]/85 leading-relaxed mb-7 max-w-xl">
                Visit our showroom at 143 Transvaal Road · Nationwide SA delivery
              </p>
              <div className="flex flex-wrap items-center gap-3.5">
                <button
                  type="button"
                  onClick={() => navigate({ page: 'shop', category: 'All' })}
                  className="inline-flex items-center gap-2.5 px-6 py-3.5 bg-[#6E7F29] text-white text-sm font-medium rounded-lg hover:bg-[#5c6b21] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <span>Shop the Collection</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => navigate({ page: 'custom-order' })}
                  className="inline-flex items-center gap-2 px-6 py-3.5 bg-[#F8F6F2] text-[#1E1E1C] text-sm font-medium rounded-lg hover:bg-[#EFECE6] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <span>Custom Order</span>
                </button>
                <a
                  href={whatsappHero}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => trackAnalyticsEvent('whatsapp_click', { productName: 'Hero CTA' })}
                  className="inline-flex items-center gap-2 px-5 py-3.5 border border-[#F8F6F2]/40 bg-[#1E1E1C]/50 backdrop-blur-xs text-[#F8F6F2] text-sm font-medium rounded-lg hover:bg-[#1E1E1C]/80 transition-colors whitespace-nowrap"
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
          </motion.div>
        </div>
      </section>

      {/* 2. Featured Products & Best Sellers */}
      <motion.section
        initial={{ opacity: 0, y: 28 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.12 }}
        transition={{ duration: 0.55, ease: EASE_LUXURY }}
        className="py-16 sm:py-22 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8"
      >
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-xs tracking-[0.18em] uppercase text-[#6E7F29] font-semibold mb-2">
              Curated Showroom Pieces
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-medium text-[#1E1E1C]">
              Featured & Best Sellers
            </h2>
          </div>
          <button
            type="button"
            onClick={() => navigate({ page: 'shop', category: 'All' })}
            className="inline-flex items-center gap-2 text-sm font-medium text-[#1E1E1C] hover:text-[#6E7F29] transition-colors self-start sm:self-auto cursor-pointer"
          >
            <span>Explore Full Catalogue</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {/* Horizontal snap strip on mobile, balanced grid on desktop */}
        <div className="flex md:grid md:grid-cols-2 lg:grid-cols-4 gap-5 overflow-x-auto pb-4 md:pb-0 snap-x snap-mandatory -mx-4 px-4 md:mx-0 md:px-0">
          {featuredProducts.map((product, idx) => (
            <motion.div
              key={product.id}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.12 }}
              transition={{ duration: 0.45, delay: idx * 0.08, ease: EASE_LUXURY }}
              className="min-w-[78%] sm:min-w-[46%] md:min-w-0 snap-start"
            >
              <ProductCard product={product} onQuickView={setQuickViewProduct} />
            </motion.div>
          ))}
        </div>
      </motion.section>

      {/* 3. Bespoke Custom Order Atelier Band */}
      <motion.section
        initial={{ opacity: 0, y: 28 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.12 }}
        transition={{ duration: 0.55, ease: EASE_LUXURY }}
        className="py-16 sm:py-20 bg-[#EFECE6]"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
            <div className="max-w-2xl">
              <p className="text-xs tracking-[0.18em] uppercase text-[#6E7F29] font-semibold mb-2">
                Made Specifically for Your Home
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl font-medium text-[#1E1E1C] mb-3">
                Bespoke Custom Furniture Studio
              </h2>
              <p className="text-sm sm:text-base text-[#1E1E1C]/75 leading-relaxed">
                Choose your furniture piece, specify exact centimetre dimensions, pair Belgian velvet
                or bouclé upholstery with solid South African timber, and submit directly to our
                workshop.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate({ page: 'custom-order' })}
              className="inline-flex items-center gap-2.5 px-6 py-3.5 bg-[#6E7F29] text-white text-sm font-medium rounded-lg hover:bg-[#5c6b21] transition-colors self-start lg:self-auto cursor-pointer whitespace-nowrap"
            >
              <Ruler className="w-4 h-4" />
              <span>Start Your Custom Order</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {CUSTOM_HIGHLIGHTS.map((item, idx) => (
              <motion.button
                key={item.title}
                type="button"
                initial={{ opacity: 0, y: 22 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.12 }}
                transition={{ duration: 0.45, delay: idx * 0.08, ease: EASE_LUXURY }}
                whileHover={{ y: -4 }}
                onClick={() => navigate({ page: 'custom-order' })}
                className="group relative aspect-[4/5] rounded-2xl overflow-hidden text-left cursor-pointer"
              >
                <img
                  src={item.image}
                  alt={item.title}
                  referrerPolicy="no-referrer"
                  className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#1E1E1C]/86 via-[#1E1E1C]/28 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-6">
                  <p className="text-[11px] tracking-[0.14em] uppercase text-[#D4A359] mb-1.5 flex items-center gap-1.5">
                    <Palette className="w-3.5 h-3.5" />
                    <span>Customise Dimensions & Fabric</span>
                  </p>
                  <h3 className="font-serif text-xl font-medium text-white mb-1">{item.title}</h3>
                  <p className="text-xs text-white/75">{item.detail}</p>
                </div>
              </motion.button>
            ))}
          </div>
        </div>
      </motion.section>

      {/* 4. Special Offers */}
      {saleProducts.length > 0 && (
        <motion.section
          initial={{ opacity: 0, y: 28 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.12 }}
          transition={{ duration: 0.55, ease: EASE_LUXURY }}
          className="py-16 sm:py-22 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8"
        >
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-xs tracking-[0.18em] uppercase text-[#B84A14] font-semibold mb-2">
                Seasonal Showroom Savings
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl font-medium text-[#1E1E1C]">
                Special Offers
              </h2>
            </div>
            <p className="text-sm text-[#1E1E1C]/70 max-w-md">
              Limited showroom pieces available at reduced pricing. Use code{' '}
              <span className="font-mono font-medium text-[#1E1E1C]">LOKIFE10</span> at checkout
              for additional seasonal savings.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {saleProducts.map((product, idx) => (
              <motion.div
                key={product.id}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.12 }}
                transition={{ duration: 0.45, delay: idx * 0.08, ease: EASE_LUXURY }}
              >
                <ProductCard product={product} onQuickView={setQuickViewProduct} />
              </motion.div>
            ))}
          </div>
        </motion.section>
      )}

      {/* 5. Why Choose Lokife — Soft Linen Band */}
      <motion.section
        initial={{ opacity: 0, y: 28 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.12 }}
        transition={{ duration: 0.55, ease: EASE_LUXURY }}
        className="py-16 sm:py-20 bg-[#EFECE6] border-y border-[#1E1E1C]/8"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <p className="text-xs tracking-[0.18em] uppercase text-[#6E7F29] font-semibold mb-2">
              The Lokife Standard
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-medium text-[#1E1E1C]">
              Crafted for Everyday Sanctuary
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {[
              {
                icon: Award,
                title: 'Quality Craftsmanship',
                desc: 'Kiln-dried solid timber framing and precision joinery built to endure years of daily home life.',
              },
              {
                icon: Sparkles,
                title: 'Premium Upholstery',
                desc: 'Hand-selected Belgian velvets, breathable European flax linens, and tactile loop bouclé fabrics.',
              },
              {
                icon: Truck,
                title: 'Local Delivery',
                desc: 'Careful wrapped delivery across South Africa, or complimentary collection from 143 Transvaal Road.',
              },
              {
                icon: HeartHandshake,
                title: 'Personal Service',
                desc: 'Direct guidance from our showroom specialists via WhatsApp for fabric swatches, sizing, and orders.',
              },
            ].map((pillar, idx) => {
              const Icon = pillar.icon;
              return (
                <motion.div
                  key={pillar.title}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.15 }}
                  transition={{ duration: 0.45, delay: idx * 0.08, ease: EASE_LUXURY }}
                  className="text-center sm:text-left"
                >
                  <div className="w-11 h-11 rounded-xl bg-[#F8F6F2] border border-[#1E1E1C]/10 flex items-center justify-center text-[#6E7F29] mb-4 mx-auto sm:mx-0">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="font-serif text-xl font-medium text-[#1E1E1C] mb-2">
                    {pillar.title}
                  </h3>
                  <p className="text-sm text-[#1E1E1C]/75 leading-relaxed">{pillar.desc}</p>
                </motion.div>
              );
            })}
          </div>
        </div>
      </motion.section>

      {/* 6. Customer Reviews & Testimonials Carousel */}
      {activeReview && (
        <motion.section
          initial={{ opacity: 0, y: 28 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ duration: 0.55, ease: EASE_LUXURY }}
          className="py-16 sm:py-20 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8"
        >
          <div className="bg-white border border-[#1E1E1C]/10 rounded-2xl p-8 sm:p-12 text-center">
            <p className="text-xs tracking-[0.18em] uppercase text-[#6E7F29] font-semibold mb-4">
              Client Stories
            </p>
            <AnimatePresence mode="wait">
              <motion.div
                key={activeReview.id || reviewIdx}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.25 }}
              >
                <div className="flex items-center justify-center gap-1 mb-5">
                  {Array.from({ length: activeReview.rating }).map((_, idx) => (
                    <Star key={idx} className="w-4.5 h-4.5 fill-[#D4A359] text-[#D4A359]" />
                  ))}
                </div>
                <blockquote className="font-serif text-xl sm:text-2xl text-[#1E1E1C] leading-relaxed max-w-3xl mx-auto mb-6">
                  “{activeReview.quote}”
                </blockquote>
                <p className="text-sm font-semibold text-[#1E1E1C]">{activeReview.customerName}</p>
                <p className="text-xs text-[#1E1E1C]/60 mt-1">
                  {activeReview.location || 'South Africa'}
                  {activeReview.productName ? ` · ${activeReview.productName}` : ''}
                </p>
              </motion.div>
            </AnimatePresence>

            {reviews.length > 1 && (
              <div className="flex items-center justify-center gap-3 mt-7">
                <button
                  type="button"
                  aria-label="Previous testimonial"
                  onClick={() =>
                    setReviewIdx((i) => (i - 1 + reviews.length) % reviews.length)
                  }
                  className="p-2 rounded-lg border border-[#1E1E1C]/15 hover:bg-[#EFECE6] cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="text-xs font-mono text-[#1E1E1C]/60 tabular-nums">
                  {(reviewIdx % reviews.length) + 1} / {reviews.length}
                </span>
                <button
                  type="button"
                  aria-label="Next testimonial"
                  onClick={() => setReviewIdx((i) => (i + 1) % reviews.length)}
                  className="p-2 rounded-lg border border-[#1E1E1C]/15 hover:bg-[#EFECE6] cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </motion.section>
      )}

      {/* 7. Showroom Location & Contact Split */}
      <motion.section
        initial={{ opacity: 0, y: 28 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: 0.55, ease: EASE_LUXURY }}
        className="py-14 sm:py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch bg-[#EFECE6] rounded-2xl overflow-hidden border border-[#1E1E1C]/10">
          <div className="lg:col-span-7 min-h-[300px] overflow-hidden">
            <motion.img
              whileHover={{ scale: 1.03 }}
              transition={{ duration: 0.6, ease: EASE_LUXURY }}
              src={SHOWROOM_IMAGE}
              alt="Lokife Furniture Outlets showroom at 143 Transvaal Road"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="lg:col-span-5 p-8 sm:p-10 flex flex-col justify-center">
            <p className="text-xs tracking-[0.18em] uppercase text-[#6E7F29] font-semibold mb-2">
              Visit Our Showroom
            </p>
            <h2 className="font-serif text-3xl font-medium text-[#1E1E1C] mb-4">
              143 Transvaal Road, South Africa
            </h2>
            <p className="text-sm text-[#1E1E1C]/75 leading-relaxed mb-6">
              Visit our showroom at 143 Transvaal Road · Nationwide SA delivery. Explore upholstery
              swatches, test cushion comfort, and place bespoke orders directly with our specialists.
            </p>

            <div className="space-y-3 text-sm text-[#1E1E1C] mb-7">
              <div className="flex items-start gap-3">
                <MapPin className="w-4.5 h-4.5 text-[#6E7F29] shrink-0 mt-0.5" />
                <span>143 Transvaal Road, South Africa</span>
              </div>
              <div className="flex items-start gap-3">
                <Clock className="w-4.5 h-4.5 text-[#6E7F29] shrink-0 mt-0.5" />
                <span className="text-[#1E1E1C]/80">{storeSettings.operatingHours}</span>
              </div>
              <div className="flex items-center gap-3">
                <Phone className="w-4.5 h-4.5 text-[#6E7F29] shrink-0" />
                <a
                  href={`tel:${storeSettings.phone.replace(/\s+/g, '')}`}
                  className="font-mono font-medium hover:text-[#6E7F29] transition-colors"
                >
                  {storeSettings.phone}
                </a>
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              <a
                href={whatsappHero}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => trackAnalyticsEvent('whatsapp_click', { productName: 'Showroom Split' })}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#6E7F29] text-white text-sm font-medium rounded-lg hover:bg-[#5c6b21] transition-colors"
              >
                <img
                  src="/assets/aistudio/whatsappicon_013dd74f.png"
                  alt="WhatsApp"
                  className="w-4.5 h-4.5 object-contain shrink-0"
                />
                <span>WhatsApp</span>
              </a>
              <button
                type="button"
                onClick={() => navigate({ page: 'contact' })}
                className="px-5 py-2.5 border border-[#1E1E1C]/25 text-sm font-medium rounded-lg hover:bg-white transition-colors cursor-pointer"
              >
                Book a Visit
              </button>
            </div>
          </div>
        </div>
      </motion.section>

      {/* 8. Newsletter Subscription */}
      <motion.section
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.5, ease: EASE_LUXURY }}
        className="py-14 sm:py-16 max-w-3xl mx-auto px-4 sm:px-6 text-center"
      >
        <p className="text-xs tracking-[0.18em] uppercase text-[#6E7F29] font-semibold mb-2">
          The Showroom Journal
        </p>
        <h2 className="font-serif text-2xl sm:text-3xl font-medium text-[#1E1E1C] mb-3">
          Receive New Arrivals & Seasonal Showroom Offers
        </h2>
        <p className="text-sm text-[#1E1E1C]/70 mb-6">
          Visit our showroom at 143 Transvaal Road · Nationwide SA delivery
        </p>
        {newsletterStatus === 'done' ? (
          <p className="text-sm font-medium text-[#6E7F29] py-3">
            Thank you for subscribing. Watch your inbox for our next showroom edit.
          </p>
        ) : (
          <form
            onSubmit={handleNewsletterSubmit}
            className="flex flex-col sm:flex-row gap-3 max-w-md mx-auto"
          >
            <input
              type="email"
              required
              value={newsletterEmail}
              onChange={(e) => setNewsletterEmail(e.target.value)}
              placeholder="Enter your email address"
              className="flex-1 px-4 py-3 bg-white border border-[#1E1E1C]/18 rounded-lg text-sm focus:outline-none focus:border-[#6E7F29]"
            />
            <button
              type="submit"
              disabled={newsletterStatus === 'saving'}
              className="px-6 py-3 bg-[#6E7F29] text-white text-sm font-medium rounded-lg hover:bg-[#5c6b21] disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap"
            >
              {newsletterStatus === 'saving' ? 'Joining...' : 'Subscribe'}
            </button>
          </form>
        )}
      </motion.section>

      <QuickViewModal product={quickViewProduct} onClose={() => setQuickViewProduct(null)} />
    </div>
  );
};
