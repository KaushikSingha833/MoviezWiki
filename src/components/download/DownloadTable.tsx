"use client";

import { Download, Check, Subtitles, Sparkles } from "lucide-react";
import type {
  AudioDownloadRow,
  AudioTrackType,
  DownloadOption,
  DownloadPreferences,
  SubtitleTrack,
  VideoQuality,
} from "@/types/download";

interface DownloadTableProps {
  audioRows: AudioDownloadRow[];
  subtitles: SubtitleTrack[];
  has4K: boolean;
  preferences: DownloadPreferences;
  activeDownloadId: string | null;
  onDownload: (row: AudioDownloadRow, option: DownloadOption) => void;
  onPreferenceChange: (prefs: DownloadPreferences) => void;
}

const TRACK_BADGE_MAP: Record<AudioTrackType, { label: string; className: string }> = {
  original: {
    label: "Original",
    className: "bg-[#F5C518]/15 text-[#F5C518] border-[#F5C518]/30",
  },
  dubbed: {
    label: "Dubbed",
    className: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
  },
  dual: {
    label: "Dual Audio",
    className: "bg-indigo-500/15 text-indigo-300 border-indigo-500/30",
  },
  multi: {
    label: "Multi Audio",
    className: "bg-purple-500/15 text-purple-300 border-purple-500/30",
  },
};

