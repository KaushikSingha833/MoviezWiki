import { fetchTMDB } from "@/lib/tmdb";
import { ShieldAlert } from "lucide-react";
import VideoPlayer from "@/components/VideoPlayer";
import WatchTracker from "@/components/WatchTracker";
import DownloadButton from "@/components/download/DownloadButton";
import WatchExperienceShell from "@/components/watch/WatchExperienceShell";

function parsePositiveInt(raw: string | undefined, fallback: number): number {
  if (!raw || !/^\d+$/.test(raw)) return fallback;
  const num = Number(raw);
  return Number.isSafeInteger(num) && num > 0 ? num : fallback;
}

export default async function WatchTvPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ season?: string; episode?: string }>;
}) {
  const resolvedParams = await params;
  const resolvedSearchParams = await searchParams;
  const id = resolvedParams.id;
  const season = parsePositiveInt(resolvedSearchParams.season, 1);
  const episode = parsePositiveInt(resolvedSearchParams.episode, 1);

  let show: any = null;
  try {
    show = await fetchTMDB(`/tv/${id}`);
  } catch (err) {
    console.error(err);
  }

  const title = show?.name || "TV Series";
  const genreIds: number[] = Array.isArray(show?.genres)
    ? show.genres.map((g: { id: number }) => g.id).filter(Boolean)
    : Array.isArray(show?.genre_ids)
    ? show.genre_ids
    : [];

  return (
    <WatchExperienceShell
      media={{
        id: Number(show?.id || id),
        title,
        type: "tv",
        poster_path: show?.poster_path ?? null,
        backdrop_path: show?.backdrop_path ?? null,
        first_air_date: show?.first_air_date ?? null,
        vote_average: show?.vote_average,
        vote_count: show?.vote_count,
        number_of_seasons: show?.number_of_seasons ?? null,
        original_language: show?.original_language ?? null,
        overview: show?.overview ?? null,
        tagline: show?.tagline ?? null,
        genre_ids: genreIds,
        genres: show?.genres ?? [],
        media_type: "tv",
      }}
    >
      {show && (
        <WatchTracker
          media={{
            id: show.id,
            title,
            type: "tv",
            poster_path: show.poster_path,
            backdrop_path: show.backdrop_path,
          }}
        />
      )}

      <div className="w-full space-y-6">
        {/* Video Player + Server Deck */}
        <VideoPlayer tmdbId={id} type="tv" season={season} episode={episode} />

        {/* Download Center + Ad-Blocker Disclaimer Bento Row */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          <div className="lg:col-span-7 flex">
            <DownloadButton
              variant="bar"
              className="h-full"
              media={{
                tmdbId: id,
                type: "tv",
                title,
                posterPath: show?.poster_path ?? null,
                backdropPath: show?.backdrop_path ?? null,
                releaseYear: show?.first_air_date
                  ? String(show.first_air_date).slice(0, 4)
                  : null,
                originalLanguage: show?.original_language ?? null,
                initialSeason: season,
                initialEpisode: episode,
              }}
            />
          </div>

          <div className="lg:col-span-5 rounded-2xl bg-[#0c0c12]/80 backdrop-blur-xl border border-amber-500/20 px-5 py-4 flex items-start gap-3.5 shadow-xl">
            <div className="w-10 h-10 rounded-xl bg-amber-500/12 border border-amber-500/30 flex items-center justify-center text-[#F5C518] shrink-0">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 mb-0.5">
                <strong className="text-white text-xs sm:text-sm font-black">
                  Ad-Free Tip
                </strong>
                <span className="text-[9px] font-black uppercase tracking-wider text-amber-300 bg-amber-500/15 px-1.5 py-0.5 rounded border border-amber-500/25">
                  Recommended
                </span>
              </div>
              <p className="text-[11px] sm:text-xs text-neutral-300 leading-relaxed">
                External servers may open popups. Use{" "}
                <strong className="text-[#F5C518]">uBlock Origin</strong> or{" "}
                <strong className="text-[#F5C518]">Brave Browser</strong> for
                uninterrupted playback.
              </p>
            </div>
          </div>
        </div>
      </div>
    </WatchExperienceShell>
  );
}
