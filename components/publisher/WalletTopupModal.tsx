'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '@/lib/auth/context';
import { formatINR, rupeesToPaise } from '@/lib/currency';
import {
  X,
  QrCode,
  Smartphone,
  CheckCircle2,
  ShieldCheck,
  Copy,
  Clock,
  ArrowRight,
  AlertCircle,
  Loader2,
  ExternalLink,
  Sparkles,
} from 'lucide-react';
import { generateQrSvg } from '@/lib/qr';
import { notifyPaymentUpdated } from '@/lib/events';

interface WalletTopupModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export function WalletTopupModal({ isOpen, onClose, onSuccess }: WalletTopupModalProps) {
  const { currentUser, refreshUserData } = useAuth();
  const [step, setStep] = useState<'SELECT_METHOD' | 'YOUPI_PAY' | 'SUBMIT_UTR'>('SELECT_METHOD');
  const [amountRupees, setAmountRupees] = useState<number | ''>(100);
  const [utrNumber, setUtrNumber] = useState('');
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [isExpired, setIsExpired] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // YouPI Session & Status Polling State
  const [activePaymentId, setActivePaymentId] = useState<string | null>(null);
  const [youpiCheckoutUrl, setYoupiCheckoutUrl] = useState<string | null>(null);
  const [sessionExpiresAt, setSessionExpiresAt] = useState<number | null>(null);
  const [timeLeftSeconds, setTimeLeftSeconds] = useState<number>(300); // 5 minutes timer
  const [qrSvg, setQrSvg] = useState<string>('');
  const [isMobileDevice, setIsMobileDevice] = useState<boolean>(false);
  const pollTimerRef = useRef<NodeJS.Timeout | null>(null);
  const countdownTimerRef = useRef<NodeJS.Timeout | null>(null);
  const cancelledIdsRef = useRef<Set<string>>(new Set());

  const SESSION_DURATION_MS = 5 * 60 * 1000;
  const numericAmount = typeof amountRupees === 'number' ? amountRupees : 0;
  const adminUpiId = process.env.NEXT_PUBLIC_UPI_ID || 'patreshubham141@okhdfcbank';
  const payeeName = process.env.NEXT_PUBLIC_PAYEE_NAME || 'RankCity';

