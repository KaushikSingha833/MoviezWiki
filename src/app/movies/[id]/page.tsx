import Link from "next/link";
import { fetchTMDB } from "@/lib/tmdb";
import { getGenreNames } from "@/lib/genres";
import { getSimilarMedia } from "@/actions/movieActions";
import HeroButtons from "@/components/HeroButtons";
import MWPosterImage from "@/components/MWPosterImage";
import MovieCard from "@/components/MovieCard";
import CastRow from "@/components/CastRow";
import {
  ArrowLeft,
  Calendar,
  Clock,
  Globe,
  Star,
  Tv,
  Film,
  TrendingUp,
  Users,
  DollarSign,
  Award,
} from "lucide-react";

const LANGUAGE_NAMES: Record<string, string> = {
  en: "English",
  hi: "Hindi",
  ta: "Tamil",
  te: "Telugu",
  ml: "Malayalam",
  kn: "Kannada",
  bn: "Bengali",
  mr: "Marathi",
  pa: "Punjabi",
  ja: "Japanese",
  ko: "Korean",
  zh: "Chinese",
  fr: "French",
  es: "Spanish",
  de: "German",
  it: "Italian",
  pt: "Portuguese",
  ru: "Russian",
  tr: "Turkish",
  ar: "Arabic",
};

function formatRuntime(minutes?: number): string | null {
  if (!minutes || minutes <= 0) return null;
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (hrs === 0) return `${mins}m`;
  if (mins === 0) return `${hrs}h`;
  return `${hrs}h ${mins}m`;
}

function formatMoney(amount?: number): string | null {
  if (!amount || amount <= 0) return null;
  if (amount >= 1_000_000_000) return `$${(amount / 1_000_000_000).toFixed(2)}B`;
  if (amount >= 1_000_000) return `$${(amount / 1_000_000).toFixed(1)}M`;
  return `$${amount.toLocaleString()}`;
}

