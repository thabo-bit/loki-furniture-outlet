import React, { useMemo, useState } from 'react';
import { deleteDoc, doc, setDoc, updateDoc, writeBatch } from 'firebase/firestore';
import {
  AlertTriangle,
  BarChart3,
  Bell,
  CheckCircle2,
  Clock,
  Download,
  Edit3,
  Eye,
  EyeOff,
  FileText,
  KeyRound,
  LayoutDashboard,
  Lock,
  LogOut,
  Mail,
  Package,
  Plus,
  RefreshCw,
  Ruler,
  Search,
  Settings,
  ShoppingCart,
  Store,
  Tag,
  Trash2,
  Upload,
  Users,
  X,
  ZoomIn,
} from 'lucide-react';
import { AdminAnalyticsPanel } from '../components/AdminAnalyticsPanel';
import { BrandLogo } from '../components/BrandLogo';
import { useStore } from '../context/StoreContext';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { sendOrderEmailNotification, type OrderEmailEventType } from '../lib/notifications';
import {
  formatDateTimeZa,
  formatDateZa,
  formatZar,
  generateSafeId,
  resizeImageFileToDataUrl,
  slugify,
} from '../lib/utils';
import {
  ORDER_TRACKING_STAGES,
  type CustomOrder,
  type Enquiry,
  type Order,
  type OrderStatus,
  type PaymentStatus,
  type Product,
  type ProductCategory,
  type Promotion,
  type StoreSettings,
} from '../types';

type AdminTab =
  | 'overview'
  | 'analytics'
  | 'products'
  | 'orders'
  | 'custom-orders'
  | 'customers'
  | 'promotions'
  | 'settings';

