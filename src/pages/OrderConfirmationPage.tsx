import React from 'react';
import { motion } from 'motion/react';
import { CheckCircle2, Clock, Mail, PackageCheck, Printer, Upload } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { buildWhatsAppLink, formatDateTimeZa, formatZar } from '../lib/utils';

export const OrderConfirmationPage: React.FC = () => {
  const { activeOrder, storeSettings, navigate, trackAnalyticsEvent } = useStore();

  if (!activeOrder) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center">
        <h1 className="font-serif text-3xl mb-3">Order Receipt</h1>
        <p className="text-sm text-[#1E1E1C]/70 mb-6">
          Use your order reference and email or phone number to view and track an existing order.
        </p>
        <button
          type="button"
          onClick={() => navigate({ page: 'track-order' })}
          className="px-6 py-3 bg-[#6E7F29] text-white text-sm font-medium rounded-lg cursor-pointer"
        >
          Track My Order
        </button>
      </div>
    );
  }

  const isWaitingVerification = activeOrder.paymentStatus === 'Pending Verification';
  const isPaid = activeOrder.paymentStatus === 'Paid';
  const isPendingProof = activeOrder.paymentStatus === 'Pending';

  const whatsappReceiptMsg = `Hello Lokife Furniture Outlets, I have placed order ${activeOrder.orderRef} (${formatZar(activeOrder.totalAmount)}) via Manual EFT.`;

  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
      className="max-w-3xl mx-auto px-4 sm:px-6 py-10 sm:py-16"
    >
      <div className="bg-white border border-[#1E1E1C]/12 rounded-2xl overflow-hidden shadow-xs">
        {/* Receipt Header */}
        <div className="bg-[#EFECE6] px-6 sm:px-10 py-8 border-b border-[#1E1E1C]/10 text-center">
          <div className="w-12 h-12 rounded-full bg-[#6E7F29]/15 text-[#6E7F29] flex items-center justify-center mx-auto mb-4">
            {isPendingProof ? <Clock className="w-6 h-6" /> : <CheckCircle2 className="w-6 h-6" />}
          </div>
          <p className="text-xs tracking-[0.2em] uppercase text-[#6E7F29] font-semibold mb-1">
            {isWaitingVerification
              ? 'Payment Submitted — Waiting for Verification'
              : isPaid
                ? 'Payment Verified — Order In Processing'
                : 'Order Logged — Awaiting Proof of Payment'}
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-medium text-[#1E1E1C] mb-2">
            {isWaitingVerification
              ? 'Proof of Payment Received'
              : isPaid
                ? 'Payment Confirmed'
                : 'Order Placed'}
          </h1>
          <p className="text-sm text-[#1E1E1C]/75">
            Unique Payment Reference:{' '}
            <span className="font-mono font-semibold text-[#B84A14]">{activeOrder.orderRef}</span>
          </p>
          <p className="text-xs text-[#1E1E1C]/60 mt-1">
            Placed on {formatDateTimeZa(activeOrder.createdAt)}
          </p>
        </div>

        {/* Email & Verification Status Notice */}
        <div className="px-6 sm:px-10 pt-6">
          <div className="p-4 rounded-xl bg-[#F8F6F2] border border-[#1E1E1C]/10 flex items-start gap-3 text-xs text-[#1E1E1C]/80">
            <Mail className="w-4 h-4 text-[#6E7F29] shrink-0 mt-0.5" />
            <div>
              {isWaitingVerification ? (
                <>
                  <p className="font-semibold text-[#1E1E1C]">
                    Payment submitted — waiting for verification
                  </p>
                  <p className="mt-1 leading-relaxed">
                    A confirmation and tracking status email has been dispatched to{' '}
                    <strong>{activeOrder.email}</strong>. Our administrator has been notified to
                    verify your EFT deposit in our bank account, after which you will receive a
                    payment confirmation email and your order will move into{' '}
                    <strong>Processing</strong>.
                  </p>
                </>
              ) : isPaid ? (
                <p>
                  Your EFT payment has been verified and confirmed. Your order is now in processing.
                </p>
              ) : (
                <div className="space-y-2">
                  <p>
                    Please upload your proof of EFT payment before{' '}
                    <strong>{formatDateTimeZa(activeOrder.paymentDeadlineAt)}</strong> to avoid
                    order expiry.
                  </p>
                  <button
                    type="button"
                    onClick={() => navigate({ page: 'payment' })}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#6E7F29] text-white font-medium rounded-lg cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Upload Proof of Payment</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Receipt Body */}
        <div className="p-6 sm:p-10 space-y-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-sm">
            <div>
              <p className="text-xs uppercase tracking-wider text-[#1E1E1C]/55 mb-1.5">
                Linked Customer Details
              </p>
              <p className="font-semibold text-[#1E1E1C]">{activeOrder.customerName}</p>
              <p className="text-[#1E1E1C]/75">{activeOrder.email}</p>
              <p className="text-[#1E1E1C]/75 font-mono">{activeOrder.phone}</p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-wider text-[#1E1E1C]/55 mb-1.5">
                Fulfilment &amp; Payment Status
              </p>
              <p className="font-medium text-[#1E1E1C]">{activeOrder.deliveryAddressSummary}</p>
              <p className="text-[#1E1E1C]/75 mt-1">
                Payment:{' '}
                <span className="font-semibold text-[#6E7F29]">{activeOrder.paymentStatus}</span>
              </p>
              <p className="text-[#1E1E1C]/75">
                Order Stage:{' '}
                <span className="font-semibold text-[#1E1E1C]">{activeOrder.orderStatus}</span>
              </p>
              {activeOrder.proofOfPaymentName && (
                <p className="text-xs text-[#1E1E1C]/60 mt-1">
                  Proof attached: {activeOrder.proofOfPaymentName}
                </p>
              )}
            </div>
          </div>

          {/* Purchased Items */}
          <div className="border-t border-b border-[#1E1E1C]/10 py-5 space-y-3">
            <p className="text-xs uppercase tracking-wider text-[#1E1E1C]/55">Ordered Pieces</p>
            {activeOrder.items.map((item, idx) => (
              <div
                key={`${item.productId}-${idx}`}
                className="flex items-center justify-between gap-4 text-sm"
              >
                <div>
                  <p className="font-medium text-[#1E1E1C]">
                    {item.name} × {item.quantity}
                  </p>
                  <p className="text-xs text-[#1E1E1C]/60">
                    {item.sizeLabel} · {item.colorName}
                  </p>
                </div>
                <span className="font-medium tabular-nums">{formatZar(item.lineTotal)}</span>
              </div>
            ))}
          </div>

          {/* Totals */}
          <div className="space-y-2 text-sm max-w-xs ml-auto">
            <div className="flex justify-between">
              <span className="text-[#1E1E1C]/70">Subtotal</span>
              <span className="tabular-nums">{formatZar(activeOrder.subtotal)}</span>
            </div>
            {activeOrder.discountAmount > 0 && (
              <div className="flex justify-between text-[#6E7F29]">
                <span>Discount</span>
                <span className="tabular-nums">−{formatZar(activeOrder.discountAmount)}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-[#1E1E1C]/70">Delivery / Collection</span>
              <span className="tabular-nums">
                {activeOrder.deliveryFee === 0 ? 'Free' : formatZar(activeOrder.deliveryFee)}
              </span>
            </div>
            <div className="flex justify-between pt-3 border-t border-[#1E1E1C]/15 text-base font-bold">
              <span>{isPaid ? 'Total Paid' : 'Amount Payable'}</span>
              <span className="tabular-nums">{formatZar(activeOrder.totalAmount)}</span>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="no-print pt-4 border-t border-[#1E1E1C]/10 grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => navigate({ page: 'track-order', orderRef: activeOrder.orderRef })}
              className="inline-flex items-center justify-center gap-2 py-3 px-5 bg-[#6E7F29] text-white text-sm font-medium rounded-lg hover:bg-[#5c6b21] cursor-pointer"
            >
              <PackageCheck className="w-4 h-4" />
              <span>Track My Order</span>
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center justify-center gap-2 py-3 px-5 border border-[#1E1E1C]/20 text-[#1E1E1C] text-sm font-medium rounded-lg hover:bg-[#EFECE6] cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>Download / Print Receipt</span>
            </button>

            <a
              href={buildWhatsAppLink(storeSettings.whatsapp, whatsappReceiptMsg)}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() =>
                trackAnalyticsEvent('whatsapp_click', { productName: `Order ${activeOrder.orderRef}` })
              }
              className="inline-flex items-center justify-center gap-2 py-3 px-5 border border-[#1E1E1C]/20 text-[#1E1E1C] text-sm font-medium rounded-lg hover:bg-[#EFECE6]"
            >
              <img
                src="/assets/aistudio/whatsappicon_013dd74f.png"
                alt="WhatsApp"
                className="w-4.5 h-4.5 object-contain shrink-0"
              />
              <span>Contact Lokife on WhatsApp</span>
            </a>

            <button
              type="button"
              onClick={() => navigate({ page: 'shop', category: 'All' })}
              className="py-3 px-5 bg-[#1E1E1C] text-[#F8F6F2] text-sm font-medium rounded-lg hover:bg-black cursor-pointer"
            >
              Continue Shopping
            </button>
          </div>
        </div>
      </div>
    </motion.div>
  );
};
