/**
 * Global Real-time Event Broadcaster & Listener for Payments & Wallet Synchronization
 * Synchronizes wallet balances, transactions, and campaign status across:
 * 1. The current active page and mounted components (window CustomEvent)
 * 2. Other open browser tabs/windows (BroadcastChannel + localStorage storage event)
 */

export const PAYMENT_UPDATED_EVENT = 'rankcity:payment_updated';
export const WALLET_UPDATED_EVENT = 'rankcity:wallet_updated';

export interface PaymentSyncDetail {
  paymentId?: string | null;
  userId?: string | null;
  campaignId?: string | null;
  amountPaise?: number;
  status?: string;
  timestamp?: number;
}

let sharedBroadcastChannel: BroadcastChannel | null = null;
function getSharedBroadcastChannel(): BroadcastChannel | null {
  if (typeof window === 'undefined' || typeof BroadcastChannel === 'undefined') return null;
  if (!sharedBroadcastChannel) {
    try {
      sharedBroadcastChannel = new BroadcastChannel('rankcity_sync_channel');
    } catch {
      sharedBroadcastChannel = null;
    }
  }
  return sharedBroadcastChannel;
}

export function notifyPaymentUpdated(detail?: PaymentSyncDetail) {
  if (typeof window === 'undefined') return;

  const eventPayload: PaymentSyncDetail = {
    ...detail,
    timestamp: Date.now(),
  };

  // 1. In-tab custom events
  try {
    window.dispatchEvent(new CustomEvent(PAYMENT_UPDATED_EVENT, { detail: eventPayload }));
    window.dispatchEvent(new CustomEvent(WALLET_UPDATED_EVENT, { detail: eventPayload }));
  } catch (e) {
    console.warn('[Event dispatch notice]:', e);
  }

  // 2. Cross-tab BroadcastChannel
  try {
    const channel = getSharedBroadcastChannel();
    if (channel) {
      channel.postMessage({ type: 'PAYMENT_OR_WALLET_UPDATED', ...eventPayload });
    }
  } catch (e) {
    // BroadcastChannel unsupported or blocked
  }

  // 3. Fallback: localStorage storage event (triggers in all OTHER tabs)
  try {
    localStorage.setItem('rankcity_last_payment_sync', JSON.stringify(eventPayload));
  } catch (e) {
    // localStorage disabled or full
  }
}

export function subscribePaymentUpdates(callback: (detail?: PaymentSyncDetail) => void): () => void {
  if (typeof window === 'undefined') return () => {};

  const handleCustomEvent = (e: Event) => {
    const custom = e as CustomEvent<PaymentSyncDetail>;
    callback(custom.detail);
  };

  let channel: BroadcastChannel | null = null;
  try {
    if (typeof BroadcastChannel !== 'undefined') {
      channel = new BroadcastChannel('rankcity_sync_channel');
      channel.onmessage = (event) => {
        if (event.data?.type === 'PAYMENT_OR_WALLET_UPDATED') {
          callback(event.data);
        }
      };
    }
  } catch (e) {}

  const handleStorage = (e: StorageEvent) => {
    if (e.key === 'rankcity_last_payment_sync' && e.newValue) {
      try {
        const parsed = JSON.parse(e.newValue);
        callback(parsed);
      } catch {}
    }
  };

  window.addEventListener(PAYMENT_UPDATED_EVENT, handleCustomEvent);
  window.addEventListener(WALLET_UPDATED_EVENT, handleCustomEvent);
  window.addEventListener('storage', handleStorage);

  return () => {
    window.removeEventListener(PAYMENT_UPDATED_EVENT, handleCustomEvent);
    window.removeEventListener(WALLET_UPDATED_EVENT, handleCustomEvent);
    window.removeEventListener('storage', handleStorage);
    if (channel) {
      channel.close();
    }
  };
}
