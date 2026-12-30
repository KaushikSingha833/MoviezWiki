import { fetchTMDB } from "@/lib/tmdb";
import { ShieldAlert } from "lucide-react";
import VideoPlayer from "@/components/VideoPlayer";
import WatchTracker from "@/components/WatchTracker";
import DownloadButton from "@/components/download/DownloadButton";
import WatchExperienceShell from "@/components/watch/WatchExperienceShell";

export default async function WatchMoviePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const resolvedParams = await params;
  const id = resolvedParams.id;

  let movie: any = null;
  try {
    movie = await fetchTMDB(`/movie/${id}`);
  } catch (err) {
    console.error(err);
  }

  const title = movie?.title || "Movie";
  const genreIds: number[] = Array.isArray(movie?.genres)
    ? movie.genres.map((g: { id: number }) => g.id).filter(Boolean)
    : Array.isArray(movie?.genre_ids)
    ? movie.genre_ids
    : [];

  return (
    <WatchExperienceShell
      media={{
        id: Number(movie?.id || id),
        title,
        type: "movie",
        poster_path: movie?.poster_path ?? null,
        backdrop_path: movie?.backdrop_path ?? null,
        release_date: movie?.release_date ?? null,
        vote_average: movie?.vote_average,
        vote_count: movie?.vote_count,
        runtime: movie?.runtime ?? null,
        original_language: movie?.original_language ?? null,
        overview: movie?.overview ?? null,
        tagline: movie?.tagline ?? null,
        genre_ids: genreIds,
        genres: movie?.genres ?? [],
        media_type: "movie",
      }}
    >
      {movie && (
        <WatchTracker
          media={{
            id: movie.id,
            title,
            type: "movie",
            poster_path: movie.poster_path,
            backdrop_path: movie.backdrop_path,
          }}
        />
      )}

      <div className="w-full space-y-6">
        {/* Video Player + Server Deck */}
        <VideoPlayer tmdbId={id} type="movie" />

        {/* Download Center + Ad-Blocker Disclaimer Bento Row */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          <div className="lg:col-span-7 flex">
            <DownloadButton
              variant="bar"
              className="h-full"
              media={{
                tmdbId: id,
                type: "movie",
                title,
                posterPath: movie?.poster_path ?? null,
                backdropPath: movie?.backdrop_path ?? null,
                releaseYear: movie?.release_date
                  ? String(movie.release_date).slice(0, 4)
                  : null,
                originalLanguage: movie?.original_language ?? null,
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
