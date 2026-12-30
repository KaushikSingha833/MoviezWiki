"use client";

import { useState, useEffect, useMemo, type ReactNode } from "react";
import Link from "next/link";
import { FastAverageColor } from "fast-average-color";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  Star,
  Calendar,
  Clock,
  Globe,
  Heart,
  Share2,
  Check,
  Info,
  Sparkles,
  Sun,
  Image as ImageIcon,
  Moon,
  Tv,
  Film,
} from "lucide-react";
import InfoModal from "@/components/InfoModal";
import { useWishlist } from "@/context/WishlistContext";

export type AmbienceMode = "aurora" | "spotlight" | "poster" | "oled";

const AMBIENCE_STORAGE_KEY = "mw_watch_ambience";

const AMBIENCE_OPTIONS: Array<{
  id: AmbienceMode;
  label: string;
  icon: typeof Sparkles;
}> = [
  { id: "aurora", label: "Aurora", icon: Sparkles },
  { id: "spotlight", label: "Spotlight", icon: Sun },
  { id: "poster", label: "Poster", icon: ImageIcon },
  { id: "oled", label: "OLED", icon: Moon },
];

export interface WatchMediaDetails {
  id: number;
  title: string;
  type: "movie" | "tv";
  poster_path?: string | null;
  backdrop_path?: string | null;
  release_date?: string | null;
  first_air_date?: string | null;
  vote_average?: number;
  vote_count?: number;
  runtime?: number | null;
  number_of_seasons?: number | null;
  original_language?: string | null;
  overview?: string | null;
  tagline?: string | null;
  genre_ids?: number[];
  genres?: Array<{ id: number; name: string }>;
  media_type?: "movie" | "tv";
}

function readStoredAmbience(): AmbienceMode {
  if (typeof window === "undefined") return "aurora";
  try {
    const val = window.localStorage.getItem(AMBIENCE_STORAGE_KEY);
    if (val === "aurora" || val === "spotlight" || val === "poster" || val === "oled") {
      return val;
    }
  } catch {
    // Ignore storage access errors
  }
  return "aurora";
}

function formatRuntime(minutes?: number | null): string | null {
  if (!minutes || minutes <= 0) return null;
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (hrs === 0) return `${mins}m`;
  if (mins === 0) return `${hrs}h`;
  return `${hrs}h ${mins}m`;
}

