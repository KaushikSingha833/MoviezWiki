"use client";

import { useState, useEffect, ReactNode } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  Film,
  Sparkles,
  FolderHeart,
  Globe,
  ShieldCheck,
  ArrowLeft,
  Star,
} from "lucide-react";

interface ShowcaseSlide {
  title: string;
  subtitle: string;
  badge: string;
  rating: string;
  year: string;
  backdrop: string;
  quote: string;
}

const SHOWCASE_SLIDES: ShowcaseSlide[] = [
  {
    title: "Dune: Part Two",
    subtitle: "Sci-Fi · Epic Adventure · IMAX",
    badge: "AI Plot Insights",
    rating: "8.4",
    year: "2024",
    backdrop: "https://image.tmdb.org/t/p/w1280/xOMo8BRK7PfcJv9JCnx7s5hj0PX.jpg",
    quote:
      "Spoiler-free Gemini AI breakdowns, semantic mood search, and instant multi-region streaming lookup.",
  },
  {
    title: "Interstellar",
    subtitle: "Sci-Fi · Drama · Christopher Nolan",
    badge: "Personal Cinema Vault",
    rating: "8.7",
    year: "2014",
    backdrop: "https://image.tmdb.org/t/p/w1280/xJHokMbljvjADYdit5fK5VQsXEG.jpg",
    quote:
      "Curate custom collections, toggle private encrypted shelves, and sync seamlessly across Web and Android.",
  },
  {
    title: "Spider-Man: Across the Spider-Verse",
    subtitle: "Animation · Action · Multiverse",
    badge: "Global Charts & Social",
    rating: "8.4",
    year: "2023",
    backdrop: "https://image.tmdb.org/t/p/w1280/4HodYYKEIsGOdinkGi2Ucz6X9i0.jpg",
    quote:
      "Follow fellow cinephiles, explore Top 10 charts across 15+ countries, and discover hidden regional gems.",
  },
];

interface AuthShellProps {
  mode: "login" | "register" | "recovery";
  onModeChange?: (nextMode: "login" | "register") => void;
  title: string;
  subtitle: string;
  disableSwitch?: boolean;
  children: ReactNode;
}