export default async function MovieDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ type?: string }>;
}) {
  const resolvedParams = await params;
  const resolvedSearchParams = await searchParams;
  const id = resolvedParams.id;
  const preferredType = resolvedSearchParams.type === "tv" ? "tv" : "movie";

  let movie: any = null;
  let resolvedType: "movie" | "tv" = preferredType;
  let error: string | null = null;

  try {
    if (preferredType === "tv") {
      movie = await fetchTMDB(`/tv/${id}`);
      if (!movie || movie.success === false || !movie.name) {
        const fallbackMovie = await fetchTMDB(`/movie/${id}`);
        if (fallbackMovie && fallbackMovie.title) {
          movie = fallbackMovie;
          resolvedType = "movie";
        } else {
          error =
            movie?.error === "fetch_failed" || fallbackMovie?.error === "fetch_failed"
              ? "Could not reach TMDB right now. Please check your connection and try again."
              : "Media title not found.";
        }
      }
    } else {
      movie = await fetchTMDB(`/movie/${id}`);
      if (!movie || movie.success === false || !movie.title) {
        const tv = await fetchTMDB(`/tv/${id}`);
        if (tv && tv.name) {
          movie = tv;
          resolvedType = "tv";
        } else {
          error =
            movie?.error === "fetch_failed" || tv?.error === "fetch_failed"
              ? "Could not reach TMDB right now. Please check your connection and try again."
              : "Media title not found.";
        }
      }
    }
  } catch {
    error = "Could not load media details at this time.";
  }

  if (error || !movie) {
    return (
      <div className="min-h-screen bg-[#07070a] text-white flex flex-col items-center justify-center p-6 text-center font-sans">
        <div className="max-w-md w-full rounded-3xl bg-white/[0.04] border border-white/10 p-8 shadow-2xl">
          <h1 className="text-3xl font-black mb-3 text-rose-400">Unable to Load Title</h1>
          <p className="text-sm text-neutral-300 leading-relaxed mb-7">
            {error || "Media not found."}
          </p>
          <Link
            href="/"
            className="inline-flex items-center gap-2 bg-[#F5C518] hover:bg-yellow-400 text-black font-black px-6 py-3 rounded-xl transition-colors text-sm"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Return to Home Page</span>
          </Link>
        </div>
      </div>
    );
  }

  const genreIds: number[] = Array.isArray(movie.genre_ids) && movie.genre_ids.length > 0
    ? movie.genre_ids
    : Array.isArray(movie.genres)
    ? movie.genres.map((g: { id: number }) => g.id).filter(Boolean)
    : [];

  const [creditsData, similarItems] = await Promise.all([
    fetchTMDB(`/${resolvedType}/${id}/credits`).catch(() => ({ cast: [] })),
    getSimilarMedia(id, resolvedType, 1, movie.original_language, genreIds).catch(() => []),
  ]);

  const cast = Array.isArray(creditsData?.cast) ? creditsData.cast.slice(0, 12) : [];
  const similar = Array.isArray(similarItems) ? similarItems.slice(0, 10) : [];

  const IMAGE_BASE_URL = "https://image.tmdb.org/t/p/original";
  const posterPath = movie.poster_path
    ? `https://image.tmdb.org/t/p/w500${movie.poster_path}`
    : null;
  const backdropPath = movie.backdrop_path
    ? `${IMAGE_BASE_URL}${movie.backdrop_path}`
    : posterPath;

  const title = movie.title || movie.name || "Untitled";
  const releaseDate = movie.release_date || movie.first_air_date || null;
  const releaseYear = releaseDate ? releaseDate.split("-")[0] : null;
  const runtimeLabel =
    resolvedType === "tv"
      ? movie.number_of_seasons
        ? `${movie.number_of_seasons} ${movie.number_of_seasons === 1 ? "Season" : "Seasons"}`
        : null
      : formatRuntime(movie.runtime);

  const origLangCode = (movie.original_language || "en").toLowerCase();
  const origLangLabel = LANGUAGE_NAMES[origLangCode] || origLangCode.toUpperCase();

  const genres: string[] = Array.isArray(movie.genres) && movie.genres.length > 0
    ? movie.genres.map((g: { name: string }) => g.name)
    : getGenreNames(genreIds);

  const normalizedMovie = {
    ...movie,
    media_type: resolvedType,
    genre_ids: genreIds,
  };

  const statCards = [
    {
      label: "Original Language",
      value: `${origLangLabel} (${origLangCode.toUpperCase()})`,
      icon: Globe,
    },
    {
      label: "Release Date",
      value: releaseDate || "TBA",
      icon: Calendar,
    },
    {
      label: "Popularity Index",
      value: Math.round(movie.popularity || 0).toLocaleString(),
      icon: TrendingUp,
    },
    {
      label: "Total Votes",
      value: (movie.vote_count || 0).toLocaleString(),
      icon: Users,
    },
    ...(formatMoney(movie.budget)
      ? [{ label: "Budget", value: formatMoney(movie.budget)!, icon: DollarSign }]
      : []),
    ...(formatMoney(movie.revenue)
      ? [{ label: "Box Office", value: formatMoney(movie.revenue)!, icon: Award }]
      : []),
  ];

  return (
    <div className="min-h-screen bg-[#07070a] text-white font-sans overflow-x-hidden selection:bg-[#F5C518] selection:text-black">
      {/* FULL-BLEED CINEMATIC HERO */}
      <section className="relative w-full overflow-hidden">
        {/* Edge-to-edge Backdrop Artwork */}
        <div className="absolute inset-0 pointer-events-none">
          {backdropPath && (
            <img
              src={backdropPath}
              alt={title}
              className="w-full h-full object-cover object-top opacity-45 scale-[1.02]"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-[#07070a] via-[#07070a]/85 to-[#07070a]/45" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#07070a]/95 via-[#07070a]/75 to-transparent" />
          <div
            className="absolute inset-0"
            style={{
              background:
                "radial-gradient(ellipse at top right, rgba(245,197,24,0.08) 0%, transparent 55%)",
            }}
          />
        </div>

        {/* Hero Inner Container */}
        <div className="relative z-10 max-w-[1400px] mx-auto px-5 sm:px-8 lg:px-12 pt-8 pb-14 md:pt-10 md:pb-20">
          {/* Top Navigation Bar */}
          <div className="flex items-center justify-between gap-4 mb-10 md:mb-14">
            <Link
              href="/"
              className="inline-flex items-center gap-2 bg-black/50 hover:bg-white/15 text-neutral-200 hover:text-white border border-white/12 font-bold px-4 py-2 rounded-full text-xs sm:text-sm backdrop-blur-md transition-colors shadow-lg"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Catalog</span>
            </Link>

            <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-black/50 border border-white/12 text-[11px] font-black uppercase tracking-widest text-[#F5C518] backdrop-blur-md">
              {resolvedType === "tv" ? <Tv className="w-3.5 h-3.5" /> : <Film className="w-3.5 h-3.5" />}
              <span>{resolvedType === "tv" ? "TV Series" : "Feature Film"}</span>
            </span>
          </div>

          {/* Main Showcase Grid */}
          <div className="flex flex-col md:flex-row gap-8 lg:gap-12 items-center md:items-end">
            {/* Left Elevated Poster */}
            <div className="shrink-0 w-52 sm:w-60 md:w-64 lg:w-72">
              <div className="relative rounded-3xl overflow-hidden shadow-[0_30px_80px_rgba(0,0,0,0.85)] border border-white/15 aspect-[2/3] bg-neutral-900">
                <MWPosterImage
                  src={posterPath}
                  alt={title}
                  title={title}
                  className="w-full h-full object-cover"
                />
                {movie.vote_average ? (
                  <div className="absolute bottom-3 left-3 right-3 rounded-2xl bg-black/80 backdrop-blur-md border border-white/15 px-3.5 py-2.5 flex items-center justify-between shadow-xl">
                    <span className="text-[10px] font-black uppercase tracking-widest text-neutral-300">
                      TMDB Score
                    </span>
                    <span className="inline-flex items-center gap-1 text-base font-black text-[#F5C518]">
                      <Star className="w-4 h-4 fill-[#F5C518]" />
                      {Number(movie.vote_average).toFixed(1)}
                      <span className="text-[11px] font-bold text-neutral-400">/10</span>
                    </span>
                  </div>
                ) : null}
              </div>
            </div>

            {/* Right Editorial Details */}
            <div className="flex-1 min-w-0 text-center md:text-left space-y-5">
              {/* Metadata Badges */}
              <div className="flex flex-wrap items-center justify-center md:justify-start gap-2">
                {releaseYear && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-white/10 text-white font-bold text-xs border border-white/10">
                    <Calendar className="w-3.5 h-3.5 text-[#F5C518]" />
                    {releaseYear}
                  </span>
                )}
                {movie.status && (
                  <span className="px-3 py-1 rounded-lg bg-emerald-500/15 text-emerald-300 font-bold text-xs border border-emerald-500/30">
                    {movie.status}
                  </span>
                )}
                {runtimeLabel && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-black/50 text-neutral-200 font-bold text-xs border border-white/10">
                    <Clock className="w-3.5 h-3.5 text-[#F5C518]" />
                    {runtimeLabel}
                  </span>
                )}
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-black/50 text-neutral-200 font-bold text-xs border border-white/10">
                  <Globe className="w-3.5 h-3.5 text-amber-300" />
                  {origLangLabel}
                </span>
              </div>

              {/* Title & Tagline */}
              <div>
                <h1 className="text-4xl sm:text-5xl lg:text-7xl font-black text-white tracking-tight leading-[1.03] drop-shadow-[0_10px_30px_rgba(0,0,0,0.85)]">
                  {title}
                </h1>
                {movie.tagline && (
                  <p className="mt-3 text-base sm:text-lg lg:text-xl text-[#F5C518] italic font-semibold md:border-l-2 md:border-[#F5C518]/60 md:pl-3.5">
                    &ldquo;{movie.tagline}&rdquo;
                  </p>
                )}
              </div>

              {/* Genres */}
              {genres.length > 0 && (
                <div className="flex flex-wrap items-center justify-center md:justify-start gap-2">
                  {genres.map((g, idx) => (
                    <span
                      key={idx}
                      className="px-3.5 py-1.5 rounded-full text-[11px] font-black uppercase tracking-wider bg-[#F5C518]/12 text-[#F5C518] border border-[#F5C518]/25"
                    >
                      {g}
                    </span>
                  ))}
                </div>
              )}

              {/* Synopsis */}
              <p className="text-neutral-200/90 text-sm sm:text-base lg:text-lg leading-relaxed max-w-2xl mx-auto md:mx-0">
                {movie.overview || "No extended plot summary available for this title."}
              </p>

              {/* Action Buttons (Includes More Info popup + Wishlist + Share!) */}
              <div className="pt-2 flex justify-center md:justify-start">
                <HeroButtons movie={normalizedMovie} showInfoButton />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* BELOW-HERO TELEMETRY, CAST & RECOMMENDATIONS */}
      <main className="max-w-[1400px] mx-auto px-5 sm:px-8 lg:px-12 pb-24 space-y-14">
        {/* Telemetry Strip */}
        <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
          {statCards.map((stat) => {
            const Icon = stat.icon;
            return (
              <div
                key={stat.label}
                className="rounded-2xl bg-white/[0.03] border border-white/[0.08] p-4 flex flex-col gap-1.5 hover:border-white/15 transition-colors"
              >
                <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-neutral-500">
                  <Icon className="w-3.5 h-3.5 text-[#F5C518]" />
                  {stat.label}
                </span>
                <span className="text-sm sm:text-base font-black text-white truncate">
                  {stat.value}
                </span>
              </div>
            );
          })}
        </section>

        {/* Top Cast Row (Clickable -> Opens ActorModal) */}
        <CastRow cast={cast} />

        {/* More Like This (Uses same-language genre-matching for Hindi & regional titles!) */}
        {similar.length > 0 && (
          <section>
            <div className="flex items-center gap-3 mb-6">
              <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight">
                More Like This
              </h2>
              {origLangCode !== "en" && (
                <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full bg-[#F5C518]/15 border border-[#F5C518]/30 text-[#F5C518]">
                  {origLangLabel} Genre Picks
                </span>
              )}
              <div className="h-px bg-white/10 flex-1" />
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 sm:gap-5">
              {similar.map((item: any) => (
                <MovieCard key={item.id} movie={item} />
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
