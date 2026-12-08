import React, { useEffect, useState } from 'react';
import { doc, writeBatch } from 'firebase/firestore';
import {
  ArrowLeft,
  Building2,
  Clock,
  MapPin,
  ShieldCheck,
  Store,
  Truck,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { sendOrderEmailNotification } from '../lib/notifications';
import {
  formatZar,
  generateOrderRef,
  generateSafeId,
  normalizePhoneForHash,
  sha256Hex,
  SOUTH_AFRICAN_PROVINCES,
} from '../lib/utils';
import type { DeliveryMethod, Order, OrderTrackingDoc } from '../types';

export const CheckoutPage: React.FC = () => {
  const {
    cart,
    products,
    cartSubtotal,
    appliedPromo,
    promoDiscount,
    storeSettings,
    user,
    clearCart,
    navigate,
    setActiveOrder,
    trackAnalyticsEvent,
    pushToast,
  } = useStore();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState(user?.email || '');
  const [phone, setPhone] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [sameWhatsapp, setSameWhatsapp] = useState(true);

  const [deliveryMethod, setDeliveryMethod] = useState<DeliveryMethod>('delivery');
  const [street, setStreet] = useState('');
  const [suburb, setSuburb] = useState('');
  const [city, setCity] = useState('');
  const [province, setProvince] = useState('Gauteng');
  const [postalCode, setPostalCode] = useState('');
  const [instructions, setInstructions] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  useEffect(() => {
    if (cart.length > 0) {
      trackAnalyticsEvent('checkout_start', { value: cartSubtotal });
    }
  }, [cart.length, cartSubtotal, trackAnalyticsEvent]);

  useEffect(() => {
    if (sameWhatsapp) {
      setWhatsapp(phone);
    }
  }, [phone, sameWhatsapp]);

  if (cart.length === 0) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center">
        <h1 className="font-serif text-3xl mb-3">Your Bag is Empty</h1>
        <p className="text-sm text-[#1E1E1C]/70 mb-6">
          Add furniture pieces to your shopping bag before checking out.
        </p>
        <button
          type="button"
          onClick={() => navigate({ page: 'shop', category: 'All' })}
          className="px-6 py-3 bg-[#6E7F29] text-white text-sm font-medium rounded-lg cursor-pointer"
        >
          Browse Collection
        </button>
      </div>
    );
  }

  const deliveryFee =
    deliveryMethod === 'collection'
      ? 0
      : cartSubtotal >= storeSettings.freeDeliveryThreshold
        ? 0
        : storeSettings.localDeliveryFee;

  const finalAmount = Math.max(0, cartSubtotal - promoDiscount + deliveryFee);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (fullName.trim().length < 2) {
      setFormError('Please enter your full name and surname.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setFormError('Please enter a valid email address for your order & tracking updates.');
      return;
    }
    if (phone.replace(/\D/g, '').length < 9) {
      setFormError('Please enter a valid South African contact number.');
      return;
    }
    if (deliveryMethod === 'delivery') {
      if (!street.trim() || !suburb.trim() || !city.trim() || !postalCode.trim()) {
        setFormError('Please complete your full local delivery address.');
        return;
      }
    }

    const lineItems = cart.map((item) => {
      const prod = products.find((p) => p.id === item.productId);
      const sizeObj = prod?.sizes.find((s) => s.label === item.sizeLabel);
      const authUnit = prod ? prod.price + (sizeObj?.priceDelta || 0) : item.unitPrice;
      return {
        productId: item.productId,
        name: prod?.name || item.name,
        category: prod?.category || item.category,
        image: prod?.images[0] || item.image,
        sizeLabel: item.sizeLabel,
        colorName: item.colorName,
        colorHex: item.colorHex,
        unitPrice: authUnit,
        quantity: item.quantity,
        lineTotal: authUnit * item.quantity,
      };
    });

    for (const li of lineItems) {
      const prod = products.find((p) => p.id === li.productId);
      if (prod && !prod.madeToOrder && prod.stock < li.quantity) {
        setFormError(
          `Only ${prod.stock} unit(s) of ${prod.name} remaining in stock. Please adjust your quantity.`
        );
        return;
      }
    }

    setSubmitting(true);
    try {
      const nowDate = new Date();
      const now = nowDate.toISOString();
      const paymentDeadlineAt = new Date(nowDate.getTime() + 48 * 60 * 60 * 1000).toISOString();
      const orderId = generateSafeId('ord');
      const orderRef = generateOrderRef(fullName.trim());
      const paymentSecret = crypto.randomUUID();
      const cleanEmail = email.trim().toLowerCase();
      const cleanPhone = normalizePhoneForHash(phone);

      const [emailTrackingHash, phoneTrackingHash] = await Promise.all([
        sha256Hex(`${orderRef.toUpperCase()}:${cleanEmail}`),
        sha256Hex(`${orderRef.toUpperCase()}:${cleanPhone}`),
      ]);

      const latestUpdate = `Order ${orderRef} placed. Awaiting EFT transfer and proof of payment upload.`;
      const estimatedDelivery =
        deliveryMethod === 'collection'
          ? 'Ready in 2–4 working days after payment verification at 143 Transvaal Road'
          : 'Estimated 5–8 working days after payment verification';

      const orderDoc: Order = {
        id: orderId,
        orderRef,
        userId: user?.uid || null,
        customerName: fullName.trim(),
        email: cleanEmail,
        phone: phone.trim(),
        whatsapp: (whatsapp || phone).trim(),
        deliveryMethod,
        deliveryAddress:
          deliveryMethod === 'delivery'
            ? {
                street: street.trim(),
                suburb: suburb.trim(),
                city: city.trim(),
                province,
                postalCode: postalCode.trim(),
                instructions: instructions.trim(),
              }
            : null,
        items: lineItems,
        promoCode: appliedPromo ? appliedPromo.code : null,
        subtotal: cartSubtotal,
        discountAmount: promoDiscount,
        deliveryFee,
        totalAmount: finalAmount,
        paymentMethod: 'manual_eft',
        paymentStatus: 'Pending',
        orderStatus: 'Payment Pending',
        paymentReference: orderRef,
        paymentGatewayNote: 'Manual EFT bank transfer — awaiting proof of payment',
        proofOfPaymentName: '',
        proofOfPaymentData: '',
        proofOfPaymentType: '',
        paymentSubmittedAt: '',
        paymentVerifiedAt: '',
        paymentDeadlineAt,
        latestUpdate,
        estimatedDelivery,
        paymentSecret,
        clientVerificationToken: '',
        emailTrackingHash,
        phoneTrackingHash,
        createdAt: now,
        updatedAt: now,
      };

      const trackingDoc: OrderTrackingDoc = {
        orderId,
        orderRef,
        deliveryMethod,
        paymentMethod: 'manual_eft',
        paymentStatus: 'Pending',
        orderStatus: 'Payment Pending',
        latestUpdate,
        estimatedDelivery,
        paymentDeadlineAt,
        paymentSubmittedAt: '',
        subtotal: cartSubtotal,
        discountAmount: promoDiscount,
        deliveryFee,
        totalAmount: finalAmount,
        itemsSummary: lineItems.map((i) => ({
          name: i.name,
          sizeLabel: i.sizeLabel,
          colorName: i.colorName,
          quantity: i.quantity,
          lineTotal: i.lineTotal,
        })),
        clientVerificationToken: '',
        createdAt: now,
        updatedAt: now,
      };

      const batch = writeBatch(db);
      batch.set(doc(db, 'orders', orderId), orderDoc);
      batch.set(doc(db, 'orderTracking', emailTrackingHash), trackingDoc);
      if (phoneTrackingHash !== emailTrackingHash) {
        batch.set(doc(db, 'orderTracking', phoneTrackingHash), trackingDoc);
      }
      await batch.commit();

      const deliveryAddressSummary =
        deliveryMethod === 'collection'
          ? `Store Collection · ${storeSettings.address}`
          : `${street.trim()}, ${suburb.trim()}, ${city.trim()}, ${province} ${postalCode.trim()}`;

      setActiveOrder({
        orderId,
        orderRef,
        paymentSecret,
        customerName: fullName.trim(),
        email: cleanEmail,
        phone: phone.trim(),
        deliveryMethod,
        deliveryAddressSummary,
        paymentMethod: 'manual_eft',
        paymentStatus: 'Pending',
        orderStatus: 'Payment Pending',
        paymentReference: orderRef,
        paymentDeadlineAt,
        subtotal: cartSubtotal,
        discountAmount: promoDiscount,
        deliveryFee,
        totalAmount: finalAmount,
        promoCode: appliedPromo?.code || null,
        items: lineItems,
        createdAt: now,
      });

      clearCart();

      void sendOrderEmailNotification({
        eventType: 'order_placed',
        orderRef,
        customerName: fullName.trim(),
        customerEmail: cleanEmail,
        customerPhone: phone.trim(),
        totalAmountZar: finalAmount,
        orderStatus: 'Payment Pending',
        paymentStatus: 'Pending',
        latestUpdate,
        paymentDeadlineAt,
        storeSettings,
      });

      pushToast(`Reference ${orderRef} generated. Proceed with EFT transfer.`, 'success');
      navigate({ page: 'payment' });
    } catch (error) {
      console.error('Checkout creation error:', error);
      pushToast('Unable to save your order. Please verify your details and try again.', 'error');
      handleFirestoreError(error, OperationType.WRITE, 'orders');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
      <button
        type="button"
        onClick={() => navigate({ page: 'cart' })}
        className="inline-flex items-center gap-2 text-xs font-medium text-[#1E1E1C]/65 hover:text-[#1E1E1C] mb-6 cursor-pointer"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        <span>Return to Shopping Cart</span>
      </button>

      <div className="mb-8">
        <p className="text-xs tracking-[0.18em] uppercase text-[#6E7F29] font-semibold mb-2">
          Direct Bank Transfer Checkout
        </p>
        <h1 className="font-serif text-3xl sm:text-4xl font-medium">Complete Your Order</h1>
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 space-y-8">
          {/* Step 1: Customer Information */}
          <section className="bg-white border border-[#1E1E1C]/10 rounded-2xl p-6 sm:p-8 space-y-5">
            <h2 className="font-serif text-xl font-medium">1. Customer Information</h2>
            <p className="text-xs text-[#1E1E1C]/65">
              Your unique EFT payment reference will be linked directly to these customer details
              and sent to your email.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#1E1E1C]/75 mb-1.5">
                  Full Name & Surname *
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. Nomsa Khumalo"
                  className="w-full px-3.5 py-2.5 bg-[#F8F6F2] border border-[#1E1E1C]/15 rounded-lg text-sm focus:outline-none focus:border-[#6E7F29]"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#1E1E1C]/75 mb-1.5">
                  Email Address *
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.co.za"
                  className="w-full px-3.5 py-2.5 bg-[#F8F6F2] border border-[#1E1E1C]/15 rounded-lg text-sm focus:outline-none focus:border-[#6E7F29]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#1E1E1C]/75 mb-1.5">
                  Contact Number *
                </label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="082 123 4567"
                  className="w-full px-3.5 py-2.5 bg-[#F8F6F2] border border-[#1E1E1C]/15 rounded-lg text-sm font-mono focus:outline-none focus:border-[#6E7F29]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#1E1E1C]/75 mb-1.5">
                  WhatsApp Number
                </label>
                <input
                  type="tel"
                  value={whatsapp}
                  disabled={sameWhatsapp}
                  onChange={(e) => setWhatsapp(e.target.value)}
                  placeholder="082 123 4567"
                  className="w-full px-3.5 py-2.5 bg-[#F8F6F2] border border-[#1E1E1C]/15 rounded-lg text-sm font-mono disabled:opacity-60 focus:outline-none focus:border-[#6E7F29]"
                />
                <label className="inline-flex items-center gap-2 text-xs text-[#1E1E1C]/70 mt-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={sameWhatsapp}
                    onChange={(e) => setSameWhatsapp(e.target.checked)}
                    className="accent-[#6E7F29]"
                  />
                  <span>Same as contact number</span>
                </label>
              </div>
            </div>
          </section>

          {/* Step 2: Delivery Information */}
          <section className="bg-white border border-[#1E1E1C]/10 rounded-2xl p-6 sm:p-8 space-y-5">
            <h2 className="font-serif text-xl font-medium">2. Delivery or Collection</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setDeliveryMethod('delivery')}
                className={`p-4 rounded-xl border text-left transition-all cursor-pointer ${
                  deliveryMethod === 'delivery'
                    ? 'border-[#6E7F29] bg-[#6E7F29]/8 ring-1 ring-[#6E7F29]'
                    : 'border-[#1E1E1C]/15 hover:border-[#1E1E1C]/40'
                }`}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <span className="inline-flex items-center gap-2 font-medium text-sm">
                    <Truck className="w-4 h-4 text-[#6E7F29]" />
                    Local Delivery
                  </span>
                  <span className="text-xs font-mono font-semibold tabular-nums">
                    {cartSubtotal >= storeSettings.freeDeliveryThreshold
                      ? 'Free'
                      : formatZar(storeSettings.localDeliveryFee)}
                  </span>
                </div>
                <p className="text-xs text-[#1E1E1C]/65">
                  Dedicated furniture delivery to your door.
                </p>
              </button>

              <button
                type="button"
                onClick={() => setDeliveryMethod('collection')}
                className={`p-4 rounded-xl border text-left transition-all cursor-pointer ${
                  deliveryMethod === 'collection'
                    ? 'border-[#6E7F29] bg-[#6E7F29]/8 ring-1 ring-[#6E7F29]'
                    : 'border-[#1E1E1C]/15 hover:border-[#1E1E1C]/40'
                }`}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <span className="inline-flex items-center gap-2 font-medium text-sm">
                    <Store className="w-4 h-4 text-[#6E7F29]" />
                    Store Collection
                  </span>
                  <span className="text-xs font-mono font-semibold text-[#6E7F29]">Free</span>
                </div>
                <p className="text-xs text-[#1E1E1C]/65">
                  Collect from {storeSettings.address}.
                </p>
              </button>
            </div>

            {deliveryMethod === 'collection' ? (
              <div className="p-4 rounded-xl bg-[#EFECE6]/70 border border-[#1E1E1C]/10 flex items-start gap-3 text-xs text-[#1E1E1C]/80">
                <MapPin className="w-4 h-4 text-[#6E7F29] shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-[#1E1E1C] mb-1">
                    Lokife Showroom Collection Point
                  </p>
                  <p>{storeSettings.address}</p>
                  <p className="text-[#1E1E1C]/65 mt-1">{storeSettings.operatingHours}</p>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-[#1E1E1C]/75 mb-1.5">
                    Street Address *
                  </label>
                  <input
                    type="text"
                    required
                    value={street}
                    onChange={(e) => setStreet(e.target.value)}
                    placeholder="House / Complex No. and Street Name"
                    className="w-full px-3.5 py-2.5 bg-[#F8F6F2] border border-[#1E1E1C]/15 rounded-lg text-sm focus:outline-none focus:border-[#6E7F29]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#1E1E1C]/75 mb-1.5">
                    Suburb *
                  </label>
                  <input
                    type="text"
                    required
                    value={suburb}
                    onChange={(e) => setSuburb(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-[#F8F6F2] border border-[#1E1E1C]/15 rounded-lg text-sm focus:outline-none focus:border-[#6E7F29]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#1E1E1C]/75 mb-1.5">
                    City *
                  </label>
                  <input
                    type="text"
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-[#F8F6F2] border border-[#1E1E1C]/15 rounded-lg text-sm focus:outline-none focus:border-[#6E7F29]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#1E1E1C]/75 mb-1.5">
                    Province *
                  </label>
                  <select
                    value={province}
                    onChange={(e) => setProvince(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-[#F8F6F2] border border-[#1E1E1C]/15 rounded-lg text-sm focus:outline-none focus:border-[#6E7F29]"
                  >
                    {SOUTH_AFRICAN_PROVINCES.map((prov) => (
                      <option key={prov} value={prov}>
                        {prov}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#1E1E1C]/75 mb-1.5">
                    Postal Code *
                  </label>
                  <input
                    type="text"
                    required
                    value={postalCode}
                    onChange={(e) => setPostalCode(e.target.value)}
                    placeholder="e.g. 2196"
                    className="w-full px-3.5 py-2.5 bg-[#F8F6F2] border border-[#1E1E1C]/15 rounded-lg text-sm font-mono focus:outline-none focus:border-[#6E7F29]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-[#1E1E1C]/75 mb-1.5">
                    Delivery Instructions (Estate access, floor level, preferred day)
                  </label>
                  <textarea
                    rows={2}
                    value={instructions}
                    onChange={(e) => setInstructions(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-[#F8F6F2] border border-[#1E1E1C]/15 rounded-lg text-sm focus:outline-none focus:border-[#6E7F29]"
                  />
                </div>
              </div>
            )}
          </section>

          {/* Step 3: Manual Bank Transfer Only */}
          <section className="bg-white border border-[#1E1E1C]/10 rounded-2xl p-6 sm:p-8 space-y-5">
            <h2 className="font-serif text-xl font-medium">3. Payment Method: Manual Bank Transfer (EFT)</h2>

            <div className="p-5 rounded-xl border border-[#6E7F29] bg-[#6E7F29]/8 space-y-3">
              <div className="flex items-start gap-3.5">
                <Building2 className="w-5 h-5 text-[#6E7F29] shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-[#1E1E1C]">
                    Direct EFT Bank Transfer &amp; Proof Upload
                  </p>
                  <p className="text-xs text-[#1E1E1C]/75 mt-1 leading-relaxed">
                    Completing checkout generates a unique payment reference linked to your details.
                    You will receive Lokife’s banking details, your exact amount payable, and can
                    upload your proof of payment directly on the next step.
                  </p>
                </div>
              </div>

              <div className="pt-2 border-t border-[#6E7F29]/20 flex items-center gap-2 text-xs text-[#1E1E1C]/75">
                <Clock className="w-4 h-4 text-[#6E7F29] shrink-0" />
                <span>
                  Allowed payment window: <strong>48 hours</strong> from checkout before an unpaid
                  order may expire.
                </span>
              </div>
            </div>

            {formError && (
              <div
                role="alert"
                className="p-3.5 rounded-lg bg-[#B84A14]/10 border border-[#B84A14]/30 text-xs font-medium text-[#B84A14]"
              >
                {formError}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3.5 px-6 bg-[#6E7F29] text-white text-sm font-medium rounded-lg hover:bg-[#5c6b21] disabled:opacity-55 transition-colors cursor-pointer"
            >
              {submitting
                ? 'Generating Payment Reference...'
                : 'Complete Checkout & Get Banking Details'}
            </button>
          </section>
        </div>

        {/* Right Column: Pinned Order Review */}
        <aside className="lg:col-span-5 bg-[#EFECE6] border border-[#1E1E1C]/10 rounded-2xl p-6 sm:p-7 space-y-5 lg:sticky lg:top-24">
          <h2 className="font-serif text-xl font-medium">Order Review</h2>

          <div className="divide-y divide-[#1E1E1C]/10 max-h-80 overflow-y-auto pr-1">
            {cart.map((item) => (
              <div key={item.key} className="py-3 flex items-center justify-between gap-3 text-sm">
                <div className="min-w-0">
                  <p className="font-medium text-[#1E1E1C] truncate">
                    {item.name} × {item.quantity}
                  </p>
                  <p className="text-xs text-[#1E1E1C]/60">
                    {item.sizeLabel} · {item.colorName}
                  </p>
                </div>
                <span className="font-medium tabular-nums shrink-0">
                  {formatZar(item.unitPrice * item.quantity)}
                </span>
              </div>
            ))}
          </div>

          <div className="space-y-2.5 text-sm pt-4 border-t border-[#1E1E1C]/12">
            <div className="flex justify-between">
              <span className="text-[#1E1E1C]/75">Subtotal</span>
              <span className="tabular-nums font-medium">{formatZar(cartSubtotal)}</span>
            </div>
            {promoDiscount > 0 && (
              <div className="flex justify-between text-[#6E7F29]">
                <span>Discount ({appliedPromo?.code})</span>
                <span className="tabular-nums font-medium">−{formatZar(promoDiscount)}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-[#1E1E1C]/75">
                {deliveryMethod === 'collection' ? 'Store Collection' : 'Local Delivery'}
              </span>
              <span className="tabular-nums font-medium">
                {deliveryFee === 0 ? 'Free' : formatZar(deliveryFee)}
              </span>
            </div>
          </div>

          <div className="pt-4 border-t border-[#1E1E1C]/15 flex items-baseline justify-between">
            <span className="font-medium">Exact Amount Payable (ZAR)</span>
            <span className="text-2xl font-bold tabular-nums">{formatZar(finalAmount)}</span>
          </div>

          <div className="flex items-center gap-2 text-xs text-[#1E1E1C]/65 pt-2">
            <ShieldCheck className="w-4 h-4 text-[#6E7F29] shrink-0" />
            <span>Unique EFT reference generated &amp; verified directly against our bank statement.</span>
          </div>
        </aside>
      </form>
    </div>
  );
};
