import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import type { Request, Response } from 'express';
import nodemailer from 'nodemailer';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const APP_URL = (process.env.APP_URL || '').replace(/\/+$/, '');
const SMTP_HOST = process.env.SMTP_HOST?.trim() || '';
const SMTP_PORT = Number(process.env.SMTP_PORT || 465);
const SMTP_USER = process.env.SMTP_USER?.trim() || '';
const SMTP_PASS = process.env.SMTP_PASS?.trim() || '';
const SMTP_FROM =
  process.env.SMTP_FROM?.trim() || 'Lokife Furniture Outlets <showroom@lokifefurniture.co.za>';
const ADMIN_NOTIFICATION_EMAIL =
  process.env.ADMIN_NOTIFICATION_EMAIL?.trim() || 'richardramashala6@gmail.com';

type NotificationEventType =
  | 'order_placed'
  | 'proof_submitted'
  | 'payment_verified'
  | 'status_update'
  | 'order_expired'
  | 'order_cancelled'
  | 'proof_rejected';

interface OrderNotificationPayload {
  eventType: NotificationEventType;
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
  bankDetails?: {
    bankName?: string;
    accountHolder?: string;
    accountNumber?: string;
    branchCode?: string;
  };
}

function isValidEmail(email: unknown): email is string {
  return typeof email === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatZarServer(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return `R ${safe.toLocaleString('en-ZA').replace(/,/g, ' ')}`;
}

function buildEmailLayout(title: string, badge: string, bodyHtml: string, trackUrl: string): string {
  return `
    <div style="font-family: 'Georgia', serif; background:#F8F6F2; padding:32px 16px; color:#1E1E1C;">
      <div style="max-width:600px; margin:0 auto; background:#FFFFFF; border:1px solid #E5E0D5; border-radius:14px; overflow:hidden;">
        <div style="background:#1E1E1C; color:#F8F6F2; padding:24px 28px;">
          <p style="margin:0 0 6px; font-family:Arial,sans-serif; font-size:11px; letter-spacing:2px; text-transform:uppercase; color:#D4A359;">
            ${escapeHtml(badge)}
          </p>
          <h1 style="margin:0; font-size:22px; font-weight:500;">${escapeHtml(title)}</h1>
        </div>
        <div style="padding:28px; font-family:Arial,sans-serif; font-size:14px; line-height:1.6; color:#1E1E1C;">
          ${bodyHtml}
          <div style="margin-top:24px; padding-top:20px; border-top:1px solid #EFECE6;">
            <a href="${escapeHtml(trackUrl)}" style="display:inline-block; background:#6E7F29; color:#FFFFFF; text-decoration:none; padding:12px 22px; border-radius:8px; font-size:13px; font-weight:600;">
              Track Order &amp; Payment Status
            </a>
          </div>
        </div>
        <div style="background:#EFECE6; padding:16px 28px; font-family:Arial,sans-serif; font-size:12px; color:#555550;">
          Lokife Furniture Outlets · 143 Transvaal Road, South Africa · WhatsApp / Tel: 063 572 5936
        </div>
      </div>
    </div>
  `;
}

function getMailTransport() {
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) return null;
  return nodemailer.createTransport({
    host: SMTP_HOST,
    port: SMTP_PORT,
    secure: SMTP_PORT === 465,
    auth: {
      user: SMTP_USER,
      pass: SMTP_PASS,
    },
  });
}

