import assert from 'node:assert';
import { db } from '../lib/db';
import { verifyYoupiWebhookSignature } from '../lib/youpi';

async function runPaymentSystemTests() {
  console.log('🧪 Starting End-to-End Payment & Wallet System Verification...\n');

  // Test User
  const testUserId = `usr_test_${Date.now()}`;
  const user = db.upsertUser({
    id: testUserId,
    name: 'Shubham Patre',
    email: 'shubham@example.com',
    role: 'BUSINESS_OWNER',
  });
  console.log('✓ 1. Test user registered:', user.id);

  // 1. Initial Wallet State
  const initialWallet = db.getWallet(testUserId);
  assert.equal(initialWallet.balancePaise, 0, 'Initial balance should be 0');
  assert.equal(initialWallet.reservedPaise, 0, 'Initial reserved should be 0');
  console.log('✓ 2. Initial wallet balance verified: ₹0 (0 paise)');

  // 2. YouPI Payment Request Creation
  const rechargeAmountPaise = 25000; // ₹250.00
  const payReq = db.createPaymentRequest({
    userId: testUserId,
    amountPaise: rechargeAmountPaise,
    paymentMethod: 'YOUPI_UPI',
    paymentReference: 'youpi_sess_mock_123',
  });
  assert.ok(payReq.success && payReq.payment, 'Payment request should be created');
  assert.equal(payReq.payment.status, 'PAYMENT_PENDING', 'Payment status should be PAYMENT_PENDING');
  console.log('✓ 3. Payment Request created:', payReq.payment.id, `(₹${rechargeAmountPaise / 100})`);

  // 3. Lookup by id and by paymentReference
  const foundById = db.getPaymentById(payReq.payment.id);
  const foundByRef = db.getPaymentById('youpi_sess_mock_123');
  assert.ok(foundById, 'Should find payment by ID');
  assert.ok(foundByRef, 'Should find payment by paymentReference');
  assert.equal(foundById.id, foundByRef.id, 'Both lookups should point to same payment');
  console.log('✓ 4. Payment lookup by ID and PaymentReference verified');

  // 4. Webhook Signature Verification
  const payloadStr = JSON.stringify({ event: 'SUCCESS', orderId: payReq.payment.id });
  const secret = process.env.YOUPI_WEBHOOK_SECRET || 'rankcity_youpi_webhook_secret_key';
  const crypto = await import('crypto');
  const validHexSig = crypto.createHmac('sha256', secret).update(payloadStr).digest('hex');

  // Test both with and without sha256= prefix
  assert.ok(verifyYoupiWebhookSignature(payloadStr, validHexSig), 'Plain hex signature must verify');
  assert.ok(verifyYoupiWebhookSignature(payloadStr, `sha256=${validHexSig}`), 'sha256= prefixed signature must verify');
  assert.ok(!verifyYoupiWebhookSignature(payloadStr, 'invalid_sig'), 'Invalid signature must be rejected');
  console.log('✓ 5. HMAC Webhook signature verification verified (handles sha256= prefix safely)');

  // 5. Payment Confirmation directly from PAYMENT_PENDING state
  const confirmResult = db.confirmPayment({
    paymentId: payReq.payment.id,
    verifiedBy: 'YOUPI_AUTO_SYNC_TEST',
  });
  assert.ok(confirmResult.success && confirmResult.payment, 'confirmPayment must succeed');
  assert.equal(confirmResult.payment.status, 'PAYMENT_CONFIRMED');
  console.log('✓ 6. Payment confirmed successfully from PAYMENT_PENDING state');

  // 6. Verify Wallet Balance Credited
  const updatedWallet = db.getWallet(testUserId);
  assert.equal(updatedWallet.balancePaise, rechargeAmountPaise, 'Wallet balance must equal recharge amount');
  console.log(`✓ 7. Wallet balance credited: ₹${updatedWallet.balancePaise / 100} (${updatedWallet.balancePaise} paise)`);

  // 7. Verify Transaction History Entry
  const txs = db.getTransactions(testUserId);
  assert.ok(txs.length >= 1, 'Transaction must be created');
  const topupTx = txs[0];
  assert.equal(topupTx.type, 'deposit', 'Transaction type must be deposit');
  assert.equal(topupTx.status, 'successful', 'Transaction status must be successful');
  assert.equal(topupTx.amountPaise, rechargeAmountPaise, 'Transaction amount must match');
  console.log('✓ 8. Transaction history record verified:', topupTx.description, `(Amount: ₹${topupTx.amountPaise / 100})`);

  // 8. Verify Invoice Generation
  const invoices = db.getInvoices(testUserId);
  assert.ok(invoices.length >= 1, 'Invoice must be generated');
  const inv = invoices[0];
  assert.equal(inv.totalPaise, rechargeAmountPaise, 'Invoice amount must match');
  assert.equal(inv.status, 'paid', 'Invoice status must be paid');
  console.log('✓ 9. GST Invoice generation verified:', inv.invoiceNumber, `(Total: ₹${inv.totalPaise / 100})`);

  // 9. Campaign Creation with Direct Payment and Activation
  const createdBizRes = db.createBusiness({
    ownerId: testUserId,
    name: 'Sayaji Hotel & Grand Suites',
    description: 'Luxury 5-star hotel in Indore with fine dining.',
    categoryId: 'cat_hospitality',
    locationId: 'loc_indore',
    address: 'H-1 Scheme No. 54, Vijay Nagar',
    phone: '+91 731 4006666',
    email: 'reservations@sayaji.com',
  });
  assert.ok(createdBizRes.success && createdBizRes.business, 'Business must be created');
  const business = createdBizRes.business;

  const campRes = db.createCampaign({
    publisherId: testUserId,
    businessId: business.id,
    categoryId: business.categoryId,
    locationId: business.locationId,
    maxBidPaise: 5000, // ₹50
    durationDays: 30,
    autoBidEnabled: true,
    paymentMethod: 'UPI', // Direct payment mode (no wallet)
  });

  assert.ok(campRes.success && campRes.campaign && campRes.payment, 'Campaign with payment should be created');
  assert.equal(campRes.campaign.status, 'PAYMENT_PENDING', 'Campaign should be pending payment');
  console.log('✓ 10. Direct Campaign Payment Flow initialized:', campRes.campaign.id);

  // Confirm the Campaign Payment
  const campConfirm = db.confirmPayment({
    paymentId: campRes.payment.id,
    verifiedBy: 'ADMIN_TEST',
  });
  assert.ok(campConfirm.success && campConfirm.campaign, 'Campaign payment must confirm');
  assert.equal(campConfirm.campaign.status, 'ACTIVE', 'Campaign status must be ACTIVE upon confirmation');
  console.log('✓ 11. Campaign activated upon payment confirmation: Status is', campConfirm.campaign.status);

  // Check that campaign charge transaction was created
  const campTxs = db.getTransactions(testUserId);
  const campTx = campTxs.find((t) => t.type === 'campaign_charge');
  assert.ok(campTx, 'Campaign charge transaction must exist');
  console.log('✓ 12. Campaign placement transaction recorded in ledger:', campTx.description);

  // 13. Test Standalone Wallet Topup Payment Creation (No businessId or campaignId required)
  const walletPayReq = db.createPaymentRequest({
    userId: testUserId,
    amountPaise: 10000, // ₹100
    paymentMethod: 'UPI',
  });
  assert.ok(walletPayReq.success && walletPayReq.payment, 'Standalone wallet topup payment request must succeed');
  assert.equal(walletPayReq.payment.businessId, 'wallet_topup', 'Wallet topup payment businessId should default to wallet_topup');
  console.log('✓ 13. Standalone Wallet Topup Payment Creation verified (No businessId/campaignId required)');

  // 14. Test UTR Submission
  const submitRes = db.submitPaymentUtr({
    paymentId: walletPayReq.payment.id,
    utr: '123456789012',
  });
  assert.ok(submitRes.success && submitRes.payment, 'UTR submission must succeed');
  assert.equal(submitRes.payment.status, 'PAYMENT_SUBMITTED', 'Status should be PAYMENT_SUBMITTED');
  assert.equal(submitRes.payment.utr, '123456789012', 'UTR must be recorded');
  console.log('✓ 14. Manual UTR submission verified with PAYMENT_SUBMITTED state transition');

  // 15. Test Payment Rejection Flow
  const rejectRes = db.rejectPayment({
    paymentId: walletPayReq.payment.id,
    rejectionReason: 'Invalid UTR for testing',
    verifiedBy: 'ADMIN_TEST',
  });
  assert.ok(rejectRes.success && rejectRes.payment, 'Payment rejection must succeed');
  assert.equal(rejectRes.payment.status, 'PAYMENT_REJECTED', 'Status should be PAYMENT_REJECTED');
  // Confirm balance didn't change from rejected payment
  const walletAfterReject = db.getWallet(testUserId);
  assert.equal(walletAfterReject.balancePaise, rechargeAmountPaise, 'Wallet balance must remain unchanged after rejection');
  console.log('✓ 15. Payment rejection lifecycle verified (no unauthorized wallet credit)');

  console.log('\n======================================================');
  console.log('🎉 ALL 15 END-TO-END PAYMENT SYSTEM CHECKS PASSED!');
  console.log('======================================================\n');
}

runPaymentSystemTests().catch((err) => {
  console.error('❌ Test failed:', err);
  process.exit(1);
});
