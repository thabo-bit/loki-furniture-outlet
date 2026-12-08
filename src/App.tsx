import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion, MotionConfig } from 'motion/react';
import { BrandLogo } from './components/BrandLogo';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Layout } from './components/Layout';
import { StoreProvider, useStore } from './context/StoreContext';
import { AboutPage } from './pages/AboutPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { CartPage } from './pages/CartPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { ContactPage } from './pages/ContactPage';
import { CustomOrderPage } from './pages/CustomOrderPage';
import { HomePage } from './pages/HomePage';
import { OrderConfirmationPage } from './pages/OrderConfirmationPage';
import { PaymentPage } from './pages/PaymentPage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { ShopPage } from './pages/ShopPage';
import { TrackOrderPage } from './pages/TrackOrderPage';

const IntroSplashOverlay: React.FC<{ onDone: () => void }> = ({ onDone }) => {
  useEffect(() => {
    const safetyTimer = window.setTimeout(() => {
      onDone();
    }, 2200);
    return () => window.clearTimeout(safetyTimer);
  }, [onDone]);

  return (
    <motion.div
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.03 }}
      transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
      className="fixed inset-0 z-[100] bg-[#FAF3E8] flex flex-col items-center justify-center overflow-hidden"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.92, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
        className="flex flex-col items-center gap-5 p-6 text-center"
      >
        <BrandLogo className="w-60 sm:w-76" />
        <p className="text-xs tracking-[0.22em] uppercase text-[#1E1E1C]/70">
          Style • Comfort • Quality for Your Home
        </p>
      </motion.div>

      <button
        type="button"
        onClick={onDone}
        className="absolute bottom-8 right-8 px-4 py-2 rounded-lg border border-[#1E1E1C]/20 bg-[#F8F6F2]/90 text-xs font-medium text-[#1E1E1C] hover:bg-white transition-colors cursor-pointer"
      >
        Skip Intro
      </button>
    </motion.div>
  );
};

const PageRouter: React.FC = () => {
  const { route } = useStore();

  const renderPage = () => {
    switch (route.page) {
      case 'home':
        return <HomePage />;
      case 'shop':
        return <ShopPage />;
      case 'custom-order':
        return <CustomOrderPage />;
      case 'product':
        return <ProductDetailPage />;
      case 'cart':
        return <CartPage />;
      case 'checkout':
        return <CheckoutPage />;
      case 'payment':
        return <PaymentPage />;
      case 'order-confirmation':
        return <OrderConfirmationPage />;
      case 'track-order':
        return <TrackOrderPage />;
      case 'about':
        return <AboutPage />;
      case 'contact':
        return <ContactPage />;
      case 'admin':
        return <AdminDashboardPage />;
      default:
        return <HomePage />;
    }
  };

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={`${route.page}-${route.slug || ''}-${route.category || ''}`}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
      >
        {renderPage()}
      </motion.div>
    </AnimatePresence>
  );
};

export default function App() {
  const [showIntro, setShowIntro] = useState(() => {
    if (typeof window === 'undefined') return false;
    return !window.location.hash.startsWith('#/admin');
  });

  return (
    <MotionConfig reducedMotion="user">
      <ErrorBoundary>
        <StoreProvider>
          <AnimatePresence>
            {showIntro && <IntroSplashOverlay onDone={() => setShowIntro(false)} />}
          </AnimatePresence>
          <Layout>
            <PageRouter />
          </Layout>
        </StoreProvider>
      </ErrorBoundary>
    </MotionConfig>
  );
}

