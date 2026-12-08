import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  EmailAuthProvider,
  linkWithCredential,
  onAuthStateChanged,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
  reload,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updatePassword,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  writeBatch,
} from 'firebase/firestore';
import {
  CATALOG_SYNC_CUTOFF,
  DEFAULT_STORE_SETTINGS,
  REMOVED_LEGACY_PRODUCT_IDS,
  SEED_PRODUCTS,
  SEED_PROMOTIONS,
  SEED_REVIEWS,
} from '../data/seedCatalog';
import { auth, db, googleAuthProvider, handleFirestoreError, OperationType } from '../lib/firebase';
import { generateSafeId } from '../lib/utils';
import type {
  AnalyticsEvent,
  AnalyticsEventType,
  AppRoute,
  CartItem,
  CustomOrder,
  Enquiry,
  Order,
  Product,
  ProductCategory,
  Promotion,
  Review,
  RoutePage,
  StoreSettings,
} from '../types';

const CART_STORAGE_KEY = 'lokife_cart_v1';
const LAST_ORDER_STORAGE_KEY = 'lokife_last_order_v1';
const BOOTSTRAP_ADMIN_EMAIL = 'richardramashala6@gmail.com';

export interface ToastMessage {
  id: string;
  text: string;
  tone: 'success' | 'error' | 'info';
}

export interface ActiveOrderSession {
  orderId: string;
  orderRef: string;
  paymentSecret: string;
  customerName: string;
  email: string;
  phone: string;
  deliveryMethod: 'collection' | 'delivery';
  deliveryAddressSummary: string;
  paymentMethod: Order['paymentMethod'];
  paymentStatus: Order['paymentStatus'];
  orderStatus: Order['orderStatus'];
  subtotal: number;
  discountAmount: number;
  deliveryFee: number;
  totalAmount: number;
  promoCode?: string | null;
  items: Order['items'];
  paymentReference?: string;
  paymentGatewayNote?: string;
  proofOfPaymentName?: string;
  proofOfPaymentData?: string;
  proofOfPaymentType?: 'image' | 'pdf' | '';
  paymentSubmittedAt?: string;
  paymentDeadlineAt?: string;
  createdAt: string;
}

