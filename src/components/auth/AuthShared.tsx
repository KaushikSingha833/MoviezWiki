"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import {
  AlertCircle,
  ShieldCheck,
  RefreshCw,
  ArrowRight,
  CheckCircle2,
  Circle,
} from "lucide-react";
import CodeSlots, { CodeSlotsStatus } from "@/components/CodeSlots";
import { evaluatePasswordStrength } from "@/components/auth/authClientHelpers";

export function AuthErrorBanner({ error }: { error: string }) {
  if (!error) return null;
  return (
    <motion.div
      initial={{ opacity: 0, y: -6 }}
      animate={{ opacity: 1, y: 0 }}
      className="mb-5 bg-rose-500/10 border border-rose-500/35 text-rose-300 text-xs sm:text-sm p-3.5 rounded-2xl flex items-start gap-2.5 shadow-lg"
      role="alert"
    >
      <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
      <span className="leading-relaxed font-medium">{error}</span>
    </motion.div>
  );
}

export function SocialAuthButtons({
  googleLabel,
  facebookLabel,
  googleLoading,
  facebookLoading,
  onGoogleClick,
  onFacebookClick,
}: {
  googleLabel: string;
  facebookLabel: string;
  googleLoading: boolean;
  facebookLoading: boolean;
  onGoogleClick: () => void;
  onFacebookClick: () => void;
}) {
  const anyLoading = googleLoading || facebookLoading;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      <button
        type="button"
        onClick={onGoogleClick}
        disabled={anyLoading}
        className="w-full bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 hover:border-white/25 text-white font-bold py-3 px-4 rounded-xl transition-all duration-200 disabled:opacity-50 disabled:pointer-events-none flex items-center justify-center gap-2.5 text-xs sm:text-sm cursor-pointer shadow-lg"
      >
        {googleLoading ? (
          <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
        ) : (
          <svg
            className="w-4 h-4 shrink-0"
            viewBox="0 0 24 24"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              fill="#4285F4"
            />
            <path
              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              fill="#34A853"
            />
            <path
              d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
              fill="#FBBC05"
            />
            <path
              d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
              fill="#EA4335"
            />
          </svg>
        )}
        <span>{googleLabel}</span>
      </button>

      <button
        type="button"
        onClick={onFacebookClick}
        disabled={anyLoading}
        className="w-full bg-[#1877F2]/15 hover:bg-[#1877F2]/25 border border-[#1877F2]/40 hover:border-[#1877F2]/70 text-white font-bold py-3 px-4 rounded-xl transition-all duration-200 disabled:opacity-50 disabled:pointer-events-none flex items-center justify-center gap-2.5 text-xs sm:text-sm cursor-pointer shadow-lg"
      >
        {facebookLoading ? (
          <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
        ) : (
          <svg
            className="w-4 h-4 shrink-0"
            viewBox="0 0 24 24"
            fill="#1877F2"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
          </svg>
        )}
        <span>{facebookLabel}</span>
      </button>
    </div>
  );
}

interface OtpVerificationViewProps {
  email: string;
  heading: string;
  otp: string;
  otpStatus: CodeSlotsStatus;
  otpLoading: boolean;
  cancelLabel: string;
  submitLabel?: string;
  cancelDanger?: boolean;
  onChangeOtp: (code: string) => void;
  onVerifyOtp: (code: string) => Promise<boolean>;
  onStatusChange: (status: CodeSlotsStatus) => void;
  onResendOtp: () => Promise<boolean>;
  onCancel: () => void;
}

