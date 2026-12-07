import React, { useState } from 'react';
import {
  Check,
  CreditCard,
  Crown,
  Loader2,
  ShieldCheck,
  Smartphone,
  Sparkles,
  X,
} from 'lucide-react';
import { PlanTier, SubscriptionState } from '../types/editor';
import { TranslationBundle } from '../i18n/translations';

interface ProPlanModalProps {
  t: TranslationBundle;
  subscription: SubscriptionState;
  reasonNotice?: string | null;
  onClose: () => void;
  onActivatePlan: (tier: PlanTier, paymentMethod: string) => void;
}

type PaymentMethod = 'UPI' | 'PhonePe' | 'GPay' | 'Paytm' | 'Card';

export const ProPlanModal: React.FC<ProPlanModalProps> = ({
  t,
  subscription,
  reasonNotice,
  onClose,
  onActivatePlan,
}) => {
  const [selectedPlan, setSelectedPlan] = useState<'pro-monthly' | 'pro-yearly'>('pro-yearly');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('UPI');
  const [upiId, setUpiId] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [isPaying, setIsPaying] = useState(false);

  const amountLabel = selectedPlan === 'pro-yearly' ? '₹499' : '₹99';

  const handlePay = () => {
    setIsPaying(true);
    setTimeout(() => {
      setIsPaying(false);
      onActivatePlan(selectedPlan, paymentMethod);
    }, 850);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl bg-[#101217] border border-white/15 p-5 space-y-4 max-h-[94vh] overflow-y-auto text-white">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center text-black">
              <Crown className="w-5 h-5 fill-black/75" />
            </div>
            <div>
              <h2 className="text-base font-display font-extrabold">Editor AI PRO</h2>
              <p className="text-[11px] text-zinc-400">
                {subscription.isPro ? t.pro.youArePro : t.pro.proDesc}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-8 h-8 rounded-lg bg-white/5 hover:bg-white/15 flex items-center justify-center text-zinc-400 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {reasonNotice && (
          <div className="p-3 rounded-xl bg-amber-500/15 border border-amber-400/40 text-xs font-semibold text-amber-200">
            {reasonNotice}
          </div>
        )}

        {subscription.isPro ? (
          <div className="rounded-2xl bg-[#00E5B0]/15 border border-[#00E5B0] p-5 text-center space-y-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#00E5B0] text-black font-display font-extrabold text-xs">
              <Crown className="w-4 h-4 fill-black" />
              <span>{t.pro.youArePro}</span>
            </div>
            <p className="text-sm font-semibold text-white pt-1">{t.pro.unlockedToast}</p>
            <p className="text-xs text-zinc-300 font-mono-tabular">
              Plan: {subscription.tier === 'pro-yearly' ? t.pro.yearlyPrice : t.pro.proPrice} ·{' '}
              {subscription.paymentMethod || 'UPI'}
            </p>
          </div>
        ) : (
          <>
            {/* 3 Plans: FREE / PRO ₹99 / YEARLY ₹499 Most Popular */}
            <div className="space-y-2.5">
              {/* FREE Plan Info */}
              <div className="rounded-2xl bg-black/50 border border-white/10 p-3 flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-bold text-zinc-300">{t.pro.freePlan}</p>
                  <p className="text-[11px] text-zinc-400 mt-0.5">
                    {t.pro.freeLimit} · {t.pro.freeWatermark}
                  </p>
                </div>
                <span className="text-xs font-mono-tabular text-zinc-400">
                  {Math.max(0, 3 - subscription.monthlyExportsUsed)}/3 left
                </span>
              </div>

              {/* YEARLY Plan: ₹499 / Year - Best Value, Most Popular */}
              <button
                type="button"
                onClick={() => setSelectedPlan('pro-yearly')}
                className={`w-full rounded-2xl border p-3.5 text-left relative cursor-pointer transition-all ${
                  selectedPlan === 'pro-yearly'
                    ? 'bg-[#00E5B0]/15 border-[#00E5B0]'
                    : 'bg-black/60 border-white/15 hover:border-white/30'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-display font-extrabold text-white">
                        {t.pro.yearlyPlan}
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-gradient-to-r from-amber-400 to-orange-500 text-black text-[10px] font-extrabold uppercase">
                        {t.pro.mostPopular}
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-[#00E5B0]/20 text-[#00E5B0] text-[10px] font-bold">
                        {t.pro.bestValue}
                      </span>
                    </div>
                    <p className="text-xs text-zinc-300 mt-1">{t.pro.yearlyDesc}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-base font-mono-tabular font-extrabold text-[#00E5B0]">
                      ₹499
                    </p>
                    <p className="text-[10px] text-zinc-400">/ Year</p>
                  </div>
                </div>
              </button>

              {/* PRO Monthly Plan: ₹99 / Month */}
              <button
                type="button"
                onClick={() => setSelectedPlan('pro-monthly')}
                className={`w-full rounded-2xl border p-3.5 text-left cursor-pointer transition-all ${
                  selectedPlan === 'pro-monthly'
                    ? 'bg-[#0099FF]/15 border-[#0099FF]'
                    : 'bg-black/60 border-white/15 hover:border-white/30'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-display font-extrabold text-white">
                      {t.pro.proPlan}
                    </p>
                    <p className="text-xs text-zinc-300 mt-0.5">{t.pro.proDesc}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-base font-mono-tabular font-extrabold text-white">₹99</p>
                    <p className="text-[10px] text-zinc-400">/ Month</p>
                  </div>
                </div>
              </button>
            </div>

            {/* Payment Methods: UPI, PhonePe, GPay, Paytm, Card */}
            <div className="rounded-2xl bg-black/50 border border-white/10 p-3.5 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-display font-bold text-zinc-200 flex items-center gap-1.5">
                  <Smartphone className="w-3.5 h-3.5 text-[#00E5B0]" />
                  <span>Payment Method</span>
                </span>
                <span className="text-[10px] text-zinc-400">{t.pro.paymentMethods}</span>
              </div>

              <div className="grid grid-cols-5 gap-1.5">
                {(['UPI', 'PhonePe', 'GPay', 'Paytm', 'Card'] as PaymentMethod[]).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setPaymentMethod(m)}
                    className={`py-2 px-1 rounded-xl text-[11px] font-bold border cursor-pointer transition-colors ${
                      paymentMethod === m
                        ? 'bg-white text-black border-white'
                        : 'bg-[#151820] text-zinc-300 border-white/10 hover:border-white/25'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>

              {paymentMethod === 'Card' ? (
                <div className="space-y-2">
                  <input
                    type="text"
                    value={cardNumber}
                    onChange={(e) => setCardNumber(e.target.value)}
                    placeholder="Card Number (e.g. 4242 •••• •••• 4242)"
                    className="w-full h-10 px-3 rounded-xl bg-[#151820] border border-white/15 text-xs text-white placeholder:text-zinc-500"
                  />
                </div>
              ) : (
                <div className="space-y-1.5">
                  <input
                    type="text"
                    value={upiId}
                    onChange={(e) => setUpiId(e.target.value)}
                    placeholder={`${paymentMethod} UPI ID (e.g. creator@okicici) or tap Pay`}
                    className="w-full h-10 px-3 rounded-xl bg-[#151820] border border-white/15 text-xs text-white placeholder:text-zinc-500"
                  />
                </div>
              )}
            </div>

            {/* Pay & Instant Unlock Button */}
            <button
              type="button"
              onClick={handlePay}
              disabled={isPaying}
              className="w-full h-13 rounded-2xl bg-gradient-to-r from-[#00E5B0] to-[#0099FF] text-black font-display font-extrabold text-sm flex items-center justify-center gap-2 shadow-lg shadow-[#00E5B0]/25 cursor-pointer disabled:opacity-60"
            >
              {isPaying ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Verifying {paymentMethod}...</span>
                </>
              ) : (
                <>
                  {paymentMethod === 'Card' ? (
                    <CreditCard className="w-4 h-4" />
                  ) : (
                    <Sparkles className="w-4 h-4" />
                  )}
                  <span>
                    Pay {amountLabel} via {paymentMethod} · {t.pro.payNow}
                  </span>
                </>
              )}
            </button>

            <p className="text-[10px] text-center text-zinc-500 flex items-center justify-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-[#00E5B0]" />
              <span>Instant activation · No Watermark · Unlimited 4K MP4 Exports</span>
            </p>
          </>
        )}
      </div>
    </div>
  );
};
