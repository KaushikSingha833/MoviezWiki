"use client";

import { useState, useEffect, useCallback, useRef, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  X,
  Download,
  RefreshCw,
  AlertTriangle,
  Info,
  Film,
  Tv,
  ExternalLink,
  Clock,
} from "lucide-react";
import type {
  AudioDownloadRow,
  DownloadLookupResult,
  DownloadModalMedia,
  DownloadOption,
  DownloadPreferences,
  TVEpisodeSummary,
  TVSeasonSummary,
  VideoQuality,
} from "@/types/download";
import DownloadSkeleton from "./DownloadSkeleton";
import DownloadTable from "./DownloadTable";
import EpisodeSelector from "./EpisodeSelector";

const PREFS_STORAGE_KEY = "mw_download_prefs";
const DEFAULT_PREFS: DownloadPreferences = {
  audioLanguageCode: "hi",
  quality: "1080p",
};

function readStoredPreferences(): DownloadPreferences {
  if (typeof window === "undefined") return DEFAULT_PREFS;
  try {
    const raw = window.localStorage.getItem(PREFS_STORAGE_KEY);
    if (!raw) return DEFAULT_PREFS;
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== "object" || parsed === null) return DEFAULT_PREFS;
    const record = parsed as Record<string, unknown>;
    const lang =
      typeof record.audioLanguageCode === "string" && record.audioLanguageCode.trim()
        ? record.audioLanguageCode.trim().toLowerCase()
        : DEFAULT_PREFS.audioLanguageCode;
    const q = record.quality;
    const validQuality: VideoQuality =
      q === "480p" || q === "720p" || q === "1080p" || q === "2160p"
        ? q
        : DEFAULT_PREFS.quality;
    return { audioLanguageCode: lang, quality: validQuality };
  } catch {
    return DEFAULT_PREFS;
  }
}

function savePreferences(prefs: DownloadPreferences) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota or private-mode failures
  }
}

interface DownloadModalProps {
  isOpen: boolean;
  media: DownloadModalMedia;
  onClose: () => void;
}

