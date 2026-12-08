import type { Order, Product, Promotion, Review, StoreSettings } from '../types';

export const HERO_IMAGE = '/src/assets/images/hero_luxury_bedroom_1796184805526.jpg';
export const SHOWROOM_IMAGE = '/src/assets/images/showroom_lokife_interior_1796184808244.jpg';

export const IMG_OLIVE_HEADBOARD = '/src/assets/images/product_olive_headboard_1796184806392.jpg';
export const IMG_LINEN_BED = '/src/assets/images/product_linen_bed_frame_1796184806666.jpg';
export const IMG_BOUCLE_SOFA = '/src/assets/images/product_boucle_sofa_1796184807041.jpg';
export const IMG_LEATHER_CHAIR = '/src/assets/images/product_leather_accent_chair_1796184807521.jpg';

// Legacy placeholder product IDs removed from storefront & Firestore
export const REMOVED_LEGACY_PRODUCT_IDS = [
  'prod_olive_channel_hb',
  'prod_sand_wingback_bed',
  'prod_cognac_leather_chair',
  'prod_olive_complete_bed',
  'prod_linen_pillowback_hb',
  'prod_travertine_side_table',
  'prod_linen_throw_trio',
];

export const CATALOG_SYNC_CUTOFF = '2026-12-08T13:00:00.000Z';
const CATALOG_UPDATED_AT = '2026-12-08T13:30:00.000Z';

// Showroom WhatsApp Photo Assets (/public/assets/aistudio/)
const WA_CREAM_WINGED_HB = '/assets/aistudio/WhatsApp_Image_2026-12-08_at_14.29.16_6ff969f2.jpeg';
const WA_TAUPE_CHANNEL_HB = '/assets/aistudio/WhatsApp_Image_2026-12-08_at_14.29.24__1__2bc12ff7.jpeg';
const WA_CHARCOAL_BLOCK_WALL_HB = '/assets/aistudio/WhatsApp_Image_2026-12-08_at_14.29.24_569e4bd0.jpeg';
const WA_CHARCOAL_PANEL_HB = '/assets/aistudio/WhatsApp_Image_2026-12-08_at_14.29.22__2__aad6aeab.jpeg';
const WA_SLATE_GRID_HB = '/assets/aistudio/WhatsApp_Image_2026-12-08_at_14.29.23_bede48a7.jpeg';
const WA_CHARCOAL_DIAMOND_HB = '/assets/aistudio/WhatsApp_Image_2026-12-01_at_14.15.15_d03de090.jpeg';

const WA_IVORY_BUBBLE_BED = '/assets/aistudio/WhatsApp_Image_2026-12-08_at_14.29.25__1__70373e2b.jpeg';
const WA_CREAM_CLOUD_BED = '/assets/aistudio/WhatsApp_Image_2026-12-08_at_14.29.23__1__e6f0bc8f.jpeg';
const WA_GREY_BLOCK_BED = '/assets/aistudio/WhatsApp_Image_2026-12-08_at_14.29.20__1__c750f2bd.jpeg';
const WA_MOCHA_BUBBLE_BED = '/assets/aistudio/WhatsApp_Image_2026-12-08_at_14.29.22__1__a768fcc2.jpeg';

const WA_CURVED_BOUCLE_SOFA = '/assets/aistudio/WhatsApp_Image_2026-12-08_at_14.29.26_a8bd95d7.jpeg';
const WA_EMERALD_CHANNEL_SOFA = '/assets/aistudio/WhatsApp_Image_2026-12-08_at_14.29.25_e0bbe3e7.jpeg';
const WA_OATMEAL_CORNER_COUCH = '/assets/aistudio/WhatsApp_Image_2026-12-08_at_14.29.21_0a4d586d.jpeg';
const WA_CHARCOAL_CHESTERFIELD_L = '/assets/aistudio/WhatsApp_Image_2026-12-08_at_14.29.24__2__8eaa446b.jpeg';
const WA_ROYAL_CHESTERFIELD_L = '/assets/aistudio/WhatsApp_Image_2026-12-01_at_14.15.23_cd67b71b.jpeg';
const WA_CHARCOAL_USHAPE_SHOWROOM = '/assets/aistudio/WhatsApp_Image_2026-12-01_at_14.15.19_0c7f6564.jpeg';
const WA_ONYX_USHAPE_LIVING = '/assets/aistudio/WhatsApp_Image_2026-12-01_at_14.15.19__1__f7ec70e7.jpeg';
const WA_TERRACOTTA_WOVEN_CHAIR = '/assets/aistudio/WhatsApp_Image_2026-12-01_at_14.15.21_a49cda77.jpeg';
const WA_INDIGO_TUFTED_CHAIR = '/assets/aistudio/WhatsApp_Image_2026-12-01_at_14.15.24__3__e9ae6950.jpeg';
const WA_MARBLE_FLUTED_COFFEE_TABLE = '/assets/aistudio/WhatsApp_Image_2026-12-01_at_14.15.21__2__e4852819.jpeg';

const WA_WALNUT_ROUND_DINING = '/assets/aistudio/WhatsApp_Image_2026-12-01_at_14.15.20__1__1096c5ab.jpeg';
const WA_WALNUT_TWOTONE_DINING = '/assets/aistudio/WhatsApp_Image_2026-12-08_at_14.29.22_f967fc6c.jpeg';
const WA_MARBLE_GOLD_DINING = '/assets/aistudio/WhatsApp_Image_2026-12-08_at_14.29.21__1__62d90401.jpeg';
const WA_ESPRESSO_CERAMIC_DINING = '/assets/aistudio/WhatsApp_Image_2026-12-01_at_14.15.21__1__1e0c829d.jpeg';
const WA_WHITE_GLOSS_DINING = '/assets/aistudio/WhatsApp_Image_2026-12-08_at_14.29.20_2f74b471.jpeg';
const WA_BLACK_PEBBLE_DINING = '/assets/aistudio/WhatsApp_Image_2026-12-08_at_14.29.19__1__129e79e4.jpeg';
const WA_BLACK_SOLID_DINING = '/assets/aistudio/WhatsApp_Image_2026-12-01_at_14.15.11_3bccf8e1.jpeg';
const WA_VALENCIA_CHAMPAGNE_DINING = '/assets/aistudio/WhatsApp_Image_2026-12-08_at_14.29.19_7ed71307.jpeg';
const WA_EMERALD_SQUARE_DINING = '/assets/aistudio/WhatsApp_Image_2026-12-08_at_14.29.18_2de2f742.jpeg';
const WA_CURVED_DINING_CHAIRS = '/assets/aistudio/WhatsApp_Image_2026-12-01_at_14.15.20_77ae3d37.jpeg';

const STANDARD_HEADBOARD_SIZES = [
  { label: 'Single', dimensions: '91cm W × 145cm H × 12cm D', priceDelta: 0 },
  { label: '¾', dimensions: '107cm W × 145cm H × 12cm D', priceDelta: 125 },
  { label: 'Double', dimensions: '137cm W × 145cm H × 12cm D', priceDelta: 1425 },
  { label: 'Queen', dimensions: '152cm W × 145cm H × 12cm D', priceDelta: 1575 },
  { label: 'King', dimensions: '183cm W × 145cm H × 12cm D', priceDelta: 2275 },
];

const STANDARD_DINING_SET_SIZES = [
  { label: '6 Dining Chairs', dimensions: '6-Seater Dining Table & 6 Chairs', priceDelta: 0 },
  { label: '8 Dining Chairs', dimensions: '8-Seater Dining Table & 8 Chairs', priceDelta: 3900 },
];

