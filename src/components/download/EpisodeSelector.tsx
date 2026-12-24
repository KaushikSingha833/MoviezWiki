"use client";

import { ChevronDown, Calendar, Clock, Tv } from "lucide-react";
import type { TVEpisodeSummary, TVSeasonSummary } from "@/types/download";

interface EpisodeSelectorProps {
  seasons: TVSeasonSummary[];
  episodes: TVEpisodeSummary[];
  selectedSeason: number;
  selectedEpisode: number;
  isLoadingSeasons: boolean;
  isLoadingEpisodes: boolean;
  onSeasonChange: (season: number) => void;
  onEpisodeChange: (episode: number) => void;
}

function padTwo(num: number): string {
  return String(num).padStart(2, "0");
}

export default function EpisodeSelector({
  seasons,
  episodes,
  selectedSeason,
  selectedEpisode,
  isLoadingSeasons,
  isLoadingEpisodes,
  onSeasonChange,
  onEpisodeChange,
}: EpisodeSelectorProps) {
  const activeEpisode = episodes.find((e) => e.episode_number === selectedEpisode);

  return (
    <div className="space-y-3 rounded-2xl bg-white/[0.03] border border-white/[0.08] p-3.5 sm:p-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {/* Season Dropdown */}
        <div>
          <label
            htmlFor="dl-season-select"
            className="block text-[10px] font-black uppercase tracking-widest text-neutral-400 mb-1.5"
          >
            Season
          </label>
          <div className="relative">
            <select
              id="dl-season-select"
              value={selectedSeason}
              disabled={isLoadingSeasons || seasons.length === 0}
              onChange={(e) => onSeasonChange(Number(e.target.value))}
              className="w-full appearance-none rounded-xl bg-black/60 border border-white/15 hover:border-[#F5C518]/50 focus:border-[#F5C518] focus:ring-2 focus:ring-[#F5C518]/15 text-white text-sm font-bold pl-3.5 pr-9 py-2.5 focus:outline-none transition-colors disabled:opacity-50 cursor-pointer"
            >
              {seasons.length > 0 ? (
                seasons.map((s) => (
                  <option key={s.season_number} value={s.season_number} className="bg-[#121218] text-white">
                    Season {padTwo(s.season_number)}
                    {s.episode_count > 0 ? ` (${s.episode_count} Eps)` : ""}
                  </option>
                ))
              ) : (
                <option value={selectedSeason} className="bg-[#121218] text-white">
                  Season {padTwo(selectedSeason)}
                </option>
              )}
            </select>
            <ChevronDown className="w-4 h-4 text-[#F5C518] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>
        </div>

        {/* Episode Dropdown */}
        <div>
          <label
            htmlFor="dl-episode-select"
            className="block text-[10px] font-black uppercase tracking-widest text-neutral-400 mb-1.5"
          >
            Episode
          </label>
          <div className="relative">
            <select
              id="dl-episode-select"
              value={selectedEpisode}
              disabled={isLoadingEpisodes || episodes.length === 0}
              onChange={(e) => onEpisodeChange(Number(e.target.value))}
              className="w-full appearance-none rounded-xl bg-black/60 border border-white/15 hover:border-[#F5C518]/50 focus:border-[#F5C518] focus:ring-2 focus:ring-[#F5C518]/15 text-white text-sm font-bold pl-3.5 pr-9 py-2.5 focus:outline-none transition-colors disabled:opacity-50 cursor-pointer"
            >
              {episodes.length > 0 ? (
                episodes.map((ep) => (
                  <option key={ep.episode_number} value={ep.episode_number} className="bg-[#121218] text-white">
                    Episode {padTwo(ep.episode_number)} — {ep.name}
                  </option>
                ))
              ) : (
                <option value={selectedEpisode} className="bg-[#121218] text-white">
                  {isLoadingEpisodes ? "Loading episodes..." : `Episode ${padTwo(selectedEpisode)}`}
                </option>
              )}
            </select>
            <ChevronDown className="w-4 h-4 text-[#F5C518] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>
        </div>
      </div>

      {/* Selected Episode Metadata Strip */}
      {activeEpisode && (
        <div className="flex items-center gap-3 pt-2 border-t border-white/[0.06]">
          {activeEpisode.still_path ? (
            <img
              src={`https://image.tmdb.org/t/p/w300${activeEpisode.still_path}`}
              alt={activeEpisode.name}
              className="w-20 h-12 rounded-lg object-cover border border-white/10 shrink-0 hidden sm:block"
            />
          ) : (
            <div className="w-10 h-10 rounded-lg bg-[#F5C518]/10 border border-[#F5C518]/20 hidden sm:flex items-center justify-center shrink-0">
              <Tv className="w-4 h-4 text-[#F5C518]" />
            </div>
          )}

          <div className="min-w-0 flex-1">
            <p className="text-xs sm:text-sm font-bold text-white truncate">
              <span className="text-[#F5C518] mr-1.5">
                S{padTwo(selectedSeason)}E{padTwo(selectedEpisode)}
              </span>
              {activeEpisode.name}
            </p>
            <div className="flex flex-wrap items-center gap-3 mt-0.5 text-[11px] text-neutral-400">
              {activeEpisode.air_date && (
                <span className="inline-flex items-center gap-1">
                  <Calendar className="w-3 h-3 text-neutral-500" />
                  {activeEpisode.air_date}
                </span>
              )}
              {activeEpisode.runtime ? (
                <span className="inline-flex items-center gap-1">
                  <Clock className="w-3 h-3 text-neutral-500" />
                  {activeEpisode.runtime}m
                </span>
              ) : null}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

