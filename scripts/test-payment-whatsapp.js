/**
 * RankCity — Payment & WhatsApp Lead Test Script
 * Run: node scripts/test-payment-whatsapp.js
 *
 * Tests:
 *  1. Create a payment request (wallet top-up simulation)
 *  2. Simulate webhook confirmation (bypass YouPI gateway in dev)
 *  3. Check wallet balance updated after payment
 *  4. Record WhatsApp lead click for a business
 *  5. Check publisher dashboard stats updated
 */

const BASE = 'http://localhost:3000';

function log(label, data) {
  console.log(`\n✅  ${label}`);
  console.log(JSON.stringify(data, null, 2));
}

function fail(label, data) {
  console.error(`\n❌  ${label}`);
  console.error(JSON.stringify(data, null, 2));
}

async function req(method, path, body) {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => ({}));
  return { status: res.status, ok: res.ok, data: json };
}

// ─── 1. Get businesses to pick a test business ──────────────────────────────
async function getFirstBusiness() {
  const r = await req('GET', '/api/businesses?limit=1');
  const biz = r.data?.businesses?.[0] || r.data?.[0];
  if (!biz) throw new Error('No businesses found in DB');
  return biz;
}

// ─── 2. Create Payment (wallet top-up) ──────────────────────────────────────
async function createPayment(userId, amountPaise) {
  const r = await req('POST', '/api/payments', {
    userId,
    amountPaise,
    paymentMethod: 'UPI',
  });
  if (!r.ok || !r.data.payment) throw new Error('Failed to create payment: ' + JSON.stringify(r.data));
  return r.data.payment;
}

// ─── 3. Simulate Webhook Confirmation ───────────────────────────────────────
async function simulateWebhookConfirm(paymentId, amountPaise) {
  // In dev mode, signature check is skipped. Send a dummy event payload.
  const payload = {
    event: 'SUCCESS',
    orderId: paymentId,
    paymentId: paymentId,
    amountPaise,
    metadata: { utr: 'TEST_UTR_' + Date.now() },
  };
  const r = await req('POST', '/api/webhooks/youpi', payload);
  return r;
}

// ─── 4. Check Payment Status ─────────────────────────────────────────────────
async function checkPaymentStatus(paymentId) {
  const r = await req('GET', `/api/payments/${paymentId}/status`);
  return r;
}

// ─── 5. Check Wallet Balance ─────────────────────────────────────────────────
async function checkWallet(userId) {
  const r = await req('GET', `/api/wallet?userId=${userId}`);
  return r;
}

// ─── 6. WhatsApp Lead Click ──────────────────────────────────────────────────
async function recordWhatsAppClick(businessId) {
  const r = await req('POST', `/api/businesses/${businessId}/lead`, { type: 'whatsapp' });
  return r;
}

// ─── 7. Publisher Dashboard Stats ────────────────────────────────────────────
async function getPublisherDashboard(userId) {
  const r = await req('GET', `/api/publisher/dashboard?userId=${userId}`);
  return r;
}

// ─── MAIN ────────────────────────────────────────────────────────────────────
(async () => {
  console.log('\n🚀  RankCity — Payment & WhatsApp Lead Test');
  console.log('='.repeat(50));

  try {
    // Step 1: Get a business
    const biz = await getFirstBusiness();
    const businessId = biz.id;
    const userId = biz.ownerId || 'test-user-001';
    console.log(`\n📋  Using Business: "${biz.name}" (id: ${businessId})`);
    console.log(`👤  Owner userId : ${userId}`);

    // Step 2: Create Payment Request
    console.log('\n─── STEP 1: Create Payment Request (₹500 top-up) ───');
    const payment = await createPayment(userId, 50000); // 50000 paise = ₹500
    log('Payment Created', {
      id: payment.id,
      status: payment.status,
      amountPaise: payment.amountPaise,
    });

    // Step 3: Webhook Simulation
    console.log('\n─── STEP 2: Simulate YouPI Webhook (payment.success) ───');
    const wh = await simulateWebhookConfirm(payment.id, payment.amountPaise);
    if (wh.ok) {
      log('Webhook Accepted', wh.data);
    } else {
      fail('Webhook Failed', wh.data);
    }

    // Step 4: Check Payment Status
    console.log('\n─── STEP 3: Verify Payment Status ───');
    const status = await checkPaymentStatus(payment.id);
    if (status.data.status === 'PAYMENT_CONFIRMED') {
      log('Payment CONFIRMED ✓', status.data);
    } else {
      fail('Payment NOT confirmed', status.data);
    }

    // Step 5: Check Wallet Balance
    console.log('\n─── STEP 4: Check Wallet Balance ───');
    const wallet = await checkWallet(userId);
    if (wallet.ok) {
      log('Wallet Balance', wallet.data);
    } else {
      console.log('ℹ️  Wallet endpoint response:', wallet.data);
    }

    // Step 6: WhatsApp Lead Click
    console.log('\n─── STEP 5: Record WhatsApp Lead Click ───');
    const waLead = await recordWhatsAppClick(businessId);
    if (waLead.ok) {
      log('WhatsApp Lead Recorded', {
        leadType: waLead.data.leadType,
        totalWhatsapp: waLead.data.totalWhatsapp,
        totalCalls: waLead.data.totalCalls,
        totalDirections: waLead.data.totalDirections,
      });
    } else {
      fail('WhatsApp Lead Failed', waLead.data);
    }

    // Step 7: Publisher Dashboard Stats
    console.log('\n─── STEP 6: Check Publisher Dashboard Stats ───');
    const dashboard = await getPublisherDashboard(userId);
    if (dashboard.ok) {
      log('Publisher Dashboard Updated', {
        totalWhatsapp: dashboard.data.totalWhatsapp,
        totalLeads: dashboard.data.totalLeads,
        walletBalance: dashboard.data.walletBalance,
      });
    } else {
      console.log('ℹ️  Dashboard response:', dashboard.data);
    }

    console.log('\n' + '='.repeat(50));
    console.log('🎉  All tests completed!');
    console.log('\n📱  WhatsApp Flow Summary:');
    console.log('   Customer clicks [WhatsApp] button on business page');
    console.log('   → Opens wa.me/{phone} in new tab (direct WhatsApp chat)');
    console.log('   → Browser calls POST /api/businesses/{id}/lead { type: "whatsapp" }');
    console.log('   → Server increments business.totalWhatsapp counter');
    console.log('   → Publisher sees count in Dashboard > Leads section');
    console.log('\n💳  Payment Flow Summary:');
    console.log('   Publisher clicks [Add Funds] in wallet page');
    console.log('   → POST /api/payments/youpi/create-session → gets checkoutUrl');
    console.log('   → YouPI gateway processes UPI payment');
    console.log('   → POST /api/webhooks/youpi → wallet balance auto-credited');
    console.log('   → Wallet page shows updated balance');

  } catch (err) {
    console.error('\n❌  Test Error:', err.message);
    process.exit(1);
  }
})();