interface StoreContextValue {
  route: AppRoute;
  navigate: (next: AppRoute) => void;
  products: Product[];
  productsLoadedFromDb: boolean;
  promotions: Promotion[];
  reviews: Review[];
  storeSettings: StoreSettings;
  cart: CartItem[];
  cartCount: number;
  cartSubtotal: number;
  appliedPromo: Promotion | null;
  promoDiscount: number;
  isCartDrawerOpen: boolean;
  setCartDrawerOpen: (open: boolean) => void;
  addToCart: (product: Product, sizeLabel: string, colorName: string, quantity?: number, openDrawer?: boolean) => void;
  updateCartQty: (key: string, quantity: number) => void;
  removeFromCart: (key: string) => void;
  clearCart: () => void;
  applyPromoCode: (code: string) => { ok: boolean; message: string };
  removePromoCode: () => void;
  activeOrder: ActiveOrderSession | null;
  setActiveOrder: (order: ActiveOrderSession | null) => void;
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  hasPasswordProvider: boolean;
  signInAdminWithGoogle: () => Promise<void>;
  signInAdminWithEmail: (
    email: string,
    password: string
  ) => Promise<{ ok: boolean; error?: string; code?: string }>;
  sendAdminPasswordReset: (
    email: string
  ) => Promise<{ ok: boolean; error?: string; code?: string }>;
  changeAdminPassword: (
    currentPassword: string,
    newPassword: string
  ) => Promise<{ ok: boolean; error?: string; code?: string }>;
  setAdminPasswordFromGoogle: (
    newPassword: string
  ) => Promise<{ ok: boolean; error?: string; code?: string }>;
  sendAdminVerificationEmail: () => Promise<{ ok: boolean; error?: string }>;
  refreshAdminAuthUser: () => Promise<void>;
  signOutAdmin: () => Promise<void>;
  orders: Order[];
  customOrders: CustomOrder[];
  enquiries: Enquiry[];
  subscribers: Array<{ id: string; email: string; createdAt: string }>;
  analyticsEvents: AnalyticsEvent[];
  seedShowroomToFirestore: () => Promise<void>;
  trackAnalyticsEvent: (
    eventType: AnalyticsEventType,
    payload?: { productId?: string; productName?: string; category?: string; value?: number }
  ) => void;
  toasts: ToastMessage[];
  pushToast: (text: string, tone?: ToastMessage['tone']) => void;
  dismissToast: (id: string) => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

function mapFirebaseAuthError(error: unknown): { message: string; code?: string } {
  const code = (error as { code?: string })?.code;
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return {
        code,
        message: 'Incorrect email address or password. Please check your details or use Forgot Password.',
      };
    case 'auth/invalid-email':
      return { code, message: 'Please enter a valid email address.' };
    case 'auth/weak-password':
      return {
        code,
        message: 'Password is too weak. Use at least 8 characters with letters and numbers.',
      };
    case 'auth/requires-recent-login':
      return {
        code,
        message: 'Please verify your current sign-in session before changing your password.',
      };
    case 'auth/too-many-requests':
      return {
        code,
        message: 'Too many attempts. Please wait a few minutes and try again.',
      };
    case 'auth/operation-not-allowed':
      return {
        code,
        message:
          'Email/Password sign-in is not enabled yet in Firebase Console (Authentication -> Sign-in method -> Email/Password).',
      };
    case 'auth/unauthorized-domain':
      return {
        code,
        message:
          'This domain is not authorized for Google popup login yet. Use Email & Password login or add this domain under Firebase Console -> Authentication -> Settings -> Authorized domains.',
      };
    case 'auth/network-request-failed':
      return {
        code,
        message: 'Network error contacting Firebase Auth. Please check your connection and retry.',
      };
    default:
      return {
        code,
        message: error instanceof Error ? error.message : 'Authentication request failed.',
      };
  }
}