export default function DownloadTable({
  audioRows,
  subtitles,
  has4K,
  preferences,
  activeDownloadId,
  onDownload,
  onPreferenceChange,
}: DownloadTableProps) {
  const columns: VideoQuality[] = has4K
    ? ["480p", "720p", "1080p", "2160p"]
    : ["480p", "720p", "1080p"];

  const qualityLabel = (q: VideoQuality) => (q === "2160p" ? "4K" : q);

  return (
    <div className="space-y-4">
      {/* Responsive Table Wrapper */}
      <div className="rounded-2xl border border-white/[0.1] bg-black/45 overflow-hidden shadow-2xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-white/[0.08] bg-white/[0.04]">
                <th className="py-3.5 px-3 sm:px-4 text-[11px] font-black uppercase tracking-widest text-neutral-300 whitespace-nowrap">
                  Audio
                </th>
                {columns.map((col) => {
                  const isPreferredCol = preferences.quality === col;
                  return (
                    <th
                      key={col}
                      className="py-3.5 px-2 sm:px-3 text-center whitespace-nowrap"
                    >
                      <button
                        type="button"
                        onClick={() =>
                          onPreferenceChange({ ...preferences, quality: col })
                        }
                        title={`Set ${qualityLabel(col)} as preferred quality`}
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-black uppercase tracking-wider transition-colors cursor-pointer ${
                          isPreferredCol
                            ? "bg-[#F5C518]/20 text-[#F5C518] border border-[#F5C518]/40"
                            : "text-neutral-300 hover:text-white border border-transparent"
                        }`}
                      >
                        {qualityLabel(col)}
                      </button>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {audioRows.map((row) => {
                const badge = TRACK_BADGE_MAP[row.trackType];
                const isPreferredLang =
                  preferences.audioLanguageCode.toLowerCase() ===
                  row.languageCode.toLowerCase();

                return (
                  <tr
                    key={`${row.languageCode}:${row.trackType}`}
                    className={`transition-colors ${
                      isPreferredLang
                        ? "bg-[#F5C518]/[0.04]"
                        : "hover:bg-white/[0.02]"
                    }`}
                  >
                    {/* Audio Track Cell */}
                    <td className="py-3 px-3 sm:px-4 align-middle">
                      <button
                        type="button"
                        onClick={() =>
                          onPreferenceChange({
                            ...preferences,
                            audioLanguageCode: row.languageCode,
                          })
                        }
                        title={`Set ${row.languageName} as preferred audio language`}
                        className="flex flex-col items-start gap-1 text-left cursor-pointer group"
                      >
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs sm:text-sm font-bold text-white group-hover:text-[#F5C518] transition-colors">
                            {row.languageName}
                          </span>
                          {isPreferredLang && (
                            <Sparkles
                              className="w-3 h-3 text-[#F5C518] shrink-0"
                              aria-label="Preferred language"
                            />
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`inline-flex items-center px-1.5 py-0.5 rounded-md border text-[9px] font-black uppercase tracking-wider ${badge.className}`}
                          >
                            {badge.label}
                          </span>
                          {row.audioLabel && (
                            <span className="text-[10px] text-neutral-400 truncate max-w-[120px]">
                              {row.audioLabel}
                            </span>
                          )}
                        </div>
                      </button>
                    </td>

                    {/* Quality Download Cells */}
                    {columns.map((quality) => {
                      const option = row.qualities[quality];
                      const isPreferredCell =
                        isPreferredLang && preferences.quality === quality;

                      if (!option) {
                        return (
                          <td
                            key={quality}
                            className="py-3 px-1.5 sm:px-2.5 text-center align-middle"
                          >
                            <span
                              aria-label={`${row.languageName} ${qualityLabel(quality)} unavailable`}
                              className="inline-flex items-center justify-center w-full min-w-[68px] sm:min-w-[88px] px-2.5 py-2 rounded-xl border border-white/[0.05] bg-white/[0.02] text-[11px] font-bold text-neutral-600 cursor-not-allowed select-none"
                            >
                              N/A
                            </span>
                          </td>
                        );
                      }

                      const isStarted = activeDownloadId === option.id;

                      return (
                        <td
                          key={quality}
                          className="py-3 px-1.5 sm:px-2.5 text-center align-middle"
                        >
                          <button
                            type="button"
                            disabled={isStarted}
                            onClick={() => onDownload(row, option)}
                            aria-label={`Download ${row.languageName} ${qualityLabel(quality)}${
                              option.sizeLabel ? ` (${option.sizeLabel})` : ""
                            }`}
                            className={`group inline-flex flex-col items-center justify-center w-full min-w-[68px] sm:min-w-[92px] px-2 sm:px-3 py-2 rounded-xl border font-bold transition-all duration-200 active:scale-95 cursor-pointer disabled:opacity-70 ${
                              isStarted
                                ? "bg-emerald-500/20 border-emerald-500/50 text-emerald-300"
                                : isPreferredCell
                                ? "bg-gradient-to-r from-[#F5C518] to-amber-400 hover:from-yellow-300 hover:to-amber-300 text-black border-[#F5C518] shadow-[0_6px_20px_rgba(245,197,24,0.28)]"
                                : "bg-white/[0.07] hover:bg-[#F5C518] border-white/15 hover:border-[#F5C518] text-white hover:text-black"
                            }`}
                          >
                            <span className="inline-flex items-center gap-1 text-[11px] sm:text-xs font-black whitespace-nowrap">
                              {isStarted ? (
                                <>
                                  <Check className="w-3.5 h-3.5 shrink-0" />
                                  <span>Opened</span>
                                </>
                              ) : (
                                <>
                                  <Download className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
                                  <span>Download</span>
                                </>
                              )}
                            </span>
                            {(option.sizeLabel || option.format !== "unknown") && (
                              <span
                                className={`text-[9px] font-semibold leading-tight mt-0.5 ${
                                  isStarted
                                    ? "text-emerald-200"
                                    : isPreferredCell
                                    ? "text-black/75"
                                    : "text-neutral-400 group-hover:text-black/75"
                                }`}
                              >
                                {[
                                  option.format !== "unknown"
                                    ? option.format.toUpperCase()
                                    : null,
                                  option.sizeLabel ?? null,
                                ]
                                  .filter(Boolean)
                                  .join(" • ")}
                              </span>
                            )}
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Distinct Subtitle Tracks Section (Strictly Separated from Audio Tracks) */}
      {subtitles.length > 0 && (
        <div className="rounded-2xl bg-white/[0.03] border border-white/[0.07] p-3.5 sm:p-4">
          <div className="flex items-center gap-2 mb-2.5">
            <Subtitles className="w-4 h-4 text-[#F5C518]" />
            <h4 className="text-[11px] font-black uppercase tracking-widest text-neutral-300">
              Subtitles (Separate from Audio)
            </h4>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {subtitles.map((sub) =>
              sub.url ? (
                <a
                  key={sub.languageCode}
                  href={sub.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-black/50 hover:bg-white/10 border border-white/10 text-[11px] font-semibold text-neutral-200 transition-colors"
                >
                  <span>{sub.languageName}</span>
                  {sub.format && (
                    <span className="text-[9px] text-neutral-500 uppercase">
                      {sub.format}
                    </span>
                  )}
                </a>
              ) : (
                <span
                  key={sub.languageCode}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-black/40 border border-white/[0.06] text-[11px] font-semibold text-neutral-400"
                >
                  <span>{sub.languageName}</span>
                </span>
              )
            )}
          </div>
        </div>
      )}
    </div>
  );
}

