import React, { useState } from 'react';
import { doc, writeBatch } from 'firebase/firestore';
import {
  AlertCircle,
  ArrowLeft,
  Building2,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  FileText,
  Lock,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { sendOrderEmailNotification } from '../lib/notifications';
import {
  formatDateTimeZa,
  formatZar,
  normalizePhoneForHash,
  prepareProofOfPaymentUpload,
  sha256Hex,
} from '../lib/utils';

export const PaymentPage: React.FC = () => {
  const {
    activeOrder,
    setActiveOrder,
    storeSettings,
    navigate,
    trackAnalyticsEvent,
    pushToast,
  } = useStore();

  const [proofFileName, setProofFileName] = useState(activeOrder?.proofOfPaymentName || '');
  const [proofDataUrl, setProofDataUrl] = useState(activeOrder?.proofOfPaymentData || '');
  const [proofType, setProofType] = useState<'image' | 'pdf' | ''>(
    activeOrder?.proofOfPaymentType || ''
  );
  const [copiedField, setCopiedField] = useState<string>('');
  const [processing, setProcessing] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  if (!activeOrder) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center">
        <h1 className="font-serif text-3xl mb-3">No Active EFT Order Session</h1>
        <p className="text-sm text-[#1E1E1C]/70 mb-6">
          Start from your shopping cart or track an existing order using your reference number.
        </p>
        <div className="flex justify-center gap-3">
          <button
            type="button"
            onClick={() => navigate({ page: 'shop', category: 'All' })}
            className="px-5 py-2.5 bg-[#6E7F29] text-white text-sm font-medium rounded-lg cursor-pointer"
          >
            Browse Furniture
          </button>
          <button
            type="button"
            onClick={() => navigate({ page: 'track-order' })}
            className="px-5 py-2.5 border border-[#1E1E1C]/20 text-sm font-medium rounded-lg cursor-pointer"
          >
            Track Order
          </button>
        </div>
      </div>
    );
  }

  const handleCopy = (label: string, value: string) => {
    void navigator.clipboard?.writeText(value);
    setCopiedField(label);
    pushToast(`${label} copied.`, 'info');
    window.setTimeout(() => setCopiedField(''), 2000);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg('');
    try {
      const prepared = await prepareProofOfPaymentUpload(file);
      setProofFileName(prepared.fileName);
      setProofDataUrl(prepared.dataUrl);
      setProofType(prepared.type);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to read proof of payment file.');
    }
  };

  const handleManualEftSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!proofFileName || !proofDataUrl) {
      setErrorMsg('Please attach your Proof of Payment (screenshot image or PDF) before submitting.');
      return;
    }

    setProcessing(true);
    try {
      const now = new Date().toISOString();
      const cleanEmail = activeOrder.email.trim().toLowerCase();
      const cleanPhone = normalizePhoneForHash(activeOrder.phone);

      const [emailHash, phoneHash] = await Promise.all([
        sha256Hex(`${activeOrder.orderRef.toUpperCase()}:${cleanEmail}`),
        sha256Hex(`${activeOrder.orderRef.toUpperCase()}:${cleanPhone}`),
      ]);

      const latestUpdate =
        'Payment submitted — waiting for verification against our business bank account.';

      const batch = writeBatch(db);
      batch.update(doc(db, 'orders', activeOrder.orderId), {
        paymentStatus: 'Pending Verification',
        orderStatus: 'Payment Pending',
        paymentReference: activeOrder.orderRef,
        paymentGatewayNote: 'Manual EFT proof uploaded — awaiting administrator bank verification',
        proofOfPaymentName: proofFileName.slice(0, 160),
        proofOfPaymentData: proofDataUrl,
        proofOfPaymentType: proofType,
        paymentSubmittedAt: now,
        latestUpdate,
        clientVerificationToken: activeOrder.paymentSecret,
        updatedAt: now,
      });

      const trackingUpdate = {
        paymentStatus: 'Pending Verification',
        orderStatus: 'Payment Pending',
        paymentSubmittedAt: now,
        latestUpdate,
        clientVerificationToken: activeOrder.paymentSecret,
        updatedAt: now,
      };
      batch.update(doc(db, 'orderTracking', emailHash), trackingUpdate);
      if (phoneHash !== emailHash) {
        batch.update(doc(db, 'orderTracking', phoneHash), trackingUpdate);
      }

      await batch.commit();

      setActiveOrder({
        ...activeOrder,
        paymentStatus: 'Pending Verification',
        orderStatus: 'Payment Pending',
        paymentReference: activeOrder.orderRef,
        paymentGatewayNote: 'Manual EFT proof uploaded — awaiting administrator bank verification',
        proofOfPaymentName: proofFileName,
        proofOfPaymentData: proofDataUrl,
        proofOfPaymentType: proofType,
        paymentSubmittedAt: now,
      });

      trackAnalyticsEvent('purchase', {
        value: activeOrder.totalAmount,
        productName: activeOrder.orderRef,
      });

      void sendOrderEmailNotification({
        eventType: 'proof_submitted',
        orderRef: activeOrder.orderRef,
        customerName: activeOrder.customerName,
        customerEmail: activeOrder.email,
        customerPhone: activeOrder.phone,
        totalAmountZar: activeOrder.totalAmount,
        orderStatus: 'Payment Pending',
        paymentStatus: 'Pending Verification',
        latestUpdate,
        proofOfPaymentName: proofFileName,
        paymentDeadlineAt: activeOrder.paymentDeadlineAt,
        storeSettings,
      });

      pushToast('Proof of payment submitted! Admin notified for bank verification.', 'success');
      navigate({ page: 'order-confirmation' });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `orders/${activeOrder.orderId}`);
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
      <button
        type="button"
        onClick={() => navigate({ page: 'track-order', orderRef: activeOrder.orderRef })}
        className="inline-flex items-center gap-2 text-xs font-medium text-[#1E1E1C]/65 hover:text-[#1E1E1C] mb-6 cursor-pointer"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        <span>View Order Tracking</span>
      </button>

      <div className="bg-white border border-[#1E1E1C]/12 rounded-2xl overflow-hidden shadow-xs">
        {/* Header with Linked Reference & Amount */}
        <div className="bg-[#1E1E1C] text-[#F8F6F2] px-6 sm:px-8 py-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="inline-flex items-center gap-1.5 text-xs tracking-[0.16em] uppercase text-[#D4A359] mb-1">
              <Lock className="w-3.5 h-3.5" />
              <span>Manual Bank Transfer (EFT) · South Africa (ZAR)</span>
            </p>
            <h1 className="font-serif text-2xl sm:text-3xl font-medium">
              Ref: {activeOrder.orderRef}
            </h1>
          </div>
          <div className="sm:text-right">
            <p className="text-xs text-white/65">Exact Amount Payable</p>
            <p className="text-2xl sm:text-3xl font-semibold text-[#D4A359] tabular-nums">
              {formatZar(activeOrder.totalAmount)}
            </p>
          </div>
        </div>

        <div className="p-6 sm:p-8 space-y-6">
          {/* Reference Linked to Customer Details */}
          <div className="p-4 sm:p-5 rounded-xl bg-[#EFECE6]/70 border border-[#1E1E1C]/10 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-[#1E1E1C]/80">
            <div>
              <p className="uppercase tracking-wider text-[10px] text-[#1E1E1C]/55 mb-1">
                Reference Linked to Customer
              </p>
              <p className="font-semibold text-sm text-[#1E1E1C]">{activeOrder.customerName}</p>
              <p>{activeOrder.email}</p>
              <p className="font-mono mt-0.5">{activeOrder.phone}</p>
            </div>
            <div>
              <p className="uppercase tracking-wider text-[10px] text-[#1E1E1C]/55 mb-1">
                Delivery &amp; Payment Window
              </p>
              <p className="font-medium text-[#1E1E1C]">{activeOrder.deliveryAddressSummary}</p>
              {activeOrder.paymentDeadlineAt && (
                <p className="inline-flex items-center gap-1.5 text-[#B84A14] font-medium mt-1.5">
                  <Clock className="w-3.5 h-3.5 shrink-0" />
                  <span>Pay before {formatDateTimeZa(activeOrder.paymentDeadlineAt)}</span>
                </p>
              )}
            </div>
          </div>

          {/* Step 1: Business Banking Details */}
          <form onSubmit={handleManualEftSubmit} className="space-y-6">
            <div className="flex items-center gap-2.5">
              <Building2 className="w-5 h-5 text-[#6E7F29]" />
              <h2 className="font-serif text-xl font-medium">
                1. Make Your EFT Bank Transfer
              </h2>
            </div>

            <div className="bg-[#EFECE6] rounded-xl p-5 border border-[#1E1E1C]/10 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-xs text-[#1E1E1C]/60">Bank</p>
                <p className="font-medium">{storeSettings.bankName}</p>
              </div>
              <div>
                <p className="text-xs text-[#1E1E1C]/60">Account Holder</p>
                <p className="font-medium">{storeSettings.accountHolder}</p>
              </div>
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-xs text-[#1E1E1C]/60">Account Number</p>
                  <p className="font-mono font-semibold">{storeSettings.accountNumber}</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopy('Account Number', storeSettings.accountNumber)}
                  className="p-2 rounded-lg hover:bg-white/70 text-[#1E1E1C]/70 cursor-pointer"
                  aria-label="Copy account number"
                >
                  {copiedField === 'Account Number' ? (
                    <Check className="w-4 h-4 text-[#6E7F29]" />
                  ) : (
                    <Copy className="w-4 h-4" />
                  )}
                </button>
              </div>
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-xs text-[#1E1E1C]/60">Branch Code</p>
                  <p className="font-mono font-semibold">{storeSettings.branchCode}</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopy('Branch Code', storeSettings.branchCode)}
                  className="p-2 rounded-lg hover:bg-white/70 text-[#1E1E1C]/70 cursor-pointer"
                  aria-label="Copy branch code"
                >
                  {copiedField === 'Branch Code' ? (
                    <Check className="w-4 h-4 text-[#6E7F29]" />
                  ) : (
                    <Copy className="w-4 h-4" />
                  )}
                </button>
              </div>
              <div className="sm:col-span-2 pt-3 border-t border-[#1E1E1C]/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <p className="text-xs text-[#1E1E1C]/60">
                    Mandatory Payment Reference (Linked to {activeOrder.customerName})
                  </p>
                  <p className="font-mono text-lg font-bold text-[#B84A14]">
                    {activeOrder.orderRef}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopy('Payment Reference', activeOrder.orderRef)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white border border-[#1E1E1C]/15 rounded-lg text-xs font-medium hover:bg-[#F8F6F2] cursor-pointer self-start sm:self-auto"
                >
                  {copiedField === 'Payment Reference' ? (
                    <Check className="w-3.5 h-3.5 text-[#6E7F29]" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>Copy Reference</span>
                </button>
              </div>
            </div>

            {/* Step 2: Upload Proof of Payment */}
            <div className="space-y-3">
              <div className="flex items-center gap-2.5">
                <Upload className="w-5 h-5 text-[#6E7F29]" />
                <h2 className="font-serif text-xl font-medium">
                  2. Upload Proof of Payment
                </h2>
              </div>
              <p className="text-xs text-[#1E1E1C]/70">
                Once your EFT transfer is complete, upload your bank confirmation screenshot (JPG or
                PNG) or PDF proof below. Our administrator will be notified immediately to verify
                your deposit.
              </p>

              <label className="flex flex-col items-center justify-center gap-2 px-4 py-7 border-2 border-dashed border-[#1E1E1C]/20 rounded-xl bg-[#F8F6F2] hover:border-[#6E7F29] cursor-pointer transition-colors text-center">
                <Upload className="w-6 h-6 text-[#6E7F29]" />
                <span className="text-sm text-[#1E1E1C]/85 font-medium">
                  {proofFileName ? (
                    <span className="inline-flex items-center gap-1.5 text-[#6E7F29]">
                      <CheckCircle2 className="w-4 h-4" />
                      {proofFileName}
                    </span>
                  ) : (
                    'Tap or click to upload Proof of Payment (JPG, PNG, or PDF)'
                  )}
                </span>
                <span className="text-[11px] text-[#1E1E1C]/55">
                  Phone banking screenshots are automatically optimized for admin verification
                </span>
                <input
                  type="file"
                  accept="image/*,.pdf,application/pdf"
                  className="hidden"
                  onChange={handleFileChange}
                />
              </label>

              {proofDataUrl && (
                <div className="p-4 rounded-xl bg-[#EFECE6]/60 border border-[#1E1E1C]/10 space-y-2">
                  <p className="text-xs font-medium text-[#1E1E1C]/75">Proof Preview Ready</p>
                  {proofType === 'image' ? (
                    <img
                      src={proofDataUrl}
                      alt="Uploaded proof of payment preview"
                      className="max-h-64 rounded-lg border border-[#1E1E1C]/15 object-contain bg-white"
                    />
                  ) : (
                    <div className="inline-flex items-center gap-2 px-3 py-2 bg-white rounded-lg border border-[#1E1E1C]/15 text-xs font-medium">
                      <FileText className="w-4 h-4 text-[#6E7F29]" />
                      <span>{proofFileName} (PDF Ready)</span>
                    </div>
                  )}
                </div>
              )}
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="p-4 rounded-xl bg-[#B84A14]/10 border border-[#B84A14]/30 flex items-start gap-2.5 text-sm text-[#B84A14]"
              >
                <AlertCircle className="w-4.5 h-4.5 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={processing}
              className="w-full py-3.5 px-6 bg-[#6E7F29] text-white text-sm font-medium rounded-lg hover:bg-[#5c6b21] disabled:opacity-55 transition-colors cursor-pointer"
            >
              {processing ? 'Submitting Proof & Sending Confirmation...' : 'Submit Proof of Payment'}
            </button>
          </form>

          <div className="pt-4 border-t border-[#1E1E1C]/10 flex items-center justify-between text-xs text-[#1E1E1C]/60">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-[#6E7F29]" />
              Unique EFT reference linked directly to your order &amp; customer details
            </span>
            <span className="font-mono">ZAR</span>
          </div>
        </div>
      </div>
    </div>
  );
};