function parseHashRoute(): AppRoute {
  const raw = window.location.hash.replace(/^#/, '') || '/';
  const [pathPart, queryPart] = raw.split('?');
  const params = new URLSearchParams(queryPart || '');
  const segments = pathPart.split('/').filter(Boolean);

  if (segments.length === 0) return { page: 'home' };
  const first = segments[0] as RoutePage;

  if (first === 'shop') {
    const cat = params.get('category') as ProductCategory | 'All' | null;
    return { page: 'shop', category: cat || 'All' };
  }
  if (first === 'product' && segments[1]) {
    return { page: 'product', slug: segments[1] };
  }
  if (
    first === 'custom-order' ||
    first === 'cart' ||
    first === 'checkout' ||
    first === 'payment' ||
    first === 'order-confirmation' ||
    first === 'track-order' ||
    first === 'about' ||
    first === 'contact' ||
    first === 'admin'
  ) {
    return {
      page: first,
      orderRef: params.get('ref') || undefined,
    };
  }
  return { page: 'home' };
}

function routeToHash(route: AppRoute): string {
  switch (route.page) {
    case 'home':
      return '#/';
    case 'shop':
      return route.category && route.category !== 'All'
        ? `#/shop?category=${encodeURIComponent(route.category)}`
        : '#/shop';
    case 'product':
      return `#/product/${encodeURIComponent(route.slug || '')}`;
    case 'track-order':
      return route.orderRef
        ? `#/track-order?ref=${encodeURIComponent(route.orderRef)}`
        : '#/track-order';
    default:
      return `#/${route.page}`;
  }
}

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [route, setRoute] = useState<AppRoute>(() => parseHashRoute());
  const [dbProducts, setDbProducts] = useState<Product[]>([]);
  const [productsLoadedFromDb, setProductsLoadedFromDb] = useState(false);
  const [dbPromotions, setDbPromotions] = useState<Promotion[]>([]);
  const [dbReviews, setDbReviews] = useState<Review[]>([]);
  const [storeSettings, setStoreSettings] = useState<StoreSettings>(DEFAULT_STORE_SETTINGS);

  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem(CART_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore storage errors
    }
    return [];
  });

  const [appliedPromo, setAppliedPromo] = useState<Promotion | null>(null);
  const [isCartDrawerOpen, setCartDrawerOpen] = useState(false);
  const [activeOrder, setActiveOrderState] = useState<ActiveOrderSession | null>(() => {
    try {
      const saved =
        localStorage.getItem(LAST_ORDER_STORAGE_KEY) ||
        sessionStorage.getItem(LAST_ORDER_STORAGE_KEY);
      return saved ? (JSON.parse(saved) as ActiveOrderSession) : null;
    } catch {
      return null;
    }
  });

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authVersion, setAuthVersion] = useState(0);

  const [orders, setOrders] = useState<Order[]>([]);
  const [customOrders, setCustomOrders] = useState<CustomOrder[]>([]);
  const [enquiries, setEnquiries] = useState<Enquiry[]>([]);
  const [subscribers, setSubscribers] = useState<Array<{ id: string; email: string; createdAt: string }>>([]);
  const [analyticsEvents, setAnalyticsEvents] = useState<AnalyticsEvent[]>([]);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const pushToast = useCallback((text: string, tone: ToastMessage['tone'] = 'info') => {
    const id = generateSafeId('toast');
    setToasts((prev) => [...prev, { id, text, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const setActiveOrder = useCallback((order: ActiveOrderSession | null) => {
    setActiveOrderState(order);
    try {
      if (order) {
        const serialized = JSON.stringify(order);
        localStorage.setItem(LAST_ORDER_STORAGE_KEY, serialized);
        sessionStorage.setItem(LAST_ORDER_STORAGE_KEY, serialized);
      } else {
        localStorage.removeItem(LAST_ORDER_STORAGE_KEY);
        sessionStorage.removeItem(LAST_ORDER_STORAGE_KEY);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const navigate = useCallback((next: AppRoute) => {
    const nextHash = routeToHash(next);
    if (window.location.hash !== nextHash) {
      window.location.hash = nextHash;
    }
    setRoute(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    const onHashChange = () => {
      setRoute(parseHashRoute());
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const evaluateAdminUser = useCallback(async (nextUser: User | null): Promise<boolean> => {
    if (!nextUser) return false;
    if (nextUser.email?.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL && nextUser.emailVerified) {
      return true;
    }
    try {
      const adminDoc = await getDoc(doc(db, 'admins', nextUser.uid));
      return adminDoc.exists();
    } catch {
      return false;
    }
  }, []);

  // Auth listener & admin check
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthVersion((v) => v + 1);
      if (!nextUser) {
        setIsAdmin(false);
        setAuthReady(true);
        return;
      }

      const adminFlag = await evaluateAdminUser(nextUser);
      setIsAdmin(adminFlag);
      setAuthReady(true);
    });
    return () => unsub();
  }, [evaluateAdminUser]);

  // Public Firestore listeners
  useEffect(() => {
    const unsubProducts = onSnapshot(
      collection(db, 'products'),
      (snap) => {
        const items = snap.docs.map((d) => d.data() as Product);
        setDbProducts(items);
        setProductsLoadedFromDb(true);
      },
      (error) => {
        console.warn('Products listener warning:', error.message);
      }
    );

    const unsubPromos = onSnapshot(
      collection(db, 'promotions'),
      (snap) => {
        setDbPromotions(snap.docs.map((d) => d.data() as Promotion));
      },
      (error) => {
        console.warn('Promotions listener warning:', error.message);
      }
    );

    const unsubReviews = onSnapshot(
      collection(db, 'reviews'),
      (snap) => {
        setDbReviews(snap.docs.map((d) => d.data() as Review));
      },
      (error) => {
        console.warn('Reviews listener warning:', error.message);
      }
    );

    const unsubSettings = onSnapshot(
      doc(db, 'storeSettings', 'main'),
      (snap) => {
        if (snap.exists()) {
          const data = snap.data() as StoreSettings;
          if (!data.accountNumber || data.accountNumber === '6289 4410 782') {
            setStoreSettings({
              ...data,
              bankName: DEFAULT_STORE_SETTINGS.bankName,
              accountHolder: DEFAULT_STORE_SETTINGS.accountHolder,
              accountNumber: DEFAULT_STORE_SETTINGS.accountNumber,
              branchCode: data.branchCode || DEFAULT_STORE_SETTINGS.branchCode,
            });
          } else {
            setStoreSettings(data);
          }
        }
      },
      (error) => {
        console.warn('Settings listener warning:', error.message);
      }
    );

    return () => {
      unsubProducts();
      unsubPromos();
      unsubReviews();
      unsubSettings();
    };
  }, []);

  // Admin-only listeners
  useEffect(() => {
    if (!authReady || !isAdmin) {
      setOrders([]);
      setCustomOrders([]);
      setEnquiries([]);
      setSubscribers([]);
      setAnalyticsEvents([]);
      return;
    }

    const unsubOrders = onSnapshot(
      query(collection(db, 'orders'), orderBy('createdAt', 'desc')),
      (snap) => setOrders(snap.docs.map((d) => d.data() as Order)),
      (err) => handleFirestoreError(err, OperationType.LIST, 'orders')
    );

    const unsubCustomOrders = onSnapshot(
      query(collection(db, 'customOrders'), orderBy('createdAt', 'desc')),
      (snap) => setCustomOrders(snap.docs.map((d) => d.data() as CustomOrder)),
      (err) => handleFirestoreError(err, OperationType.LIST, 'customOrders')
    );

    const unsubEnquiries = onSnapshot(
      query(collection(db, 'enquiries'), orderBy('createdAt', 'desc')),
      (snap) => setEnquiries(snap.docs.map((d) => d.data() as Enquiry)),
      (err) => handleFirestoreError(err, OperationType.LIST, 'enquiries')
    );

    const unsubSubs = onSnapshot(
      collection(db, 'newsletterSubscribers'),
      (snap) =>
        setSubscribers(
          snap.docs.map((d) => d.data() as { id: string; email: string; createdAt: string })
        ),
      (err) => handleFirestoreError(err, OperationType.LIST, 'newsletterSubscribers')
    );

    const unsubAnalytics = onSnapshot(
      query(collection(db, 'analyticsEvents'), orderBy('createdAt', 'desc')),
      (snap) => setAnalyticsEvents(snap.docs.map((d) => d.data() as AnalyticsEvent)),
      (err) => handleFirestoreError(err, OperationType.LIST, 'analyticsEvents')
    );

    return () => {
      unsubOrders();
      unsubCustomOrders();
      unsubEnquiries();
      unsubSubs();
      unsubAnalytics();
    };
  }, [authReady, isAdmin]);

  const products = useMemo(() => {
    if (dbProducts.length === 0) return SEED_PRODUCTS;
    const removedSet = new Set(REMOVED_LEGACY_PRODUCT_IDS);
    const seedById = new Map(SEED_PRODUCTS.map((p) => [p.id, p]));

    const filteredDb = dbProducts.filter((p) => !removedSet.has(p.id));
    const dbIds = new Set(filteredDb.map((p) => p.id));

    const mergedExisting = filteredDb.map((p) => {
      const seedMatch = seedById.get(p.id);
      if (
        seedMatch &&
        (!p.updatedAt ||
          p.updatedAt < CATALOG_SYNC_CUTOFF ||
          p.images.some((img) => img.startsWith('/src/assets/images/')))
      ) {
        return seedMatch;
      }
      return p;
    });

    const missingNewSeeds = SEED_PRODUCTS.filter((p) => !dbIds.has(p.id));
    return [...mergedExisting, ...missingNewSeeds];
  }, [dbProducts]);

  const promotions = useMemo(
    () => (dbPromotions.length > 0 ? dbPromotions : SEED_PROMOTIONS),
    [dbPromotions]
  );

  const reviews = useMemo(() => {
    if (dbReviews.length === 0) return SEED_REVIEWS;
    const seedById = new Map(SEED_REVIEWS.map((r) => [r.id, r]));
    return dbReviews.map((r) => seedById.get(r.id) || r);
  }, [dbReviews]);

  const seedShowroomToFirestore = useCallback(async () => {
    if (!isAdmin) return;
    try {
      const batch = writeBatch(db);
      for (const removedId of REMOVED_LEGACY_PRODUCT_IDS) {
        batch.delete(doc(db, 'products', removedId));
      }
      for (const p of SEED_PRODUCTS) {
        batch.set(doc(db, 'products', p.id), p);
      }
      for (const promo of SEED_PROMOTIONS) {
        batch.set(doc(db, 'promotions', promo.id), promo);
      }
      for (const rev of SEED_REVIEWS) {
        batch.set(doc(db, 'reviews', rev.id), rev);
      }
      batch.set(doc(db, 'storeSettings', 'main'), DEFAULT_STORE_SETTINGS);
      await batch.commit();
      pushToast('Showroom catalog synced to database.', 'success');
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'products');
    }
  }, [isAdmin, pushToast]);

  // Auto-seed Firestore once when admin first signs in, remove legacy placeholders, and refresh stale seed items
  useEffect(() => {
    if (!authReady || !isAdmin || !productsLoadedFromDb) return;
    if (dbProducts.length === 0) {
      void seedShowroomToFirestore();
      return;
    }

    const removedSet = new Set(REMOVED_LEGACY_PRODUCT_IDS);
    const toDelete = dbProducts.filter((p) => removedSet.has(p.id));
    const dbById = new Map(dbProducts.map((p) => [p.id, p]));
    const missingSeeds = SEED_PRODUCTS.filter((p) => !dbById.has(p.id));
    const staleSeeds = SEED_PRODUCTS.filter((seedItem) => {
      const existing = dbById.get(seedItem.id);
      return (
        existing &&
        (!existing.updatedAt ||
          existing.updatedAt < CATALOG_SYNC_CUTOFF ||
          existing.images.some((img) => img.startsWith('/src/assets/images/')))
      );
    });

    if (toDelete.length === 0 && missingSeeds.length === 0 && staleSeeds.length === 0) return;

    const syncCatalogUpdates = async () => {
      try {
        const batch = writeBatch(db);
        for (const oldProd of toDelete) {
          batch.delete(doc(db, 'products', oldProd.id));
        }
        for (const p of missingSeeds) {
          batch.set(doc(db, 'products', p.id), p);
        }
        for (const seedItem of staleSeeds) {
          batch.set(doc(db, 'products', seedItem.id), seedItem);
        }
        for (const rev of SEED_REVIEWS) {
          batch.set(doc(db, 'reviews', rev.id), rev);
        }
        await batch.commit();
      } catch {
        // Non-blocking fallback: client merge still displays the clean catalog
      }
    };

    void syncCatalogUpdates();
  }, [authReady, isAdmin, productsLoadedFromDb, dbProducts, seedShowroomToFirestore]);

  // Persist cart to localStorage and keep unit prices synchronized with authoritative catalog
  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // ignore storage errors
    }
  }, [cart]);

  const resolvedCart = useMemo(() => {
    return cart.map((item) => {
      const product = products.find((p) => p.id === item.productId);
      if (!product) return item;
      const sizeObj = product.sizes.find((s) => s.label === item.sizeLabel);
      const authoritativeUnit = product.price + (sizeObj?.priceDelta || 0);
      return {
        ...item,
        name: product.name,
        image: product.images[0] || item.image,
        unitPrice: authoritativeUnit,
      };
    });
  }, [cart, products]);

  const cartCount = useMemo(
    () => resolvedCart.reduce((sum, item) => sum + item.quantity, 0),
    [resolvedCart]
  );

  const cartSubtotal = useMemo(
    () => resolvedCart.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0),
    [resolvedCart]
  );

  const promoDiscount = useMemo(() => {
    if (!appliedPromo || !appliedPromo.active) return 0;
    if (appliedPromo.minOrderAmount && cartSubtotal < appliedPromo.minOrderAmount) return 0;
    if (appliedPromo.discountType === 'percentage') {
      return Math.round((cartSubtotal * appliedPromo.discountValue) / 100);
    }
    return Math.min(cartSubtotal, Math.round(appliedPromo.discountValue));
  }, [appliedPromo, cartSubtotal]);

  const trackAnalyticsEvent = useCallback(
    (
      eventType: AnalyticsEventType,
      payload?: { productId?: string; productName?: string; category?: string; value?: number }
    ) => {
      const id = generateSafeId('evt');
      const evt: AnalyticsEvent = {
        id,
        eventType,
        ...(payload?.productId ? { productId: payload.productId } : {}),
        ...(payload?.productName ? { productName: payload.productName.slice(0, 140) } : {}),
        ...(payload?.category ? { category: payload.category.slice(0, 60) } : {}),
        ...(typeof payload?.value === 'number' && payload.value >= 0 ? { value: payload.value } : {}),
        createdAt: new Date().toISOString(),
      };
      void setDoc(doc(db, 'analyticsEvents', id), evt).catch(() => {
        // telemetry should never block shopper UX
      });
    },
    []
  );

  const addToCart = useCallback(
    (
      product: Product,
      sizeLabel: string,
      colorName: string,
      quantity = 1,
      openDrawer = true
    ) => {
      const sizeObj = product.sizes.find((s) => s.label === sizeLabel) || product.sizes[0];
      const colorObj = product.colors.find((c) => c.name === colorName) || product.colors[0];
      const unitPrice = product.price + (sizeObj?.priceDelta || 0);
      const key = `${product.id}__${sizeObj.label}__${colorObj.name}`;

      setCart((prev) => {
        const existing = prev.find((item) => item.key === key);
        if (existing) {
          return prev.map((item) =>
            item.key === key ? { ...item, quantity: item.quantity + quantity } : item
          );
        }
        return [
          ...prev,
          {
            key,
            productId: product.id,
            slug: product.slug,
            name: product.name,
            image: product.images[0] || '',
            category: product.category,
            sizeLabel: sizeObj.label,
            colorName: colorObj.name,
            colorHex: colorObj.hex,
            unitPrice,
            quantity,
          },
        ];
      });

      trackAnalyticsEvent('add_to_cart', {
        productId: product.id,
        productName: product.name,
        category: product.category,
        value: unitPrice * quantity,
      });

      if (openDrawer) {
        setCartDrawerOpen(true);
      } else {
        pushToast(`${product.name} added to your bag.`, 'success');
      }
    },
    [pushToast, trackAnalyticsEvent]
  );

  const updateCartQty = useCallback((key: string, quantity: number) => {
    if (quantity <= 0) {
      setCart((prev) => prev.filter((item) => item.key !== key));
      return;
    }
    setCart((prev) =>
      prev.map((item) => (item.key === key ? { ...item, quantity: Math.min(20, quantity) } : item))
    );
  }, []);

  const removeFromCart = useCallback((key: string) => {
    setCart((prev) => prev.filter((item) => item.key !== key));
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
    setAppliedPromo(null);
  }, []);

  const applyPromoCode = useCallback(
    (codeInput: string): { ok: boolean; message: string } => {
      const normalized = codeInput.trim().toUpperCase();
      if (!normalized) {
        return { ok: false, message: 'Enter a promo code to apply.' };
      }
      const match = promotions.find((p) => p.code.toUpperCase() === normalized);
      if (!match || !match.active) {
        return { ok: false, message: 'Promo code is invalid or no longer active.' };
      }
      if (match.expiresAt && new Date(match.expiresAt).getTime() < Date.now()) {
        return { ok: false, message: 'This promotional offer has expired.' };
      }
      if (match.minOrderAmount && cartSubtotal < match.minOrderAmount) {
        return {
          ok: false,
          message: `Minimum order of R ${match.minOrderAmount.toLocaleString('en-ZA')} required for ${match.code}.`,
        };
      }
      setAppliedPromo(match);
      return { ok: true, message: `${match.code} applied — ${match.title}` };
    },
    [promotions, cartSubtotal]
  );

  const removePromoCode = useCallback(() => {
    setAppliedPromo(null);
  }, []);

  const hasPasswordProvider = useMemo(() => {
    void authVersion;
    return Boolean(user?.providerData?.some((p) => p.providerId === 'password'));
  }, [user, authVersion]);

  const signInAdminWithGoogle = useCallback(async () => {
    try {
      await signInWithPopup(auth, googleAuthProvider);
      pushToast('Signed in successfully.', 'success');
    } catch (error) {
      const mapped = mapFirebaseAuthError(error);
      pushToast(mapped.message, 'error');
    }
  }, [pushToast]);

  const signInAdminWithEmail = useCallback(
    async (
      email: string,
      password: string
    ): Promise<{ ok: boolean; error?: string; code?: string }> => {
      const cleanEmail = email.trim();
      if (!cleanEmail || !password) {
        return { ok: false, error: 'Enter both your admin email address and password.' };
      }
      try {
        await signInWithEmailAndPassword(auth, cleanEmail, password);
        pushToast('Signed in to Lokife Control Room.', 'success');
        return { ok: true };
      } catch (error) {
        const mapped = mapFirebaseAuthError(error);
        return { ok: false, error: mapped.message, code: mapped.code };
      }
    },
    [pushToast]
  );

  const sendAdminPasswordReset = useCallback(
    async (email: string): Promise<{ ok: boolean; error?: string; code?: string }> => {
      const cleanEmail = email.trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
        return { ok: false, error: 'Please enter a valid admin email address.' };
      }
      try {
        await sendPasswordResetEmail(auth, cleanEmail);
        pushToast('Password reset link sent to your email.', 'success');
        return { ok: true };
      } catch (error) {
        const mapped = mapFirebaseAuthError(error);
        return { ok: false, error: mapped.message, code: mapped.code };
      }
    },
    [pushToast]
  );

  const changeAdminPassword = useCallback(
    async (
      currentPassword: string,
      newPassword: string
    ): Promise<{ ok: boolean; error?: string; code?: string }> => {
      const currentUser = auth.currentUser;
      if (!currentUser || !currentUser.email) {
        return { ok: false, error: 'You must be signed in to update your password.' };
      }
      if (!currentPassword) {
        return { ok: false, error: 'Enter your current password.' };
      }
      if (newPassword.length < 8) {
        return { ok: false, error: 'New password must be at least 8 characters long.' };
      }
      try {
        const cred = EmailAuthProvider.credential(currentUser.email, currentPassword);
        await reauthenticateWithCredential(currentUser, cred);
        await updatePassword(currentUser, newPassword);
        await reload(currentUser);
        setUser(auth.currentUser);
        setAuthVersion((v) => v + 1);
        pushToast('Admin password updated successfully.', 'success');
        return { ok: true };
      } catch (error) {
        const mapped = mapFirebaseAuthError(error);
        return { ok: false, error: mapped.message, code: mapped.code };
      }
    },
    [pushToast]
  );

  const setAdminPasswordFromGoogle = useCallback(
    async (newPassword: string): Promise<{ ok: boolean; error?: string; code?: string }> => {
      const currentUser = auth.currentUser;
      if (!currentUser || !currentUser.email) {
        return { ok: false, error: 'You must be signed in to set an admin password.' };
      }
      if (newPassword.length < 8) {
        return { ok: false, error: 'New password must be at least 8 characters long.' };
      }
      try {
        const cred = EmailAuthProvider.credential(currentUser.email, newPassword);
        try {
          await linkWithCredential(currentUser, cred);
        } catch (err) {
          const code = (err as { code?: string })?.code;
          if (code === 'auth/requires-recent-login') {
            await reauthenticateWithPopup(currentUser, googleAuthProvider);
            await linkWithCredential(currentUser, cred);
          } else if (code === 'auth/provider-already-linked') {
            await reauthenticateWithPopup(currentUser, googleAuthProvider);
            await updatePassword(currentUser, newPassword);
          } else {
            throw err;
          }
        }
        await reload(currentUser);
        setUser(auth.currentUser);
        setAuthVersion((v) => v + 1);
        pushToast('Password enabled! You can now log in with Email & Password.', 'success');
        return { ok: true };
      } catch (error) {
        const mapped = mapFirebaseAuthError(error);
        return { ok: false, error: mapped.message, code: mapped.code };
      }
    },
    [pushToast]
  );

  const sendAdminVerificationEmail = useCallback(async (): Promise<{
    ok: boolean;
    error?: string;
  }> => {
    const currentUser = auth.currentUser;
    if (!currentUser) {
      return { ok: false, error: 'No signed-in account found.' };
    }
    try {
      await sendEmailVerification(currentUser);
      pushToast('Verification email sent. Check your inbox and click the link.', 'success');
      return { ok: true };
    } catch (error) {
      const mapped = mapFirebaseAuthError(error);
      return { ok: false, error: mapped.message };
    }
  }, [pushToast]);

  const refreshAdminAuthUser = useCallback(async () => {
    if (!auth.currentUser) return;
    await reload(auth.currentUser);
    const refreshed = auth.currentUser;
    setUser(refreshed);
    setAuthVersion((v) => v + 1);
    const adminFlag = await evaluateAdminUser(refreshed);
    setIsAdmin(adminFlag);
    if (adminFlag) {
      pushToast('Email verified! Welcome to the Control Room.', 'success');
    } else {
      pushToast('Email is not verified yet. Please click the verification link in your inbox.', 'info');
    }
  }, [evaluateAdminUser, pushToast]);

  const signOutAdmin = useCallback(async () => {
    await signOut(auth);
    pushToast('Signed out of Lokife Studio Admin.', 'info');
  }, [pushToast]);

  // Unused import guard for deleteDoc
  void deleteDoc;

  return (
    <StoreContext.Provider
      value={{
        route,
        navigate,
        products,
        productsLoadedFromDb,
        promotions,
        reviews,
        storeSettings,
        cart: resolvedCart,
        cartCount,
        cartSubtotal,
        appliedPromo,
        promoDiscount,
        isCartDrawerOpen,
        setCartDrawerOpen,
        addToCart,
        updateCartQty,
        removeFromCart,
        clearCart,
        applyPromoCode,
        removePromoCode,
        activeOrder,
        setActiveOrder,
        user,
        authReady,
        isAdmin,
        hasPasswordProvider,
        signInAdminWithGoogle,
        signInAdminWithEmail,
        sendAdminPasswordReset,
        changeAdminPassword,
        setAdminPasswordFromGoogle,
        sendAdminVerificationEmail,
        refreshAdminAuthUser,
        signOutAdmin,
        orders,
        customOrders,
        enquiries,
        subscribers,
        analyticsEvents,
        seedShowroomToFirestore,
        trackAnalyticsEvent,
        toasts,
        pushToast,
        dismissToast,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
};

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
