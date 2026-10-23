import crypto from 'crypto';

export interface YoupiSessionConfig {
  amountPaise: number;
  merchantOrderId: string;
  customerPhone?: string;
  customerName?: string;
  notes?: string;
  returnUrl?: string;
}

export interface YoupiSessionResponse {
  paymentId: string;
  orderId: string;
  amount: string;
  amountPaise: string | number;
  status: string;
  checkoutUrl: string;
  [key: string]: any;
}

const YOUPI_GATEWAY_URL = process.env.YOUPI_GATEWAY_URL || 'http://localhost:6100';
const YOUPI_CHECKOUT_URL = process.env.YOUPI_CHECKOUT_URL || 'http://localhost:7000';
const YOUPI_WEBHOOK_SECRET = process.env.YOUPI_WEBHOOK_SECRET || 'rankcity_youpi_webhook_secret_key';

/**
 * Creates a payment session on the YouPI Payment Gateway (v2 OpenAPI compliant)
 */
export async function createYoupiCheckoutSession(
  config: YoupiSessionConfig
): Promise<YoupiSessionResponse> {
  const url = `${YOUPI_GATEWAY_URL}/api/v1/payments`;
  const amountRupees = (config.amountPaise / 100).toFixed(2);

  const payload: Record<string, any> = {
    orderId: config.merchantOrderId,
    amount: amountRupees,
    currency: 'INR',
    description: config.notes || `RankCity Order ${config.merchantOrderId}`,
  };

  if (config.customerName || config.customerPhone) {
    payload.customer = {
      name: config.customerName || 'Customer',
      phoneNumber: config.customerPhone || '',
    };
    // Include flat fields for maximum gateway compatibility
    payload.phone = config.customerPhone;
    payload.name = config.customerName;
  }

  if (config.returnUrl) {
    payload.returnUrl = config.returnUrl;
  }

  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-merchant-id': '00000000-0000-0000-0000-000000000001',
    },
    body: JSON.stringify(payload),
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || data.message || 'Failed to create YouPI session');
  }

  // Ensure checkoutUrl points to the configured checkout portal if relative
  let resolvedCheckoutUrl = data.checkoutUrl;
  if (resolvedCheckoutUrl && resolvedCheckoutUrl.startsWith('/')) {
    resolvedCheckoutUrl = `${YOUPI_CHECKOUT_URL}${resolvedCheckoutUrl}`;
  }

  if (resolvedCheckoutUrl && resolvedCheckoutUrl.startsWith('http://localhost:7000')) {
    resolvedCheckoutUrl = resolvedCheckoutUrl.replace('http://localhost:7000', YOUPI_CHECKOUT_URL);
  }

  return {
    paymentId: data.paymentId || data.id,
    orderId: data.orderId,
    amount: data.amount,
    amountPaise: data.amountPaise,
    status: data.status,
    checkoutUrl: resolvedCheckoutUrl,
  };
}

/**
 * Explicitly cancels an active or queued payment session, releasing the concurrency slot
 */
export async function cancelYoupiPaymentSession(paymentId: string): Promise<boolean> {
  try {
    const url = `${YOUPI_GATEWAY_URL}/api/v1/checkout/${paymentId}/cancel`;
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-merchant-id': '00000000-0000-0000-0000-000000000001',
      },
    });
    return res.ok;
  } catch {
    return false;
  }
}

/**
 * Queries payment session status from the YouPI Gateway
 */
export async function getYoupiPaymentStatus(paymentOrOrderId: string): Promise<any> {
  const url = `${YOUPI_GATEWAY_URL}/api/v1/payments/${paymentOrOrderId}`;
  try {
    const res = await fetch(url, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'x-merchant-id': '00000000-0000-0000-0000-000000000001',
      },
      cache: 'no-store',
    });
    if (res.ok) {
      return await res.json();
    }
  } catch (e) {
    // ignore
  }

  // Fallback: try by orderId if it was an order
  try {
    const orderUrl = `${YOUPI_GATEWAY_URL}/api/v1/orders/${paymentOrOrderId}/cod`;
    const res = await fetch(orderUrl, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'x-merchant-id': '00000000-0000-0000-0000-000000000001',
      },
      cache: 'no-store',
    });
    if (res.ok) {
      return await res.json();
    }
  } catch (e) {
    // ignore
  }

  return null;
}

/**
 * Verifies the HMAC-SHA256 signature from YouPI Webhook
 */
export function verifyYoupiWebhookSignature(rawBody: string, signature: string | null): boolean {
  if (!signature) return false;

  const cleanSignature = signature.startsWith('sha256=') ? signature.slice(7) : signature;

  const expectedSignature = crypto
    .createHmac('sha256', YOUPI_WEBHOOK_SECRET)
    .update(rawBody)
    .digest('hex');

  try {
    const sigBuf = Buffer.from(cleanSignature, 'utf8');
    const expBuf = Buffer.from(expectedSignature, 'utf8');
    if (sigBuf.length !== expBuf.length) return false;
    return crypto.timingSafeEqual(sigBuf, expBuf);
  } catch {
    return false;
  }
}