export default function AuthShell({
  mode,
  onModeChange,
  title,
  subtitle,
  disableSwitch = false,
  children,
}: AuthShellProps) {
  const [slideIndex, setSlideIndex] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setSlideIndex((prev) => (prev + 1) % SHOWCASE_SLIDES.length);
    }, 6500);
    return () => clearInterval(timer);
  }, []);

  const currentSlide = SHOWCASE_SLIDES[slideIndex];

  return (
    <div className="min-h-screen bg-[#060609] text-white font-sans flex flex-col lg:flex-row w-full relative overflow-hidden">
      {/* Global Ambient Cinema Halos */}
      <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
        <div className="absolute -top-40 -left-32 w-[38rem] h-[38rem] bg-[#F5C518]/[0.06] rounded-full blur-[150px]" />
        <div className="absolute -bottom-40 right-[-10%] w-[36rem] h-[36rem] bg-indigo-600/[0.08] rounded-full blur-[150px]" />
      </div>

      {/* =====================================================================
          LEFT COLUMN: CINEMATIC EDITORIAL SHOWCASE (Desktop lg+)
      ===================================================================== */}
      <aside className="hidden lg:flex lg:w-[53%] xl:w-[55%] relative flex-col justify-between p-10 xl:p-14 border-r border-white/[0.07] overflow-hidden bg-[#08080c]">
        {/* Animated Backdrop Crossfade */}
        <AnimatePresence mode="wait">
          <motion.div
            key={currentSlide.title}
            initial={{ opacity: 0, scale: 1.06 }}
            animate={{ opacity: 0.42, scale: 1.01 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 1.1, ease: "easeOut" }}
            className="absolute inset-0 bg-cover bg-center"
            style={{ backgroundImage: `url('${currentSlide.backdrop}')` }}
          />
        </AnimatePresence>

        {/* Rich Editorial Vignettes */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#060609] via-[#060609]/65 to-[#060609]/70" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#060609]/85 via-transparent to-[#060609]" />
        <div
          className="absolute inset-0 opacity-[0.04] pointer-events-none"
          style={{
            backgroundImage:
              "radial-gradient(rgba(255,255,255,0.6) 1px, transparent 1px)",
            backgroundSize: "24px 24px",
          }}
        />

        {/* Top Brand Bar */}
        <div className="relative z-10 flex items-center justify-between">
          <Link href="/" className="inline-flex items-center gap-3 group">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#F5C518] to-amber-500 flex items-center justify-center text-black shadow-[0_0_25px_rgba(245,197,24,0.35)] group-hover:scale-105 transition-transform">
              <Film className="w-5 h-5 stroke-[2.5]" />
            </div>
            <div className="flex flex-col">
              <span className="text-2xl font-black tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-white via-amber-100 to-[#F5C518]">
                MoviezWiki
              </span>
              <span className="text-[9px] font-extrabold uppercase tracking-[0.25em] text-neutral-400">
                Cinema Ecosystem
              </span>
            </div>
          </Link>

          <Link
            href="/welcome"
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-xs font-bold text-neutral-300 hover:text-white backdrop-blur-xl transition-colors"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#F5C518]" />
            <span>Explore Tour</span>
          </Link>
        </div>

        {/* Center Feature Showcase & Dynamic Film Card */}
        <div className="relative z-10 max-w-xl my-auto py-8 space-y-7">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentSlide.title}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.45 }}
              className="rounded-3xl bg-[#101016]/80 border border-white/10 backdrop-blur-2xl p-6 shadow-[0_25px_70px_rgba(0,0,0,0.75)]"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F5C518]/15 border border-[#F5C518]/30 text-[#F5C518] text-[11px] font-black uppercase tracking-wider">
                  <Sparkles className="w-3 h-3" />
                  <span>{currentSlide.badge}</span>
                </span>

                <div className="inline-flex items-center gap-2 text-xs font-bold text-neutral-300">
                  <span>{currentSlide.year}</span>
                  <span className="text-neutral-600">•</span>
                  <span className="inline-flex items-center gap-1 text-[#F5C518]">
                    <Star className="w-3.5 h-3.5 fill-[#F5C518]" />
                    {currentSlide.rating}
                  </span>
                </div>
              </div>

              <h3 className="text-xl font-black text-white tracking-tight mb-1">
                {currentSlide.title}
              </h3>
              <p className="text-xs font-semibold text-neutral-400 mb-3">
                {currentSlide.subtitle}
              </p>
              <p className="text-sm text-neutral-200 leading-relaxed border-t border-white/[0.07] pt-3">
                {currentSlide.quote}
              </p>
            </motion.div>
          </AnimatePresence>

          <div>
            <AnimatePresence mode="wait">
              <motion.div
                key={mode}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.2 }}
              >
                <h1 className="text-3xl xl:text-4xl font-black text-white leading-[1.12] tracking-tight mb-3">
                  {mode === "login"
                    ? "Welcome Back to Your Personal Cinema Vault."
                    : mode === "register"
                    ? "Step Into the Next Generation of Film Discovery."
                    : "Recover Access to Your Personal Cinema Vault."}
                </h1>
                <p className="text-neutral-400 text-sm xl:text-base leading-relaxed">
                  {mode === "login"
                    ? "Pick up right where you left off—your watchlists, custom shelves, and personalized recommendations are synchronized."
                    : mode === "register"
                    ? "Create your account to unlock AI semantic search, global country charts, custom Letterboxd-style lists, and cloud sync."
                    : "Verify your email address to receive a secure reset link and return to your saved movies, custom lists, and watch history."}
                </p>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Ecosystem Feature Pills + Slide Dots */}
          <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
            <div className="flex flex-wrap items-center gap-2.5 text-[11px] font-bold text-neutral-300">
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/[0.04] border border-white/[0.08]">
                <FolderHeart className="w-3.5 h-3.5 text-[#F5C518]" />
                Synced Vault
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/[0.04] border border-white/[0.08]">
                <Globe className="w-3.5 h-3.5 text-indigo-400" />
                Global Cinema
              </span>
            </div>

            <div className="flex items-center gap-2" aria-label="Showcase slides">
              {SHOWCASE_SLIDES.map((slide, idx) => (
                <button
                  key={slide.title}
                  type="button"
                  onClick={() => setSlideIndex(idx)}
                  aria-label={`Show slide ${idx + 1}`}
                  className={`h-1.5 rounded-full transition-all cursor-pointer ${
                    idx === slideIndex
                      ? "w-7 bg-[#F5C518]"
                      : "w-2 bg-white/20 hover:bg-white/40"
                  }`}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Bottom Legal & Security Strip */}
        <div className="relative z-10 text-xs text-neutral-500 flex items-center justify-between pt-6 border-t border-white/[0.07]">
          <span>© {new Date().getFullYear()} MoviezWiki</span>
          <span className="inline-flex items-center gap-1.5 text-neutral-400 font-medium">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            Protected by 2-Step Email OTP &amp; Firebase Auth
          </span>
        </div>
      </aside>

      {/* =====================================================================
          RIGHT COLUMN: ELEVATED AUTH STUDIO
      ===================================================================== */}
      <main className="w-full lg:w-[47%] xl:w-[45%] relative z-10 flex flex-col justify-center items-center px-4 sm:px-8 md:px-12 py-8 sm:py-12 overflow-y-auto">
        <div className="w-full max-w-[460px] my-auto">
          {/* Top Navigation Bar */}
          <div className="flex items-center justify-between mb-6">
            <Link
              href="/"
              className="inline-flex items-center gap-2 text-xs font-bold text-neutral-400 hover:text-white px-3 py-1.5 rounded-full bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Home</span>
            </Link>

            <Link
              href="/"
              className="lg:hidden inline-flex items-center gap-2 text-lg font-black text-[#F5C518] tracking-tight"
            >
              <Film className="w-5 h-5" />
              <span>MoviezWiki</span>
            </Link>
          </div>

          {/* Glassmorphic Auth Card */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: "easeOut" }}
            className="relative rounded-[2rem] bg-[#0e0e14]/90 border border-white/[0.09] backdrop-blur-2xl p-6 sm:p-9 shadow-[0_30px_90px_rgba(0,0,0,0.8)] overflow-hidden"
          >
            {/* Subtle Gold Top Highlight Line */}
            <div className="absolute top-0 inset-x-10 h-px bg-gradient-to-r from-transparent via-[#F5C518]/60 to-transparent pointer-events-none" />

            {/* Smooth Single-Page Sliding Pill Switcher (NO page reload!) */}
            {!disableSwitch && (
              <div
                className="grid grid-cols-2 p-1 rounded-2xl bg-black/55 border border-white/[0.07] mb-7 relative"
                role="tablist"
                aria-label="Authentication mode"
              >
                {(["login", "register"] as const).map((tab) => {
                  const isActive = mode === tab;
                  return (
                    <button
                      key={tab}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => onModeChange?.(tab)}
                      className={`relative py-2.5 rounded-xl text-xs font-black text-center transition-colors cursor-pointer z-10 ${
                        isActive
                          ? "text-black"
                          : "text-neutral-400 hover:text-white"
                      }`}
                    >
                      {isActive && (
                        <motion.span
                          layoutId="authModeActivePill"
                          transition={{
                            type: "spring",
                            stiffness: 420,
                            damping: 32,
                          }}
                          className="absolute inset-0 rounded-xl bg-[#F5C518] shadow-[0_4px_18px_rgba(245,197,24,0.3)] -z-10"
                        />
                      )}
                      <span>
                        {tab === "login" ? "Sign In" : "Create Account"}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Animated Form Header */}
            <AnimatePresence mode="wait">
              <motion.div
                key={`${mode}-${title}`}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18 }}
                className="mb-6"
              >
                <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight mb-1.5">
                  {title}
                </h2>
                <p className="text-xs sm:text-sm text-neutral-400 leading-relaxed">
                  {subtitle}
                </p>
              </motion.div>
            </AnimatePresence>

            {children}
          </motion.div>
        </div>
      </main>
    </div>
  );
}

/**
 * Maps common Firebase Auth errors to clear user-facing copy.
 */
export function formatAuthError(err: unknown, fallback: string): string {
  const code =
    typeof err === "object" && err !== null && "code" in err
      ? String((err as { code?: unknown }).code)
      : "";
  const message =
    typeof err === "object" && err !== null && "message" in err
      ? String((err as { message?: unknown }).message)
      : "";

  switch (code) {
    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found":
      return "Incorrect email or password. Please double-check your credentials and try again.";
    case "auth/email-already-in-use":
      return "An account with this email already exists. Try signing in instead.";
    case "auth/invalid-email":
      return "Please enter a valid email address.";
    case "auth/weak-password":
      return "Your password does not meet the minimum security requirements.";
    case "auth/too-many-requests":
      return "Too many failed attempts. Please wait a few minutes before trying again.";
    case "auth/popup-closed-by-user":
      return "Sign-in popup was closed before completing authentication.";
    case "auth/account-exists-with-different-credential": {
      const conflictEmail =
        typeof err === "object" &&
        err !== null &&
        "customData" in err &&
        typeof (err as { customData?: { email?: unknown } }).customData?.email ===
          "string"
          ? String(
              (err as { customData?: { email?: unknown } }).customData?.email
            )
          : "";
      return conflictEmail
        ? `An account for ${conflictEmail} already exists using Google or Email/Password. Sign in with that method below to automatically link Facebook.`
        : "An account already exists with this email using a different sign-in method (Google or Email). Sign in with that method below to link Facebook.";
    }
    case "auth/network-request-failed":
      return "Network error while contacting authentication servers. Check your connection.";
    default:
      return message || fallback;
  }
}