export function OtpVerificationView({
  email,
  heading,
  otp,
  otpStatus,
  otpLoading,
  cancelLabel,
  submitLabel = "Verify Code",
  cancelDanger = false,
  onChangeOtp,
  onVerifyOtp,
  onStatusChange,
  onResendOtp,
  onCancel,
}: OtpVerificationViewProps) {
  const [cooldown, setCooldown] = useState(30);
  const [resending, setResending] = useState(false);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  const handleResend = async () => {
    if (cooldown > 0 || resending) return;
    setResending(true);
    const ok = await onResendOtp();
    setResending(false);
    if (ok) {
      setCooldown(30);
      onChangeOtp("");
      onStatusChange("idle");
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-5 flex flex-col items-center py-2"
    >
      <div className="text-center">
        <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-[#F5C518]/15 border border-[#F5C518]/30 text-[#F5C518] mb-4 shadow-[0_0_30px_rgba(245,197,24,0.18)]">
          <ShieldCheck className="w-7 h-7" />
        </div>
        <h3 className="text-lg font-black text-white tracking-tight">
          {heading}
        </h3>
        <p className="text-xs text-neutral-400 mt-1.5 leading-relaxed">
          Enter the 6-digit security code sent to{" "}
          <strong className="text-white">{email}</strong>.
        </p>
      </div>

      <div className="w-full flex justify-center py-3">
        <CodeSlots
          length={6}
          status={otpStatus}
          value={otp}
          onChange={(code) => {
            onChangeOtp(code);
            onStatusChange("idle");
          }}
          onComplete={async (code) => {
            const ok = await onVerifyOtp(code);
            onStatusChange(ok ? "success" : "error");
          }}
          accentColor="#F5C518"
          inkColor="#ffffff"
          slotColor="#16161f"
          digitColor="#1c1c26"
          dangerColor="#f43f5e"
          slotSize={46}
          gap={8}
          radius={12}
          bounce={0.2}
          settle={0.3}
          rise={8}
          cascade={20}
          mask={false}
          caret
          disabled={otpLoading}
        />
      </div>

      <button
        type="button"
        disabled={otp.length < 6 || otpLoading}
        onClick={async () => {
          const ok = await onVerifyOtp(otp);
          onStatusChange(ok ? "success" : "error");
        }}
        className="w-full bg-gradient-to-r from-[#F5C518] to-amber-500 hover:from-yellow-400 hover:to-amber-400 disabled:opacity-40 text-black font-black py-3 rounded-xl text-sm flex items-center justify-center gap-2 transition-all cursor-pointer"
      >
        {otpLoading ? (
          <div className="w-4 h-4 border-2 border-black border-t-transparent rounded-full animate-spin" />
        ) : (
          <>
            <span>{submitLabel}</span>
            <ArrowRight className="w-4 h-4" />
          </>
        )}
      </button>

      <div className="w-full flex items-center justify-between text-xs pt-2 border-t border-white/[0.07]">
        <button
          type="button"
          onClick={handleResend}
          disabled={cooldown > 0 || resending}
          className="inline-flex items-center gap-1.5 font-bold text-[#F5C518] hover:text-yellow-300 disabled:text-neutral-500 disabled:cursor-not-allowed transition-colors cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${resending ? "animate-spin" : ""}`} />
          <span>
            {resending
              ? "Resending..."
              : cooldown > 0
              ? `Resend in ${cooldown}s`
              : "Resend Code"}
          </span>
        </button>

        <button
          type="button"
          onClick={onCancel}
          className={`font-semibold transition-colors cursor-pointer ${
            cancelDanger
              ? "text-neutral-400 hover:text-rose-400"
              : "text-neutral-400 hover:text-white"
          }`}
        >
          {cancelLabel}
        </button>
      </div>
    </motion.div>
  );
}

export function PasswordStrengthMeter({ password }: { password: string }) {
  const { rules, passedCount, barColor } = evaluatePasswordStrength(password);

  return (
    <div className="mt-3 p-3.5 rounded-2xl bg-black/40 border border-white/[0.07] space-y-3">
      <div className="grid grid-cols-5 gap-1.5">
        {Array.from({ length: 5 }).map((_, i) => (
          <div
            key={i}
            className={`h-1.5 rounded-full transition-all duration-300 ${
              i < passedCount ? barColor : "bg-white/10"
            }`}
          />
        ))}
      </div>

      <div className="grid grid-cols-2 gap-y-1.5 gap-x-2 text-[11px]">
        {rules.map((rule) => (
          <div
            key={rule.label}
            className={`flex items-center gap-1.5 transition-colors ${
              rule.ok ? "text-emerald-400 font-semibold" : "text-neutral-500"
            }`}
          >
            {rule.ok ? (
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            ) : (
              <Circle className="w-3.5 h-3.5 shrink-0" />
            )}
            <span>{rule.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