export default function WatchExperienceShell({
  media,
  children,
}: {
  media: WatchMediaDetails;
  children: ReactNode;
}) {
  const [ambience, setAmbience] = useState<AmbienceMode>("aurora");
  const [dominantHex, setDominantHex] = useState<string>("#F5C518");
  const [accentRgb, setAccentRgb] = useState<string>("245, 197, 24");
  const [showInfoModal, setShowInfoModal] = useState(false);
  const [copied, setCopied] = useState(false);

  const { toggleWishlist, isInWishlist } = useWishlist();
  const isHearted = isInWishlist(media.id);
  const isTV = media.type === "tv";

  const imageSource = media.backdrop_path || media.poster_path;
  const backdropUrl = imageSource
    ? `https://image.tmdb.org/t/p/w1280${imageSource}`
    : null;
  const posterUrl = media.poster_path
    ? `https://image.tmdb.org/t/p/w185${media.poster_path}`
    : null;

  // Hydrate saved ambience preference on mount safely
  useEffect(() => {
    const timer = setTimeout(() => {
      setAmbience(readStoredAmbience());
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  // Extract dynamic cinematic palette from the movie's own backdrop/poster
  useEffect(() => {
    const palettePath = media.poster_path || media.backdrop_path;
    if (!palettePath) return;

    let cancelled = false;
    const fac = new FastAverageColor();
    const img = new Image();
    img.crossOrigin = "Anonymous";

    img.onload = () => {
      if (cancelled) return;
      try {
        const color = fac.getColor(img);
        const [r, g, b] = color.value;
        // Ensure accent isn't too dark/muddy against the black cinema canvas
        const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
        if (luminance > 38) {
          setDominantHex(color.hex);
          setAccentRgb(`${r}, ${g}, ${b}`);
        }
      } catch {
        // Keep cinematic gold fallback if canvas sampling is blocked
      }
    };

    img.src = `https://image.tmdb.org/t/p/w300${palettePath}?c=watch`;

    return () => {
      cancelled = true;
      fac.destroy();
    };
  }, [media.backdrop_path, media.poster_path]);

  const handleAmbienceChange = (next: AmbienceMode) => {
    setAmbience(next);
    try {
      window.localStorage.setItem(AMBIENCE_STORAGE_KEY, next);
    } catch {
      // Ignore storage access errors
    }
  };

  const handleShare = async () => {
    const url = `${window.location.origin}/watch/${media.type}/${media.id}`;
    if (navigator.share) {
      try {
        await navigator.share({
          title: `Watch ${media.title} on MoviezWiki`,
          url,
        });
      } catch {
        // User cancelled share sheet
      }
    } else {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const releaseYear = useMemo(() => {
    const raw = media.release_date || media.first_air_date;
    return raw ? String(raw).slice(0, 4) : null;
  }, [media.first_air_date, media.release_date]);

  const runtimeLabel = isTV
    ? media.number_of_seasons
      ? `${media.number_of_seasons} ${media.number_of_seasons === 1 ? "Season" : "Seasons"}`
      : null
    : formatRuntime(media.runtime);

  const infoModalMovie = useMemo(
    () => ({
      ...media,
      name: isTV ? media.title : undefined,
      title: isTV ? undefined : media.title,
      media_type: media.type,
      genre_ids:
        Array.isArray(media.genre_ids) && media.genre_ids.length > 0
          ? media.genre_ids
          : Array.isArray(media.genres)
          ? media.genres.map((g) => g.id)
          : [],
    }),
    [isTV, media]
  );

  return (
    <div
      className="min-h-screen text-white font-sans relative overflow-x-clip flex flex-col bg-[#040407] transition-colors duration-700"
      style={
        {
          "--cinema-accent": dominantHex,
          "--cinema-accent-rgb": accentRgb,
        } as React.CSSProperties
      }
    >
      {/* =====================================================================
          DYNAMIC AMBIENT BACKGROUND ENGINE (GPU-friendly, zero heavy blur!)
      ===================================================================== */}
      <div
        className="fixed inset-0 z-0 pointer-events-none overflow-hidden"
        aria-hidden="true"
      >
        {/* Base Layer by Ambience Mode */}
        {ambience !== "oled" && backdropUrl && (
          <img
            src={backdropUrl}
            alt=""
            className={`absolute inset-0 w-full h-full object-cover object-top transition-all duration-1000 will-change-transform ${
              ambience === "poster"
                ? "opacity-35 scale-[1.03]"
                : ambience === "aurora"
                ? "opacity-22 scale-[1.06]"
                : "opacity-12 scale-[1.04]"
            }`}
          />
        )}

        {/* Dynamic Movie-Color Aurora Orbs (Pure CSS radial-gradient -> 120fps smooth!) */}
        {ambience === "aurora" && (
          <>
            <motion.div
              animate={{
                x: ["-4%", "4%", "-4%"],
                y: ["-2%", "5%", "-2%"],
                scale: [1, 1.08, 1],
              }}
              transition={{ duration: 18, repeat: Infinity, ease: "easeInOut" }}
              className="absolute -top-[20%] -left-[15%] w-[75vw] h-[75vw] max-w-[1000px] max-h-[1000px] rounded-full opacity-55"
              style={{
                background: `radial-gradient(circle, rgba(${accentRgb}, 0.34) 0%, rgba(${accentRgb}, 0.12) 35%, transparent 70%)`,
              }}
            />
            <motion.div
              animate={{
                x: ["4%", "-4%", "4%"],
                y: ["3%", "-4%", "3%"],
                scale: [1.05, 0.98, 1.05],
              }}
              transition={{ duration: 22, repeat: Infinity, ease: "easeInOut" }}
              className="absolute top-[10%] -right-[20%] w-[70vw] h-[70vw] max-w-[920px] max-h-[920px] rounded-full opacity-45"
              style={{
                background:
                  "radial-gradient(circle, rgba(245, 197, 24, 0.18) 0%, rgba(99, 102, 241, 0.14) 38%, transparent 70%)",
              }}
            />
            <div
              className="absolute -bottom-[25%] left-[15%] w-[80vw] h-[55vh] rounded-full opacity-40"
              style={{
                background: `radial-gradient(ellipse, rgba(${accentRgb}, 0.24) 0%, transparent 70%)`,
              }}
            />
          </>
        )}

        {/* Spotlight Theater Mode — Focused Halo Behind the Screen */}
        {ambience === "spotlight" && (
          <div
            className="absolute inset-0 transition-opacity duration-700"
            style={{
              background: `radial-gradient(ellipse 68% 48% at 50% 34%, rgba(${accentRgb}, 0.32) 0%, rgba(${accentRgb}, 0.10) 42%, rgba(4,4,7,0.96) 78%)`,
            }}
          />
        )}

        {/* Poster Tinted Editorial Scrim */}
        {ambience === "poster" && (
          <div
            className="absolute inset-0"
            style={{
              background: `linear-gradient(180deg, rgba(4,4,7,0.55) 0%, rgba(${accentRgb}, 0.12) 45%, rgba(4,4,7,0.92) 85%, #040407 100%)`,
            }}
          />
        )}

        {/* Cinema Vignette & Grain Layer */}
        <div
          className={`absolute inset-0 transition-opacity duration-700 ${
            ambience === "oled"
              ? "bg-[#000000] opacity-100"
              : ambience === "poster"
              ? "bg-gradient-to-t from-[#040407] via-[#040407]/55 to-[#040407]/70 opacity-100"
              : "bg-gradient-to-t from-[#040407] via-[#040407]/60 to-[#040407]/75 opacity-100"
          }`}
        />
        {ambience !== "oled" && (
          <div
            className="absolute inset-0 opacity-[0.035]"
            style={{
              backgroundImage:
                "radial-gradient(rgba(255,255,255,0.8) 1px, transparent 1px)",
              backgroundSize: "26px 26px",
            }}
          />
        )}
      </div>

      {/* =====================================================================
          PRO SCREENING ROOM TOP HEADER & AMBIENCE BAR
      ===================================================================== */}
      <header className="relative z-20 w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-10 pt-4 sm:pt-6 pb-3">
        <div className="rounded-2xl sm:rounded-3xl bg-[#0c0c12]/70 backdrop-blur-xl border border-white/[0.09] px-3.5 sm:px-5 py-3 shadow-[0_18px_50px_rgba(0,0,0,0.65)] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Left: Back + Mini Poster + Title & Meta */}
          <div className="flex items-center gap-3 min-w-0">
            <Link
              href={`/movies/${media.id}${isTV ? "?type=tv" : ""}`}
              className="inline-flex items-center justify-center gap-1.5 bg-white/[0.07] hover:bg-[#F5C518] hover:text-black text-white font-bold px-3.5 py-2 rounded-xl text-xs border border-white/10 transition-colors shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
              <span className="hidden sm:inline">Details</span>
            </Link>

            {posterUrl && (
              <img
                src={posterUrl}
                alt={media.title}
                className="w-9 h-12 rounded-lg object-cover border border-white/15 shrink-0 hidden sm:block shadow-md"
              />
            )}

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span
                  className="w-2 h-2 rounded-full shrink-0 animate-pulse"
                  style={{
                    backgroundColor: dominantHex,
                    boxShadow: `0 0 10px rgba(${accentRgb}, 0.85)`,
                  }}
                />
                <span className="text-[10px] font-black uppercase tracking-[0.2em] text-neutral-400">
                  Now Screening
                </span>
                <span className="inline-flex items-center gap-1 text-[10px] font-bold px-1.5 py-0.5 rounded bg-white/[0.06] border border-white/10 text-neutral-300 uppercase">
                  {isTV ? <Tv className="w-2.5 h-2.5" /> : <Film className="w-2.5 h-2.5" />}
                  {isTV ? "Series" : "Movie"}
                </span>
              </div>

              <h1 className="text-base sm:text-lg lg:text-xl font-black text-white tracking-tight truncate leading-tight">
                {media.title}
              </h1>

              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] text-neutral-400 mt-0.5">
                {media.vote_average ? (
                  <span className="inline-flex items-center gap-1 font-bold text-[#F5C518]">
                    <Star className="w-3 h-3 fill-[#F5C518]" />
                    {Number(media.vote_average).toFixed(1)}
                  </span>
                ) : null}
                {releaseYear && (
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="w-3 h-3" />
                    {releaseYear}
                  </span>
                )}
                {runtimeLabel && (
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    {runtimeLabel}
                  </span>
                )}
                {media.original_language && (
                  <span className="inline-flex items-center gap-1 uppercase font-semibold">
                    <Globe className="w-3 h-3" />
                    {media.original_language}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Right: Dynamic Ambience Switcher + Quick Actions */}
          <div className="flex items-center justify-between lg:justify-end gap-2.5 flex-wrap">
            {/* Ambience Mode Segmented Pill */}
            <div
              className="inline-flex items-center gap-1 p-1 rounded-xl bg-black/55 border border-white/10"
              role="group"
              aria-label="Dynamic background mode"
            >
              {AMBIENCE_OPTIONS.map((opt) => {
                const Icon = opt.icon;
                const active = ambience === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleAmbienceChange(opt.id)}
                    title={`${opt.label} background`}
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                      active
                        ? "bg-[#F5C518] text-black shadow-sm"
                        : "text-neutral-400 hover:text-white hover:bg-white/[0.06]"
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">{opt.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Compact Action Icons */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setShowInfoModal(true)}
                title="Full Movie Info & More Like This"
                aria-label="More Info"
                className="p-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.14] border border-white/10 text-neutral-200 hover:text-[#F5C518] transition-colors cursor-pointer"
              >
                <Info className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => toggleWishlist(infoModalMovie)}
                title={isHearted ? "Remove from Wishlist" : "Save to Wishlist"}
                aria-label={isHearted ? "Remove from Wishlist" : "Save to Wishlist"}
                className={`p-2 rounded-xl border transition-colors cursor-pointer ${
                  isHearted
                    ? "bg-rose-500/20 border-rose-500/50 text-rose-400"
                    : "bg-white/[0.06] hover:bg-white/[0.14] border-white/10 text-neutral-200"
                }`}
              >
                <Heart className={`w-4 h-4 ${isHearted ? "fill-rose-500" : ""}`} />
              </button>

              <button
                type="button"
                onClick={handleShare}
                title={copied ? "Link Copied!" : "Share"}
                aria-label={copied ? "Link Copied!" : "Share"}
                className={`p-2 rounded-xl border transition-colors cursor-pointer ${
                  copied
                    ? "bg-emerald-500/20 border-emerald-500/50 text-emerald-300"
                    : "bg-white/[0.06] hover:bg-white/[0.14] border-white/10 text-neutral-200"
                }`}
              >
                {copied ? <Check className="w-4 h-4" /> : <Share2 className="w-4 h-4" />}
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content Slot */}
      <main className="relative z-10 flex-1 w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-10 pb-16 pt-2 flex flex-col items-center">
        {children}
      </main>

      {showInfoModal && (
        <InfoModal
          movie={infoModalMovie}
          onClose={() => setShowInfoModal(false)}
        />
      )}
    </div>
  );
}