export const DEFAULT_STORE_SETTINGS: StoreSettings = {
  businessName: 'Lokife Furniture Outlets',
  slogan: 'Style • Comfort • Quality for Your Home',
  address: '143 Transvaal Road, South Africa',
  phone: '063 572 5936',
  whatsapp: '063 572 5936',
  email: 'showroom@lokifefurniture.co.za',
  localDeliveryFee: 650,
  freeDeliveryThreshold: 15000,
  bankName: 'FNB (Islamic Cheque Account)',
  accountHolder: 'Lokife furniture outlets pvt Ltd',
  accountNumber: '63131350447',
  branchCode: '250655',
  operatingHours: 'Mon – Fri: 08:30 – 17:30 · Sat: 09:00 – 15:00 · Sun: By Appointment',
  instagramUrl: 'https://instagram.com',
  facebookUrl: 'https://facebook.com',
  updatedAt: CATALOG_UPDATED_AT,
};

export const SEED_PRODUCTS: Product[] = [
  // --- HEADBOARDS (Single R1 125 | ¾ R1 250 | Double R2 550 | Queen R2 700 | King R3 400) ---
  {
    id: 'prod_cream_winged_channel_hb',
    slug: 'winged-cream-vertical-channel-headboard',
    name: 'Winged Cream Vertical-Channel Headboard',
    category: 'Headboards',
    description:
      'Tailored vertical fluting framed by subtle architectural side wings in soft cream suede-velvet. Brings bespoke hotel elegance to Single, ¾, Double, Queen, and King bedrooms.',
    craftsmanshipStory:
      'Precision-mitred wing return panels keep pillows neatly tucked while framing crisp vertical upholstery flutes.',
    price: 1125,
    compareAtPrice: null,
    stock: 4,
    madeToOrder: false,
    available: true,
    featured: true,
    isNew: true,
    popularity: 96,
    images: [WA_CREAM_WINGED_HB, WA_TAUPE_CHANNEL_HB],
    colors: [
      { name: 'Cream Velvet', hex: '#EDE8E1', fabric: 'Brushed Suede Velvet' },
      { name: 'Warm Taupe', hex: '#B9AEAA', fabric: 'Plush Velvet' },
      { name: 'Sandstone', hex: '#D2C7BA', fabric: 'Belgian Linen' },
    ],
    sizes: STANDARD_HEADBOARD_SIZES,
    specs: {
      dimensions: 'Single (91cm) · ¾ (107cm) · Double (137cm) · Queen (152cm) · King (183cm W)',
      materials: 'Solid hardwood frame, high-density foam, brushed suede velvet',
      weight: '22 kg – 42 kg',
      warranty: '5-Year Structural Warranty',
      leadTime: 'In stock · Dispatches in 3–5 working days',
    },
    createdAt: '2026-12-08T09:00:00.000Z',
    updatedAt: CATALOG_UPDATED_AT,
  },
  {
    id: 'prod_taupe_channel_hb',
    slug: 'warm-taupe-showroom-channel-headboard',
    name: 'Taupe Showroom Vertical-Channel Headboard',
    category: 'Headboards',
    description:
      'Floor-standing fluted headboard crafted at our 143 Transvaal Road workshop in warm mink-taupe velvet with reinforced lower support panel.',
    craftsmanshipStory:
      'Generously padded upright channels upholstered edge-to-edge for instant alignment behind any standard South African base set.',
    price: 1125,
    compareAtPrice: null,
    stock: 5,
    madeToOrder: false,
    available: true,
    featured: false,
    isNew: true,
    popularity: 90,
    images: [WA_TAUPE_CHANNEL_HB, WA_CREAM_WINGED_HB],
    colors: [
      { name: 'Warm Taupe Velvet', hex: '#B7A8A4', fabric: 'Plush Velvet' },
      { name: 'Mocha Suede', hex: '#8E7D77', fabric: 'Performance Velvet' },
      { name: 'Oyster Grey', hex: '#9D9B98', fabric: 'Woven Chenille' },
    ],
    sizes: STANDARD_HEADBOARD_SIZES,
    specs: {
      dimensions: 'Single (91cm) · ¾ (107cm) · Double (137cm) · Queen (152cm) · King (183cm W)',
      materials: 'Kiln-dried pine & eucalyptus frame, plush velvet upholstery',
      weight: '20 kg – 38 kg',
      warranty: '5-Year Structural Frame Warranty',
      leadTime: 'In stock at 143 Transvaal Road',
    },
    createdAt: '2026-12-08T08:50:00.000Z',
    updatedAt: CATALOG_UPDATED_AT,
  },
  {
    id: 'prod_charcoal_block_wall_hb',
    slug: 'charcoal-boucle-geometric-wall-headboard',
    name: 'Charcoal Bouclé Geometric Block Headboard',
    category: 'Headboards',
    description:
      'Sculptural interlocking geometric block-tufted headboard upholstered in heavy charcoal bouclé. Available across Single, ¾, Double, Queen, and King widths.',
    craftsmanshipStory:
      'Every padded block is hand-wrapped and locked onto a reinforced timber backing board for crisp bedroom presence.',
    price: 1125,
    compareAtPrice: null,
    stock: 3,
    madeToOrder: true,
    available: true,
    featured: false,
    isNew: true,
    popularity: 95,
    images: [WA_CHARCOAL_BLOCK_WALL_HB, WA_GREY_BLOCK_BED],
    colors: [
      { name: 'Charcoal Bouclé', hex: '#585552', fabric: 'Heavy Textured Bouclé' },
      { name: 'Storm Grey', hex: '#717579', fabric: 'Textured Chenille' },
      { name: 'Sandstone Bouclé', hex: '#CFC6BA', fabric: 'Heavy Loop Bouclé' },
    ],
    sizes: STANDARD_HEADBOARD_SIZES,
    specs: {
      dimensions: 'Single (91cm) · ¾ (107cm) · Double (137cm) · Queen (152cm) · King (183cm W)',
      materials: 'Reinforced timber backboard, deep contour foam, textured bouclé',
      weight: '24 kg – 46 kg',
      warranty: '5-Year Frame & Upholstery Warranty',
      leadTime: 'Made to order · 5–10 working days',
    },
    createdAt: '2026-12-08T08:45:00.000Z',
    updatedAt: CATALOG_UPDATED_AT,
  },
  {
    id: 'prod_charcoal_panel_hb',
    slug: 'charcoal-woven-architectural-panel-headboard',
    name: 'Charcoal Woven Panel Headboard',
    category: 'Headboards',
    description:
      'Contemporary tailored panel headboard combining a broad centre cushion with triple vertical side columns in durable charcoal marl weave.',
    craftsmanshipStory:
      'Woven upholstery cloth resists everyday pilling and pairs effortlessly with light oak or dark walnut bedroom pedestals.',
    price: 1125,
    compareAtPrice: null,
    stock: 4,
    madeToOrder: false,
    available: true,
    featured: false,
    isNew: true,
    popularity: 86,
    images: [WA_CHARCOAL_PANEL_HB],
    colors: [
      { name: 'Charcoal Marl', hex: '#434548', fabric: 'Heavy Woven Linen-Blend' },
      { name: 'Graphite Slate', hex: '#2D2E30', fabric: 'Textured Weave' },
    ],
    sizes: STANDARD_HEADBOARD_SIZES,
    specs: {
      dimensions: 'Single (91cm) · ¾ (107cm) · Double (137cm) · Queen (152cm) · King (183cm W)',
      materials: 'Solid eucalyptus framing, high-resilience foam, woven marl fabric',
      weight: '19 kg – 36 kg',
      warranty: '5-Year Structural Warranty',
      leadTime: 'In stock · Ready for collection or dispatch',
    },
    createdAt: '2026-12-08T08:40:00.000Z',
    updatedAt: CATALOG_UPDATED_AT,
  },
  {
    id: 'prod_slate_grid_hb',
    slug: 'slate-blue-velvet-grid-tufted-headboard',
    name: 'Slate Blue Velvet Grid-Tufted Headboard',
    category: 'Headboards',
    description:
      'Deep pillowed grid-tufted headboard upholstered in velvety slate-indigo fabric. Soft rounded square compartments offer generous leaning comfort for evening reading.',
    craftsmanshipStory:
      'Each cushion grid is hand-pulled and secured from behind to hold deep architectural dimples without exposed buttons.',
    price: 1125,
    compareAtPrice: null,
    stock: 3,
    madeToOrder: false,
    available: true,
    featured: false,
    isNew: true,
    popularity: 89,
    images: [WA_SLATE_GRID_HB],
    colors: [
      { name: 'Slate Indigo Velvet', hex: '#5E6C84', fabric: 'Soft Touch Velvet' },
      { name: 'Steel Grey', hex: '#6E7278', fabric: 'Soft Touch Velvet' },
      { name: 'Champagne', hex: '#D6CCBE', fabric: 'Plush Velvet' },
    ],
    sizes: STANDARD_HEADBOARD_SIZES,
    specs: {
      dimensions: 'Single (91cm) · ¾ (107cm) · Double (137cm) · Queen (152cm) · King (183cm W)',
      materials: 'Kiln-dried timber frame, multi-layer foam grid, plush velvet',
      weight: '22 kg – 40 kg',
      warranty: '5-Year Frame Warranty',
      leadTime: 'In stock · Ships in 3–5 working days',
    },
    createdAt: '2026-12-08T08:35:00.000Z',
    updatedAt: CATALOG_UPDATED_AT,
  },
  {
    id: 'prod_charcoal_diamond_hb',
    slug: 'charcoal-damask-chesterfield-headboard',
    name: 'Charcoal Textured Diamond-Tufted Headboard',
    category: 'Headboards',
    description:
      'Classic Chesterfield deep button-tufted headboard finished in distressed charcoal crushed-texture velvet with tailored border piping.',
    craftsmanshipStory:
      'Hand-tied upholstery buttons create timeless diamond folds supported by a deep, padded winged profile.',
    price: 1125,
    compareAtPrice: null,
    stock: 3,
    madeToOrder: false,
    available: true,
    featured: false,
    isNew: true,
    popularity: 91,
    images: [WA_CHARCOAL_DIAMOND_HB],
    colors: [
      { name: 'Distressed Charcoal', hex: '#414449', fabric: 'Textured Velvet' },
      { name: 'Anthracite Velvet', hex: '#262729', fabric: 'Belgian Velvet' },
    ],
    sizes: STANDARD_HEADBOARD_SIZES,
    specs: {
      dimensions: 'Single (91cm) · ¾ (107cm) · Double (137cm) · Queen (152cm) · King (183cm W)',
      materials: 'Solid eucalyptus frame, hand-tufted buttons, textured velvet',
      weight: '22 kg – 42 kg',
      warranty: '5-Year Structural Warranty',
      leadTime: 'In stock · Immediate collection or SA delivery',
    },
    createdAt: '2026-12-01T09:00:00.000Z',
    updatedAt: CATALOG_UPDATED_AT,
  },

  // --- BEDS ---
  {
    id: 'prod_ivory_bubble_bed',
    slug: 'ivory-plush-bubble-channel-platform-bed',
    name: 'Ivory Plush Bubble-Channel Platform Bed',
    category: 'Beds',
    description:
      'Sculptural low-profile cloud bed wrapped in deeply cushioned vertical bubble channels across the headboard, side rails, and rounded footboard corners.',
    craftsmanshipStory:
      'Generous radius foam contours eliminate sharp bed corners while cradling any standard or extra-length mattress snugly inside a silent slatted frame.',
    price: 16900,
    compareAtPrice: null,
    stock: 2,
    madeToOrder: true,
    available: true,
    featured: true,
    isNew: true,
    popularity: 95,
    images: [WA_IVORY_BUBBLE_BED, WA_CREAM_CLOUD_BED],
    colors: [
      { name: 'Warm Ivory Bouclé', hex: '#EFECE6', fabric: 'Plush Bouclé' },
      { name: 'Cream Velvet', hex: '#E8DFD3', fabric: 'Soft Velvet' },
      { name: 'Mocha Bouclé', hex: '#8F7A68', fabric: 'Heavy Bouclé' },
    ],
    sizes: [
      { label: 'Double', dimensions: '165cm W × 215cm L × 125cm H', priceDelta: 0 },
      { label: 'Queen', dimensions: '180cm W × 215cm L × 125cm H', priceDelta: 1200 },
      { label: 'King', dimensions: '210cm W × 215cm L × 125cm H', priceDelta: 2400 },
    ],
    specs: {
      dimensions: '180cm W × 215cm L × 125cm H (Queen)',
      materials: 'Hardwood chassis, deep multi-density cloud foam, ivory bouclé',
      weight: '82 kg',
      warranty: '5-Year Frame & Base Warranty',
      leadTime: '2 in showroom · 7–12 days for custom fabric',
    },
    createdAt: '2026-12-08T08:30:00.000Z',
    updatedAt: CATALOG_UPDATED_AT,
  },
  {
    id: 'prod_cream_cloud_bed',
    slug: 'cream-tall-fluted-cloud-base-bed',
    name: 'Cream Tall Fluted Cloud-Base Bed',
    category: 'Beds',
    description:
      'Oversized hotel-height vertical-channel headboard paired with a pillowed scalloped wrap-around base in luminous cream velvet.',
    craftsmanshipStory:
      'Engineered with a heavy-duty recessed platform deck so mattresses sit flush above chunky padded perimeter bolsters.',
    price: 18400,
    compareAtPrice: null,
    stock: 2,
    madeToOrder: true,
    available: true,
    featured: false,
    isNew: true,
    popularity: 92,
    images: [WA_CREAM_CLOUD_BED, WA_IVORY_BUBBLE_BED],
    colors: [
      { name: 'Cream Mink Velvet', hex: '#DFD6C7', fabric: 'Brushed Velvet' },
      { name: 'Stone Grey', hex: '#777B80', fabric: 'Plush Velvet' },
    ],
    sizes: [
      { label: 'Queen (Wide Headboard)', dimensions: '240cm W × 216cm L × 145cm H', priceDelta: 0 },
      { label: 'King (Wide Headboard)', dimensions: '275cm W × 216cm L × 145cm H', priceDelta: 2200 },
    ],
    specs: {
      dimensions: '240cm W × 216cm L × 145cm H',
      materials: 'Reinforced timber base deck, plush brushed velvet upholstery',
      weight: '88 kg',
      warranty: '5-Year Frame Warranty',
      leadTime: 'Made to order · 10–14 working days',
    },
    createdAt: '2026-12-08T08:25:00.000Z',
    updatedAt: CATALOG_UPDATED_AT,
  },
  {
    id: 'prod_grey_block_bed',
    slug: 'storm-grey-geometric-block-platform-bed',
    name: 'Storm Grey Geometric Block Platform Bed',
    category: 'Beds',
    description:
      'Bold architectural bedroom suite featuring an oversized interlocking block-tufted headboard and matching padded low-profile side rails in storm grey textured bouclé.',
    craftsmanshipStory:
      'Coordinated vertical and horizontal padded panels lock seamlessly into the heavy-duty bed base for a cohesive contemporary master suite.',
    price: 17500,
    compareAtPrice: null,
    stock: 3,
    madeToOrder: true,
    available: true,
    featured: false,
    isNew: true,
    popularity: 91,
    images: [WA_GREY_BLOCK_BED, WA_CHARCOAL_BLOCK_WALL_HB],
    colors: [
      { name: 'Storm Grey Bouclé', hex: '#7B7F84', fabric: 'Textured Bouclé' },
      { name: 'Deep Charcoal', hex: '#4C4E52', fabric: 'Textured Bouclé' },
    ],
    sizes: [
      { label: 'Queen', dimensions: '176cm W × 214cm L × 150cm H', priceDelta: 0 },
      { label: 'King', dimensions: '206cm W × 214cm L × 150cm H', priceDelta: 2200 },
    ],
    specs: {
      dimensions: '176–206cm W × 214cm L × 150cm H',
      materials: 'Kiln-dried hardwood frame, textured bouclé, recessed slat deck',
      weight: '85 kg',
      warranty: '5-Year Structural Warranty',
      leadTime: 'In stock · 5–10 working days',
    },
    createdAt: '2026-12-08T08:20:00.000Z',
    updatedAt: CATALOG_UPDATED_AT,
  },
  {
    id: 'prod_mocha_bubble_bed',
    slug: 'mocha-boucle-vertical-bubble-sanctuary-bed',
    name: 'Mocha Bouclé Vertical-Bubble Bed',
    category: 'Beds',
    description:
      'Cocooning mocha loop-bouclé platform bed combining tall fluted headboard channels with a tactile wrap-around bubble base.',
    craftsmanshipStory:
      'Deep boucle weave creates rich tactile warmth under soft bedroom lighting while maintaining durable everyday stain resistance.',
    price: 17200,
    compareAtPrice: null,
    stock: 2,
    madeToOrder: true,
    available: true,
    featured: false,
    isNew: true,
    popularity: 93,
    images: [WA_MOCHA_BUBBLE_BED, WA_IVORY_BUBBLE_BED],
    colors: [
      { name: 'Warm Mocha Bouclé', hex: '#8A7665', fabric: 'Heavy Loop Bouclé' },
      { name: 'Alabaster Ivory', hex: '#EFECE6', fabric: 'Heavy Loop Bouclé' },
    ],
    sizes: [
      { label: 'Queen', dimensions: '178cm W × 215cm L × 132cm H', priceDelta: 0 },
      { label: 'King', dimensions: '208cm W × 215cm L × 132cm H', priceDelta: 2400 },
    ],
    specs: {
      dimensions: '178–208cm W × 215cm L × 132cm H',
      materials: 'Hardwood base, looped bouclé upholstery, high-density foam',
      weight: '84 kg',
      warranty: '5-Year Frame & Base Warranty',
      leadTime: 'Made to order · 10–14 working days',
    },
    createdAt: '2026-12-08T08:15:00.000Z',
    updatedAt: CATALOG_UPDATED_AT,
  },

  // --- LOUNGE FURNITURE (U-Shape R18 999 | L-Shape R11 550 | 3pc Chesterfield R26 999 / R29 000 / R55 000) ---
  {
    id: 'prod_three_piece_chesterfield_set',
    slug: 'three-piece-chesterfield-lounge-set',
    name: 'Three-Piece Chesterfield Lounge Set',
    category: 'Lounge Furniture',
    description:
      'Full 3-piece deep diamond button-tufted Chesterfield suite featuring scrolled studded arms and high-resilience cushions. Choose Velvet (R 26 999), Euro Leather (R 29 000), or Genuine Leather (R 55 000).',
    craftsmanshipStory:
      'Hand-tufted across the backrest, rolled arms, and front apron over a seasoned hardwood frame for enduring showroom grandeur.',
    price: 26999,
    compareAtPrice: null,
    stock: 2,
    madeToOrder: true,
    available: true,
    featured: true,
    isNew: true,
    popularity: 99,
    images: [WA_CHARCOAL_CHESTERFIELD_L, WA_ROYAL_CHESTERFIELD_L],
    colors: [
      { name: 'Charcoal', hex: '#4B4C50', fabric: 'Velvet / Euro Leather / Genuine Leather' },
      { name: 'Royal Sapphire', hex: '#144496', fabric: 'Velvet / Euro Leather / Genuine Leather' },
      { name: 'Cognac Tan', hex: '#8F5028', fabric: 'Euro Leather / Genuine Leather' },
    ],
    sizes: [
      { label: 'Velvet (3-Piece Set)', dimensions: '3-Seater + 2-Seater + 1-Seater', priceDelta: 0 },
      { label: 'Euro Leather (3-Piece Set)', dimensions: '3-Seater + 2-Seater + 1-Seater', priceDelta: 2001 },
      { label: 'Genuine Leather (3-Piece Set)', dimensions: '3-Seater + 2-Seater + 1-Seater', priceDelta: 28001 },
    ],
    specs: {
      dimensions: '3-Seater (220cm) + 2-Seater (170cm) + Armchair (110cm)',
      materials: 'Velvet (R 26 999), Euro Leather (R 29 000), or 100% Genuine Leather (R 55 000)',
      weight: '155 kg (Full 3-Piece Set)',
      warranty: '7-Year Structural Frame Warranty',
      leadTime: 'Made to order · 10–14 working days',
    },
    createdAt: '2026-12-08T13:15:00.000Z',
    updatedAt: CATALOG_UPDATED_AT,
  },
  {
    id: 'prod_transvaal_ushape_sectional',
    slug: 'transvaal-stud-trimmed-u-shape-sectional-suite',
    name: 'Transvaal Stud-Trimmed U-Shape Couch',
    category: 'Lounge Furniture',
    description:
      'Grand double-chaise U-shape family couch showcased outside our 143 Transvaal Road outlet. Finished in sueded charcoal chenille or deep onyx velvet with silver stud plinth detailing.',
    craftsmanshipStory:
      'Built across three interlocking heavy-duty modules so it navigates residential doorways easily while seating up to 8 guests comfortably.',
    price: 18999,
    compareAtPrice: null,
    stock: 2,
    madeToOrder: true,
    available: true,
    featured: true,
    isNew: true,
    popularity: 98,
    images: [WA_CHARCOAL_USHAPE_SHOWROOM, WA_ONYX_USHAPE_LIVING],
    colors: [
      { name: 'Slate Charcoal Chenille', hex: '#4B5056', fabric: 'Sueded Chenille' },
      { name: 'Deep Onyx Velvet', hex: '#1D2221', fabric: 'Plush Velvet' },
      { name: 'Warm Stone', hex: '#ACA79E', fabric: 'Sueded Chenille' },
    ],
    sizes: [
      { label: 'Standard U-Shape', dimensions: '360cm W × 210cm Chaises × 80cm H', priceDelta: 0 },
    ],
    specs: {
      dimensions: '360cm W × 210cm D × 80cm H',
      materials: '3-piece interlocking hardwood frame, chrome stud trim, high-resilience foam',
      weight: '138 kg',
      warranty: '7-Year Frame & Spring Warranty',
      leadTime: 'In stock in Slate Charcoal · 10 days for custom shades',
    },
    createdAt: '2026-12-01T08:40:00.000Z',
    updatedAt: CATALOG_UPDATED_AT,
  },
  {
    id: 'prod_oatmeal_channel_corner_couch',
    slug: 'oatmeal-channel-tufted-l-shape-corner-couch',
    name: 'Oatmeal Channel-Tufted L-Shape Couch',
    category: 'Lounge Furniture',
    description:
      'Spacious L-shape corner sectional tailored with deep continuous vertical seat and back channels in warm oatmeal woven fabric, complete with matching scatter cushions.',
    craftsmanshipStory:
      'Low-slung modern proportions and deep generous lounging bays built for open-plan South African living rooms.',
    price: 11550,
    compareAtPrice: null,
    stock: 2,
    madeToOrder: true,
    available: true,
    featured: false,
    isNew: true,
    popularity: 96,
    images: [WA_OATMEAL_CORNER_COUCH],
    colors: [
      { name: 'Oatmeal Linen-Weave', hex: '#DDD6CA', fabric: 'Heavy Textured Chenille' },
      { name: 'Ivory Bouclé', hex: '#EFECE6', fabric: 'Loop Bouclé' },
      { name: 'Stone Grey', hex: '#7A7C7E', fabric: 'Heavy Woven Linen' },
    ],
    sizes: [
      { label: 'Left Chaise L-Shape', dimensions: '280cm × 190cm × 96cm D', priceDelta: 0 },
      { label: 'Right Chaise L-Shape', dimensions: '280cm × 190cm × 96cm D', priceDelta: 0 },
    ],
    specs: {
      dimensions: '280cm × 190cm × 76cm H',
      materials: 'Seasoned hardwood frame, Dunlop high-density foam, chenille weave',
      weight: '105 kg',
      warranty: '7-Year Frame Warranty',
      leadTime: 'Made to order · 10–14 working days',
    },
    createdAt: '2026-12-08T08:05:00.000Z',
    updatedAt: CATALOG_UPDATED_AT,
  },
  {
    id: 'prod_charcoal_chesterfield_l_couch',
    slug: 'charcoal-velvet-chesterfield-l-shape-corner-couch',
    name: 'Charcoal Velvet Chesterfield L-Shape Couch',
    category: 'Lounge Furniture',
    description:
      'Diamond button-tufted Chesterfield L-shape corner couch in charcoal plush velvet with scrolled arms, brass stud detailing, and brushed gold legs.',
    craftsmanshipStory:
      'Hand-tufted along the backrest, arms, and front apron for 360-degree showroom polish and deep lounge comfort.',
    price: 11550,
    compareAtPrice: null,
    stock: 2,
    madeToOrder: false,
    available: true,
    featured: false,
    isNew: true,
    popularity: 97,
    images: [WA_CHARCOAL_CHESTERFIELD_L],
    colors: [
      { name: 'Charcoal Velvet', hex: '#4B4C50', fabric: 'Crushed Plush Velvet' },
      { name: 'Royal Sapphire', hex: '#144496', fabric: 'Crushed Plush Velvet' },
      { name: 'Emerald Green', hex: '#125A48', fabric: 'Crushed Plush Velvet' },
    ],
    sizes: [
      { label: 'Left Chaise (2.8m × 1.8m)', dimensions: '280cm W × 180cm Chaise × 82cm H', priceDelta: 0 },
      { label: 'Right Chaise (2.8m × 1.8m)', dimensions: '280cm W × 180cm Chaise × 82cm H', priceDelta: 0 },
    ],
    specs: {
      dimensions: '280cm W × 180cm D × 82cm H',
      materials: 'Solid eucalyptus chassis, brass metal feet, plush velvet',
      weight: '98 kg',
      warranty: '5-Year Frame & Tufting Warranty',
      leadTime: 'In stock at 143 Transvaal Road',
    },
    createdAt: '2026-12-08T08:00:00.000Z',
    updatedAt: CATALOG_UPDATED_AT,
  },
  {
    id: 'prod_royal_chesterfield_l_couch',
    slug: 'royal-sapphire-chesterfield-l-shape-couch',
    name: 'Royal Sapphire Chesterfield L-Shape Couch',
    category: 'Lounge Furniture',
    description:
      'Bold jewel-toned royal blue Chesterfield L-shape corner couch featuring classic rolled studded arms, deep diamond button tufting, and matte black tapered metal legs.',
    craftsmanshipStory:
      'Tailored in luminous cobalt-sapphire velvet with crisp stud trim and removable seat cushions for effortless upkeep.',
    price: 11550,
    compareAtPrice: null,
    stock: 2,
    madeToOrder: false,
    available: true,
    featured: false,
    isNew: true,
    popularity: 92,
    images: [WA_ROYAL_CHESTERFIELD_L],
    colors: [
      { name: 'Royal Sapphire', hex: '#124292', fabric: 'Luminous Velvet' },
      { name: 'Charcoal Velvet', hex: '#4B4C50', fabric: 'Luminous Velvet' },
    ],
    sizes: [
      { label: 'Right Chaise (2.8m × 1.8m)', dimensions: '280cm W × 180cm Chaise × 82cm H', priceDelta: 0 },
      { label: 'Left Chaise (2.8m × 1.8m)', dimensions: '280cm W × 180cm Chaise × 82cm H', priceDelta: 0 },
    ],
    specs: {
      dimensions: '280cm W × 180cm D × 82cm H',
      materials: 'Hardwood frame, hand-applied stud trim, high-density foam',
      weight: '96 kg',
      warranty: '5-Year Structural Warranty',
      leadTime: 'In stock · Ready for delivery or collection',
    },
    createdAt: '2026-12-01T08:50:00.000Z',
    updatedAt: CATALOG_UPDATED_AT,
  },
  {
    id: 'prod_ivory_boucle_sofa',
    slug: 'alabaster-curved-boucle-sofa',
    name: 'Alabaster Curved Bouclé Sofa',
    category: 'Lounge Furniture',
    description:
      'Sculpted organic curvature meets a solid dark timber plinth. Upholstered in tactile ivory loop bouclé with contoured cushioning for effortless living-room comfort.',
    craftsmanshipStory:
      'Hand-built pocketed coil suspension topped with high-resilience foam ensures crisp silhouette recovery after daily lounging.',
    price: 18500,
    compareAtPrice: null,
    stock: 2,
    madeToOrder: false,
    available: true,
    featured: false,
    isNew: true,
    popularity: 94,
    images: [WA_CURVED_BOUCLE_SOFA],
    colors: [
      { name: 'Ivory Bouclé', hex: '#F3EFE7', fabric: 'Heavy Loop Bouclé' },
      { name: 'Oatmeal Linen', hex: '#D6CCB9', fabric: 'Belgian Linen' },
      { name: 'Warm Charcoal', hex: '#3A3A38', fabric: 'Loop Bouclé' },
    ],
    sizes: [
      { label: '2-Seater', dimensions: '185cm W × 96cm D × 76cm H', priceDelta: -2500 },
      { label: '3-Seater', dimensions: '230cm W × 96cm D × 76cm H', priceDelta: 0 },
    ],
    specs: {
      dimensions: '230cm W × 96cm D × 76cm H',
      materials: 'Dark timber plinth, hardwood frame, Belgian loop bouclé',
      weight: '74 kg',
      warranty: '7-Year Frame & Suspension Warranty',
      leadTime: 'In stock at showroom · 10–14 days custom sizes',
    },
    createdAt: '2026-11-05T09:00:00.000Z',
    updatedAt: CATALOG_UPDATED_AT,
  },
  {
    id: 'prod_emerald_channel_sofa',
    slug: 'emerald-vertical-channel-velvet-sofa',
    name: 'Emerald Vertical-Channel Velvet Sofa',
    category: 'Lounge Furniture',
    description:
      'Architectural statement 3-seater wrapped in jewel-toned emerald velvet with continuous vertical fluting across the backrest and wide arms, elevated on brushed brass legs.',
    craftsmanshipStory:
      'High-density plush velvet upholstery paired with deep pocketed seat cushions for tailored formal and family lounges.',
    price: 14900,
    compareAtPrice: null,
    stock: 2,
    madeToOrder: false,
    available: true,
    featured: false,
    isNew: true,
    popularity: 93,
    images: [WA_EMERALD_CHANNEL_SOFA],
    colors: [
      { name: 'Emerald Velvet', hex: '#0F5C58', fabric: 'Belgian Velvet' },
      { name: 'Warm Sand Velvet', hex: '#C4B5A3', fabric: 'Belgian Velvet' },
      { name: 'Charcoal Velvet', hex: '#2F3134', fabric: 'Belgian Velvet' },
    ],
    sizes: [
      { label: '2-Seater', dimensions: '180cm W × 94cm D × 80cm H', priceDelta: -2000 },
      { label: '3-Seater', dimensions: '225cm W × 94cm D × 80cm H', priceDelta: 0 },
    ],
    specs: {
      dimensions: '225cm W × 94cm D × 80cm H',
      materials: 'Kiln-dried eucalyptus frame, brushed gold steel legs, velvet',
      weight: '64 kg',
      warranty: '5-Year Frame & Suspension Warranty',
      leadTime: 'In stock · Immediate dispatch or showroom collection',
    },
    createdAt: '2026-12-08T08:10:00.000Z',
    updatedAt: CATALOG_UPDATED_AT,
  },
  {
    id: 'prod_terracotta_woven_chair',
    slug: 'terracotta-woven-velvet-tub-accent-chair',
    name: 'Terracotta Woven Velvet Accent Chair',
    category: 'Lounge Furniture',
    description:
      'Artisanal basket-woven velvet backrest tub chair accented with gleaming gold frame trim and tapered gold legs. Adds sculpted warmth to bedrooms, dressing tables, or living corners.',
    craftsmanshipStory:
      'Individually cushioned velvet bands are hand-woven around a powder-coated brass-finish steel cage.',
    price: 5850,
    compareAtPrice: null,
    stock: 6,
    madeToOrder: false,
    available: true,
    featured: false,
    isNew: true,
    popularity: 90,
    images: [WA_TERRACOTTA_WOVEN_CHAIR],
    colors: [
      { name: 'Burnt Terracotta Velvet', hex: '#C64718', fabric: 'Plush Velvet' },
      { name: 'Olive Moss Velvet', hex: '#6E7F29', fabric: 'Plush Velvet' },
      { name: 'Cream Velvet', hex: '#EDE7DE', fabric: 'Plush Velvet' },
    ],
    sizes: [
      { label: 'Single Chair', dimensions: '74cm W × 68cm D × 76cm H', priceDelta: 0 },
      { label: 'Matched Pair (2 Chairs)', dimensions: '2 × 74cm W × 68cm D × 76cm H', priceDelta: 5500 },
    ],
    specs: {
      dimensions: '74cm W × 68cm D × 76cm H',
      materials: 'Gold-plated steel legs, woven velvet cushion bands',
      weight: '14 kg',
      warranty: '3-Year Frame Warranty',
      leadTime: 'In stock · Immediate dispatch',
    },
    createdAt: '2026-12-01T08:30:00.000Z',
    updatedAt: CATALOG_UPDATED_AT,
  },
  {
    id: 'prod_indigo_tufted_cuddle_chair',
    slug: 'indigo-velvet-button-tufted-cuddle-chair',
    name: 'Indigo Velvet Tufted Cuddle Chair',
    category: 'Lounge Furniture',
    description:
      'Deep oversized circular cuddle armchair featuring a hand-tufted velvet cushion deck, enveloping curved back, and three matching plush velvet scatter pillows.',
    craftsmanshipStory:
      'Generously proportioned for curling up with a book, anchored on solid espresso block legs.',
    price: 7950,
    compareAtPrice: null,
    stock: 3,
    madeToOrder: false,
    available: true,
    featured: false,
    isNew: true,
    popularity: 88,
    images: [WA_INDIGO_TUFTED_CHAIR],
    colors: [
      { name: 'Indigo Velvet', hex: '#144478', fabric: 'Belgian Velvet' },
      { name: 'Charcoal Velvet', hex: '#383A3E', fabric: 'Belgian Velvet' },
    ],
    sizes: [{ label: 'Oversized Round', dimensions: '108cm Dia × 86cm H', priceDelta: 0 }],
    specs: {
      dimensions: '108cm Diameter × 86cm H',
      materials: 'Hardwood circular base, deep diamond tufting, plush velvet + 3 scatter cushions',
      weight: '32 kg',
      warranty: '5-Year Structural Warranty',
      leadTime: 'In stock · Ships in 3–5 working days',
    },
    createdAt: '2026-12-01T08:20:00.000Z',
    updatedAt: CATALOG_UPDATED_AT,
  },
  {
    id: 'prod_marble_fluted_coffee_table',
    slug: 'sculpted-marble-top-fluted-drawer-coffee-table',
    name: 'Marble-Top Fluted Storage Coffee Table',
    category: 'Accessories',
    description:
      'Contemporary architectural centre table pairing a glossy rounded-corner sintered marble top with a sweeping black ribbon base and fluted cylindrical storage drawer.',
    craftsmanshipStory:
      'Smooth ball-bearing drawer runners glide open the fluted tambour-style drum drawer to conceal remotes and magazines.',
    price: 8450,
    compareAtPrice: null,
    stock: 4,
    madeToOrder: false,
    available: true,
    featured: false,
    isNew: true,
    popularity: 92,
    images: [WA_MARBLE_FLUTED_COFFEE_TABLE],
    colors: [
      { name: 'White Marble & Obsidian', hex: '#F4F3EF', fabric: 'Sintered Stone & Gloss Base' },
    ],
    sizes: [{ label: 'Standard (130cm)', dimensions: '130cm L × 70cm W × 42cm H', priceDelta: 0 }],
    specs: {
      dimensions: '130cm L × 70cm W × 42cm H',
      materials: 'Heat-resistant sintered marble top, sculpted lacquered base, timber-lined drawer',
      weight: '42 kg',
      warranty: '3-Year Craft Warranty',
      leadTime: 'In stock · Ready for collection or delivery',
    },
    createdAt: '2026-12-01T08:15:00.000Z',
    updatedAt: CATALOG_UPDATED_AT,
  },

  // --- DINING FURNITURE (6 Chairs: R11 099 | 8 Chairs: R14 999) ---
  {
    id: 'prod_walnut_round_dining_set',
    slug: 'walnut-fluted-pedestal-round-dining-set',
    name: 'Walnut Fluted-Pedestal Dining Room Set',
    category: 'Dining Furniture',
    description:
      'Warm round smoked-walnut dining table anchored on a fluted architectural drum pedestal, paired with curved cream bouclé wrap-back dining chairs (6 chairs R 11 099 / 8 chairs R 14 999).',
    craftsmanshipStory:
      'Circular proportion encourages easy conversation around the table without corner legs getting in the way.',
    price: 11099,
    compareAtPrice: null,
    stock: 3,
    madeToOrder: false,
    available: true,
    featured: true,
    isNew: true,
    popularity: 96,
    images: [WA_WALNUT_ROUND_DINING, WA_CURVED_DINING_CHAIRS],
    colors: [
      { name: 'Smoked Walnut & Ivory Bouclé', hex: '#5C4332', fabric: 'Walnut Veneer & Loop Bouclé' },
    ],
    sizes: STANDARD_DINING_SET_SIZES,
    specs: {
      dimensions: '150cm Diameter (6 Chairs) / 170cm Diameter (8 Chairs) × 76cm H',
      materials: 'Walnut-veneered hardwood top, fluted drum base, bouclé upholstered chairs',
      weight: '94 kg – 115 kg (Complete Set)',
      warranty: '5-Year Structural Warranty',
      leadTime: 'In stock · Showroom dispatch in 4–7 working days',
    },
    createdAt: '2026-12-01T08:10:00.000Z',
    updatedAt: CATALOG_UPDATED_AT,
  },
  {
    id: 'prod_walnut_twotone_dining_set',
    slug: 'walnut-and-steel-two-tone-dining-set',
    name: 'Walnut & Matte Steel Dining Room Set',
    category: 'Dining Furniture',
    description:
      'Warm timber-grain rectangular tabletop resting on twin sculptural matte black steel V-pedestals, styled with woven taupe & dark-contrast curved dining chairs.',
    craftsmanshipStory:
      'Balanced proportions bring natural wood warmth and crisp industrial geometry to contemporary dining rooms.',
    price: 11099,
    compareAtPrice: null,
    stock: 3,
    madeToOrder: false,
    available: true,
    featured: false,
    isNew: true,
    popularity: 91,
    images: [WA_WALNUT_TWOTONE_DINING],
    colors: [
      { name: 'Warm Walnut & Taupe Weave', hex: '#8F5838', fabric: 'Timber Finish & Woven Bouclé' },
    ],
    sizes: STANDARD_DINING_SET_SIZES,
    specs: {
      dimensions: '180cm L (6 Chairs) / 220cm L (8 Chairs) × 95cm W × 76cm H',
      materials: 'Satin walnut-finish top, matte black steel pedestals, woven bouclé chairs',
      weight: '86 kg – 106 kg (Set)',
      warranty: '5-Year Structural Frame Warranty',
      leadTime: 'In stock at 143 Transvaal Road',
    },
    createdAt: '2026-12-08T07:55:00.000Z',
    updatedAt: CATALOG_UPDATED_AT,
  },
  {
    id: 'prod_marble_gold_dining_set',
    slug: 'rose-marble-and-gold-trim-dining-set',
    name: 'White Marble & Gold-Trim Dining Room Set',
    category: 'Dining Furniture',
    description:
      'Luminous rose-veined white marble-effect dining table accented with a quilted ivory apron, polished gold trim, gold-tipped legs, and sage-taupe dining chairs.',
    craftsmanshipStory:
      'Scratch-resistant sintered stone top wipes clean effortlessly after family entertaining.',
    price: 11099,
    compareAtPrice: null,
    stock: 2,
    madeToOrder: false,
    available: true,
    featured: false,
    isNew: true,
    popularity: 93,
    images: [WA_MARBLE_GOLD_DINING],
    colors: [
      { name: 'White Marble & Sage Taupe', hex: '#D8CFC4', fabric: 'Sintered Stone & Matte PU' },
    ],
    sizes: STANDARD_DINING_SET_SIZES,
    specs: {
      dimensions: '160cm L (6 Chairs) / 200cm L (8 Chairs) × 90cm W × 76cm H',
      materials: 'Sintered marble tabletop, brass-accented steel legs, wipe-clean upholstered chairs',
      weight: '89 kg – 108 kg (Set)',
      warranty: '3-Year Structural Warranty',
      leadTime: 'In stock · Ships in 3–6 working days',
    },
    createdAt: '2026-12-08T07:50:00.000Z',
    updatedAt: CATALOG_UPDATED_AT,
  },
  {
    id: 'prod_espresso_ceramic_dining_set',
    slug: 'espresso-ceramic-architectural-dining-set',
    name: 'Espresso Ceramic-Top Dining Room Set',
    category: 'Dining Furniture',
    description:
      'Minimalist matte espresso ceramic dining table paired with two-tone stone-bouclé and dark-trim wrap-around dining armchairs.',
    craftsmanshipStory:
      'Ultra-thin precision ceramic surface resists heat, wine stains, and daily wear with effortless wipe-clean care.',
    price: 11099,
    compareAtPrice: null,
    stock: 3,
    madeToOrder: false,
    available: true,
    featured: false,
    isNew: true,
    popularity: 89,
    images: [WA_ESPRESSO_CERAMIC_DINING, WA_CURVED_DINING_CHAIRS],
    colors: [
      { name: 'Espresso & Oatmeal Bouclé', hex: '#4D403A', fabric: 'Matte Ceramic & Loop Bouclé' },
    ],
    sizes: STANDARD_DINING_SET_SIZES,
    specs: {
      dimensions: '180cm L (6 Chairs) / 220cm L (8 Chairs) × 90cm W × 76cm H',
      materials: 'Matte sintered ceramic slab, powder-coated steel legs, bouclé seating',
      weight: '82 kg – 102 kg',
      warranty: '5-Year Frame Warranty',
      leadTime: 'In stock · Ready for collection or delivery',
    },
    createdAt: '2026-12-01T07:45:00.000Z',
    updatedAt: CATALOG_UPDATED_AT,
  },
  {
    id: 'prod_white_gloss_pebble_dining',
    slug: 'white-gloss-pebble-inlay-dining-set',
    name: 'White Gloss Pebble-Inlay Dining Room Set',
    category: 'Dining Furniture',
    description:
      'High-gloss pure white U-pedestal dining table featuring a tempered glass centre river pebble inlay, matched with silver-grey button-tufted dining chairs.',
    craftsmanshipStory:
      'High-back wing chairs feature silver velvet front tufting paired with textured abstract patterned reverse upholstery.',
    price: 11099,
    compareAtPrice: null,
    stock: 3,
    madeToOrder: false,
    available: true,
    featured: false,
    isNew: true,
    popularity: 90,
    images: [WA_WHITE_GLOSS_DINING],
    colors: [
      { name: 'Pure White & Dove Grey', hex: '#D0D2D6', fabric: 'High-Gloss Lacquer & Velvet' },
    ],
    sizes: STANDARD_DINING_SET_SIZES,
    specs: {
      dimensions: '180cm L (6 Chairs) / 220cm L (8 Chairs) × 100cm W × 76cm H',
      materials: 'High-gloss lacquered MDF, tempered glass centre pebble well, tufted chairs',
      weight: '95 kg – 115 kg (Complete Set)',
      warranty: '3-Year Structural Warranty',
      leadTime: 'In stock at showroom',
    },
    createdAt: '2026-12-08T07:40:00.000Z',
    updatedAt: CATALOG_UPDATED_AT,
  },
  {
    id: 'prod_black_monochrome_dining',
    slug: 'matte-black-monochrome-dining-set',
    name: 'Matte Black Monochrome Dining Room Set',
    category: 'Dining Furniture',
    description:
      'Sleek matte black rectangular dining table paired with slate-charcoal diamond-tufted dining chairs featuring bold monochrome abstract print backs.',
    craftsmanshipStory:
      'Available in both our signature glass pebble centre-inlay tabletop and continuous solid black tabletop finishes.',
    price: 11099,
    compareAtPrice: null,
    stock: 3,
    madeToOrder: false,
    available: true,
    featured: false,
    isNew: true,
    popularity: 91,
    images: [WA_BLACK_PEBBLE_DINING, WA_BLACK_SOLID_DINING],
    colors: [
      { name: 'Matte Black & Slate Velvet', hex: '#28292B', fabric: 'Satin Black Timber & Velvet' },
    ],
    sizes: STANDARD_DINING_SET_SIZES,
    specs: {
      dimensions: '180cm L (6 Chairs) / 220cm L (8 Chairs) × 100cm W × 76cm H',
      materials: 'Satin black hardwood veneer, glass pebble inlay option, plush velvet chairs',
      weight: '92 kg – 112 kg (Set)',
      warranty: '3-Year Structural Warranty',
      leadTime: 'In stock · Immediate dispatch',
    },
    createdAt: '2026-12-08T07:35:00.000Z',
    updatedAt: CATALOG_UPDATED_AT,
  },
  {
    id: 'prod_valencia_champagne_dining',
    slug: 'valencia-espresso-champagne-dining-set',
    name: 'Valencia Espresso & Champagne Dining Set',
    category: 'Dining Furniture',
    description:
      'Rich dark espresso dining table paired with warm champagne-beige button-tufted dining chairs trimmed with nickel studs and woven abstract upholstery backs.',
    craftsmanshipStory:
      'Designed for warm formal dining rooms with sculpted timber legs and deep padded chair seats.',
    price: 11099,
    compareAtPrice: null,
    stock: 2,
    madeToOrder: false,
    available: true,
    featured: false,
    isNew: true,
    popularity: 87,
    images: [WA_VALENCIA_CHAMPAGNE_DINING],
    colors: [
      { name: 'Espresso & Champagne', hex: '#D6C8B8', fabric: 'Satin Espresso Timber & Velvet' },
    ],
    sizes: STANDARD_DINING_SET_SIZES,
    specs: {
      dimensions: '180cm L (6 Chairs) / 220cm L (8 Chairs) × 100cm W × 76cm H',
      materials: 'Dark espresso hardwood frame, stud-trimmed button-tufted chairs',
      weight: '90 kg – 110 kg (Set)',
      warranty: '3-Year Structural Warranty',
      leadTime: 'In stock at 143 Transvaal Road',
    },
    createdAt: '2026-12-08T07:30:00.000Z',
    updatedAt: CATALOG_UPDATED_AT,
  },
  {
    id: 'prod_emerald_square_dining',
    slug: 'emerald-and-white-velvet-dining-set',
    name: 'Emerald & White Velvet Dining Room Set',
    category: 'Dining Furniture',
    description:
      'Crisp white dining table paired with forest-emerald button-tufted velvet chairs accented by botanical print backs and solid white timber legs.',
    craftsmanshipStory:
      'Tailored white satin framing contrasts beautifully against deep emerald velvet dining seating.',
    price: 11099,
    compareAtPrice: null,
    stock: 2,
    madeToOrder: false,
    available: true,
    featured: false,
    isNew: true,
    popularity: 86,
    images: [WA_EMERALD_SQUARE_DINING],
    colors: [
      { name: 'White & Emerald Velvet', hex: '#1B4D3E', fabric: 'Lacquered Timber & Velvet' },
    ],
    sizes: STANDARD_DINING_SET_SIZES,
    specs: {
      dimensions: '6-Seater / 8-Seater Table & Tufted Emerald Velvet Chairs',
      materials: 'White satin timber table, emerald velvet button-tufted chairs',
      weight: '84 kg – 104 kg (Set)',
      warranty: '3-Year Frame Warranty',
      leadTime: 'In stock · Ships in 3–5 working days',
    },
    createdAt: '2026-12-08T07:25:00.000Z',
    updatedAt: CATALOG_UPDATED_AT,
  },
  {
    id: 'prod_curved_chenille_dining_chairs',
    slug: 'curved-textured-chenille-dining-chairs-set',
    name: 'Curved Textured Chenille Dining Room Chairs',
    category: 'Dining Furniture',
    description:
      'Ergonomic open-back curved dining chairs upholstered in soft textured chenille on sleek gunmetal tapered legs. R 11 099 for a set of 6 chairs or R 14 999 for 8 chairs.',
    craftsmanshipStory:
      'Wrap-around kidney backrest cradles lower posture comfortably through long family dinners.',
    price: 11099,
    compareAtPrice: null,
    stock: 12,
    madeToOrder: false,
    available: true,
    featured: false,
    isNew: true,
    popularity: 88,
    images: [WA_CURVED_DINING_CHAIRS],
    colors: [
      { name: 'Sandstone Cream', hex: '#D8CEC2', fabric: 'Textured Chenille' },
      { name: 'Warm Mink Taupe', hex: '#9A908A', fabric: 'Textured Chenille' },
    ],
    sizes: [
      { label: 'Set of 6 Chairs', dimensions: '6 × 56cm W × 54cm D × 78cm H', priceDelta: 0 },
      { label: 'Set of 8 Chairs', dimensions: '8 × 56cm W × 54cm D × 78cm H', priceDelta: 3900 },
    ],
    specs: {
      dimensions: '56cm W × 54cm D × 78cm H per chair',
      materials: 'Gunmetal powder-coated steel frame, heavy textured chenille',
      weight: '7.5 kg per chair',
      warranty: '3-Year Frame Warranty',
      leadTime: 'In stock · Immediate collection or SA delivery',
    },
    createdAt: '2026-12-01T07:20:00.000Z',
    updatedAt: CATALOG_UPDATED_AT,
  },
];

