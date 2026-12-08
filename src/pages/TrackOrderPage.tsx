import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { doc, onSnapshot } from 'firebase/firestore';
import { Check, Clock, Package, Search, Upload } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { db } from '../lib/firebase';
import {
  buildWhatsAppLink,
  formatDateTimeZa,
  formatZar,
  normalizePhoneForHash,
  sha256Hex,
} from '../lib/utils';
import { ORDER_TRACKING_STAGES, type OrderTrackingDoc } from '../types';

export const TrackOrderPage: React.FC = () => {
  const { route, activeOrder, storeSettings, navigate, trackAnalyticsEvent } = useStore();

  const [orderRefInput, setOrderRefInput] = useState(route.orderRef || activeOrder?.orderRef || '');
  const [contactInput, setContactInput] = useState(activeOrder?.email || '');
  const [activeLookupHash, setActiveLookupHash] = useState<string | null>(null);
  const [trackingDoc, setTrackingDoc] = useState<OrderTrackingDoc | null>(null);
  const [loading, setLoading] = useState(false);
  const [lookupError, setLookupError] = useState('');

  useEffect(() => {
    if (route.orderRef) {
      setOrderRefInput(route.orderRef);
    }
  }, [route.orderRef]);

  useEffect(() => {
    if (!activeLookupHash) return;
    setLoading(true);
    setLookupError('');

    const unsub = onSnapshot(
      doc(db, 'orderTracking', activeLookupHash),
      (snap) => {
        setLoading(false);
        if (!snap.exists()) {
          setTrackingDoc(null);
          setLookupError(
            'No matching order was found. Please verify your Order Reference and Email/Phone.'
          );
          return;
        }
        setTrackingDoc(snap.data() as OrderTrackingDoc);
      },
      () => {
        setLoading(false);
        setLookupError('Unable to verify order details right now. Please check and try again.');
      }
    );

    return () => unsub();
  }, [activeLookupHash]);

  const handleTrackSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLookupError('');
    const refClean = orderRefInput.trim().toUpperCase();
    const contactRaw = contactInput.trim();
    if (!refClean || !contactRaw) {
      setLookupError('Enter both your Order Reference Number and associated Email or Phone.');
      return;
    }

    const normalizedContact = contactRaw.includes('@')
      ? contactRaw.toLowerCase()
      : normalizePhoneForHash(contactRaw);

    const hash = await sha256Hex(`${refClean}:${normalizedContact}`);
    setActiveLookupHash(hash);
  };

  const currentStageIdx = trackingDoc
    ? ORDER_TRACKING_STAGES.indexOf(trackingDoc.orderStatus)
    : -1;

  const canResumeProofUpload =
    trackingDoc &&
    activeOrder &&
    activeOrder.orderRef === trackingDoc.orderRef &&
    trackingDoc.paymentStatus === 'Pending' &&
    trackingDoc.orderStatus === 'Payment Pending';

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16">
      <div className="text-center max-w-2xl mx-auto mb-10">
        <p className="text-xs tracking-[0.18em] uppercase text-[#6E7F29] font-semibold mb-2">
          Live Order &amp; Payment Visibility
        </p>
        <h1 className="font-serif text-3xl sm:text-4xl font-medium text-[#1E1E1C] mb-3">
          Track Your Lokife Order
        </h1>
        <p className="text-sm text-[#1E1E1C]/70">
          Enter your unique order reference number along with the email address or phone number used
          at checkout for real-time payment verification and delivery progress updates.
        </p>
      </div>

      {/* Verification Form */}
      <form
        onSubmit={handleTrackSubmit}
        className="bg-white border border-[#1E1E1C]/10 rounded-2xl p-6 sm:p-8 mb-8 grid grid-cols-1 md:grid-cols-12 gap-4 items-end"
      >
        <div className="md:col-span-5">
          <label className="block text-xs font-medium text-[#1E1E1C]/75 mb-1.5">
            Order / Payment Reference Number
          </label>
          <input
            type="text"
            required
            value={orderRefInput}
            onChange={(e) => setOrderRefInput(e.target.value)}
            placeholder="e.g. LKF-NK-268419"
            className="w-full px-3.5 py-2.5 bg-[#F8F6F2] border border-[#1E1E1C]/18 rounded-lg text-sm font-mono uppercase focus:outline-none focus:border-[#6E7F29]"
          />
        </div>
        <div className="md:col-span-5">
          <label className="block text-xs font-medium text-[#1E1E1C]/75 mb-1.5">
            Email Address or Phone Number
          </label>
          <input
            type="text"
            required
            value={contactInput}
            onChange={(e) => setContactInput(e.target.value)}
            placeholder="you@example.co.za or 0821234567"
            className="w-full px-3.5 py-2.5 bg-[#F8F6F2] border border-[#1E1E1C]/18 rounded-lg text-sm focus:outline-none focus:border-[#6E7F29]"
          />
        </div>
        <div className="md:col-span-2">
          <button
            type="submit"
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 bg-[#6E7F29] text-white text-sm font-medium rounded-lg hover:bg-[#5c6b21] cursor-pointer"
          >
            <Search className="w-4 h-4" />
            <span>{loading ? 'Checking...' : 'Track'}</span>
          </button>
        </div>
      </form>

      {activeOrder && !trackingDoc && (
        <div className="text-center mb-8">
          <button
            type="button"
            onClick={async () => {
              setOrderRefInput(activeOrder.orderRef);
              setContactInput(activeOrder.email);
              const hash = await sha256Hex(
                `${activeOrder.orderRef.toUpperCase()}:${activeOrder.email.toLowerCase()}`
              );
              setActiveLookupHash(hash);
            }}
            className="text-xs font-medium text-[#6E7F29] hover:underline cursor-pointer"
          >
            Quick-fill recent order ({activeOrder.orderRef})
          </button>
        </div>
      )}

      {lookupError && (
        <div className="bg-[#EFECE6] border border-[#B84A14]/30 rounded-xl p-5 text-sm text-[#B84A14] text-center mb-8">
          {lookupError}
        </div>
      )}

      {trackingDoc && (
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
          className="bg-white border border-[#1E1E1C]/10 rounded-2xl p-6 sm:p-9 space-y-8"
        >
          {/* Header summary */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#1E1E1C]/10">
            <div>
              <p className="text-xs text-[#1E1E1C]/60">Payment &amp; Order Reference</p>
              <h2 className="font-mono text-2xl font-semibold text-[#1E1E1C]">
                {trackingDoc.orderRef}
              </h2>
              <p className="text-xs text-[#1E1E1C]/60 mt-1">
                Placed {formatDateTimeZa(trackingDoc.createdAt)} · Last updated{' '}
                {formatDateTimeZa(trackingDoc.updatedAt)}
              </p>
            </div>
            <div className="sm:text-right">
              <p className="text-xs text-[#1E1E1C]/60">Current Order Status</p>
              <p
                className={`text-lg font-semibold ${
                  trackingDoc.orderStatus === 'Expired' || trackingDoc.orderStatus === 'Cancelled'
                    ? 'text-[#B84A14]'
                    : 'text-[#6E7F29]'
                }`}
              >
                {trackingDoc.orderStatus}
              </p>
              <p className="text-xs text-[#1E1E1C]/70 mt-0.5">
                Payment: <span className="font-medium">{trackingDoc.paymentStatus}</span>
              </p>
            </div>
          </div>

          {/* Pending Verification / Pending Proof Banner */}
          {trackingDoc.paymentStatus === 'Pending Verification' && (
            <div className="p-4 rounded-xl bg-[#D4A359]/15 border border-[#D4A359]/40 flex items-start gap-3 text-xs sm:text-sm text-[#1E1E1C]">
              <Clock className="w-4.5 h-4.5 text-[#B84A14] shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">Payment Submitted — Waiting for Verification</p>
                <p className="text-[#1E1E1C]/75 text-xs mt-0.5">
                  Our administrator is checking our business bank statement for reference{' '}
                  <span className="font-mono font-semibold">{trackingDoc.orderRef}</span>. Once
                  verified, you will receive an email confirming payment and your order will enter{' '}
                  <strong>Processing</strong>.
                </p>
              </div>
            </div>
          )}

          {canResumeProofUpload && (
            <div className="p-4 rounded-xl bg-[#EFECE6] border border-[#1E1E1C]/12 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="text-xs">
                <p className="font-semibold text-[#1E1E1C]">Proof of Payment Not Uploaded Yet</p>
                {trackingDoc.paymentDeadlineAt && (
                  <p className="text-[#B84A14] mt-0.5">
                    Complete EFT &amp; upload proof before{' '}
                    {formatDateTimeZa(trackingDoc.paymentDeadlineAt)}.
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => navigate({ page: 'payment' })}
                className="inline-flex items-center gap-2 px-4 py-2 bg-[#6E7F29] text-white text-xs font-medium rounded-lg hover:bg-[#5c6b21] cursor-pointer shrink-0"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Upload Proof of Payment</span>
              </button>
            </div>
          )}

          {/* 9-Stage Visual Stepper */}
          <div>
            <h3 className="text-xs uppercase tracking-wider text-[#1E1E1C]/60 font-semibold mb-5">
              Fulfilment Journey
            </h3>
            {trackingDoc.orderStatus === 'Expired' ? (
              <div className="p-4 rounded-xl bg-[#B84A14]/10 text-[#B84A14] text-sm font-medium">
                This order has expired because EFT payment was not received within the allowed
                payment period. Contact our showroom on WhatsApp if you need to place a new order
                or submit proof.
              </div>
            ) : trackingDoc.orderStatus === 'Cancelled' ? (
              <div className="p-4 rounded-xl bg-[#B84A14]/10 text-[#B84A14] text-sm font-medium">
                This order has been cancelled. Contact our showroom on WhatsApp for assistance.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-9 gap-3">
                {ORDER_TRACKING_STAGES.map((stage, idx) => {
                  const completed = currentStageIdx >= idx;
                  const isCurrent = currentStageIdx === idx;
                  return (
                    <div
                      key={stage}
                      className={`p-3 rounded-xl border text-left sm:text-center flex sm:flex-col items-center gap-3 sm:gap-2 transition-colors ${
                        isCurrent
                          ? 'border-[#6E7F29] bg-[#6E7F29]/10'
                          : completed
                            ? 'border-[#6E7F29]/35 bg-[#EFECE6]/60'
                            : 'border-[#1E1E1C]/10 opacity-55'
                      }`}
                    >
                      <span
                        className={`w-6 h-6 rounded-full flex items-center justify-center text-xs shrink-0 ${
                          completed
                            ? 'bg-[#6E7F29] text-white'
                            : 'bg-[#EFECE6] text-[#1E1E1C]/60'
                        }`}
                      >
                        {completed ? <Check className="w-3.5 h-3.5" /> : idx + 1}
                      </span>
                      <span className="text-[11px] font-medium leading-tight text-[#1E1E1C]">
                        {stage}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Latest Update & Delivery */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-[#EFECE6]/70 rounded-xl p-5 border border-[#1E1E1C]/8 text-sm">
            <div>
              <p className="text-xs uppercase tracking-wider text-[#1E1E1C]/55 mb-1">
                Latest Showroom Update
              </p>
              <p className="text-[#1E1E1C] font-medium">
                {trackingDoc.latestUpdate || 'Order logged with Lokife dispatch team.'}
              </p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-wider text-[#1E1E1C]/55 mb-1">
                Fulfilment &amp; Timing
              </p>
              <p className="text-[#1E1E1C]">
                {trackingDoc.deliveryMethod === 'collection'
                  ? `Showroom Collection · ${storeSettings.address}`
                  : 'Local Door-to-Door Delivery'}
              </p>
              {trackingDoc.estimatedDelivery && (
                <p className="text-xs text-[#1E1E1C]/70 mt-1">{trackingDoc.estimatedDelivery}</p>
              )}
            </div>
          </div>

          {/* Item Details */}
          <div className="space-y-3">
            <h3 className="text-xs uppercase tracking-wider text-[#1E1E1C]/60 font-semibold">
              Order Items
            </h3>
            <div className="divide-y divide-[#1E1E1C]/8 border-t border-b border-[#1E1E1C]/10">
              {trackingDoc.itemsSummary.map((item, idx) => (
                <div key={idx} className="py-3 flex items-center justify-between text-sm">
                  <div className="flex items-center gap-3">
                    <Package className="w-4 h-4 text-[#6E7F29] shrink-0" />
                    <div>
                      <p className="font-medium">
                        {item.name} × {item.quantity}
                      </p>
                      <p className="text-xs text-[#1E1E1C]/60">
                        {item.sizeLabel} · {item.colorName}
                      </p>
                    </div>
                  </div>
                  <span className="font-medium tabular-nums">{formatZar(item.lineTotal)}</span>
                </div>
              ))}
            </div>
            <div className="flex justify-end text-sm font-bold pt-2 tabular-nums">
              Order Total: {formatZar(trackingDoc.totalAmount)}
            </div>
          </div>

          <div className="pt-4 border-t border-[#1E1E1C]/10 flex flex-wrap items-center justify-between gap-4">
            <p className="text-xs text-[#1E1E1C]/65">
              Need to change delivery timing or ask about your upholstery?
            </p>
            <a
              href={buildWhatsAppLink(
                storeSettings.whatsapp,
                `Hello Lokife Furniture Outlets, I am checking on my order ${trackingDoc.orderRef}.`
              )}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() =>
                trackAnalyticsEvent('whatsapp_click', { productName: `Track ${trackingDoc.orderRef}` })
              }
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#1E1E1C] text-white text-xs font-medium rounded-lg hover:bg-black"
            >
              <img
                src="/assets/aistudio/whatsappicon_013dd74f.png"
                alt="WhatsApp"
                className="w-4.5 h-4.5 object-contain shrink-0"
              />
              <span>WhatsApp Order Support</span>
            </a>
          </div>
        </motion.div>
      )}
    </div>
  );
};