export default function DownloadModal({
  isOpen,
  media,
  onClose,
}: DownloadModalProps) {
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );
  const [preferences, setPreferences] = useState<DownloadPreferences>(readStoredPreferences);

  // TV Season & Episode State
  const [seasons, setSeasons] = useState<TVSeasonSummary[]>([]);
  const [episodes, setEpisodes] = useState<TVEpisodeSummary[]>([]);
  const [selectedSeason, setSelectedSeason] = useState<number>(media.initialSeason ?? 1);
  const [selectedEpisode, setSelectedEpisode] = useState<number>(media.initialEpisode ?? 1);
  const [isLoadingSeasons, setIsLoadingSeasons] = useState(false);
  const [isLoadingEpisodes, setIsLoadingEpisodes] = useState(false);

  // Download Lookup State
  const [result, setResult] = useState<DownloadLookupResult | null>(null);
  const [isLoadingOptions, setIsLoadingOptions] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [activeDownloadId, setActiveDownloadId] = useState<string | null>(null);
  const [downloadNotice, setDownloadNotice] = useState<string | null>(null);
  const lastLaunchRef = useRef<Record<string, number>>({});

  const isTV = media.type === "tv";

  // Keyboard Escape handler & scroll lock
  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  // Fetch TV seasons on open
  useEffect(() => {
    if (!isOpen || !isTV) return;
    let cancelled = false;

    const loadSeasons = async () => {
      setIsLoadingSeasons(true);
      try {
        const res = await fetch(
          `/api/downloads/episodes?id=${encodeURIComponent(media.tmdbId)}`,
          { cache: "no-store" }
        );
        if (!res.ok) return;
        const data: unknown = await res.json();
        if (cancelled || typeof data !== "object" || data === null) return;
        const list = (data as { seasons?: TVSeasonSummary[] }).seasons;
        if (Array.isArray(list) && list.length > 0) {
          setSeasons(list);
          if (!list.some((s) => s.season_number === selectedSeason)) {
            setSelectedSeason(list[0].season_number);
          }
        }
      } catch {
        // Season selector gracefully falls back to selectedSeason
      } finally {
        if (!cancelled) setIsLoadingSeasons(false);
      }
    };

    loadSeasons();
    return () => {
      cancelled = true;
    };
  }, [isOpen, isTV, media.tmdbId, selectedSeason]);

  // Fetch episodes when season changes
  useEffect(() => {
    if (!isOpen || !isTV) return;
    let cancelled = false;

    const loadEpisodes = async () => {
      setIsLoadingEpisodes(true);
      try {
        const res = await fetch(
          `/api/downloads/episodes?id=${encodeURIComponent(
            media.tmdbId
          )}&season=${encodeURIComponent(String(selectedSeason))}`,
          { cache: "no-store" }
        );
        if (!res.ok) {
          if (!cancelled) setEpisodes([]);
          return;
        }
        const data: unknown = await res.json();
        if (cancelled || typeof data !== "object" || data === null) return;
        const list = (data as { episodes?: TVEpisodeSummary[] }).episodes;
        if (Array.isArray(list) && list.length > 0) {
          setEpisodes(list);
          if (!list.some((ep) => ep.episode_number === selectedEpisode)) {
            setSelectedEpisode(list[0].episode_number);
          }
        } else {
          setEpisodes([]);
        }
      } catch {
        if (!cancelled) setEpisodes([]);
      } finally {
        if (!cancelled) setIsLoadingEpisodes(false);
      }
    };

    loadEpisodes();
    return () => {
      cancelled = true;
    };
  }, [isOpen, isTV, media.tmdbId, selectedSeason, selectedEpisode]);

  const executeDownloadFetch = useCallback(
    async (signal?: AbortSignal) => {
      try {
        const params = new URLSearchParams({
          type: media.type,
          id: media.tmdbId,
        });
        if (media.originalLanguage) {
          params.set("lang", media.originalLanguage);
        }
        if (isTV) {
          params.set("season", String(selectedSeason));
          params.set("episode", String(selectedEpisode));
        }

        const res = await fetch(`/api/downloads?${params.toString()}`, {
          cache: "no-store",
          signal,
        });

        if (!res.ok) {
          const errBody: unknown = await res.json().catch(() => null);
          const msg =
            typeof errBody === "object" &&
            errBody !== null &&
            "error" in errBody &&
            typeof (errBody as { error?: unknown }).error === "string"
              ? (errBody as { error: string }).error
              : `Download lookup failed (HTTP ${res.status}).`;
          throw new Error(msg);
        }

        const data = (await res.json()) as DownloadLookupResult;
        if (signal?.aborted) return;
        setResult(data);
        setFetchError(null);
      } catch (err: unknown) {
        if (signal?.aborted) return;
        setResult(null);
        setFetchError(
          err instanceof Error
            ? err.message
            : "Unable to fetch download options right now."
        );
      } finally {
        if (!signal?.aborted) {
          setIsLoadingOptions(false);
        }
      }
    },
    [isTV, media.originalLanguage, media.tmdbId, media.type, selectedEpisode, selectedSeason]
  );

  const fetchDownloadOptions = useCallback(() => {
    setIsLoadingOptions(true);
    setFetchError(null);
    setDownloadNotice(null);
    void executeDownloadFetch();
  }, [executeDownloadFetch]);

  // Automatically fetch / refresh whenever modal opens or episode selection changes
  useEffect(() => {
    if (!isOpen) return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      setIsLoadingOptions(true);
      setFetchError(null);
      setDownloadNotice(null);
      void executeDownloadFetch(controller.signal);
    }, 0);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [isOpen, executeDownloadFetch]);

  const handlePreferenceChange = (next: DownloadPreferences) => {
    setPreferences(next);
    savePreferences(next);
  };

  const handleDownload = (row: AudioDownloadRow, option: DownloadOption) => {
    // Check expiry if upstream provided one
    if (option.expiresAt) {
      const expiresMs = Date.parse(option.expiresAt);
      if (Number.isFinite(expiresMs) && expiresMs <= Date.now()) {
        setDownloadNotice(
          "This download link has expired. Tap Retry to request a fresh link."
        );
        return;
      }
    }

    // Prevent duplicate rapid clicks on the same option
    const now = Date.now();
    const lastClick = lastLaunchRef.current[option.id] ?? 0;
    if (now - lastClick < 2500) return;
    lastLaunchRef.current[option.id] = now;

    // Validate scheme defensively on the client as well
    try {
      const parsed = new URL(option.url);
      if (parsed.protocol !== "https:") {
        setDownloadNotice("Blocked insecure download URL.");
        return;
      }
    } catch {
      setDownloadNotice("Invalid download URL returned by provider.");
      return;
    }

    setActiveDownloadId(option.id);
    setDownloadNotice(
      `Opening ${row.languageName} ${option.quality === "2160p" ? "4K" : option.quality} file via your browser/system download manager...`
    );

    // Works cleanly across desktop browsers, mobile Chrome, PWA, and Capacitor Android WebView
    const anchor = document.createElement("a");
    anchor.href = option.url;
    anchor.target = "_blank";
    anchor.rel = "noopener noreferrer";
    anchor.setAttribute("download", "");
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();

    setTimeout(() => {
      setActiveDownloadId((current) => (current === option.id ? null : current));
    }, 2500);
  };

  if (!mounted) return null;

  const posterUrl = media.posterPath
    ? `https://image.tmdb.org/t/p/w300${media.posterPath}`
    : null;
  const backdropUrl = media.backdropPath
    ? `https://image.tmdb.org/t/p/w1280${media.backdropPath}`
    : posterUrl;

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="download-modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={onClose}
          className="fixed inset-0 z-[10040] bg-black/80 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-4 md:p-6 overflow-y-auto overscroll-contain"
          role="dialog"
          aria-modal="true"
          aria-label={`Download ${media.title}`}
        >
          <motion.div
            key="download-modal-panel"
            initial={{ opacity: 0, y: 40, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 30, scale: 0.97 }}
            transition={{ type: "spring", stiffness: 320, damping: 30 }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full sm:max-w-3xl max-h-[92vh] sm:max-h-[88vh] flex flex-col bg-[#0c0c12]/95 border-t sm:border border-white/12 rounded-t-3xl sm:rounded-3xl shadow-[0_30px_100px_rgba(0,0,0,0.95)] overflow-hidden"
          >
            {/* Subtle Gold Top Highlight */}
            <div className="h-[2px] w-full bg-gradient-to-r from-transparent via-[#F5C518]/80 to-transparent shrink-0" />

            {/* Mobile Sheet Drag Handle */}
            <div className="sm:hidden flex justify-center pt-2.5 pb-1 shrink-0">
              <div className="w-10 h-1 rounded-full bg-white/20" />
            </div>

            {/* Header with Backdrop Wash */}
            <div className="relative px-4 sm:px-6 pt-3 pb-4 sm:py-5 border-b border-white/[0.08] shrink-0 overflow-hidden">
              {backdropUrl && (
                <div className="absolute inset-0 pointer-events-none">
                  <img
                    src={backdropUrl}
                    alt=""
                    className="w-full h-full object-cover object-top opacity-20"
                  />
                  <div className="absolute inset-0 bg-gradient-to-r from-[#0c0c12] via-[#0c0c12]/90 to-[#0c0c12]/70" />
                </div>
              )}

              <div className="relative z-10 flex items-center gap-3.5 sm:gap-4">
                {posterUrl ? (
                  <img
                    src={posterUrl}
                    alt={media.title}
                    className="w-12 h-18 sm:w-14 sm:h-20 rounded-xl object-cover border border-white/15 shadow-lg shrink-0"
                  />
                ) : (
                  <div className="w-12 h-16 rounded-xl bg-white/[0.06] border border-white/10 flex items-center justify-center shrink-0">
                    {isTV ? (
                      <Tv className="w-5 h-5 text-[#F5C518]" />
                    ) : (
                      <Film className="w-5 h-5 text-[#F5C518]" />
                    )}
                  </div>
                )}

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#F5C518]/15 border border-[#F5C518]/30 text-[#F5C518] text-[10px] font-black uppercase tracking-wider">
                      <Download className="w-3 h-3" />
                      Download Center
                    </span>
                    {media.releaseYear && (
                      <span className="text-[11px] font-semibold text-neutral-400">
                        {media.releaseYear}
                      </span>
                    )}
                  </div>
                  <h2 className="text-lg sm:text-xl font-black text-white tracking-tight truncate">
                    {media.title}
                  </h2>
                  <p className="text-[11px] text-neutral-400 mt-0.5">
                    Provider: <span className="text-neutral-200 font-semibold">NHDAPI</span>
                    {" • "}Preferred:{" "}
                    <span className="text-[#F5C518] font-semibold uppercase">
                      {preferences.audioLanguageCode}
                    </span>{" "}
                    /{" "}
                    <span className="text-[#F5C518] font-semibold">
                      {preferences.quality === "2160p" ? "4K" : preferences.quality}
                    </span>
                  </p>
                </div>

                <button
                  type="button"
                  data-modal-close
                  onClick={onClose}
                  aria-label="Close"
                  className="p-2 rounded-full bg-black/60 hover:bg-white text-neutral-200 hover:text-black border border-white/15 transition-colors cursor-pointer shrink-0"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 sm:py-5 space-y-4">
              {isTV && (
                <EpisodeSelector
                  seasons={seasons}
                  episodes={episodes}
                  selectedSeason={selectedSeason}
                  selectedEpisode={selectedEpisode}
                  isLoadingSeasons={isLoadingSeasons}
                  isLoadingEpisodes={isLoadingEpisodes}
                  onSeasonChange={(s) => {
                    setSelectedSeason(s);
                    setSelectedEpisode(1);
                  }}
                  onEpisodeChange={setSelectedEpisode}
                />
              )}

              {downloadNotice && (
                <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/25 px-3.5 py-2.5 text-xs text-emerald-200 flex items-center gap-2">
                  <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                  <span>{downloadNotice}</span>
                </div>
              )}

              {/* Loading Skeleton */}
              {isLoadingOptions && <DownloadSkeleton />}

              {/* Request Error State */}
              {!isLoadingOptions && fetchError && (
                <div className="rounded-2xl bg-rose-500/10 border border-rose-500/30 p-5 text-center space-y-3">
                  <div className="inline-flex items-center justify-center w-11 h-11 rounded-2xl bg-rose-500/15 border border-rose-500/30 text-rose-400">
                    <AlertTriangle className="w-5 h-5" />
                  </div>
                  <div className="space-y-1">
                    <h3 className="text-sm font-black text-white">
                      Could Not Load Download Options
                    </h3>
                    <p className="text-xs text-neutral-300 max-w-md mx-auto leading-relaxed">
                      {fetchError}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={fetchDownloadOptions}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#F5C518] hover:bg-yellow-400 text-black text-xs font-black transition-colors cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Retry</span>
                  </button>
                </div>
              )}

              {/* Validated Interactive Table */}
              {!isLoadingOptions && !fetchError && result?.status === "ok" && (
                <DownloadTable
                  audioRows={result.audioRows}
                  subtitles={result.subtitles}
                  has4K={result.has4K}
                  preferences={preferences}
                  activeDownloadId={activeDownloadId}
                  onDownload={handleDownload}
                  onPreferenceChange={handlePreferenceChange}
                />
              )}

              {/* Honest Non-OK Provider States (Never Fake Links!) */}
              {!isLoadingOptions && !fetchError && result && result.status !== "ok" && (
                <div className="rounded-2xl bg-white/[0.03] border border-white/[0.1] p-5 sm:p-6 text-center space-y-3.5">
                  <div
                    className={`inline-flex items-center justify-center w-12 h-12 rounded-2xl border ${
                      result.status === "auth_required"
                        ? "bg-amber-500/15 border-amber-500/30 text-[#F5C518]"
                        : "bg-white/[0.06] border-white/15 text-neutral-300"
                    }`}
                  >
                    {result.status === "auth_required" ? (
                      <Clock className="w-5 h-5" />
                    ) : (
                      <AlertTriangle className="w-5 h-5" />
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <h3 className="text-sm sm:text-base font-black text-white">
                      {result.status === "auth_required"
                        ? "Coming Soon"
                        : result.status === "streaming_only"
                        ? "No Direct Download Files Returned"
                        : result.status === "timeout"
                        ? "Provider Request Timed Out"
                        : "Downloads Unavailable for This Title"}
                    </h3>
                    <p className="text-xs text-neutral-300 max-w-lg mx-auto leading-relaxed">
                      {result.status === "auth_required"
                        ? "Multi-language offline downloads are coming soon to MoviezWiki. Stay tuned!"
                        : result.message}
                    </p>
                  </div>

                  <div className="flex items-center justify-center gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={fetchDownloadOptions}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#F5C518] hover:bg-yellow-400 text-black text-xs font-black transition-colors cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>Retry</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Provider Transparency Footer */}
              <div className="rounded-xl bg-white/[0.02] border border-white/[0.06] px-3.5 py-2.5 flex items-start gap-2.5 text-[11px] text-neutral-400 leading-relaxed">
                <Info className="w-3.5 h-3.5 text-[#F5C518] shrink-0 mt-0.5" />
                <span>
                  Only authorized, verified HTTPS direct files returned by the configured
                  provider are enabled for download. Tap any language or resolution header
                  to save your preferred default.
                </span>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
