"use client";

import { useState, useEffect } from "react";
import { sendPasswordResetEmail } from "firebase/auth";
import { auth } from "@/lib/firebase";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  Mail,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  RefreshCw,
  KeyRound,
  Info,
} from "lucide-react";
import AuthShell, { formatAuthError } from "@/components/auth/AuthShell";
import { AuthErrorBanner } from "@/components/auth/AuthShared";

function formatResetError(err: unknown): string {
  const code =
    typeof err === "object" && err !== null && "code" in err
      ? String((err as { code?: unknown }).code)
      : "";

  if (code === "auth/user-not-found") {
    return "No MoviezWiki account was found with that email address. Double-check the spelling or create a new account.";
  }

  return formatAuthError(
    err,
    "Failed to send password reset email. Please try again."
  );
}

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [submittedEmail, setSubmittedEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = email.trim();
    if (!trimmed) return;

    setError("");
    setLoading(true);

    try {
      await sendPasswordResetEmail(auth, trimmed);
      setSubmittedEmail(trimmed);
      setSent(true);
      setCooldown(30);
    } catch (err: unknown) {
      setError(formatResetError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (cooldown > 0 || resending || !submittedEmail) return;
    setError("");
    setResending(true);

    try {
      await sendPasswordResetEmail(auth, submittedEmail);
      setCooldown(30);
    } catch (err: unknown) {
      setError(formatResetError(err));
    } finally {
      setResending(false);
    }
  };

  const handleUseDifferentEmail = () => {
    setSent(false);
    setError("");
    setCooldown(0);
  };

  return (
    <AuthShell
      mode="recovery"
      disableSwitch
      title={sent ? "Check Your Inbox" : "Reset Password"}
      subtitle={
        sent
          ? "We've dispatched a secure password recovery link to your email address."
          : "Enter your account email and we'll send you a secure link to set a new password."
      }
    >
      <AuthErrorBanner error={error} />

      <AnimatePresence mode="wait">
        {sent ? (
          <motion.div
            key="reset-sent"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.22 }}
            className="space-y-5"
          >
            <div className="rounded-2xl bg-emerald-500/[0.08] border border-emerald-500/25 p-5 text-center space-y-3">
              <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 shadow-[0_0_24px_rgba(16,185,129,0.2)]">
                <CheckCircle2 className="w-6 h-6" />
              </div>

              <div className="space-y-1">
                <p className="text-sm font-bold text-white">
                  Reset link sent to
                </p>
                <p className="text-sm font-black text-[#F5C518] break-all">
                  {submittedEmail}
                </p>
              </div>

              <p className="text-xs text-neutral-400 leading-relaxed pt-1">
                Open the email and follow the link to choose a new password.
                If you don&apos;t see it within a minute, check your Spam or
                Promotions folder.
              </p>
            </div>

            <Link
              href="/login"
              className="w-full bg-gradient-to-r from-[#F5C518] via-amber-400 to-yellow-500 hover:from-yellow-300 hover:to-amber-400 text-black font-black py-3.5 px-4 rounded-xl shadow-[0_8px_30px_rgba(245,197,24,0.28)] hover:shadow-[0_10px_35px_rgba(245,197,24,0.4)] transition-all duration-200 hover:-translate-y-0.5 flex items-center justify-center gap-2 text-sm"
            >
              <span>Return to Sign In</span>
              <ArrowRight className="w-4 h-4 stroke-[2.5]" />
            </Link>

            <div className="flex items-center justify-between text-xs pt-3 border-t border-white/[0.07]">
              <button
                type="button"
                onClick={handleResend}
                disabled={cooldown > 0 || resending}
                className="inline-flex items-center gap-1.5 font-bold text-[#F5C518] hover:text-yellow-300 disabled:text-neutral-500 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${resending ? "animate-spin" : ""}`}
                />
                <span>
                  {resending
                    ? "Sending..."
                    : cooldown > 0
                    ? `Resend in ${cooldown}s`
                    : "Resend Link"}
                </span>
              </button>

              <button
                type="button"
                onClick={handleUseDifferentEmail}
                className="font-semibold text-neutral-400 hover:text-white transition-colors cursor-pointer"
              >
                Use different email
              </button>
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="reset-form"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.22 }}
          >
            <div className="mb-5 inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#F5C518]/10 border border-[#F5C518]/25 text-[#F5C518] text-[11px] font-black uppercase tracking-wider">
              <KeyRound className="w-3.5 h-3.5" />
              <span>Account Recovery</span>
            </div>

            <form onSubmit={handleResetPassword} className="space-y-5">
              <div>
                <label
                  htmlFor="reset-email"
                  className="block text-[11px] font-bold text-neutral-400 uppercase tracking-widest mb-2"
                >
                  Email Address
                </label>
                <div className="relative group">
                  <Mail className="w-4 h-4 text-neutral-500 group-focus-within:text-[#F5C518] transition-colors absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="reset-email"
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full bg-black/50 border border-white/10 hover:border-white/20 focus:border-[#F5C518]/70 focus:ring-2 focus:ring-[#F5C518]/15 text-white rounded-xl pl-11 pr-4 py-3.5 text-sm placeholder-neutral-600 focus:outline-none transition-all"
                    placeholder="name@example.com"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-gradient-to-r from-[#F5C518] via-amber-400 to-yellow-500 hover:from-yellow-300 hover:to-amber-400 text-black font-black py-3.5 px-4 rounded-xl shadow-[0_8px_30px_rgba(245,197,24,0.28)] hover:shadow-[0_10px_35px_rgba(245,197,24,0.4)] transition-all duration-200 hover:-translate-y-0.5 disabled:opacity-50 disabled:pointer-events-none flex items-center justify-center gap-2 text-sm cursor-pointer"
              >
                {loading ? (
                  <>
                    <div className="w-4 h-4 border-2 border-black border-t-transparent rounded-full animate-spin" />
                    <span>Sending Reset Link...</span>
                  </>
                ) : (
                  <>
                    <span>Send Reset Link</span>
                    <ArrowRight className="w-4 h-4 stroke-[2.5]" />
                  </>
                )}
              </button>
            </form>

            <div className="mt-5 rounded-xl bg-white/[0.03] border border-white/[0.07] p-3.5 flex items-start gap-2.5 text-xs text-neutral-400 leading-relaxed">
              <Info className="w-4 h-4 text-[#F5C518] shrink-0 mt-0.5" />
              <span>
                Signed up with Google or Facebook? You can sign back in
                directly on the login page without a password.
              </span>
            </div>

            <div className="flex items-center justify-between text-xs pt-6 mt-6 border-t border-white/[0.07]">
              <Link
                href="/login"
                className="inline-flex items-center gap-1.5 font-bold text-[#F5C518] hover:text-amber-300 hover:underline transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to Sign In</span>
              </Link>

              <Link
                href="/register"
                className="font-semibold text-neutral-400 hover:text-white transition-colors"
              >
                Create account
              </Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </AuthShell>
  );
}