  const cancelActiveSession = React.useCallback(
    async (paymentId: string | null, reason: 'expired' | 'cancelled') => {
      if (!paymentId || cancelledIdsRef.current.has(paymentId)) return;
      cancelledIdsRef.current.add(paymentId);
      try {
        await fetch('/api/payments/youpi/cancel', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ paymentId, reason }),
        });
      } catch {
        // Silent best-effort release of concurrency slot
      }
    },
    []
  );

  const handleCloseModal = () => {
    if (pollTimerRef.current) clearInterval(pollTimerRef.current);
    if (countdownTimerRef.current) clearInterval(countdownTimerRef.current);
    if (activePaymentId && !isSuccess && !isExpired) {
      cancelActiveSession(activePaymentId, 'cancelled');
    }
    setStep('SELECT_METHOD');
    setActivePaymentId(null);
    setYoupiCheckoutUrl(null);
    setSessionExpiresAt(null);
    setTimeLeftSeconds(300);
    setIsExpired(false);
    setIsSuccess(false);
    setUtrNumber('');
    setError(null);
    onClose();
  };

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setIsMobileDevice(/Android|iPhone|iPad|iPod/i.test(navigator.userAgent));
    }
  }, []);

  // Cleanup polling and countdown on unmount
  useEffect(() => {
    return () => {
      if (pollTimerRef.current) clearInterval(pollTimerRef.current);
      if (countdownTimerRef.current) clearInterval(countdownTimerRef.current);
    };
  }, []);

  // Wall-clock accurate countdown timer (resilient to mobile app switching & background throttling)
  useEffect(() => {
    if (!isOpen || isSuccess || isExpired || !sessionExpiresAt) return;
    if (step !== 'YOUPI_PAY' && step !== 'SUBMIT_UTR') return;

    const syncRemaining = () => {
      const remaining = Math.max(0, Math.ceil((sessionExpiresAt - Date.now()) / 1000));
      setTimeLeftSeconds(remaining);

      if (remaining <= 0) {
        if (countdownTimerRef.current) clearInterval(countdownTimerRef.current);
        if (pollTimerRef.current) clearInterval(pollTimerRef.current);
        setIsExpired(true);
        cancelActiveSession(activePaymentId, 'expired');
      }
    };

    syncRemaining();
    countdownTimerRef.current = setInterval(syncRemaining, 500);
    window.addEventListener('focus', syncRemaining);
    document.addEventListener('visibilitychange', syncRemaining);

    return () => {
      if (countdownTimerRef.current) clearInterval(countdownTimerRef.current);
      window.removeEventListener('focus', syncRemaining);
      document.removeEventListener('visibilitychange', syncRemaining);
    };
  }, [isOpen, step, isSuccess, isExpired, sessionExpiresAt, activePaymentId, cancelActiveSession]);

  // Poll for payment confirmation when on active YOUPI_PAY step
  useEffect(() => {
    if (!isOpen || step !== 'YOUPI_PAY' || isSuccess || isExpired || !activePaymentId) return;

    pollTimerRef.current = setInterval(async () => {
      try {
        const res = await fetch(`/api/payments/${activePaymentId}/status?_t=${Date.now()}`, {
          cache: 'no-store',
        });
        if (res.ok) {
          const data = await res.json();
          if (data.status === 'PAYMENT_CONFIRMED') {
            if (pollTimerRef.current) clearInterval(pollTimerRef.current);
            if (countdownTimerRef.current) clearInterval(countdownTimerRef.current);
            setIsSuccess(true);

            notifyPaymentUpdated({
              paymentId: activePaymentId,
              userId: currentUser.id,
              amountPaise: data.amountPaise,
              status: 'CONFIRMED',
            });

            if (onSuccess) onSuccess();
            await refreshUserData();

            setTimeout(() => {
              setIsSuccess(false);
              setStep('SELECT_METHOD');
              setActivePaymentId(null);
              setYoupiCheckoutUrl(null);
              setSessionExpiresAt(null);
              onClose();
            }, 2000);
          } else if (data.status === 'EXPIRED') {
            if (pollTimerRef.current) clearInterval(pollTimerRef.current);
            if (countdownTimerRef.current) clearInterval(countdownTimerRef.current);
            setTimeLeftSeconds(0);
            setIsExpired(true);
          } else if (data.status === 'PAYMENT_REJECTED') {
            if (pollTimerRef.current) clearInterval(pollTimerRef.current);
            if (countdownTimerRef.current) clearInterval(countdownTimerRef.current);
            setIsExpired(true);
            setError('Payment session failed or was cancelled. Please generate a new session.');
          }
        }
      } catch (e) {
        console.warn('[Status Poll Error]', e);
      }
    }, 2000);

    return () => {
      if (pollTimerRef.current) clearInterval(pollTimerRef.current);
    };
  }, [isOpen, step, isSuccess, isExpired, activePaymentId, currentUser.id, onSuccess, refreshUserData, onClose]);

  // Step 1: Initiate (or Regenerate) YouPI Payment Session
  const startYoupiSession = async () => {
    if (!amountRupees || numericAmount < 50) {
      setError('Minimum wallet recharge amount is ₹50.');
      return;
    }
    setError(null);
    setIsExpired(false);
    setIsProcessing(true);

    try {
      const res = await fetch('/api/payments/youpi/create-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: currentUser.id,
          amountPaise: rupeesToPaise(numericAmount),
          customerPhone: currentUser.phone || undefined,
          customerName: currentUser.name || undefined,
        }),
      });

      const data = await res.json();

      if (res.ok && data.success && data.paymentId) {
        const parsedExpiry = data.expiresAt ? new Date(data.expiresAt).getTime() : NaN;
        const expiresAtMs =
          Number.isFinite(parsedExpiry) && parsedExpiry > Date.now()
            ? parsedExpiry
            : Date.now() + SESSION_DURATION_MS;

        setActivePaymentId(data.paymentId);
        setYoupiCheckoutUrl(data.checkoutUrl || null);
        setSessionExpiresAt(expiresAtMs);
        setTimeLeftSeconds(Math.max(1, Math.ceil((expiresAtMs - Date.now()) / 1000)));
        setStep('YOUPI_PAY');
      } else {
        // Fallback to manual flow if gateway is offline
        console.warn('YouPI Gateway offline or error, falling back to manual UTR mode:', data.error);
        setActivePaymentId(null);
        setYoupiCheckoutUrl(null);
        setSessionExpiresAt(null);
        setStep('SUBMIT_UTR');
      }
    } catch (err: any) {
      console.warn('Network error reaching YouPI gateway, falling back to manual mode:', err.message);
      setActivePaymentId(null);
      setYoupiCheckoutUrl(null);
      setSessionExpiresAt(null);
      setStep('SUBMIT_UTR');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleProceedToPay = async (e: React.FormEvent) => {
    e.preventDefault();
    await startYoupiSession();
  };

  // Fallback Step: Manual UTR Submission
  const handleConfirmUtr = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!utrNumber.trim() || utrNumber.trim().length < 6) {
      setError('Please enter a valid 12-digit UPI UTR / Transaction Reference number.');
      return;
    }
    setIsProcessing(true);
    setError(null);

    try {
      let targetPaymentId = activePaymentId;

      if (!targetPaymentId) {
        const payRes = await fetch('/api/payments', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            userId: currentUser.id,
            amountPaise: rupeesToPaise(numericAmount),
            paymentMethod: 'UPI',
          }),
        });

        const payData = await payRes.json();
        if (!payRes.ok || !payData.payment) {
          throw new Error(payData.error || 'Failed to create payment record');
        }
        targetPaymentId = payData.payment.id;
      }

      const submitRes = await fetch(`/api/payments/${targetPaymentId}/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          utr: utrNumber.trim(),
        }),
      });

      const submitData = await submitRes.json();
      if (!submitRes.ok) {
        throw new Error(submitData.error || 'Failed to submit UTR');
      }

      setIsSuccess(true);

      // Immediately notify and refresh
      notifyPaymentUpdated({
        paymentId: targetPaymentId,
        userId: currentUser.id,
        status: 'SUBMITTED',
      });
      if (onSuccess) onSuccess();
      await refreshUserData();

      setTimeout(() => {
        setIsSuccess(false);
        setStep('SELECT_METHOD');
        setUtrNumber('');
        onClose();
      }, 2000);
    } catch (err: any) {
      setError(err.message || 'Failed to submit UTR');
    } finally {
      setIsProcessing(false);
    }
  };

  const copyAdminUpi = () => {
    navigator.clipboard.writeText(adminUpiId);
    setCopiedUpi(true);
    setTimeout(() => setCopiedUpi(false), 2000);
  };

  const upiIntentUrl = `upi://pay?pa=${encodeURIComponent(adminUpiId)}&pn=${encodeURIComponent(payeeName)}&am=${numericAmount.toFixed(2)}&cu=INR&tn=${encodeURIComponent(activePaymentId || 'RankCity Topup')}`;

  useEffect(() => {
    if (numericAmount > 0) {
      try {
        const svg = generateQrSvg(upiIntentUrl, 240);
        setQrSvg(svg);
      } catch (err) {
        console.error('Failed to generate pure SVG QR:', err);
      }
    }
  }, [upiIntentUrl, numericAmount]);

  const formatTimer = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div className="bg-white rounded-3xl max-w-md w-full shadow-2xl border border-neutral-200 overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 bg-neutral-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img
              src="/rankcity-logo.png"
              alt="RankCity"
              className="w-10 h-10 object-contain rounded-xl bg-white/10 p-1 border border-white/10 shadow-sm"
              onError={(e) => {
                (e.target as HTMLImageElement).src = '/rclogo.png';
              }}
            />
            <div>
              <div className="text-[11px] font-medium text-emerald-400 uppercase tracking-wider flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>RankCity UPI Pay • 0% Platform Fees</span>
              </div>
              <h2 className="text-base font-bold">Add Money to Business Wallet</h2>
            </div>
          </div>
          <button
            onClick={handleCloseModal}
            className="p-1 rounded-lg hover:bg-neutral-800 text-neutral-400 hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 1. SUCCESS STATE */}
        {isSuccess ? (
          <div className="p-8 text-center space-y-3 animate-in zoom-in-95 duration-200">
            <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto shadow-sm">
              <CheckCircle2 className="w-9 h-9" />
            </div>
            <h3 className="text-lg font-bold text-neutral-900">Payment Verified & Credited!</h3>
            <p className="text-xs text-neutral-600 max-w-xs mx-auto">
              <strong className="text-emerald-700 font-mono">₹{numericAmount.toLocaleString()}</strong> aapke Business Wallet me instant credit ho chuke hain.
            </p>
            <div className="p-3 bg-emerald-50 rounded-xl text-[11px] font-semibold text-emerald-800 border border-emerald-200 flex items-center justify-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
              <span>Wallet balance updated in real-time</span>
            </div>
          </div>
        ) : step === 'SELECT_METHOD' ? (
          /* 2. AMOUNT SELECTION STEP */
          <form onSubmit={handleProceedToPay} className="p-6 space-y-4">
            {error && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                <span>{error}</span>
              </div>
            )}

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="recharge-amount" className="text-xs font-semibold text-neutral-800">
                  Select Recharge Amount (₹)
                </label>
                <span className="text-[11px] font-medium text-neutral-500">Min ₹50</span>
              </div>
              <div className="grid grid-cols-4 gap-2 mb-2">
                {[50, 100, 250, 500].map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => setAmountRupees(amt)}
                    className={`py-2 px-1 text-xs font-mono font-semibold rounded-xl border transition-all cursor-pointer ${
                      amountRupees === amt
                        ? 'border-neutral-900 bg-neutral-900 text-white shadow-xs'
                        : 'border-neutral-200 bg-neutral-50 text-neutral-700 hover:border-neutral-300'
                    }`}
                  >
                    ₹{amt.toLocaleString()}
                  </button>
                ))}
              </div>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-bold text-neutral-400">
                  ₹
                </span>
                <input
                  id="recharge-amount"
                  type="number"
                  min="50"
                  step="10"
                  value={amountRupees === '' ? '' : amountRupees}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (val === '') {
                      setAmountRupees('');
                    } else {
                      const num = parseInt(val, 10);
                      setAmountRupees(isNaN(num) ? '' : num);
                    }
                  }}
                  className="w-full pl-8 pr-4 py-2.5 bg-white border border-neutral-300 rounded-xl text-sm font-bold font-mono focus:ring-2 focus:ring-neutral-900 focus:outline-none"
                  placeholder="Min ₹50"
                  required
                />
              </div>
            </div>

            {/* Quick feature pill */}
            <div className="p-3 bg-neutral-50 rounded-2xl border border-neutral-200 space-y-1">
              <span className="text-[11px] font-bold text-neutral-900 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                <span>Instant Bank-to-Bank Verification</span>
              </span>
              <p className="text-[11px] text-neutral-500">
                GPay, PhonePe, Paytm ya kisi bhi UPI app se pay karein. Payment hone ke turant baad bina UTR dale wallet recharge ho jata hai.
              </p>
            </div>

            <div className="pt-2 flex items-center gap-3">
              <button
                type="button"
                onClick={handleCloseModal}
                className="flex-1 py-2.5 px-4 border border-neutral-300 rounded-xl text-xs font-semibold text-neutral-700 hover:bg-neutral-100 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isProcessing || !amountRupees || numericAmount < 50}
                className="flex-1 py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 disabled:bg-neutral-400 text-white rounded-xl text-xs font-bold transition-colors flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
              >
                {isProcessing ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Preparing UPI...</span>
                  </>
                ) : (
                  <>
                    <span>Proceed to Pay</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </>
                )}
              </button>
            </div>
          </form>
        ) : step === 'YOUPI_PAY' ? (
          /* 3. YOUPI DYNAMIC UPI QR & AUTO-VERIFICATION STEP */
          <div className="p-6 space-y-4 animate-in fade-in">
            {error && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                <span>{error}</span>
              </div>
            )}

            {/* Amount & Dual Timer Bar */}
            <div className="bg-neutral-50 p-3.5 rounded-2xl border border-neutral-200 flex items-center justify-between">
              <div>
                <span className="text-[10px] font-bold text-neutral-400 uppercase tracking-wider block">
                  Payable Amount
                </span>
                <span className="text-xl font-black text-neutral-950 font-mono">
                  ₹{numericAmount.toLocaleString()}
                </span>
              </div>
              <div className="text-right">
                <span className="text-[10px] font-bold text-neutral-400 uppercase tracking-wider block">
                  Session Expiry
                </span>
                <span
                  className={`text-xs font-bold font-mono flex items-center gap-1 justify-end ${
                    isExpired
                      ? 'text-rose-600'
                      : timeLeftSeconds <= 60
                      ? 'text-rose-600 animate-pulse'
                      : 'text-amber-600'
                  }`}
                >
                  <Clock className="w-3.5 h-3.5" />
                  <span>{isExpired ? '0:00 (Expired)' : formatTimer(timeLeftSeconds)}</span>
                </span>
              </div>
            </div>

            {isExpired ? (
              <div className="p-6 bg-rose-50/70 border border-rose-200 rounded-2xl text-center space-y-3">
                <div className="w-12 h-12 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mx-auto">
                  <Clock className="w-6 h-6" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-sm font-bold text-neutral-900">UPI Session Expired</h3>
                  <p className="text-xs text-neutral-600">
                    Is QR/session ki 5-minute validity khatam ho gayi hai. Payment karne ke liye naya session generate karein.
                  </p>
                </div>
                <div className="flex items-center gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setIsExpired(false);
                      setError(null);
                      setStep('SELECT_METHOD');
                    }}
                    className="flex-1 py-2.5 px-3 border border-neutral-300 bg-white hover:bg-neutral-50 text-neutral-700 rounded-xl text-xs font-semibold cursor-pointer"
                  >
                    Change Amount
                  </button>
                  <button
                    type="button"
                    disabled={isProcessing}
                    onClick={startYoupiSession}
                    className="flex-1 py-2.5 px-3 bg-emerald-600 hover:bg-emerald-700 disabled:bg-neutral-400 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
                  >
                    {isProcessing ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Generating...</span>
                      </>
                    ) : (
                      <span>Generate New QR</span>
                    )}
                  </button>
                </div>
              </div>
            ) : (
              <>
                {/* Dynamic QR Box */}
                <div className="p-4 bg-white border border-neutral-200 rounded-2xl flex flex-col items-center text-center space-y-3">
                  <div className="flex items-center gap-2 pb-0.5">
                    <img
                      src="/rankcity-logo.png"
                      alt="RankCity"
                      className="w-5 h-5 object-contain"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = '/rclogo.png';
                      }}
                    />
                    <span className="text-xs font-bold text-neutral-900">RankCity Direct UPI</span>
                    <span className="text-[10px] px-1.5 py-0.2 bg-emerald-50 text-emerald-700 font-bold rounded-md border border-emerald-200">
                      Verified
                    </span>
                  </div>
                  <span className="text-xs font-medium text-neutral-500">
                    Scan with GPay / PhonePe / Paytm
                  </span>

                  {/* Pure Vector SVG QR Code Container */}
                  <div className="p-3 bg-white border border-neutral-200 rounded-2xl shadow-sm flex items-center justify-center">
                    {qrSvg ? (
                      <div
                        className="w-48 h-48 flex items-center justify-center [&>svg]:w-full [&>svg]:h-full"
                        dangerouslySetInnerHTML={{ __html: qrSvg }}
                      />
                    ) : (
                      <div className="w-48 h-48 flex items-center justify-center text-xs text-neutral-400">
                        <Loader2 className="w-6 h-6 animate-spin text-neutral-500" />
                      </div>
                    )}
                  </div>

                  {/* UPI ID copy strip */}
                  <div className="w-full flex items-center justify-between bg-neutral-100 p-2 rounded-xl text-xs">
                    <span className="font-mono text-neutral-700 font-bold">{adminUpiId}</span>
                    <button
                      type="button"
                      onClick={copyAdminUpi}
                      className="px-2 py-0.5 bg-white hover:bg-neutral-200 text-neutral-800 rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer border border-neutral-200"
                    >
                      <Copy className="w-3 h-3" />
                      <span>{copiedUpi ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>

                  {/* 1-Tap Intent on Mobile or QR Guidance on Desktop */}
                  {isMobileDevice ? (
                    <a
                      href={upiIntentUrl}
                      className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold block text-center transition-colors shadow-xs"
                    >
                      Open in UPI App (GPay / PhonePe / Paytm)
                    </a>
                  ) : (
                    <div className="w-full py-2 bg-neutral-50 border border-neutral-200 rounded-xl text-[11px] text-neutral-600 font-medium">
                      📱 Apne phone ke GPay / PhonePe / Paytm se upar diya gaya QR code scan karein
                    </div>
                  )}

                  {/* Live Observer Status Pulsing indicator */}
                  <div className="flex items-center justify-center gap-2 text-xs text-neutral-600 pt-1">
                    <span className="relative flex h-2.5 w-2.5">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
                    </span>
                    <span>Bank verification waiting for payment credit...</span>
                  </div>
                </div>

                {/* Open in full YouPI portal link */}
                {youpiCheckoutUrl && (
                  <a
                    href={youpiCheckoutUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full py-2 bg-neutral-900 hover:bg-neutral-800 text-white rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors shadow-xs"
                  >
                    <span>Open Full YouPI Checkout Window</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}

                {/* Manual UTR Fallback Link */}
                <div className="text-center pt-1">
                  <button
                    type="button"
                    onClick={() => setStep('SUBMIT_UTR')}
                    className="text-xs text-neutral-500 hover:text-neutral-900 underline font-medium cursor-pointer"
                  >
                    Payment done but not verified automatically? Enter 12-digit UTR manually
                  </button>
                </div>
              </>
            )}
          </div>
        ) : (
          /* 4. MANUAL UTR FALLBACK STEP */
          <form onSubmit={handleConfirmUtr} className="p-6 space-y-4 animate-in fade-in">
            {error && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                <span>{error}</span>
              </div>
            )}

            <div className="bg-neutral-50 p-3.5 rounded-2xl border border-neutral-200 flex items-center justify-between">
              <div>
                <span className="text-[10px] font-bold text-neutral-400 uppercase tracking-wider block">
                  Recharge Amount
                </span>
                <span className="text-xl font-black text-neutral-950 font-mono">
                  ₹{numericAmount.toLocaleString()}
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (activePaymentId && !isSuccess && !isExpired) {
                    cancelActiveSession(activePaymentId, 'cancelled');
                  }
                  setActivePaymentId(null);
                  setYoupiCheckoutUrl(null);
                  setSessionExpiresAt(null);
                  setIsExpired(false);
                  setStep('SELECT_METHOD');
                }}
                className="text-xs text-neutral-500 hover:text-neutral-900 underline font-medium cursor-pointer"
              >
                Change Amount
              </button>
            </div>

            {/* MANDATORY UTR INPUT */}
            <div className="space-y-1">
              <label htmlFor="utr-input" className="block text-xs font-bold text-neutral-800">
                12-Digit UPI UTR / Transaction Reference Number *
              </label>
              <input
                id="utr-input"
                type="text"
                value={utrNumber}
                onChange={(e) => setUtrNumber(e.target.value)}
                placeholder="e.g. 429381029381"
                className="w-full p-2.5 bg-white border border-neutral-300 rounded-xl font-mono text-xs focus:outline-none focus:ring-2 focus:ring-neutral-900"
                required
              />
              <span className="text-[10px] text-neutral-400 block">
                Google Pay / PhonePe / Paytm receipt me se 12-digit UTR number enter karein.
              </span>
            </div>

            <div className="pt-2 flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  if (activePaymentId) {
                    setStep('YOUPI_PAY');
                  } else {
                    setStep('SELECT_METHOD');
                  }
                }}
                className="flex-1 py-2.5 px-4 border border-neutral-300 rounded-xl text-xs font-semibold text-neutral-700 hover:bg-neutral-100 cursor-pointer"
              >
                {activePaymentId ? 'Back to QR' : 'Back'}
              </button>
              <button
                type="submit"
                disabled={isProcessing || !utrNumber.trim()}
                className="flex-1 py-2.5 px-4 bg-neutral-900 hover:bg-neutral-800 disabled:bg-neutral-400 text-white rounded-xl text-xs font-bold transition-colors flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
              >
                {isProcessing ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Submitting...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    <span>Submit UTR</span>
                  </>
                )}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