export const AdminDashboardPage: React.FC = () => {
  const {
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
    navigate,
    products,
    orders,
    customOrders,
    promotions,
    enquiries,
    subscribers,
    analyticsEvents,
    storeSettings,
    seedShowroomToFirestore,
    pushToast,
  } = useStore();

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState<string>('All');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [orderUpdateNote, setOrderUpdateNote] = useState('');
  const [savingOrder, setSavingOrder] = useState(false);
  const [proofLightboxUrl, setProofLightboxUrl] = useState<string | null>(null);

  // Product modal state
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [productModalOpen, setProductModalOpen] = useState(false);

  // Promotion form state
  const [promoCode, setPromoCode] = useState('');
  const [promoTitle, setPromoTitle] = useState('');
  const [promoType, setPromoType] = useState<'percentage' | 'fixed'>('percentage');
  const [promoValue, setPromoValue] = useState(10);
  const [promoMinOrder, setPromoMinOrder] = useState(0);
  const [promoExpires, setPromoExpires] = useState('2027-06-30');

  // Settings draft
  const [settingsDraft, setSettingsDraft] = useState<StoreSettings>(storeSettings);
  const [savingSettings, setSavingSettings] = useState(false);

  // Admin Login & Forgot Password UI state
  const [loginMode, setLoginMode] = useState<'signin' | 'forgot'>('signin');
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetSent, setResetSent] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState('');

  // Admin Settings -> Change / Set Password UI state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordError, setPasswordError] = useState('');
  const [passwordSuccess, setPasswordSuccess] = useState('');

  React.useEffect(() => {
    setSettingsDraft(storeSettings);
  }, [storeSettings]);

  const pendingVerificationOrders = useMemo(
    () => orders.filter((o) => o.paymentStatus === 'Pending Verification'),
    [orders]
  );

  const overdueUnpaidOrders = useMemo(() => {
    const nowMs = Date.now();
    return orders.filter(
      (o) =>
        o.paymentStatus === 'Pending' &&
        o.orderStatus === 'Payment Pending' &&
        o.paymentDeadlineAt &&
        new Date(o.paymentDeadlineAt).getTime() < nowMs
    );
  }, [orders]);

  // Metrics
  const kpis = useMemo(() => {
    const activeOrders = orders.filter(
      (o) => o.orderStatus !== 'Cancelled' && o.orderStatus !== 'Expired'
    );
    const totalSales = activeOrders.reduce((sum, o) => sum + o.totalAmount, 0);
    const pendingOrders = activeOrders.filter((o) => o.orderStatus !== 'Completed').length;
    const completedOrders = activeOrders.filter((o) => o.orderStatus === 'Completed').length;
    const pendingPayments = activeOrders.filter(
      (o) => o.paymentStatus === 'Pending' || o.paymentStatus === 'Pending Verification'
    ).length;
    const lowStock = products.filter((p) => !p.madeToOrder && p.stock <= 3).length;
    return {
      totalSales,
      totalOrders: orders.length,
      pendingOrders,
      completedOrders,
      pendingPayments,
      totalProducts: products.length,
      lowStock,
    };
  }, [orders, products]);

  // Aggregated customers directory from orders
  const customers = useMemo(() => {
    const map = new Map<
      string,
      {
        name: string;
        email: string;
        phone: string;
        orderCount: number;
        totalSpent: number;
        lastOrderAt: string;
        orders: Order[];
      }
    >();
    orders.forEach((o) => {
      const key = o.email.toLowerCase();
      const prev = map.get(key);
      if (!prev) {
        map.set(key, {
          name: o.customerName,
          email: o.email,
          phone: o.phone,
          orderCount: 1,
          totalSpent: o.totalAmount,
          lastOrderAt: o.createdAt,
          orders: [o],
        });
      } else {
        prev.orderCount += 1;
        prev.totalSpent += o.totalAmount;
        prev.orders.push(o);
        if (o.createdAt > prev.lastOrderAt) prev.lastOrderAt = o.createdAt;
      }
    });
    return Array.from(map.values()).sort((a, b) => b.totalSpent - a.totalSpent);
  }, [orders]);

  const filteredOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    return orders.filter((o) => {
      if (orderStatusFilter !== 'All' && o.orderStatus !== orderStatusFilter) return false;
      if (!q) return true;
      return (
        o.orderRef.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.email.toLowerCase().includes(q)
      );
    });
  }, [orders, orderSearch, orderStatusFilter]);

  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8F6F2]">
        <p className="text-sm text-[#1E1E1C]/65">Loading Lokife Studio Control Room...</p>
      </div>
    );
  }

  const handleEmailSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthLoading(true);
    try {
      const res = await signInAdminWithEmail(loginEmail, loginPassword);
      if (!res.ok) {
        setAuthError(res.error || 'Unable to sign in.');
      } else {
        setLoginPassword('');
      }
    } finally {
      setAuthLoading(false);
    }
  };

  const handleForgotPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setResetSent(false);
    setAuthLoading(true);
    try {
      const targetEmail = (resetEmail || loginEmail).trim();
      const res = await sendAdminPasswordReset(targetEmail);
      if (!res.ok) {
        setAuthError(res.error || 'Unable to send password reset email.');
      } else {
        setResetSent(true);
      }
    } finally {
      setAuthLoading(false);
    }
  };

  if (!user || !isAdmin) {
    return (
      <div className="min-h-screen bg-[#F8F6F2] flex items-center justify-center px-4 py-16">
        <div className="max-w-md w-full bg-white border border-[#1E1E1C]/12 rounded-2xl p-8 shadow-xs space-y-5">
          <div className="text-center space-y-2">
            <BrandLogo className="w-36 mx-auto" />
            <div className="w-9 h-9 rounded-lg bg-[#EFECE6] text-[#6E7F29] flex items-center justify-center mx-auto">
              {loginMode === 'forgot' ? (
                <KeyRound className="w-4 h-4" />
              ) : (
                <Lock className="w-4 h-4" />
              )}
            </div>
            <h1 className="font-serif text-2xl font-medium text-[#1E1E1C]">
              {loginMode === 'forgot' ? 'Reset Admin Password' : 'Owner Control Room'}
            </h1>
            <p className="text-sm text-[#1E1E1C]/70 leading-relaxed">
              {loginMode === 'forgot'
                ? 'Enter your authorized admin email address and we will send a secure password reset link.'
                : 'Sign in with your admin email & password or authorized Google account to manage orders, products, and EFT verification.'}
            </p>
          </div>

          {user && !isAdmin && !user.emailVerified && (
            <div className="p-4 rounded-xl bg-[#EFECE6] border border-[#D4A359] text-xs text-[#1E1E1C] space-y-3">
              <p>
                Signed in as <strong>{user.email}</strong>, but this email address is not verified
                yet. Verify your email to unlock admin access.
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => void sendAdminVerificationEmail()}
                  className="px-3 py-1.5 bg-[#6E7F29] text-white font-medium rounded-lg hover:bg-[#5c6b21] cursor-pointer"
                >
                  Send Verification Email
                </button>
                <button
                  type="button"
                  onClick={() => void refreshAdminAuthUser()}
                  className="px-3 py-1.5 bg-white border border-[#1E1E1C]/20 font-medium rounded-lg hover:bg-[#F8F6F2] cursor-pointer"
                >
                  I’ve Verified — Refresh
                </button>
              </div>
            </div>
          )}

          {user && !isAdmin && user.emailVerified && (
            <div className="p-3.5 rounded-lg bg-[#B84A14]/10 border border-[#B84A14]/30 text-xs text-[#B84A14]">
              Signed in as <strong>{user.email}</strong>, which does not have store admin
              permissions. Sign in with an authorized admin account below.
            </div>
          )}

          {authError && (
            <div className="p-3.5 rounded-lg bg-[#B84A14]/10 border border-[#B84A14]/30 text-xs text-[#B84A14]">
              {authError}
            </div>
          )}

          {loginMode === 'signin' ? (
            <form onSubmit={handleEmailSignIn} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#1E1E1C]/80 mb-1.5">
                  Admin Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#1E1E1C]/45 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    autoComplete="email"
                    value={loginEmail}
                    onChange={(e) => {
                      setLoginEmail(e.target.value);
                      setAuthError('');
                    }}
                    placeholder="owner@lokife.co.za"
                    className="w-full pl-10 pr-3.5 py-2.5 bg-[#F8F6F2] border border-[#1E1E1C]/15 rounded-lg text-sm focus:outline-none focus:border-[#6E7F29]"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-medium text-[#1E1E1C]/80">Password</label>
                  <button
                    type="button"
                    onClick={() => {
                      setResetEmail(loginEmail);
                      setAuthError('');
                      setResetSent(false);
                      setLoginMode('forgot');
                    }}
                    className="text-xs font-medium text-[#6E7F29] hover:underline cursor-pointer"
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="relative">
                  <input
                    type={showLoginPassword ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    value={loginPassword}
                    onChange={(e) => {
                      setLoginPassword(e.target.value);
                      setAuthError('');
                    }}
                    placeholder="Enter your admin password"
                    className="w-full pl-3.5 pr-10 py-2.5 bg-[#F8F6F2] border border-[#1E1E1C]/15 rounded-lg text-sm focus:outline-none focus:border-[#6E7F29]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowLoginPassword((v) => !v)}
                    aria-label={showLoginPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#1E1E1C]/50 hover:text-[#1E1E1C] cursor-pointer"
                  >
                    {showLoginPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={authLoading}
                className="w-full py-3 px-5 bg-[#6E7F29] text-white text-sm font-medium rounded-lg hover:bg-[#5c6b21] disabled:opacity-60 transition-colors cursor-pointer"
              >
                {authLoading ? 'Signing In...' : 'Sign In with Email & Password'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleForgotPasswordSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#1E1E1C]/80 mb-1.5">
                  Admin Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#1E1E1C]/45 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    autoComplete="email"
                    value={resetEmail}
                    onChange={(e) => {
                      setResetEmail(e.target.value);
                      setAuthError('');
                    }}
                    placeholder="owner@lokife.co.za"
                    className="w-full pl-10 pr-3.5 py-2.5 bg-[#F8F6F2] border border-[#1E1E1C]/15 rounded-lg text-sm focus:outline-none focus:border-[#6E7F29]"
                  />
                </div>
              </div>

              {resetSent && (
                <div className="p-3.5 rounded-lg bg-[#6E7F29]/12 border border-[#6E7F29]/30 text-xs text-[#1E1E1C] flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#6E7F29] shrink-0 mt-0.5" />
                  <span>
                    Password reset link sent to <strong>{resetEmail}</strong>. Check your inbox (and
                    spam folder), set a new password, then return here to sign in.
                  </span>
                </div>
              )}

              <button
                type="submit"
                disabled={authLoading}
                className="w-full py-3 px-5 bg-[#6E7F29] text-white text-sm font-medium rounded-lg hover:bg-[#5c6b21] disabled:opacity-60 transition-colors cursor-pointer"
              >
                {authLoading ? 'Sending Reset Link...' : 'Send Password Reset Email'}
              </button>

              <button
                type="button"
                onClick={() => {
                  setAuthError('');
                  setLoginMode('signin');
                }}
                className="w-full py-2 text-xs font-medium text-[#1E1E1C]/75 hover:text-[#1E1E1C] cursor-pointer"
              >
                Back to Email &amp; Password Sign In
              </button>
            </form>
          )}

          <div className="relative py-1">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t border-[#1E1E1C]/12" />
            </div>
            <div className="relative flex justify-center text-[11px] uppercase tracking-wider">
              <span className="bg-white px-2.5 text-[#1E1E1C]/50">or</span>
            </div>
          </div>

          <div className="space-y-2.5">
            <button
              type="button"
              onClick={() => void signInAdminWithGoogle()}
              className="w-full py-2.5 px-5 border border-[#1E1E1C]/20 bg-[#F8F6F2] text-[#1E1E1C] text-sm font-medium rounded-lg hover:bg-[#EFECE6] transition-colors cursor-pointer"
            >
              Sign in with Google
            </button>
            {user && (
              <button
                type="button"
                onClick={() => void signOutAdmin()}
                className="w-full py-2 px-4 border border-[#1E1E1C]/15 text-xs font-medium rounded-lg hover:bg-[#EFECE6] cursor-pointer"
              >
                Sign Out Current Account
              </button>
            )}
            <button
              type="button"
              onClick={() => navigate({ page: 'home' })}
              className="w-full py-2 text-xs text-[#1E1E1C]/65 hover:text-[#1E1E1C] cursor-pointer"
            >
              Return to Public Showroom
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Order Update Helper (updates order + both SHA-256 tracking projections atomically + sends email)
  const handleAdminUpdateOrder = async (
    order: Order,
    nextOrderStatus: OrderStatus,
    nextPaymentStatus: PaymentStatus,
    customNote?: string,
    emailEvent?: OrderEmailEventType
  ) => {
    setSavingOrder(true);
    try {
      const now = new Date().toISOString();
      const note =
        customNote?.trim() ||
        orderUpdateNote.trim() ||
        `Order updated to "${nextOrderStatus}" (${nextPaymentStatus}).`;

      const orderPatch: Record<string, unknown> = {
        orderStatus: nextOrderStatus,
        paymentStatus: nextPaymentStatus,
        latestUpdate: note,
        updatedAt: now,
      };
      if (nextPaymentStatus === 'Paid' && !order.paymentVerifiedAt) {
        orderPatch.paymentVerifiedAt = now;
      }

      const batch = writeBatch(db);
      batch.update(doc(db, 'orders', order.id), orderPatch);

      const trackingPatch = {
        orderStatus: nextOrderStatus,
        paymentStatus: nextPaymentStatus,
        latestUpdate: note,
        updatedAt: now,
      };

      batch.update(doc(db, 'orderTracking', order.emailTrackingHash), trackingPatch);
      if (order.phoneTrackingHash && order.phoneTrackingHash !== order.emailTrackingHash) {
        batch.update(doc(db, 'orderTracking', order.phoneTrackingHash), trackingPatch);
      }
      await batch.commit();

      if (selectedOrder?.id === order.id) {
        setSelectedOrder({
          ...order,
          orderStatus: nextOrderStatus,
          paymentStatus: nextPaymentStatus,
          paymentVerifiedAt:
            nextPaymentStatus === 'Paid' ? order.paymentVerifiedAt || now : order.paymentVerifiedAt,
          latestUpdate: note,
          updatedAt: now,
        });
      }
      setOrderUpdateNote('');

      const resolvedEmailEvent: OrderEmailEventType =
        emailEvent ||
        (nextOrderStatus === 'Expired'
          ? 'order_expired'
          : nextOrderStatus === 'Cancelled'
            ? 'order_cancelled'
            : 'status_update');

      void sendOrderEmailNotification({
        eventType: resolvedEmailEvent,
        orderRef: order.orderRef,
        customerName: order.customerName,
        customerEmail: order.email,
        customerPhone: order.phone,
        totalAmountZar: order.totalAmount,
        orderStatus: nextOrderStatus,
        paymentStatus: nextPaymentStatus,
        latestUpdate: note,
        storeSettings,
      });

      pushToast(`Order ${order.orderRef} updated & customer emailed.`, 'success');
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `orders/${order.id}`);
    } finally {
      setSavingOrder(false);
    }
  };

  const handleExpireOverdueOrders = async () => {
    if (overdueUnpaidOrders.length === 0) return;
    setSavingOrder(true);
    try {
      const now = new Date().toISOString();
      for (const order of overdueUnpaidOrders) {
        const note = 'Order expired because EFT payment was not received within 48 hours.';
        const batch = writeBatch(db);
        batch.update(doc(db, 'orders', order.id), {
          orderStatus: 'Expired',
          paymentStatus: 'Expired',
          latestUpdate: note,
          updatedAt: now,
        });
        batch.update(doc(db, 'orderTracking', order.emailTrackingHash), {
          orderStatus: 'Expired',
          paymentStatus: 'Expired',
          latestUpdate: note,
          updatedAt: now,
        });
        if (order.phoneTrackingHash && order.phoneTrackingHash !== order.emailTrackingHash) {
          batch.update(doc(db, 'orderTracking', order.phoneTrackingHash), {
            orderStatus: 'Expired',
            paymentStatus: 'Expired',
            latestUpdate: note,
            updatedAt: now,
          });
        }
        await batch.commit();

        void sendOrderEmailNotification({
          eventType: 'order_expired',
          orderRef: order.orderRef,
          customerName: order.customerName,
          customerEmail: order.email,
          customerPhone: order.phone,
          totalAmountZar: order.totalAmount,
          orderStatus: 'Expired',
          paymentStatus: 'Expired',
          latestUpdate: note,
          storeSettings,
        });
      }
      pushToast(`Marked ${overdueUnpaidOrders.length} overdue order(s) as Expired.`, 'info');
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, 'orders');
    } finally {
      setSavingOrder(false);
    }
  };

  const handleDeleteProduct = async (product: Product) => {
    try {
      await deleteDoc(doc(db, 'products', product.id));
      pushToast(`${product.name} removed from showroom.`, 'info');
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `products/${product.id}`);
    }
  };

  const handleCreatePromo = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = promoCode.trim().toUpperCase();
    if (cleanCode.length < 2 || promoTitle.trim().length < 2 || promoValue <= 0) {
      pushToast('Enter a valid promo code, title, and discount value.', 'error');
      return;
    }
    const id = generateSafeId('promo');
    const newPromo: Promotion = {
      id,
      code: cleanCode,
      title: promoTitle.trim(),
      discountType: promoType,
      discountValue: Number(promoValue),
      minOrderAmount: Number(promoMinOrder) || 0,
      active: true,
      expiresAt: promoExpires,
      updatedAt: new Date().toISOString(),
    };
    try {
      await setDoc(doc(db, 'promotions', id), newPromo);
      setPromoCode('');
      setPromoTitle('');
      pushToast(`Promo code ${cleanCode} created.`, 'success');
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `promotions/${id}`);
    }
  };

  const handleTogglePromo = async (promo: Promotion) => {
    try {
      await updateDoc(doc(db, 'promotions', promo.id), {
        active: !promo.active,
        updatedAt: new Date().toISOString(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `promotions/${promo.id}`);
    }
  };

  const handleDeletePromo = async (promoId: string) => {
    try {
      await deleteDoc(doc(db, 'promotions', promoId));
      pushToast('Promotion deleted.', 'info');
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `promotions/${promoId}`);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      await setDoc(doc(db, 'storeSettings', 'main'), {
        ...settingsDraft,
        localDeliveryFee: Number(settingsDraft.localDeliveryFee) || 0,
        freeDeliveryThreshold: Number(settingsDraft.freeDeliveryThreshold) || 0,
        updatedAt: new Date().toISOString(),
      });
      pushToast('Showroom store settings saved.', 'success');
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'storeSettings/main');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleUpdateAdminPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError('');
    setPasswordSuccess('');

    if (newPassword.length < 8) {
      setPasswordError('New password must be at least 8 characters long.');
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setPasswordError('New password and confirmation do not match.');
      return;
    }

    setPasswordSaving(true);
    try {
      const res = hasPasswordProvider
        ? await changeAdminPassword(currentPassword, newPassword)
        : await setAdminPasswordFromGoogle(newPassword);

      if (!res.ok) {
        setPasswordError(res.error || 'Unable to update password.');
      } else {
        setCurrentPassword('');
        setNewPassword('');
        setConfirmNewPassword('');
        setPasswordSuccess(
          hasPasswordProvider
            ? 'Your admin password has been updated.'
            : 'Email & password sign-in is now enabled on your admin account.'
        );
      }
    } finally {
      setPasswordSaving(false);
    }
  };

  const handleSendSettingsResetEmail = async () => {
    if (!user?.email) return;
    setPasswordError('');
    setPasswordSuccess('');
    setPasswordSaving(true);
    try {
      const res = await sendAdminPasswordReset(user.email);
      if (!res.ok) {
        setPasswordError(res.error || 'Unable to send password reset email.');
      } else {
        setPasswordSuccess(`Password reset email sent to ${user.email}.`);
      }
    } finally {
      setPasswordSaving(false);
    }
  };

  const handleUpdateEnquiryStatus = async (enq: Enquiry, status: Enquiry['status']) => {
    try {
      await updateDoc(doc(db, 'enquiries', enq.id), { status });
      pushToast(`Enquiry marked ${status}.`, 'success');
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `enquiries/${enq.id}`);
    }
  };

  const handleUpdateCustomOrderStatus = async (
    custom: CustomOrder,
    status: CustomOrder['status']
  ) => {
    try {
      await updateDoc(doc(db, 'customOrders', custom.id), {
        status,
        updatedAt: new Date().toISOString(),
      });
      pushToast(`Custom commission ${custom.customRef} marked ${status}.`, 'success');
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `customOrders/${custom.id}`);
    }
  };

  const navItems: Array<{ id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'analytics', label: 'Analytics', icon: BarChart3 },
    { id: 'products', label: 'Products', icon: Package },
    { id: 'orders', label: 'Orders', icon: ShoppingCart },
    { id: 'custom-orders', label: 'Custom Orders', icon: Ruler },
    { id: 'customers', label: 'Customers', icon: Users },
    { id: 'promotions', label: 'Promotions', icon: Tag },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#F8F6F2] text-[#1E1E1C]">
      {/* Sidebar */}
      <aside className="lg:w-64 bg-[#1E1E1C] text-[#F8F6F2] shrink-0 flex flex-col justify-between border-r border-[#1E1E1C]">
        <div>
          <div className="px-6 py-5 border-b border-white/10">
            <div className="inline-flex items-center rounded-lg bg-[#F8F6F2] px-2.5 py-1.5">
              <BrandLogo className="w-28" />
            </div>
            <p className="text-[11px] text-[#D4A359] mt-2">Studio Control Room</p>
          </div>
          <nav className="p-3 flex lg:flex-col gap-1 overflow-x-auto">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-[#6E7F29] text-white'
                      : 'text-white/70 hover:bg-white/8 hover:text-white'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </span>
                  {item.id === 'orders' && pendingVerificationOrders.length > 0 && (
                    <span className="px-1.5 py-0.5 text-[10px] font-mono font-bold rounded-full bg-[#D4A359] text-[#1E1E1C]">
                      {pendingVerificationOrders.length}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="hidden lg:block p-4 border-t border-white/10 space-y-2 text-xs">
          <p className="text-white/60 truncate">{user.email}</p>
          <button
            type="button"
            onClick={() => navigate({ page: 'home' })}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-lg bg-white/8 hover:bg-white/15 text-white cursor-pointer"
          >
            <Store className="w-3.5 h-3.5" />
            <span>View Storefront</span>
          </button>
          <button
            type="button"
            onClick={() => void signOutAdmin()}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-white/70 hover:text-white cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="bg-white border-b border-[#1E1E1C]/10 px-6 py-4 flex items-center justify-between gap-4">
          <div className="text-sm text-[#1E1E1C]/65">
            <span>Lokife Admin</span>
            <span className="mx-2">/</span>
            <span className="text-[#1E1E1C] font-medium capitalize">{activeTab}</span>
          </div>
          <div className="flex items-center gap-3">
            {pendingVerificationOrders.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setSelectedOrder(pendingVerificationOrders[0]);
                  setActiveTab('orders');
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#D4A359]/20 border border-[#D4A359]/50 text-[#1E1E1C] rounded-lg text-xs font-medium hover:bg-[#D4A359]/30 cursor-pointer"
              >
                <Bell className="w-3.5 h-3.5 text-[#B84A14]" />
                <span>
                  {pendingVerificationOrders.length} Proof
                  {pendingVerificationOrders.length > 1 ? 's' : ''} to Verify
                </span>
              </button>
            )}
            <button
              type="button"
              onClick={() => void seedShowroomToFirestore()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#1E1E1C]/15 rounded-lg text-xs font-medium hover:bg-[#EFECE6] cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Sync Catalog</span>
            </button>
            <button
              type="button"
              onClick={() => navigate({ page: 'home' })}
              className="lg:hidden px-3 py-1.5 bg-[#1E1E1C] text-white rounded-lg text-xs font-medium cursor-pointer"
            >
              Storefront
            </button>
          </div>
        </header>

        <main className="p-6 lg:p-8 flex-1 space-y-8 max-w-7xl w-full mx-auto">
          {/* Payment Verification Alert Banner */}
          {pendingVerificationOrders.length > 0 && (
            <div className="bg-[#EFECE6] border border-[#D4A359] rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <Bell className="w-5 h-5 text-[#B84A14] shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-[#1E1E1C]">
                    {pendingVerificationOrders.length} EFT Payment Proof
                    {pendingVerificationOrders.length > 1 ? 's' : ''} Submitted for Bank
                    Verification
                  </p>
                  <p className="text-xs text-[#1E1E1C]/70 mt-0.5">
                    Latest submission: <strong>{pendingVerificationOrders[0].orderRef}</strong> (
                    {pendingVerificationOrders[0].customerName} ·{' '}
                    {formatZar(pendingVerificationOrders[0].totalAmount)})
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSelectedOrder(pendingVerificationOrders[0]);
                  setActiveTab('orders');
                }}
                className="px-4 py-2 bg-[#6E7F29] text-white text-xs font-medium rounded-lg hover:bg-[#5c6b21] cursor-pointer shrink-0 self-start sm:self-auto"
              >
                Inspect &amp; Verify Proof
              </button>
            </div>
          )}

          {/* OVERVIEW */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-7 gap-3.5">
                {[
                  { label: 'Total Sales', value: formatZar(kpis.totalSales) },
                  { label: 'Total Orders', value: String(kpis.totalOrders) },
                  { label: 'Pending Orders', value: String(kpis.pendingOrders) },
                  { label: 'Completed', value: String(kpis.completedOrders) },
                  { label: 'Pending Payments', value: String(kpis.pendingPayments), warn: kpis.pendingPayments > 0 },
                  { label: 'Products', value: String(kpis.totalProducts) },
                  { label: 'Low Stock (≤3)', value: String(kpis.lowStock), warn: kpis.lowStock > 0 },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className="bg-white border border-[#1E1E1C]/10 rounded-xl p-4"
                  >
                    <p className="text-[11px] uppercase tracking-wider text-[#1E1E1C]/55 mb-1.5">
                      {stat.label}
                    </p>
                    <p
                      className={`font-mono text-lg font-semibold tabular-nums ${
                        stat.warn ? 'text-[#B84A14]' : 'text-[#1E1E1C]'
                      }`}
                    >
                      {stat.value}
                    </p>
                  </div>
                ))}
              </div>

              <AdminAnalyticsPanel
                orders={orders}
                products={products}
                analyticsEvents={analyticsEvents}
                subscribersCount={subscribers.length}
                enquiries={enquiries}
              />

              {/* Recent Orders Feed */}
              <div className="bg-white border border-[#1E1E1C]/10 rounded-xl overflow-hidden">
                <div className="px-6 py-4 border-b border-[#1E1E1C]/8 flex items-center justify-between">
                  <h2 className="font-serif text-lg font-medium">Recent Orders</h2>
                  <button
                    type="button"
                    onClick={() => setActiveTab('orders')}
                    className="text-xs font-medium text-[#6E7F29] hover:underline cursor-pointer"
                  >
                    Manage All Orders
                  </button>
                </div>
                {orders.length === 0 ? (
                  <p className="p-8 text-center text-sm text-[#1E1E1C]/60">
                    No customer orders recorded yet. Orders placed via checkout appear here in real
                    time.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead className="bg-[#EFECE6]/70 text-xs text-[#1E1E1C]/65 text-left">
                        <tr>
                          <th className="px-5 py-3 font-medium">Reference</th>
                          <th className="px-5 py-3 font-medium">Customer</th>
                          <th className="px-5 py-3 font-medium">Payment</th>
                          <th className="px-5 py-3 font-medium">Stage</th>
                          <th className="px-5 py-3 font-medium text-right">Total</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#1E1E1C]/8">
                        {orders.slice(0, 6).map((o) => (
                          <tr
                            key={o.id}
                            onClick={() => {
                              setSelectedOrder(o);
                              setActiveTab('orders');
                            }}
                            className="hover:bg-[#F8F6F2] cursor-pointer"
                          >
                            <td className="px-5 py-3 font-mono text-xs font-semibold">
                              {o.orderRef}
                            </td>
                            <td className="px-5 py-3">{o.customerName}</td>
                            <td className="px-5 py-3 text-xs">{o.paymentStatus}</td>
                            <td className="px-5 py-3 text-xs font-medium text-[#6E7F29]">
                              {o.orderStatus}
                            </td>
                            <td className="px-5 py-3 text-right font-mono tabular-nums font-medium">
                              {formatZar(o.totalAmount)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ANALYTICS */}
          {activeTab === 'analytics' && (
            <AdminAnalyticsPanel
              orders={orders}
              products={products}
              analyticsEvents={analyticsEvents}
              subscribersCount={subscribers.length}
              enquiries={enquiries}
            />
          )}

          {/* PRODUCTS */}
          {activeTab === 'products' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="font-serif text-2xl font-medium">Product & Inventory Manager</h2>
                  <p className="text-xs text-[#1E1E1C]/65">
                    Changes publish instantly to the public showroom catalogue
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setEditingProduct(null);
                    setProductModalOpen(true);
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#6E7F29] text-white text-sm font-medium rounded-lg hover:bg-[#5c6b21] cursor-pointer self-start"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Product</span>
                </button>
              </div>

              <div className="bg-white border border-[#1E1E1C]/10 rounded-xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-[#EFECE6]/70 text-xs text-[#1E1E1C]/65 text-left">
                      <tr>
                        <th className="px-5 py-3 font-medium">Product</th>
                        <th className="px-5 py-3 font-medium">Category</th>
                        <th className="px-5 py-3 font-medium text-right">Price</th>
                        <th className="px-5 py-3 font-medium text-right">Stock</th>
                        <th className="px-5 py-3 font-medium">Status</th>
                        <th className="px-5 py-3 font-medium text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#1E1E1C]/8">
                      {products.map((p) => (
                        <tr key={p.id} className="hover:bg-[#F8F6F2]">
                          <td className="px-5 py-3">
                            <div className="flex items-center gap-3">
                              <img
                                src={p.images[0]}
                                alt={p.name}
                                referrerPolicy="no-referrer"
                                className="w-11 h-9 rounded object-cover bg-[#EFECE6]"
                              />
                              <div>
                                <p className="font-medium text-[#1E1E1C]">{p.name}</p>
                                <p className="text-[11px] text-[#1E1E1C]/55">
                                  {p.featured ? 'Featured on Home' : 'Standard Listing'}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="px-5 py-3 text-xs">{p.category}</td>
                          <td className="px-5 py-3 text-right font-mono tabular-nums">
                            <span>{formatZar(p.price)}</span>
                            {p.compareAtPrice && (
                              <span className="block text-[11px] text-[#1E1E1C]/45 line-through">
                                {formatZar(p.compareAtPrice)}
                              </span>
                            )}
                          </td>
                          <td className="px-5 py-3 text-right font-mono tabular-nums">
                            {p.madeToOrder ? (
                              <span className="text-xs text-[#6E7F29]">Made to Order</span>
                            ) : (
                              <span className={p.stock <= 3 ? 'text-[#B84A14] font-semibold' : ''}>
                                {p.stock}
                              </span>
                            )}
                          </td>
                          <td className="px-5 py-3 text-xs">
                            {p.available ? 'Available' : 'Hidden'}
                          </td>
                          <td className="px-5 py-3 text-right">
                            <div className="inline-flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingProduct(p);
                                  setProductModalOpen(true);
                                }}
                                aria-label={`Edit ${p.name}`}
                                className="p-1.5 rounded hover:bg-[#EFECE6] cursor-pointer"
                              >
                                <Edit3 className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleDeleteProduct(p)}
                                aria-label={`Delete ${p.name}`}
                                className="p-1.5 rounded hover:bg-[#B84A14]/10 text-[#B84A14] cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ORDERS */}
          {activeTab === 'orders' && (
            <div className="space-y-6">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <h2 className="font-serif text-2xl font-medium">Order &amp; Payment Verification</h2>
                <div className="flex flex-wrap items-center gap-3">
                  {overdueUnpaidOrders.length > 0 && (
                    <button
                      type="button"
                      disabled={savingOrder}
                      onClick={() => void handleExpireOverdueOrders()}
                      className="inline-flex items-center gap-1.5 px-3 py-2 bg-[#B84A14]/12 border border-[#B84A14]/30 text-[#B84A14] text-xs font-medium rounded-lg hover:bg-[#B84A14]/20 cursor-pointer"
                    >
                      <Clock className="w-3.5 h-3.5" />
                      <span>Expire {overdueUnpaidOrders.length} Overdue</span>
                    </button>
                  )}
                  <div className="relative">
                    <Search className="w-4 h-4 text-[#1E1E1C]/45 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="search"
                      value={orderSearch}
                      onChange={(e) => setOrderSearch(e.target.value)}
                      placeholder="Search ref or customer..."
                      className="pl-9 pr-3 py-2 bg-white border border-[#1E1E1C]/15 rounded-lg text-xs"
                    />
                  </div>
                  <select
                    value={orderStatusFilter}
                    onChange={(e) => setOrderStatusFilter(e.target.value)}
                    className="px-3 py-2 bg-white border border-[#1E1E1C]/15 rounded-lg text-xs"
                  >
                    <option value="All">All Stages</option>
                    {[...ORDER_TRACKING_STAGES, 'Expired' as const, 'Cancelled' as const].map(
                      (st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      )
                    )}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                <div className="lg:col-span-7 bg-white border border-[#1E1E1C]/10 rounded-xl overflow-hidden">
                  {filteredOrders.length === 0 ? (
                    <p className="p-10 text-center text-sm text-[#1E1E1C]/60">
                      No orders match your filter.
                    </p>
                  ) : (
                    <div className="divide-y divide-[#1E1E1C]/8">
                      {filteredOrders.map((o) => {
                        const isWaitingVerify = o.paymentStatus === 'Pending Verification';
                        const isOverdue =
                          o.paymentStatus === 'Pending' &&
                          o.orderStatus === 'Payment Pending' &&
                          Boolean(o.paymentDeadlineAt) &&
                          new Date(o.paymentDeadlineAt as string).getTime() < Date.now();
                        return (
                          <button
                            key={o.id}
                            type="button"
                            onClick={() => setSelectedOrder(o)}
                            className={`w-full p-4 text-left flex items-center justify-between gap-4 hover:bg-[#F8F6F2] transition-colors cursor-pointer ${
                              selectedOrder?.id === o.id ? 'bg-[#EFECE6]/70' : ''
                            }`}
                          >
                            <div>
                              <div className="flex flex-wrap items-center gap-2">
                                <p className="font-mono text-xs font-semibold text-[#1E1E1C]">
                                  {o.orderRef}
                                </p>
                                {isWaitingVerify && (
                                  <span className="px-2 py-0.5 rounded bg-[#D4A359]/25 text-[#8A5A00] text-[10px] font-semibold">
                                    Verify Proof
                                  </span>
                                )}
                                {isOverdue && (
                                  <span className="px-2 py-0.5 rounded bg-[#B84A14]/15 text-[#B84A14] text-[10px] font-semibold">
                                    Overdue
                                  </span>
                                )}
                              </div>
                              <p className="text-sm font-medium mt-0.5">{o.customerName}</p>
                              <p className="text-xs text-[#1E1E1C]/60">
                                {formatDateZa(o.createdAt)} · Manual EFT ·{' '}
                                <span
                                  className={
                                    o.paymentStatus === 'Paid'
                                      ? 'text-[#6E7F29] font-medium'
                                      : 'text-[#B84A14] font-medium'
                                  }
                                >
                                  {o.paymentStatus}
                                </span>
                              </p>
                            </div>
                            <div className="text-right">
                              <p className="font-mono text-sm font-semibold tabular-nums">
                                {formatZar(o.totalAmount)}
                              </p>
                              <p
                                className={`text-xs mt-0.5 ${
                                  o.orderStatus === 'Expired' || o.orderStatus === 'Cancelled'
                                    ? 'text-[#B84A14]'
                                    : 'text-[#6E7F29]'
                                }`}
                              >
                                {o.orderStatus}
                              </p>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Order Inspector & Proof of Payment Viewer */}
                <div className="lg:col-span-5 bg-white border border-[#1E1E1C]/10 rounded-xl p-6">
                  {!selectedOrder ? (
                    <p className="text-sm text-[#1E1E1C]/60 text-center py-10">
                      Select an order on the left to inspect the uploaded proof of payment image,
                      confirm bank receipt, or update tracking status.
                    </p>
                  ) : (
                    <div className="space-y-5">
                      <div className="flex items-start justify-between border-b border-[#1E1E1C]/10 pb-4">
                        <div>
                          <p className="font-mono text-lg font-bold">{selectedOrder.orderRef}</p>
                          <p className="text-xs text-[#1E1E1C]/60">
                            {formatDateTimeZa(selectedOrder.createdAt)}
                          </p>
                        </div>
                        <span className="font-mono font-bold text-lg tabular-nums">
                          {formatZar(selectedOrder.totalAmount)}
                        </span>
                      </div>

                      <div className="text-xs space-y-1">
                        <p className="font-semibold text-sm">{selectedOrder.customerName}</p>
                        <p>
                          {selectedOrder.email} · {selectedOrder.phone}
                        </p>
                        <p className="text-[#1E1E1C]/70 pt-1">
                          {selectedOrder.deliveryMethod === 'collection'
                            ? 'Showroom Collection (143 Transvaal Road)'
                            : `${selectedOrder.deliveryAddress?.street}, ${selectedOrder.deliveryAddress?.suburb}, ${selectedOrder.deliveryAddress?.city}, ${selectedOrder.deliveryAddress?.province}`}
                        </p>
                        {selectedOrder.paymentDeadlineAt && selectedOrder.paymentStatus === 'Pending' && (
                          <p className="text-[#B84A14] pt-1">
                            Payment window ends: {formatDateTimeZa(selectedOrder.paymentDeadlineAt)}
                          </p>
                        )}
                      </div>

                      {/* Proof of Payment Viewer */}
                      <div className="rounded-xl bg-[#EFECE6]/70 border border-[#1E1E1C]/12 p-4 space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-xs font-semibold uppercase tracking-wider text-[#1E1E1C]/75">
                            Proof of Payment
                          </p>
                          <span className="text-[11px] font-medium text-[#6E7F29]">
                            {selectedOrder.paymentStatus}
                          </span>
                        </div>

                        {selectedOrder.proofOfPaymentData ? (
                          <div className="space-y-2.5">
                            {selectedOrder.proofOfPaymentType === 'pdf' ||
                            selectedOrder.proofOfPaymentData.startsWith('data:application/pdf') ? (
                              <div className="space-y-2">
                                <iframe
                                  src={selectedOrder.proofOfPaymentData}
                                  title={`Proof PDF for ${selectedOrder.orderRef}`}
                                  className="w-full h-56 rounded-lg border border-[#1E1E1C]/15 bg-white"
                                />
                                <a
                                  href={selectedOrder.proofOfPaymentData}
                                  download={
                                    selectedOrder.proofOfPaymentName ||
                                    `${selectedOrder.orderRef}-proof.pdf`
                                  }
                                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6E7F29] hover:underline"
                                >
                                  <FileText className="w-3.5 h-3.5" />
                                  <span>
                                    Download {selectedOrder.proofOfPaymentName || 'Proof PDF'}
                                  </span>
                                </a>
                              </div>
                            ) : (
                              <div className="space-y-2">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setProofLightboxUrl(selectedOrder.proofOfPaymentData || null)
                                  }
                                  className="group relative block w-full rounded-lg overflow-hidden border border-[#1E1E1C]/15 bg-white cursor-zoom-in"
                                >
                                  <img
                                    src={selectedOrder.proofOfPaymentData}
                                    alt={`Proof of payment for ${selectedOrder.orderRef}`}
                                    className="w-full max-h-64 object-contain mx-auto"
                                  />
                                  <span className="absolute bottom-2 right-2 inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#1E1E1C]/80 text-white text-[11px] font-medium">
                                    <ZoomIn className="w-3 h-3" />
                                    Enlarge
                                  </span>
                                </button>
                                <div className="flex items-center justify-between text-[11px] text-[#1E1E1C]/65">
                                  <span className="truncate max-w-[65%]">
                                    {selectedOrder.proofOfPaymentName}
                                  </span>
                                  <a
                                    href={selectedOrder.proofOfPaymentData}
                                    download={
                                      selectedOrder.proofOfPaymentName ||
                                      `${selectedOrder.orderRef}-proof.jpg`
                                    }
                                    className="inline-flex items-center gap-1 font-medium text-[#6E7F29] hover:underline"
                                  >
                                    <Download className="w-3 h-3" />
                                    Save
                                  </a>
                                </div>
                              </div>
                            )}
                          </div>
                        ) : selectedOrder.proofOfPaymentName ? (
                          <p className="text-xs text-[#1E1E1C]/70">
                            File logged: <strong>{selectedOrder.proofOfPaymentName}</strong>{' '}
                            <span className="text-[#1E1E1C]/50">
                              (submitted before inline image preview was enabled)
                            </span>
                          </p>
                        ) : (
                          <p className="text-xs text-[#1E1E1C]/60">
                            No proof of payment uploaded yet.
                          </p>
                        )}
                      </div>

                      <div className="border-t border-b border-[#1E1E1C]/10 py-3 space-y-2 text-xs">
                        {selectedOrder.items.map((item, idx) => (
                          <div key={idx} className="flex justify-between">
                            <span>
                              {item.name} ({item.sizeLabel}, {item.colorName}) × {item.quantity}
                            </span>
                            <span className="font-mono tabular-nums">
                              {formatZar(item.lineTotal)}
                            </span>
                          </div>
                        ))}
                      </div>

                      {/* Manual Bank Account Verification Actions */}
                      {selectedOrder.paymentStatus !== 'Paid' && (
                        <div className="space-y-2">
                          <button
                            type="button"
                            disabled={savingOrder}
                            onClick={() =>
                              void handleAdminUpdateOrder(
                                selectedOrder,
                                'Processing',
                                'Paid',
                                'Payment verified in business bank account. Order moved into Processing.',
                                'payment_verified'
                              )
                            }
                            className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 bg-[#6E7F29] text-white text-xs font-medium rounded-lg hover:bg-[#5c6b21] cursor-pointer"
                          >
                            <CheckCircle2 className="w-4 h-4" />
                            <span>Confirm Payment Received &amp; Move to Processing</span>
                          </button>

                          <div className="grid grid-cols-2 gap-2">
                            <button
                              type="button"
                              disabled={savingOrder}
                              onClick={() =>
                                void handleAdminUpdateOrder(
                                  selectedOrder,
                                  'Payment Pending',
                                  'Pending',
                                  'Proof could not be matched in bank statement. Please upload clear proof of payment.',
                                  'proof_rejected'
                                )
                              }
                              className="py-2 px-3 border border-[#1E1E1C]/20 text-xs font-medium rounded-lg hover:bg-[#EFECE6] cursor-pointer"
                            >
                              Request New Proof
                            </button>
                            <button
                              type="button"
                              disabled={savingOrder}
                              onClick={() =>
                                void handleAdminUpdateOrder(
                                  selectedOrder,
                                  'Expired',
                                  'Expired',
                                  'Order expired: payment was not received within the allowed period.',
                                  'order_expired'
                                )
                              }
                              className="py-2 px-3 border border-[#B84A14]/35 text-[#B84A14] text-xs font-medium rounded-lg hover:bg-[#B84A14]/10 cursor-pointer"
                            >
                              Mark Expired
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Stage Updater */}
                      <div className="space-y-3">
                        <div>
                          <label className="block text-xs font-medium text-[#1E1E1C]/75 mb-1">
                            Update Order Progress Stage (Sends Tracking Email)
                          </label>
                          <select
                            value={selectedOrder.orderStatus}
                            onChange={(e) => {
                              const nextStage = e.target.value as OrderStatus;
                              const nextPay: PaymentStatus =
                                nextStage === 'Expired' ? 'Expired' : selectedOrder.paymentStatus;
                              void handleAdminUpdateOrder(selectedOrder, nextStage, nextPay);
                            }}
                            className="w-full px-3 py-2 bg-[#F8F6F2] border border-[#1E1E1C]/15 rounded-lg text-xs"
                          >
                            {[
                              ...ORDER_TRACKING_STAGES,
                              'Expired' as const,
                              'Cancelled' as const,
                            ].map((st) => (
                              <option key={st} value={st}>
                                {st}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-[#1E1E1C]/75 mb-1">
                            Customer Tracking Update Note
                          </label>
                          <div className="flex gap-2">
                            <input
                              type="text"
                              value={orderUpdateNote}
                              onChange={(e) => setOrderUpdateNote(e.target.value)}
                              placeholder="e.g. Loaded on Gauteng morning van..."
                              className="flex-1 px-3 py-2 bg-[#F8F6F2] border border-[#1E1E1C]/15 rounded-lg text-xs"
                            />
                            <button
                              type="button"
                              disabled={savingOrder}
                              onClick={() =>
                                void handleAdminUpdateOrder(
                                  selectedOrder,
                                  selectedOrder.orderStatus,
                                  selectedOrder.paymentStatus,
                                  orderUpdateNote,
                                  'status_update'
                                )
                              }
                              className="px-3.5 py-2 bg-[#1E1E1C] text-white text-xs font-medium rounded-lg cursor-pointer"
                            >
                              Post
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* CUSTOM ORDERS */}
          {activeTab === 'custom-orders' && (
            <div className="space-y-6">
              <div>
                <h2 className="font-serif text-2xl font-medium">Bespoke Custom Order Requests</h2>
                <p className="text-xs text-[#1E1E1C]/65">
                  Review custom dimensions, fabric pairings, and inspiration photos submitted from
                  the storefront builder
                </p>
              </div>

              {customOrders.length === 0 ? (
                <div className="bg-white border border-[#1E1E1C]/10 rounded-xl p-10 text-center text-sm text-[#1E1E1C]/60">
                  No custom furniture requests submitted yet.
                </div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                  {customOrders.map((co) => (
                    <div
                      key={co.id}
                      className="bg-white border border-[#1E1E1C]/10 rounded-xl p-6 space-y-4"
                    >
                      <div className="flex items-start justify-between gap-4 border-b border-[#1E1E1C]/8 pb-4">
                        <div>
                          <p className="font-mono text-xs font-semibold text-[#6E7F29]">
                            {co.customRef}
                          </p>
                          <h3 className="font-serif text-xl font-medium mt-0.5">{co.pieceType}</h3>
                          <p className="text-xs text-[#1E1E1C]/60 mt-1">
                            {formatDateTimeZa(co.createdAt)}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-mono font-bold text-sm tabular-nums text-[#6E7F29]">
                            {co.estimatedPrice > 0 ? formatZar(co.estimatedPrice) : 'Quote Requested'}
                          </p>
                          <select
                            value={co.status}
                            aria-label={`Update status for ${co.customRef}`}
                            onChange={(e) =>
                              void handleUpdateCustomOrderStatus(
                                co,
                                e.target.value as CustomOrder['status']
                              )
                            }
                            className="mt-2 px-2.5 py-1.5 bg-[#F8F6F2] border border-[#1E1E1C]/15 rounded-lg text-xs"
                          >
                            <option value="Requested">Requested</option>
                            <option value="Quoted">Quoted</option>
                            <option value="In Production">In Production</option>
                            <option value="Completed">Completed</option>
                          </select>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-3 text-xs">
                        <div>
                          <p className="text-[#1E1E1C]/55">Customer</p>
                          <p className="font-medium text-[#1E1E1C]">{co.customerName}</p>
                          <p className="text-[#1E1E1C]/70">{co.email}</p>
                          <p className="font-mono text-[#1E1E1C]/70">{co.phone}</p>
                        </div>
                        <div>
                          <p className="text-[#1E1E1C]/55">Dimensions & Fulfilment</p>
                          <p className="font-medium text-[#1E1E1C]">{co.dimensions}</p>
                          <p className="text-[#1E1E1C]/70 mt-1 capitalize">{co.deliveryMethod}</p>
                        </div>
                      </div>

                      <div className="bg-[#EFECE6]/60 rounded-lg p-3.5 text-xs space-y-1">
                        <p>
                          <span className="text-[#1E1E1C]/60">Fabric & Colour:</span>{' '}
                          <span className="font-medium">{co.fabricAndColor}</span>
                        </p>
                        {co.upholsteryStyle && (
                          <p>
                            <span className="text-[#1E1E1C]/60">Silhouette:</span>{' '}
                            <span className="font-medium">{co.upholsteryStyle}</span>
                          </p>
                        )}
                        {co.timberFinish && (
                          <p>
                            <span className="text-[#1E1E1C]/60">Timber / Base:</span>{' '}
                            <span className="font-medium">{co.timberFinish}</span>
                          </p>
                        )}
                        {co.notes && (
                          <p className="pt-1 text-[#1E1E1C]/80">
                            <span className="text-[#1E1E1C]/60">Notes:</span> {co.notes}
                          </p>
                        )}
                      </div>

                      {co.referenceImage && (
                        <div className="pt-1">
                          <p className="text-[11px] text-[#1E1E1C]/55 mb-1.5">
                            Attached Inspiration Photo
                          </p>
                          <img
                            src={co.referenceImage}
                            alt={`Reference for ${co.customRef}`}
                            className="w-32 h-24 object-cover rounded-lg border border-[#1E1E1C]/15"
                          />
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* CUSTOMERS & ENQUIRIES */}
          {activeTab === 'customers' && (
            <div className="space-y-8">
              <div>
                <h2 className="font-serif text-2xl font-medium mb-4">Customer Directory</h2>
                <div className="bg-white border border-[#1E1E1C]/10 rounded-xl overflow-hidden">
                  {customers.length === 0 ? (
                    <p className="p-8 text-center text-sm text-[#1E1E1C]/60">
                      Customer purchase profiles populate automatically from orders.
                    </p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead className="bg-[#EFECE6]/70 text-xs text-[#1E1E1C]/65 text-left">
                          <tr>
                            <th className="px-5 py-3 font-medium">Customer</th>
                            <th className="px-5 py-3 font-medium">Contact</th>
                            <th className="px-5 py-3 font-medium text-right">Orders</th>
                            <th className="px-5 py-3 font-medium text-right">Lifetime Spend</th>
                            <th className="px-5 py-3 font-medium">Last Order</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#1E1E1C]/8">
                          {customers.map((c) => (
                            <tr key={c.email} className="hover:bg-[#F8F6F2]">
                              <td className="px-5 py-3 font-medium">{c.name}</td>
                              <td className="px-5 py-3 text-xs">
                                <p>{c.email}</p>
                                <p className="font-mono text-[#1E1E1C]/60">{c.phone}</p>
                              </td>
                              <td className="px-5 py-3 text-right font-mono tabular-nums">
                                {c.orderCount}
                              </td>
                              <td className="px-5 py-3 text-right font-mono tabular-nums font-semibold">
                                {formatZar(c.totalSpent)}
                              </td>
                              <td className="px-5 py-3 text-xs">{formatDateZa(c.lastOrderAt)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>

              <div>
                <h2 className="font-serif text-2xl font-medium mb-4">Showroom Enquiries</h2>
                <div className="bg-white border border-[#1E1E1C]/10 rounded-xl divide-y divide-[#1E1E1C]/8">
                  {enquiries.length === 0 ? (
                    <p className="p-8 text-center text-sm text-[#1E1E1C]/60">
                      No customer enquiries received yet.
                    </p>
                  ) : (
                    enquiries.map((enq) => (
                      <div
                        key={enq.id}
                        className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                      >
                        <div className="space-y-1">
                          <div className="flex items-center gap-2 text-xs text-[#1E1E1C]/60">
                            <span className="font-semibold text-[#1E1E1C] text-sm">
                              {enq.name}
                            </span>
                            <span>·</span>
                            <span>{enq.email}</span>
                            {enq.phone && (
                              <>
                                <span>·</span>
                                <span className="font-mono">{enq.phone}</span>
                              </>
                            )}
                          </div>
                          <p className="text-sm text-[#1E1E1C]/85">{enq.message}</p>
                        </div>
                        <select
                          value={enq.status}
                          onChange={(e) =>
                            void handleUpdateEnquiryStatus(
                              enq,
                              e.target.value as Enquiry['status']
                            )
                          }
                          className="px-3 py-1.5 bg-[#F8F6F2] border border-[#1E1E1C]/15 rounded-lg text-xs self-start"
                        >
                          <option value="New">New</option>
                          <option value="Replied">Replied</option>
                          <option value="Resolved">Resolved</option>
                        </select>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}

          {/* PROMOTIONS */}
          {activeTab === 'promotions' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <form
                onSubmit={handleCreatePromo}
                className="lg:col-span-5 bg-white border border-[#1E1E1C]/10 rounded-xl p-6 space-y-4"
              >
                <h2 className="font-serif text-xl font-medium">Create Promo Code</h2>
                <div>
                  <label className="block text-xs font-medium mb-1">Code *</label>
                  <input
                    type="text"
                    required
                    value={promoCode}
                    onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
                    placeholder="e.g. WINTER15"
                    className="w-full px-3 py-2 bg-[#F8F6F2] border border-[#1E1E1C]/15 rounded-lg text-sm font-mono uppercase"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Promotion Title *</label>
                  <input
                    type="text"
                    required
                    value={promoTitle}
                    onChange={(e) => setPromoTitle(e.target.value)}
                    placeholder="Winter Velvet Bedroom Event"
                    className="w-full px-3 py-2 bg-[#F8F6F2] border border-[#1E1E1C]/15 rounded-lg text-sm"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium mb-1">Discount Type</label>
                    <select
                      value={promoType}
                      onChange={(e) => setPromoType(e.target.value as 'percentage' | 'fixed')}
                      className="w-full px-3 py-2 bg-[#F8F6F2] border border-[#1E1E1C]/15 rounded-lg text-sm"
                    >
                      <option value="percentage">Percentage (%)</option>
                      <option value="fixed">Fixed ZAR (R)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">Value</label>
                    <input
                      type="number"
                      min={1}
                      value={promoValue}
                      onChange={(e) => setPromoValue(Number(e.target.value))}
                      className="w-full px-3 py-2 bg-[#F8F6F2] border border-[#1E1E1C]/15 rounded-lg text-sm font-mono"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium mb-1">Min Order (ZAR)</label>
                    <input
                      type="number"
                      min={0}
                      value={promoMinOrder}
                      onChange={(e) => setPromoMinOrder(Number(e.target.value))}
                      className="w-full px-3 py-2 bg-[#F8F6F2] border border-[#1E1E1C]/15 rounded-lg text-sm font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">Expires On</label>
                    <input
                      type="date"
                      value={promoExpires}
                      onChange={(e) => setPromoExpires(e.target.value)}
                      className="w-full px-3 py-2 bg-[#F8F6F2] border border-[#1E1E1C]/15 rounded-lg text-sm font-mono"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  className="w-full py-2.5 bg-[#6E7F29] text-white text-sm font-medium rounded-lg hover:bg-[#5c6b21] cursor-pointer"
                >
                  Save Promotion
                </button>
              </form>

              <div className="lg:col-span-7 bg-white border border-[#1E1E1C]/10 rounded-xl divide-y divide-[#1E1E1C]/8">
                {promotions.map((p) => (
                  <div key={p.id} className="p-5 flex items-center justify-between gap-4">
                    <div>
                      <p className="font-mono text-sm font-bold text-[#1E1E1C]">{p.code}</p>
                      <p className="text-xs text-[#1E1E1C]/75 mt-0.5">{p.title}</p>
                      <p className="text-[11px] text-[#1E1E1C]/55 mt-1 font-mono tabular-nums">
                        {p.discountType === 'percentage'
                          ? `${p.discountValue}% off`
                          : `${formatZar(p.discountValue)} off`}
                        {p.minOrderAmount ? ` · Min ${formatZar(p.minOrderAmount)}` : ''}
                        {p.expiresAt ? ` · Ends ${p.expiresAt}` : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => void handleTogglePromo(p)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                          p.active
                            ? 'bg-[#6E7F29]/12 text-[#6E7F29]'
                            : 'bg-[#EFECE6] text-[#1E1E1C]/60'
                        }`}
                      >
                        {p.active ? 'Active' : 'Paused'}
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDeletePromo(p.id)}
                        className="p-1.5 text-[#B84A14] hover:bg-[#B84A14]/10 rounded cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* STORE SETTINGS & ADMIN SECURITY */}
          {activeTab === 'settings' && (
            <div className="space-y-6 max-w-4xl">
              <form
                onSubmit={handleSaveSettings}
                className="bg-white border border-[#1E1E1C]/10 rounded-xl p-6 sm:p-8 space-y-6"
              >
                <h2 className="font-serif text-2xl font-medium">Showroom &amp; Payment Settings</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                  <div>
                    <label className="block text-xs font-medium mb-1">Business Name</label>
                    <input
                      type="text"
                      value={settingsDraft.businessName}
                      onChange={(e) =>
                        setSettingsDraft({ ...settingsDraft, businessName: e.target.value })
                      }
                      className="w-full px-3.5 py-2 bg-[#F8F6F2] border border-[#1E1E1C]/15 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">Slogan</label>
                    <input
                      type="text"
                      value={settingsDraft.slogan}
                      onChange={(e) =>
                        setSettingsDraft({ ...settingsDraft, slogan: e.target.value })
                      }
                      className="w-full px-3.5 py-2 bg-[#F8F6F2] border border-[#1E1E1C]/15 rounded-lg"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium mb-1">Showroom Address</label>
                    <input
                      type="text"
                      value={settingsDraft.address}
                      onChange={(e) =>
                        setSettingsDraft({ ...settingsDraft, address: e.target.value })
                      }
                      className="w-full px-3.5 py-2 bg-[#F8F6F2] border border-[#1E1E1C]/15 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">Phone</label>
                    <input
                      type="text"
                      value={settingsDraft.phone}
                      onChange={(e) =>
                        setSettingsDraft({ ...settingsDraft, phone: e.target.value })
                      }
                      className="w-full px-3.5 py-2 bg-[#F8F6F2] border border-[#1E1E1C]/15 rounded-lg font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">WhatsApp</label>
                    <input
                      type="text"
                      value={settingsDraft.whatsapp}
                      onChange={(e) =>
                        setSettingsDraft({ ...settingsDraft, whatsapp: e.target.value })
                      }
                      className="w-full px-3.5 py-2 bg-[#F8F6F2] border border-[#1E1E1C]/15 rounded-lg font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">
                      Local Delivery Fee (ZAR)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={settingsDraft.localDeliveryFee}
                      onChange={(e) =>
                        setSettingsDraft({
                          ...settingsDraft,
                          localDeliveryFee: Number(e.target.value),
                        })
                      }
                      className="w-full px-3.5 py-2 bg-[#F8F6F2] border border-[#1E1E1C]/15 rounded-lg font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">
                      Free Delivery Threshold (ZAR)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={settingsDraft.freeDeliveryThreshold}
                      onChange={(e) =>
                        setSettingsDraft({
                          ...settingsDraft,
                          freeDeliveryThreshold: Number(e.target.value),
                        })
                      }
                      className="w-full px-3.5 py-2 bg-[#F8F6F2] border border-[#1E1E1C]/15 rounded-lg font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">
                      Bank &amp; Account Type (Manual EFT)
                    </label>
                    <input
                      type="text"
                      value={settingsDraft.bankName}
                      onChange={(e) =>
                        setSettingsDraft({ ...settingsDraft, bankName: e.target.value })
                      }
                      className="w-full px-3.5 py-2 bg-[#F8F6F2] border border-[#1E1E1C]/15 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">Account Holder</label>
                    <input
                      type="text"
                      value={settingsDraft.accountHolder}
                      onChange={(e) =>
                        setSettingsDraft({ ...settingsDraft, accountHolder: e.target.value })
                      }
                      className="w-full px-3.5 py-2 bg-[#F8F6F2] border border-[#1E1E1C]/15 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">Account Number</label>
                    <input
                      type="text"
                      value={settingsDraft.accountNumber}
                      onChange={(e) =>
                        setSettingsDraft({ ...settingsDraft, accountNumber: e.target.value })
                      }
                      className="w-full px-3.5 py-2 bg-[#F8F6F2] border border-[#1E1E1C]/15 rounded-lg font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">Branch Code</label>
                    <input
                      type="text"
                      value={settingsDraft.branchCode}
                      onChange={(e) =>
                        setSettingsDraft({ ...settingsDraft, branchCode: e.target.value })
                      }
                      className="w-full px-3.5 py-2 bg-[#F8F6F2] border border-[#1E1E1C]/15 rounded-lg font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">Operating Hours</label>
                    <input
                      type="text"
                      value={settingsDraft.operatingHours}
                      onChange={(e) =>
                        setSettingsDraft({ ...settingsDraft, operatingHours: e.target.value })
                      }
                      className="w-full px-3.5 py-2 bg-[#F8F6F2] border border-[#1E1E1C]/15 rounded-lg"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={savingSettings}
                  className="px-6 py-2.5 bg-[#6E7F29] text-white text-sm font-medium rounded-lg hover:bg-[#5c6b21] cursor-pointer"
                >
                  {savingSettings ? 'Saving...' : 'Save Settings'}
                </button>
              </form>

              {/* Admin Account & Password Security */}
              <form
                onSubmit={handleUpdateAdminPassword}
                className="bg-white border border-[#1E1E1C]/10 rounded-xl p-6 sm:p-8 space-y-5"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#1E1E1C]/8 pb-4">
                  <div>
                    <h2 className="font-serif text-2xl font-medium">
                      Admin Account &amp; Password
                    </h2>
                    <p className="text-xs text-[#1E1E1C]/65 mt-1">
                      Signed in as <strong className="text-[#1E1E1C]">{user.email}</strong>
                    </p>
                  </div>
                  <span
                    className={`self-start sm:self-auto px-3 py-1 rounded-lg text-xs font-medium ${
                      hasPasswordProvider
                        ? 'bg-[#6E7F29]/12 text-[#6E7F29]'
                        : 'bg-[#D4A359]/20 text-[#8A5A00]'
                    }`}
                  >
                    {hasPasswordProvider
                      ? 'Email & Password Enabled'
                      : 'Google Sign-In Only (Set Password)'}
                  </span>
                </div>

                <p className="text-xs text-[#1E1E1C]/70 leading-relaxed">
                  {hasPasswordProvider
                    ? 'Change your admin password below. You must confirm your current password first.'
                    : 'Set an admin password linked to your account so you can log in directly with Email & Password in addition to Google.'}
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                  {hasPasswordProvider && (
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-medium mb-1">Current Password *</label>
                      <div className="relative">
                        <input
                          type={showCurrentPassword ? 'text' : 'password'}
                          required
                          autoComplete="current-password"
                          value={currentPassword}
                          onChange={(e) => {
                            setCurrentPassword(e.target.value);
                            setPasswordError('');
                            setPasswordSuccess('');
                          }}
                          placeholder="Enter your current password"
                          className="w-full pl-3.5 pr-10 py-2 bg-[#F8F6F2] border border-[#1E1E1C]/15 rounded-lg"
                        />
                        <button
                          type="button"
                          onClick={() => setShowCurrentPassword((v) => !v)}
                          aria-label={
                            showCurrentPassword ? 'Hide current password' : 'Show current password'
                          }
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-[#1E1E1C]/50 hover:text-[#1E1E1C] cursor-pointer"
                        >
                          {showCurrentPassword ? (
                            <EyeOff className="w-4 h-4" />
                          ) : (
                            <Eye className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-medium mb-1">
                      New Password (min. 8 characters) *
                    </label>
                    <div className="relative">
                      <input
                        type={showNewPassword ? 'text' : 'password'}
                        required
                        minLength={8}
                        autoComplete="new-password"
                        value={newPassword}
                        onChange={(e) => {
                          setNewPassword(e.target.value);
                          setPasswordError('');
                          setPasswordSuccess('');
                        }}
                        placeholder="Create a strong password"
                        className="w-full pl-3.5 pr-10 py-2 bg-[#F8F6F2] border border-[#1E1E1C]/15 rounded-lg"
                      />
                      <button
                        type="button"
                        onClick={() => setShowNewPassword((v) => !v)}
                        aria-label={showNewPassword ? 'Hide new password' : 'Show new password'}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-[#1E1E1C]/50 hover:text-[#1E1E1C] cursor-pointer"
                      >
                        {showNewPassword ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium mb-1">
                      Confirm New Password *
                    </label>
                    <input
                      type={showNewPassword ? 'text' : 'password'}
                      required
                      minLength={8}
                      autoComplete="new-password"
                      value={confirmNewPassword}
                      onChange={(e) => {
                        setConfirmNewPassword(e.target.value);
                        setPasswordError('');
                        setPasswordSuccess('');
                      }}
                      placeholder="Re-enter new password"
                      className="w-full px-3.5 py-2 bg-[#F8F6F2] border border-[#1E1E1C]/15 rounded-lg"
                    />
                  </div>
                </div>

                {passwordError && (
                  <div className="p-3 rounded-lg bg-[#B84A14]/10 border border-[#B84A14]/30 text-xs text-[#B84A14]">
                    {passwordError}
                  </div>
                )}

                {passwordSuccess && (
                  <div className="p-3 rounded-lg bg-[#6E7F29]/12 border border-[#6E7F29]/30 text-xs text-[#1E1E1C] flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#6E7F29] shrink-0" />
                    <span>{passwordSuccess}</span>
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button
                    type="submit"
                    disabled={passwordSaving}
                    className="px-6 py-2.5 bg-[#1E1E1C] text-white text-sm font-medium rounded-lg hover:bg-black disabled:opacity-60 cursor-pointer"
                  >
                    {passwordSaving
                      ? 'Updating...'
                      : hasPasswordProvider
                        ? 'Change Password'
                        : 'Set Admin Password'}
                  </button>

                  {hasPasswordProvider && (
                    <button
                      type="button"
                      disabled={passwordSaving}
                      onClick={() => void handleSendSettingsResetEmail()}
                      className="px-4 py-2.5 border border-[#1E1E1C]/20 text-xs font-medium rounded-lg hover:bg-[#EFECE6] cursor-pointer"
                    >
                      Send Forgot-Password Email Instead
                    </button>
                  )}
                </div>
              </form>
            </div>
          )}
        </main>
      </div>

      {/* Product Add / Edit Modal */}
      {productModalOpen && (
        <ProductEditorModal
          initial={editingProduct}
          onClose={() => setProductModalOpen(false)}
          onSaved={(msg) => {
            setProductModalOpen(false);
            pushToast(msg, 'success');
          }}
        />
      )}

      {/* Fullscreen Proof of Payment Lightbox */}
      {proofLightboxUrl && (
        <div
          className="fixed inset-0 z-50 bg-[#1E1E1C]/90 flex items-center justify-center p-4"
          onClick={() => setProofLightboxUrl(null)}
        >
          <button
            type="button"
            onClick={() => setProofLightboxUrl(null)}
            aria-label="Close proof image"
            className="absolute top-5 right-5 p-2.5 bg-white/15 text-white rounded-full hover:bg-white/25 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
          <img
            src={proofLightboxUrl}
            alt="Full size proof of payment"
            onClick={(e) => e.stopPropagation()}
            className="max-w-full max-h-[88vh] rounded-xl object-contain bg-white shadow-2xl"
          />
        </div>
      )}
    </div>
  );
};

const ProductEditorModal: React.FC<{
  initial: Product | null;
  onClose: () => void;
  onSaved: (msg: string) => void;
}> = ({ initial, onClose, onSaved }) => {
  const [name, setName] = useState(initial?.name || '');
  const [category, setCategory] = useState<ProductCategory>(initial?.category || 'Headboards');
  const [price, setPrice] = useState(initial?.price || 6500);
  const [compareAtPrice, setCompareAtPrice] = useState<string>(
    initial?.compareAtPrice ? String(initial.compareAtPrice) : ''
  );
  const [stock, setStock] = useState(initial?.stock ?? 5);
  const [madeToOrder, setMadeToOrder] = useState(Boolean(initial?.madeToOrder));
  const [available, setAvailable] = useState(initial ? initial.available : true);
  const [featured, setFeatured] = useState(Boolean(initial?.featured));
  const [isNew, setIsNew] = useState(Boolean(initial?.isNew));
  const [description, setDescription] = useState(initial?.description || '');
  const [images, setImages] = useState<string[]>(
    initial?.images || ['/src/assets/images/product_olive_headboard_1796184806392.jpg']
  );
  const [imageUrlInput, setImageUrlInput] = useState('');
  const [colorName, setColorName] = useState(initial?.colors[0]?.name || 'Olive Velvet');
  const [colorHex, setColorHex] = useState(initial?.colors[0]?.hex || '#6E7F29');
  const [sizesText, setSizesText] = useState(
    initial?.sizes.map((s) => `${s.label}:${s.priceDelta}`).join(', ') ||
      'Double:0, Queen:750, King:1450'
  );
  const [specDimensions, setSpecDimensions] = useState(
    initial?.specs?.dimensions ?? 'See selected size specifications'
  );
  const [specMaterials, setSpecMaterials] = useState(
    initial?.specs?.materials ?? 'Kiln-dried hardwood & premium upholstery'
  );
  const [specWeight, setSpecWeight] = useState(initial?.specs?.weight ?? '38 kg');
  const [specWarranty, setSpecWarranty] = useState(
    initial?.specs?.warranty ?? '5-Year Structural Warranty'
  );
  const [specLeadTime, setSpecLeadTime] = useState(
    initial?.specs?.leadTime ?? (initial?.madeToOrder ? '10–14 working days' : '3–5 working days')
  );
  const [customSpecs, setCustomSpecs] = useState<Array<{ label: string; value: string }>>(
    initial?.specs?.customSpecs || []
  );
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState('');

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await resizeImageFileToDataUrl(file, 880);
      setImages((prev) => [...prev.slice(0, 4), dataUrl]);
    } catch (error) {
      setErr(error instanceof Error ? error.message : 'Failed to process image.');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    if (name.trim().length < 2 || images.length === 0) {
      setErr('Product name and at least one image are required.');
      return;
    }

    const parsedSizes = sizesText
      .split(',')
      .map((part) => {
        const [label, deltaRaw] = part.split(':').map((x) => x.trim());
        if (!label) return null;
        return {
          label,
          dimensions: 'Standard Lokife Showroom Proportions',
          priceDelta: Number(deltaRaw) || 0,
        };
      })
      .filter((x): x is { label: string; dimensions: string; priceDelta: number } => Boolean(x));

    const now = new Date().toISOString();
    const id = initial?.id || generateSafeId('prod');
    const cleanedCustomSpecs = customSpecs
      .map((row) => ({ label: row.label.trim(), value: row.value.trim() }))
      .filter((row) => row.label.length > 0 && row.value.length > 0);

    const payload: Product = {
      id,
      slug: initial?.slug || `${slugify(name)}-${id.slice(-4)}`,
      name: name.trim(),
      category,
      description: description.trim() || 'Handcrafted Lokife showroom furniture piece.',
      craftsmanshipStory:
        initial?.craftsmanshipStory ||
        'Crafted with seasoned South African timber and selected upholstery fabrics.',
      price: Number(price) || 0,
      compareAtPrice: compareAtPrice ? Number(compareAtPrice) : null,
      stock: Math.max(0, Math.round(Number(stock) || 0)),
      madeToOrder,
      available,
      featured,
      isNew,
      popularity: initial?.popularity || 85,
      images: images.slice(0, 5),
      colors:
        initial && initial.colors.length > 0
          ? [{ name: colorName, hex: colorHex, fabric: 'Showroom Upholstery' }, ...initial.colors.slice(1)]
          : [{ name: colorName, hex: colorHex, fabric: 'Showroom Upholstery' }],
      sizes:
        parsedSizes.length > 0
          ? parsedSizes
          : [{ label: 'Standard', dimensions: 'Standard', priceDelta: 0 }],
      specs: {
        dimensions: specDimensions.trim(),
        materials: specMaterials.trim(),
        weight: specWeight.trim(),
        warranty: specWarranty.trim(),
        leadTime: specLeadTime.trim(),
        ...(cleanedCustomSpecs.length > 0 ? { customSpecs: cleanedCustomSpecs } : {}),
      },
      createdAt: initial?.createdAt || now,
      updatedAt: now,
    };

    setSaving(true);
    try {
      await setDoc(doc(db, 'products', id), payload);
      onSaved(initial ? `${payload.name} updated.` : `${payload.name} published.`);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `products/${id}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#1E1E1C]/55 flex items-start justify-center p-4 overflow-y-auto"
      onClick={onClose}
    >
      <form
        onClick={(e) => e.stopPropagation()}
        onSubmit={handleSubmit}
        className="bg-[#F8F6F2] rounded-2xl max-w-2xl w-full p-6 sm:p-8 space-y-4 border border-[#1E1E1C]/12 shadow-2xl my-auto"
      >
        <div className="flex items-center justify-between pb-3 border-b border-[#1E1E1C]/10">
          <h2 className="font-serif text-2xl font-medium">
            {initial ? 'Edit Furniture Piece' : 'Add New Furniture Piece'}
          </h2>
          <button type="button" onClick={onClose} className="p-1.5 rounded hover:bg-[#EFECE6] cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium mb-1">Product Name *</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3.5 py-2 bg-white border border-[#1E1E1C]/15 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as ProductCategory)}
              className="w-full px-3.5 py-2 bg-white border border-[#1E1E1C]/15 rounded-lg"
            >
              <option value="Headboards">Headboards</option>
              <option value="Beds">Beds</option>
              <option value="Lounge Furniture">Lounge Furniture</option>
              <option value="Dining Furniture">Dining Furniture</option>
              <option value="Accessories">Accessories</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Stock Count</label>
            <input
              type="number"
              min={0}
              value={stock}
              onChange={(e) => setStock(Number(e.target.value))}
              className="w-full px-3.5 py-2 bg-white border border-[#1E1E1C]/15 rounded-lg font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Selling Price (ZAR) *</label>
            <input
              type="number"
              min={0}
              required
              value={price}
              onChange={(e) => setPrice(Number(e.target.value))}
              className="w-full px-3.5 py-2 bg-white border border-[#1E1E1C]/15 rounded-lg font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">
              Original Price Before Sale (ZAR, optional)
            </label>
            <input
              type="number"
              min={0}
              value={compareAtPrice}
              onChange={(e) => setCompareAtPrice(e.target.value)}
              placeholder="Leave blank if not on sale"
              className="w-full px-3.5 py-2 bg-white border border-[#1E1E1C]/15 rounded-lg font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Primary Upholstery Shade</label>
            <div className="flex gap-2">
              <input
                type="color"
                value={colorHex}
                onChange={(e) => setColorHex(e.target.value)}
                className="w-10 h-9 rounded border border-[#1E1E1C]/15 cursor-pointer"
              />
              <input
                type="text"
                value={colorName}
                onChange={(e) => setColorName(e.target.value)}
                className="flex-1 px-3 py-2 bg-white border border-[#1E1E1C]/15 rounded-lg text-xs"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Sizes (Label:DeltaZAR)</label>
            <input
              type="text"
              value={sizesText}
              onChange={(e) => setSizesText(e.target.value)}
              className="w-full px-3 py-2 bg-white border border-[#1E1E1C]/15 rounded-lg text-xs font-mono"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium mb-1">Description</label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3.5 py-2 bg-white border border-[#1E1E1C]/15 rounded-lg"
            />
          </div>
        </div>

        {/* Specifications */}
        <div className="bg-white/80 border border-[#1E1E1C]/12 rounded-xl p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#1E1E1C]/80">
                Product Specifications
              </h3>
              <p className="text-[11px] text-[#1E1E1C]/55">
                Shown in the Specifications table on the product page
              </p>
            </div>
            <button
              type="button"
              onClick={() => setCustomSpecs((prev) => [...prev, { label: '', value: '' }])}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#EFECE6] hover:bg-[#E5E0D7] text-[11px] font-medium text-[#1E1E1C] cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Specification</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="sm:col-span-2">
              <label className="block font-medium mb-1 text-[#1E1E1C]/75">Dimensions</label>
              <input
                type="text"
                value={specDimensions}
                onChange={(e) => setSpecDimensions(e.target.value)}
                placeholder="e.g. 220 cm W × 140 cm H × 12 cm D"
                className="w-full px-3 py-2 bg-white border border-[#1E1E1C]/15 rounded-lg"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block font-medium mb-1 text-[#1E1E1C]/75">Materials</label>
              <input
                type="text"
                value={specMaterials}
                onChange={(e) => setSpecMaterials(e.target.value)}
                placeholder="e.g. Kiln-dried hardwood & Belgian velvet"
                className="w-full px-3 py-2 bg-white border border-[#1E1E1C]/15 rounded-lg"
              />
            </div>
            <div>
              <label className="block font-medium mb-1 text-[#1E1E1C]/75">Approx. Weight</label>
              <input
                type="text"
                value={specWeight}
                onChange={(e) => setSpecWeight(e.target.value)}
                placeholder="e.g. 38 kg"
                className="w-full px-3 py-2 bg-white border border-[#1E1E1C]/15 rounded-lg"
              />
            </div>
            <div>
              <label className="block font-medium mb-1 text-[#1E1E1C]/75">Warranty</label>
              <input
                type="text"
                value={specWarranty}
                onChange={(e) => setSpecWarranty(e.target.value)}
                placeholder="e.g. 5-Year Structural Warranty"
                className="w-full px-3 py-2 bg-white border border-[#1E1E1C]/15 rounded-lg"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block font-medium mb-1 text-[#1E1E1C]/75">Lead Time</label>
              <input
                type="text"
                value={specLeadTime}
                onChange={(e) => setSpecLeadTime(e.target.value)}
                placeholder="e.g. 3–5 working days"
                className="w-full px-3 py-2 bg-white border border-[#1E1E1C]/15 rounded-lg"
              />
            </div>
          </div>

          {customSpecs.length > 0 && (
            <div className="space-y-2 pt-2 border-t border-[#1E1E1C]/10">
              <p className="text-[11px] font-medium text-[#1E1E1C]/65">Additional Specifications</p>
              {customSpecs.map((row, idx) => (
                <div key={idx} className="flex items-center gap-2 text-xs">
                  <input
                    type="text"
                    value={row.label}
                    onChange={(e) =>
                      setCustomSpecs((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, label: e.target.value } : item
                        )
                      )
                    }
                    placeholder="Label (e.g. Seat Height)"
                    className="w-2/5 px-3 py-1.5 bg-white border border-[#1E1E1C]/15 rounded-lg"
                  />
                  <input
                    type="text"
                    value={row.value}
                    onChange={(e) =>
                      setCustomSpecs((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, value: e.target.value } : item
                        )
                      )
                    }
                    placeholder="Value (e.g. 44 cm)"
                    className="flex-1 px-3 py-1.5 bg-white border border-[#1E1E1C]/15 rounded-lg"
                  />
                  <button
                    type="button"
                    aria-label="Remove specification row"
                    onClick={() =>
                      setCustomSpecs((prev) => prev.filter((_, i) => i !== idx))
                    }
                    className="p-1.5 text-[#B84A14] hover:bg-[#B84A14]/10 rounded-lg cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Images */}
        <div className="space-y-2">
          <label className="block text-xs font-medium">Product Imagery</label>
          <div className="flex flex-wrap gap-2">
            {images.map((img, i) => (
              <div key={i} className="relative w-20 h-16 rounded-lg overflow-hidden border border-[#1E1E1C]/15">
                <img src={img} alt="Preview" className="w-full h-full object-cover" />
                <button
                  type="button"
                  onClick={() => setImages((prev) => prev.filter((_, idx) => idx !== i))}
                  className="absolute top-0.5 right-0.5 bg-black/70 text-white rounded-full p-0.5 cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            ))}
            <label className="w-20 h-16 rounded-lg border-2 border-dashed border-[#1E1E1C]/20 flex flex-col items-center justify-center text-[10px] text-[#1E1E1C]/70 cursor-pointer hover:border-[#6E7F29]">
              <Upload className="w-4 h-4 mb-0.5" />
              <span>Upload</span>
              <input type="file" accept="image/*" className="hidden" onChange={handleFileUpload} />
            </label>
          </div>
          <div className="flex gap-2">
            <input
              type="url"
              value={imageUrlInput}
              onChange={(e) => setImageUrlInput(e.target.value)}
              placeholder="Or paste image URL..."
              className="flex-1 px-3 py-1.5 bg-white border border-[#1E1E1C]/15 rounded-lg text-xs"
            />
            <button
              type="button"
              onClick={() => {
                if (imageUrlInput.trim()) {
                  setImages((prev) => [...prev.slice(0, 4), imageUrlInput.trim()]);
                  setImageUrlInput('');
                }
              }}
              className="px-3 py-1.5 bg-[#EFECE6] text-xs font-medium rounded-lg cursor-pointer"
            >
              Add URL
            </button>
          </div>
        </div>

        {/* Toggles */}
        <div className="flex flex-wrap gap-5 text-xs pt-2">
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={available}
              onChange={(e) => setAvailable(e.target.checked)}
              className="accent-[#6E7F29]"
            />
            <span>Available in Store</span>
          </label>
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={featured}
              onChange={(e) => setFeatured(e.target.checked)}
              className="accent-[#6E7F29]"
            />
            <span>Feature on Homepage</span>
          </label>
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={isNew}
              onChange={(e) => setIsNew(e.target.checked)}
              className="accent-[#6E7F29]"
            />
            <span>Mark as New</span>
          </label>
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={madeToOrder}
              onChange={(e) => setMadeToOrder(e.target.checked)}
              className="accent-[#6E7F29]"
            />
            <span>Made to Order</span>
          </label>
        </div>

        {err && (
          <div className="p-3 rounded-lg bg-[#B84A14]/10 text-[#B84A14] text-xs flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{err}</span>
          </div>
        )}

        <div className="flex justify-end gap-3 pt-3 border-t border-[#1E1E1C]/10">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 border border-[#1E1E1C]/20 rounded-lg text-sm cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-2 bg-[#6E7F29] text-white text-sm font-medium rounded-lg hover:bg-[#5c6b21] cursor-pointer"
          >
            {saving ? 'Saving...' : 'Save Product'}
          </button>
        </div>
      </form>
    </div>
  );
};
