import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { ProductCard } from '../components/ProductCard';
import { QuickViewModal } from '../components/QuickViewModal';
import { useStore } from '../context/StoreContext';
import { formatZar } from '../lib/utils';
import type { Product, ProductCategory } from '../types';

const CATEGORIES: Array<ProductCategory | 'All'> = [
  'All',
  'Headboards',
  'Beds',
  'Lounge Furniture',
  'Dining Furniture',
  'Accessories',
];

type SortOption = 'popularity' | 'newest' | 'price_asc' | 'price_desc';

export const ShopPage: React.FC = () => {
  const { products, route, navigate } = useStore();

  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [category, setCategory] = useState<ProductCategory | 'All'>(route.category || 'All');
  const [selectedColor, setSelectedColor] = useState<string>('All');
  const [selectedSize, setSelectedSize] = useState<string>('All');
  const [sortBy, setSortBy] = useState<SortOption>('popularity');
  const [showFiltersMobile, setShowFiltersMobile] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);

  const maxCatalogPrice = useMemo(() => {
    const maxVal = products.reduce((m, p) => Math.max(m, p.price), 25000);
    return Math.ceil(maxVal / 1000) * 1000;
  }, [products]);

  const [minPrice, setMinPrice] = useState(0);
  const [maxPrice, setMaxPrice] = useState(30000);

  useEffect(() => {
    setMaxPrice(maxCatalogPrice);
  }, [maxCatalogPrice]);

  useEffect(() => {
    if (route.category) {
      setCategory(route.category);
    }
  }, [route.category]);

  useEffect(() => {
    const t = window.setTimeout(() => setDebouncedSearch(searchInput.trim().toLowerCase()), 220);
    return () => window.clearTimeout(t);
  }, [searchInput]);

  const allColors = useMemo(() => {
    const set = new Set<string>();
    products.forEach((p) => p.colors.forEach((c) => set.add(c.name)));
    return ['All', ...Array.from(set)];
  }, [products]);

  const allSizes = useMemo(() => {
    const set = new Set<string>();
    products.forEach((p) => p.sizes.forEach((s) => set.add(s.label)));
    return ['All', ...Array.from(set)];
  }, [products]);

  const filteredProducts = useMemo(() => {
    const list = products.filter((p) => {
      if (!p.available) return false;
      if (category !== 'All' && p.category !== category) return false;
      if (selectedColor !== 'All' && !p.colors.some((c) => c.name === selectedColor)) return false;
      if (selectedSize !== 'All' && !p.sizes.some((s) => s.label === selectedSize)) return false;
      if (p.price < minPrice || p.price > maxPrice) return false;
      if (debouncedSearch) {
        const hay = `${p.name} ${p.category} ${p.description}`.toLowerCase();
        if (!hay.includes(debouncedSearch)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'price_asc') return a.price - b.price;
      if (sortBy === 'price_desc') return b.price - a.price;
      if (sortBy === 'newest') {
        return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
      }
      return (b.popularity || 0) - (a.popularity || 0);
    });
  }, [products, category, selectedColor, selectedSize, minPrice, maxPrice, debouncedSearch, sortBy]);

  const resetFilters = () => {
    setSearchInput('');
    setDebouncedSearch('');
    setCategory('All');
    setSelectedColor('All');
    setSelectedSize('All');
    setMinPrice(0);
    setMaxPrice(maxCatalogPrice);
    navigate({ page: 'shop', category: 'All' });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
        className="pb-8 border-b border-[#1E1E1C]/10 mb-8 flex flex-col md:flex-row md:items-end justify-between gap-6"
      >
        <div>
          <p className="text-xs tracking-[0.18em] uppercase text-[#6E7F29] font-semibold mb-2">
            Digital Furniture Showroom
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-medium text-[#1E1E1C]">
            {category === 'All' ? 'The Complete Collection' : category}
          </h1>
          <p className="text-sm text-[#1E1E1C]/65 mt-2 tabular-nums">
            Showing {filteredProducts.length} {filteredProducts.length === 1 ? 'piece' : 'pieces'}
          </p>
        </div>

        {/* Search + Sort Bar */}
        <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto">
          <div className="relative flex-1 sm:w-68">
            <Search className="w-4 h-4 text-[#1E1E1C]/45 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search headboards, beds, sofas..."
              className="w-full pl-10 pr-4 py-2.5 bg-white border border-[#1E1E1C]/15 rounded-lg text-sm focus:outline-none focus:border-[#6E7F29]"
            />
          </div>

          <select
            aria-label="Sort furniture"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
            className="px-3.5 py-2.5 bg-white border border-[#1E1E1C]/15 rounded-lg text-sm text-[#1E1E1C] focus:outline-none focus:border-[#6E7F29]"
          >
            <option value="popularity">Sort: Most Popular</option>
            <option value="newest">Sort: Newest Arrivals</option>
            <option value="price_asc">Sort: Lowest Price</option>
            <option value="price_desc">Sort: Highest Price</option>
          </select>

          <button
            type="button"
            onClick={() => setShowFiltersMobile((v) => !v)}
            className="lg:hidden inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#EFECE6] rounded-lg text-sm font-medium cursor-pointer"
          >
            <SlidersHorizontal className="w-4 h-4" />
            <span>Filters</span>
          </button>
        </div>
      </motion.div>

      {/* Category Quick Tabs */}
      <div className="flex flex-wrap items-center gap-2 mb-8">
        {CATEGORIES.map((cat) => {
          const active = category === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => {
                setCategory(cat);
                navigate({ page: 'shop', category: cat });
              }}
              className={`px-4 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                active
                  ? 'bg-[#1E1E1C] text-[#F8F6F2]'
                  : 'bg-[#EFECE6] text-[#1E1E1C]/80 hover:bg-[#1E1E1C]/10'
              }`}
            >
              {cat}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Filter Sidebar */}
        <aside
          className={`lg:col-span-3 space-y-6 ${
            showFiltersMobile ? 'block' : 'hidden lg:block'
          }`}
        >
          <div className="bg-[#EFECE6]/70 border border-[#1E1E1C]/10 rounded-xl p-5 space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-lg font-medium">Refine Selection</h2>
              <button
                type="button"
                onClick={resetFilters}
                className="text-xs text-[#6E7F29] hover:underline font-medium cursor-pointer"
              >
                Reset
              </button>
            </div>

            {/* Dual Price Range Slider */}
            <div>
              <div className="flex items-center justify-between text-xs font-medium mb-2">
                <span>Price Range (ZAR)</span>
                <span className="font-mono tabular-nums text-[#1E1E1C]/75">
                  {formatZar(minPrice)} – {formatZar(maxPrice)}
                </span>
              </div>
              <div className="space-y-2">
                <input
                  type="range"
                  min={0}
                  max={maxCatalogPrice}
                  step={500}
                  value={minPrice}
                  aria-label="Minimum price"
                  onChange={(e) => setMinPrice(Math.min(Number(e.target.value), maxPrice - 500))}
                  className="w-full accent-[#6E7F29] cursor-pointer"
                />
                <input
                  type="range"
                  min={500}
                  max={maxCatalogPrice}
                  step={500}
                  value={maxPrice}
                  aria-label="Maximum price"
                  onChange={(e) => setMaxPrice(Math.max(Number(e.target.value), minPrice + 500))}
                  className="w-full accent-[#6E7F29] cursor-pointer"
                />
              </div>
            </div>

            {/* Size Filter */}
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-[#1E1E1C]/70 mb-2.5">
                Size
              </p>
              <div className="flex flex-wrap gap-1.5">
                {allSizes.map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => setSelectedSize(sz)}
                    className={`px-2.5 py-1.5 rounded-md text-xs border transition-colors cursor-pointer ${
                      selectedSize === sz
                        ? 'bg-[#6E7F29] text-white border-[#6E7F29]'
                        : 'bg-white border-[#1E1E1C]/15 text-[#1E1E1C]/80 hover:border-[#1E1E1C]/35'
                    }`}
                  >
                    {sz}
                  </button>
                ))}
              </div>
            </div>

            {/* Colour / Fabric Filter */}
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-[#1E1E1C]/70 mb-2.5">
                Colour & Fabric
              </p>
              <select
                value={selectedColor}
                aria-label="Filter by colour"
                onChange={(e) => setSelectedColor(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-[#1E1E1C]/15 rounded-lg text-xs"
              >
                {allColors.map((c) => (
                  <option key={c} value={c}>
                    {c === 'All' ? 'All Upholstery Shades' : c}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </aside>

        {/* Product Grid */}
        <div className="lg:col-span-9">
          {filteredProducts.length === 0 ? (
            <div className="bg-[#EFECE6]/60 border border-[#1E1E1C]/10 rounded-2xl p-12 text-center">
              <svg
                viewBox="0 0 80 56"
                className="w-16 h-12 mx-auto text-[#1E1E1C]/30 mb-4"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                aria-hidden="true"
              >
                <rect x="10" y="14" width="60" height="24" rx="4" />
                <path d="M10 30h60M20 14v16M30 14v16M40 14v16M50 14v16M60 14v16" />
                <path d="M18 38v8M62 38v8" />
              </svg>
              <h2 className="font-serif text-2xl font-medium mb-2">
                No pieces match your current filters
              </h2>
              <p className="text-sm text-[#1E1E1C]/70 max-w-md mx-auto mb-6">
                Try widening your price range or clearing your selected size and fabric filters to
                explore our full showroom collection.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#6E7F29] text-white text-sm font-medium rounded-lg hover:bg-[#5c6b21] cursor-pointer"
              >
                <X className="w-4 h-4" />
                <span>Clear All Filters</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
              {filteredProducts.map((product, idx) => (
                <motion.div
                  key={product.id}
                  initial={{ opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.1 }}
                  transition={{ duration: 0.38, delay: Math.min(idx * 0.05, 0.25), ease: [0.16, 1, 0.3, 1] }}
                >
                  <ProductCard
                    product={product}
                    onQuickView={setQuickViewProduct}
                  />
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </div>

      <QuickViewModal product={quickViewProduct} onClose={() => setQuickViewProduct(null)} />
    </div>
  );
};