export const SEED_PROMOTIONS: Promotion[] = [
  {
    id: 'promo_lokife10',
    code: 'LOKIFE10',
    title: 'Showroom Launch — 10% Off All Furniture',
    discountType: 'percentage',
    discountValue: 10,
    minOrderAmount: 2000,
    active: true,
    expiresAt: '2027-03-31',
    updatedAt: '2026-12-01T09:00:00.000Z',
  },
  {
    id: 'promo_showroom500',
    code: 'SHOWROOM500',
    title: 'R 500 Welcome Credit on Orders Over R 5 000',
    discountType: 'fixed',
    discountValue: 500,
    minOrderAmount: 5000,
    active: true,
    expiresAt: '2027-06-30',
    updatedAt: '2026-12-01T09:00:00.000Z',
  },
];

export const SEED_REVIEWS: Review[] = [
  {
    id: 'rev_1',
    customerName: 'Nomsa Khumalo',
    location: 'Sandton, Johannesburg',
    productName: 'Winged Cream Vertical-Channel Headboard (King)',
    rating: 5,
    quote:
      'Walking into our bedroom feels like checking into a boutique hotel. The vertical velvet fluting is immaculate and the headboard craftsmanship is faultless.',
    createdAt: '2026-11-18T10:00:00.000Z',
  },
  {
    id: 'rev_2',
    customerName: 'David & Claire Botha',
    location: 'Waterkloof, Pretoria',
    productName: 'Alabaster Curved Bouclé Sofa',
    rating: 5,
    quote:
      'We visited 143 Transvaal Road to feel the fabrics first and ordered our bouclé sofa the same afternoon. Delivered within a week with white-glove care.',
    createdAt: '2026-11-10T14:30:00.000Z',
  },
  {
    id: 'rev_3',
    customerName: 'Thabo Mokoena',
    location: 'Bryanston',
    productName: 'Transvaal Stud-Trimmed U-Shape Couch',
    rating: 5,
    quote:
      'Deep comfortable cushions, solid framing, and genuine warmth from the team on WhatsApp when we needed delivery scheduling advice.',
    createdAt: '2026-11-02T11:20:00.000Z',
  },
  {
    id: 'rev_4',
    customerName: 'Zanele Ndlovu',
    location: 'Bedfordview',
    productName: 'Three-Piece Chesterfield Lounge Set',
    rating: 5,
    quote:
      'The button tufting and finish quality on our Chesterfield lounge set transformed our living room completely.',
    createdAt: '2026-10-25T16:15:00.000Z',
  },
];

export const SAMPLE_ORDERS_FOR_DEMO_METRICS: Partial<Order>[] = [];