async function createServer() {
  const app = express();
  app.use(express.json({ limit: '512kb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      currency: 'ZAR',
      paymentMethod: 'manual_eft',
      emailConfigured: Boolean(SMTP_HOST && SMTP_USER && SMTP_PASS),
    });
  });

  app.post('/api/notifications/order-event', async (req: Request, res: Response) => {
    try {
      const body = req.body as Partial<OrderNotificationPayload>;
      const validEvents: NotificationEventType[] = [
        'order_placed',
        'proof_submitted',
        'payment_verified',
        'status_update',
        'order_expired',
        'order_cancelled',
        'proof_rejected',
      ];

      if (!body.eventType || !validEvents.includes(body.eventType)) {
        return res.status(400).json({ error: 'Unsupported notification event type.' });
      }
      if (typeof body.orderRef !== 'string' || !/^[A-Z0-9\-]{4,32}$/.test(body.orderRef)) {
        return res.status(400).json({ error: 'Invalid order reference.' });
      }
      if (!isValidEmail(body.customerEmail)) {
        return res.status(400).json({ error: 'Valid customer email is required.' });
      }

      const customerName = escapeHtml(body.customerName || 'Valued Client');
      const orderRef = escapeHtml(body.orderRef);
      const amountText = formatZarServer(Number(body.totalAmountZar || 0));
      const orderStatus = escapeHtml(body.orderStatus || 'Payment Pending');
      const paymentStatus = escapeHtml(body.paymentStatus || 'Pending');
      const latestUpdate = escapeHtml(body.latestUpdate || '');
      const baseOrigin =
        APP_URL || `${req.protocol}://${req.get('host') || `localhost:${PORT}`}`;
      const trackUrl = `${baseOrigin}/#/track-order?ref=${encodeURIComponent(body.orderRef)}`;
      const adminUrl = `${baseOrigin}/#/admin`;

      const bank = body.bankDetails || {};
      const bankHtml = `
        <div style="background:#F8F6F2; border:1px solid #E5E0D5; border-radius:10px; padding:16px; margin:16px 0;">
          <p style="margin:0 0 8px; font-weight:700; font-size:13px;">Manual EFT Banking Details</p>
          <p style="margin:2px 0;"><strong>Bank:</strong> ${escapeHtml(bank.bankName || 'FNB (Islamic Cheque Account)')}</p>
          <p style="margin:2px 0;"><strong>Account Holder:</strong> ${escapeHtml(bank.accountHolder || 'Lokife furniture outlets pvt Ltd')}</p>
          <p style="margin:2px 0;"><strong>Account Number:</strong> ${escapeHtml(bank.accountNumber || '63131350447')}</p>
          <p style="margin:2px 0;"><strong>Branch Code:</strong> ${escapeHtml(bank.branchCode || '250655')}</p>
          <p style="margin:6px 0 2px;"><strong>Exact Amount Payable:</strong> ${escapeHtml(amountText)}</p>
          <p style="margin:2px 0; color:#B84A14;"><strong>Unique Payment Reference:</strong> ${orderRef}</p>
        </div>
      `;

      let customerSubject = '';
      let customerHtml = '';
      let adminSubject = '';
      let adminHtml = '';

      switch (body.eventType) {
        case 'order_placed': {
          customerSubject = `Lokife Order ${body.orderRef} Placed — EFT Banking Details & Tracking`;
          customerHtml = buildEmailLayout(
            `Order ${orderRef} Received`,
            'Manual EFT Checkout · Lokife Furniture Outlets',
            `
              <p>Dear ${customerName},</p>
              <p>Thank you for your order with <strong>Lokife Furniture Outlets</strong>. Your unique payment reference <strong>${orderRef}</strong> is linked to your order details.</p>
              ${bankHtml}
              <p><strong>Current Status:</strong> ${orderStatus} (Payment: ${paymentStatus})</p>
              ${
                body.paymentDeadlineAt
                  ? `<p>Please complete your EFT transfer and upload your proof of payment on the website before <strong>${escapeHtml(
                      new Date(body.paymentDeadlineAt).toLocaleString('en-ZA')
                    )}</strong>.</p>`
                  : ''
              }
              <p>Once you upload your proof of payment, your status updates to <strong>Payment submitted — waiting for verification</strong>.</p>
            `,
            trackUrl
          );
          break;
        }
        case 'proof_submitted': {
          customerSubject = `Payment Submitted — Waiting for Verification (${body.orderRef})`;
          customerHtml = buildEmailLayout(
            `Payment Submitted — Waiting for Verification`,
            'Order & Tracking Status · Lokife Furniture Outlets',
            `
              <p>Dear ${customerName},</p>
              <p><strong>Your payment has been submitted and is waiting for verification.</strong></p>
              <p>Our finance administrator will verify the funds in our business bank account against your unique reference <strong>${orderRef}</strong> (${escapeHtml(amountText)}).</p>
              <div style="background:#EFECE6; border-radius:10px; padding:14px 16px; margin:16px 0;">
                <p style="margin:2px 0;"><strong>Order Reference:</strong> ${orderRef}</p>
                <p style="margin:2px 0;"><strong>Tracking Status:</strong> ${orderStatus}</p>
                <p style="margin:2px 0;"><strong>Payment Status:</strong> ${paymentStatus}</p>
                ${
                  body.proofOfPaymentName
                    ? `<p style="margin:2px 0;"><strong>Submitted Proof:</strong> ${escapeHtml(body.proofOfPaymentName)}</p>`
                    : ''
                }
              </div>
              <p>You will receive an email confirmation as soon as your payment is verified and your order moves into <strong>Processing</strong>.</p>
            `,
            trackUrl
          );

          adminSubject = `[Lokife Admin Alert] Payment Proof Submitted — ${body.orderRef} (${amountText})`;
          adminHtml = buildEmailLayout(
            `Proof of Payment Submitted: ${orderRef}`,
            'Lokife Admin Verification Alert',
            `
              <p>A customer has submitted proof of payment for manual bank verification:</p>
              <div style="background:#EFECE6; border-radius:10px; padding:14px 16px; margin:16px 0;">
                <p style="margin:2px 0;"><strong>Order Reference:</strong> ${orderRef}</p>
                <p style="margin:2px 0;"><strong>Customer:</strong> ${customerName}</p>
                <p style="margin:2px 0;"><strong>Email:</strong> ${escapeHtml(body.customerEmail)}</p>
                ${
                  body.customerPhone
                    ? `<p style="margin:2px 0;"><strong>Phone:</strong> ${escapeHtml(body.customerPhone)}</p>`
                    : ''
                }
                <p style="margin:2px 0;"><strong>Exact Amount:</strong> ${escapeHtml(amountText)}</p>
                <p style="margin:2px 0;"><strong>Proof File:</strong> ${escapeHtml(body.proofOfPaymentName || 'Uploaded image/document')}</p>
              </div>
              <p>Open the Owner Control Room to inspect the uploaded proof of payment image, check your business bank account, and confirm payment.</p>
            `,
            adminUrl
          );
          break;
        }
        case 'payment_verified': {
          customerSubject = `Payment Confirmed — Order ${body.orderRef} Now In Processing`;
          customerHtml = buildEmailLayout(
            `Payment Confirmed & In Processing`,
            'Payment Verified · Lokife Furniture Outlets',
            `
              <p>Dear ${customerName},</p>
              <p>Great news! We have verified your EFT payment of <strong>${escapeHtml(amountText)}</strong> in our business bank account for reference <strong>${orderRef}</strong>.</p>
              <div style="background:#EFECE6; border-radius:10px; padding:14px 16px; margin:16px 0;">
                <p style="margin:2px 0;"><strong>Payment Status:</strong> Paid</p>
                <p style="margin:2px 0;"><strong>Order Status:</strong> ${orderStatus}</p>
                ${latestUpdate ? `<p style="margin:6px 0 0;"><strong>Update:</strong> ${latestUpdate}</p>` : ''}
              </div>
              <p>Your order has officially moved into <strong>Processing</strong>. Use the tracking link below at any time to follow preparation and delivery updates.</p>
            `,
            trackUrl
          );
          break;
        }
        case 'status_update': {
          customerSubject = `Tracking Update (${body.orderRef}): ${body.orderStatus}`;
          customerHtml = buildEmailLayout(
            `Order Status: ${orderStatus}`,
            'Live Tracking Update · Lokife Furniture Outlets',
            `
              <p>Dear ${customerName},</p>
              <p>There is a new update on your Lokife Furniture order <strong>${orderRef}</strong>.</p>
              <div style="background:#EFECE6; border-radius:10px; padding:14px 16px; margin:16px 0;">
                <p style="margin:2px 0;"><strong>Order Status:</strong> ${orderStatus}</p>
                <p style="margin:2px 0;"><strong>Payment Status:</strong> ${paymentStatus}</p>
                ${latestUpdate ? `<p style="margin:6px 0 0;"><strong>Showroom Note:</strong> ${latestUpdate}</p>` : ''}
              </div>
            `,
            trackUrl
          );
          break;
        }
        case 'proof_rejected': {
          customerSubject = `Action Needed: Proof of Payment Review (${body.orderRef})`;
          customerHtml = buildEmailLayout(
            `Proof of Payment Could Not Be Verified`,
            'Payment Review · Lokife Furniture Outlets',
            `
              <p>Dear ${customerName},</p>
              <p>We could not yet match or verify the proof of payment uploaded for order <strong>${orderRef}</strong> (${escapeHtml(amountText)}).</p>
              ${latestUpdate ? `<p><strong>Note from Lokife Finance:</strong> ${latestUpdate}</p>` : ''}
              <p>Please reply via WhatsApp on <strong>063 572 5936</strong> or re-upload your proof of payment using reference <strong>${orderRef}</strong>.</p>
            `,
            trackUrl
          );
          break;
        }
        case 'order_expired':
        case 'order_cancelled': {
          const isExpired = body.eventType === 'order_expired';
          customerSubject = `Order ${body.orderRef} ${isExpired ? 'Expired' : 'Cancelled'}`;
          customerHtml = buildEmailLayout(
            `Order ${orderRef} ${isExpired ? 'Expired' : 'Cancelled'}`,
            'Order Notice · Lokife Furniture Outlets',
            `
              <p>Dear ${customerName},</p>
              <p>${
                isExpired
                  ? `Your order <strong>${orderRef}</strong> has been marked as <strong>Expired</strong> because EFT payment was not received within the allowed payment period.`
                  : `Your order <strong>${orderRef}</strong> has been marked as <strong>Cancelled</strong>.`
              }</p>
              ${latestUpdate ? `<p><strong>Details:</strong> ${latestUpdate}</p>` : ''}
              <p>If you have already transferred funds or need assistance, please contact us on WhatsApp at <strong>063 572 5936</strong>.</p>
            `,
            trackUrl
          );
          break;
        }
      }

      const transport = getMailTransport();
      const recipients: string[] = [body.customerEmail.trim()];
      let deliveredViaSmtp = false;

      if (transport) {
        await transport.sendMail({
          from: SMTP_FROM,
          to: body.customerEmail.trim(),
          subject: customerSubject,
          html: customerHtml,
        });

        if (adminSubject && adminHtml && isValidEmail(ADMIN_NOTIFICATION_EMAIL)) {
          await transport.sendMail({
            from: SMTP_FROM,
            to: ADMIN_NOTIFICATION_EMAIL,
            subject: adminSubject,
            html: adminHtml,
          });
          recipients.push(ADMIN_NOTIFICATION_EMAIL);
        }
        deliveredViaSmtp = true;
      } else {
        if (adminSubject && isValidEmail(ADMIN_NOTIFICATION_EMAIL)) {
          recipients.push(ADMIN_NOTIFICATION_EMAIL);
        }
        console.info(
          `[Lokife Email Dispatch Preview] Event=${body.eventType} | To=${recipients.join(', ')} | Subject="${customerSubject}"`
        );
      }

      return res.json({
        ok: true,
        delivered: deliveredViaSmtp,
        mode: deliveredViaSmtp ? 'smtp' : 'preview_log',
        recipients,
        subject: customerSubject,
      });
    } catch (error) {
      console.error('Order notification error:', error);
      return res.status(500).json({ ok: false, error: 'Failed to dispatch notification email.' });
    }
  });

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
    app.use('*', async (req: Request, res: Response, next) => {
      try {
        const url = req.originalUrl;
        const template = fs.readFileSync(path.resolve(__dirname, 'index.html'), 'utf-8');
        const transformed = await vite.transformIndexHtml(url, template);
        res.status(200).set({ 'Content-Type': 'text/html' }).end(transformed);
      } catch (e) {
        next(e);
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Lokife Furniture Outlets server listening on http://0.0.0.0:${PORT}`);
  });
}

createServer();
