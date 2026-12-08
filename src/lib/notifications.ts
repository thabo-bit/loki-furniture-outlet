import type { StoreSettings } from '../types';

export type OrderEmailEventType =
  | 'order_placed'
  | 'proof_submitted'
  | 'payment_verified'
  | 'status_update'
  | 'order_expired'
  | 'order_cancelled'
  | 'proof_rejected';

export interface SendOrderNotificationInput {
  eventType: OrderEmailEventType;
  orderRef: string;
  customerName: string;
  customerEmail: string;
  customerPhone?: string;
  totalAmountZar: number;
  orderStatus: string;
  paymentStatus: string;
  latestUpdate?: string;
  proofOfPaymentName?: string;
  paymentDeadlineAt?: string;
  storeSettings?: StoreSettings;
}

export async function sendOrderEmailNotification(
  input: SendOrderNotificationInput
): Promise<{ ok: boolean; delivered?: boolean; mode?: 'smtp' | 'preview_log' }> {
  try {
    const res = await fetch('/api/notifications/order-event', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        eventType: input.eventType,
        orderRef: input.orderRef,
        customerName: input.customerName,
        customerEmail: input.customerEmail,
        customerPhone: input.customerPhone,
        totalAmountZar: input.totalAmountZar,
        orderStatus: input.orderStatus,
        paymentStatus: input.paymentStatus,
        latestUpdate: input.latestUpdate,
        proofOfPaymentName: input.proofOfPaymentName,
        paymentDeadlineAt: input.paymentDeadlineAt,
        bankDetails: input.storeSettings
          ? {
              bankName: input.storeSettings.bankName,
              accountHolder: input.storeSettings.accountHolder,
              accountNumber: input.storeSettings.accountNumber,
              branchCode: input.storeSettings.branchCode,
            }
          : undefined,
      }),
    });
    if (!res.ok) return { ok: false };
    return (await res.json()) as {
      ok: boolean;
      delivered?: boolean;
      mode?: 'smtp' | 'preview_log';
    };
  } catch {
    return { ok: false };
  }
}
