"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import {
  FolderHeart,
  Lock,
  Globe,
  Film,
  Tv,
  Users,
  Star,
  ListChecks,
  ExternalLink,
  ShieldCheck,
} from "lucide-react";
import { VaultStats, WishlistProfile, WishlistUser } from "./wishlistHelpers";

interface WishlistHeroProps {
  user: WishlistUser | null;
  profile: WishlistProfile | null;
  stats: VaultStats;
  isTogglingPrivacy: boolean;
  onToggleMainPrivacy: () => void;
}

export default function WishlistHero({
  user,
  profile,
  stats,
  isTogglingPrivacy,
  onToggleMainPrivacy,
}: WishlistHeroProps) {
  const isPrivate = Boolean(profile?.isMainWishlistPrivate);

  return (
    <header className="relative w-full pt-10 pb-12 md:pt-14 md:pb-16 px-4 sm:px-6 lg:px-10 border-b border-white/[0.06] overflow-hidden bg-[#070709]">
      {/* Dynamic Personal Backdrop Mosaic (sourced from saved titles) */}
      {stats.backdrops.length > 0 ? (
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          <div className="grid grid-cols-2 md:grid-cols-3 h-full w-full opacity-25 scale-105 blur-[2px]">
            {stats.backdrops.slice(0, 3).map((src, idx) => (
              <div key={idx} className="relative w-full h-full overflow-hidden">
                <img
                  src={src}
                  alt=""
                  className="w-full h-full object-cover object-center"
                />
              </div>
            ))}
          </div>
          <div className="absolute inset-0 bg-gradient-to-b from-[#050507]/85 via-[#070709]/80 to-[#070709]" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#070709] via-[#070709]/65 to-[#070709]" />
        </div>
      ) : null}

      {/* Ambient Cinema Glows */}
      <div className="absolute -top-24 left-[12%] w-[28rem] h-[28rem] bg-[#F5C518]/[0.07] rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute -bottom-24 right-[8%] w-[32rem] h-[32rem] bg-indigo-500/[0.08] rounded-full blur-[130px] pointer-events-none" />

      <div className="max-w-[1440px] mx-auto relative z-10 flex flex-col lg:flex-row lg:items-end justify-between gap-8 lg:gap-10">
        {/* Left: Editorial Header & Identity */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: "easeOut" }}
          className="max-w-2xl"
        >
          <div className="flex flex-wrap items-center gap-2.5 mb-5">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/[0.05] border border-white/10 backdrop-blur-xl shadow-inner">
              <span className="w-2 h-2 rounded-full bg-[#F5C518] animate-pulse shadow-[0_0_8px_#F5C518]" />
              <FolderHeart className="w-3.5 h-3.5 text-[#F5C518]" />
              <span className="text-[11px] font-bold tracking-widest uppercase text-neutral-200">
                Personal Cinema Vault
              </span>
            </div>

            {user && profile?.username && (
              <Link
                href={`/u/${profile.username}`}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-indigo-500/10 border border-indigo-400/20 hover:border-indigo-400/50 text-indigo-300 hover:text-indigo-200 text-[11px] font-bold transition-colors backdrop-blur-xl"
                title="View Public Profile"
              >
                <span>@{profile.username}</span>
                <ExternalLink className="w-3 h-3" />
              </Link>
            )}
          </div>

          <h1 className="text-4xl sm:text-6xl lg:text-7xl font-black tracking-tight text-white leading-[0.95] mb-4">
            My{" "}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#F5C518] via-amber-300 to-yellow-500">
              Wishlist
            </span>
          </h1>

          <p className="text-neutral-400 text-sm sm:text-base font-medium leading-relaxed max-w-xl">
            Your synchronized sanctuary for must-watch films, binge-worthy series, favorite talent, and shareable editorial collections.
          </p>
        </motion.div>

        {/* Right: Bento Vault Telemetry Panel */}
        {user && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.08, ease: "easeOut" }}
            className="w-full lg:w-auto lg:min-w-[430px] rounded-3xl bg-[#101015]/85 border border-white/10 backdrop-blur-2xl p-4 sm:p-5 shadow-[0_24px_60px_rgba(0,0,0,0.65)]"
          >
            {/* 4-Metric Telemetry Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mb-4">
              <div className="rounded-2xl bg-white/[0.03] border border-white/[0.06] px-3.5 py-3">
                <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-neutral-400 mb-1">
                  <Film className="w-3 h-3 text-[#F5C518]" />
                  <span>Titles</span>
                </div>
                <div className="text-2xl font-black text-white leading-none">
                  {stats.moviesCount + stats.tvCount}
                </div>
                <div className="text-[10px] text-neutral-500 font-semibold mt-1 flex items-center gap-1.5">
                  <span>{stats.moviesCount}M</span>
                  <span>·</span>
                  <span className="inline-flex items-center gap-0.5">
                    <Tv className="w-2.5 h-2.5" /> {stats.tvCount}TV
                  </span>
                </div>
              </div>

              <div className="rounded-2xl bg-white/[0.03] border border-white/[0.06] px-3.5 py-3">
                <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-neutral-400 mb-1">
                  <Users className="w-3 h-3 text-rose-400" />
                  <span>Talent</span>
                </div>
                <div className="text-2xl font-black text-white leading-none">
                  {stats.peopleCount}
                </div>
                <div className="text-[10px] text-neutral-500 font-semibold mt-1">
                  Saved Stars
                </div>
              </div>

              <div className="rounded-2xl bg-white/[0.03] border border-white/[0.06] px-3.5 py-3">
                <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-neutral-400 mb-1">
                  <ListChecks className="w-3 h-3 text-indigo-400" />
                  <span>Lists</span>
                </div>
                <div className="text-2xl font-black text-white leading-none">
                  {stats.listsCount}
                </div>
                <div className="text-[10px] text-neutral-500 font-semibold mt-1">
                  Collections
                </div>
              </div>

              <div className="rounded-2xl bg-white/[0.03] border border-white/[0.06] px-3.5 py-3">
                <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-neutral-400 mb-1">
                  <Star className="w-3 h-3 text-[#F5C518] fill-[#F5C518]" />
                  <span>Avg Score</span>
                </div>
                <div className="text-2xl font-black text-white leading-none">
                  {stats.averageRating}
                </div>
                <div className="text-[10px] text-neutral-500 font-semibold mt-1">
                  TMDB Mean
                </div>
              </div>
            </div>

            {/* Vault Visibility Footer Switch */}
            {profile && (
              <div className="flex items-center justify-between gap-3 pt-3 border-t border-white/[0.06]">
                <div className="flex items-center gap-2 text-xs text-neutral-400">
                  <ShieldCheck
                    className={`w-4 h-4 shrink-0 ${
                      isPrivate ? "text-rose-400" : "text-emerald-400"
                    }`}
                  />
                  <span className="font-medium">
                    {isPrivate
                      ? "Vault is private (request-only)"
                      : "Vault is public on your profile"}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={onToggleMainPrivacy}
                  disabled={isTogglingPrivacy}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold border transition-all cursor-pointer disabled:opacity-60 ${
                    isPrivate
                      ? "bg-rose-500/15 border-rose-500/30 text-rose-300 hover:bg-rose-500/25"
                      : "bg-emerald-500/15 border-emerald-500/30 text-emerald-300 hover:bg-emerald-500/25"
                  }`}
                  title={isPrivate ? "Switch Vault to Public" : "Lock Vault to Private"}
                >
                  {isTogglingPrivacy ? (
                    <div className="w-3.5 h-3.5 border-2 border-current border-t-transparent rounded-full animate-spin" />
                  ) : isPrivate ? (
                    <Lock className="w-3.5 h-3.5" />
                  ) : (
                    <Globe className="w-3.5 h-3.5" />
                  )}
                  <span>{isPrivate ? "Private" : "Public"}</span>
                </button>
              </div>
            )}
          </motion.div>
        )}
      </div>
    </header>
  );
}
