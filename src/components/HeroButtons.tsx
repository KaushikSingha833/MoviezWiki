"use client";

import { useState } from "react";
import Link from "next/link";
import { getMovieTrailer } from "@/actions/movieActions";
import { getAISummary } from "@/actions/aiActions";
import AISummaryModal from "@/components/AISummaryModal";
import InfoModal from "@/components/InfoModal";
import DownloadButton from "@/components/download/DownloadButton";
import { useWishlist } from "@/context/WishlistContext";
import { Play, Video, Sparkles, Loader2, Info, Heart, Share2, Check } from "lucide-react";

export default function HeroButtons({
  movie,
  onInteractionChange,
  showInfoButton = false,
}: {
  movie: any;
  onInteractionChange?: (acting: boolean) => void;
  showInfoButton?: boolean;
}) {
  const [trailerKey, setTrailerKey] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [showAIModal, setShowAIModal] = useState(false);
  const [aiSummary, setAiSummary] = useState("");
  const [isLoadingAI, setIsLoadingAI] = useState(false);
  const [showInfoModal, setShowInfoModal] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const { toggleWishlist, isInWishlist } = useWishlist();
  const isTV = Boolean((movie?.name && !movie?.title) || movie?.media_type === "tv");
  const isHearted = movie?.id ? isInWishlist(movie.id) : false;

  const normalizedMovie = movie
    ? {
        ...movie,
        media_type: movie.media_type || (isTV ? "tv" : "movie"),
        genre_ids:
          Array.isArray(movie.genre_ids) && movie.genre_ids.length > 0
            ? movie.genre_ids
            : Array.isArray(movie.genres)
            ? movie.genres.map((g: { id: number }) => g.id).filter(Boolean)
            : [],
      }
    : movie;

  const handleAISummary = async () => {
    if (!movie) return;
    setShowAIModal(true);
    if (onInteractionChange) onInteractionChange(true);
    if (!aiSummary) {
      setIsLoadingAI(true);
      const summary = await getAISummary(
        movie.title || movie.name || "Untitled",
        movie.overview || "No plot overview available."
      );
      setAiSummary(summary);
      setIsLoadingAI(false);
    }
  };

  const handlePlayTrailer = async () => {
    if (!movie) return;
    setIsLoading(true);

    const mediaType = isTV ? "tv" : "movie";
    const key = await getMovieTrailer(movie.id, mediaType);

    setTrailerKey(key);
    setShowModal(true);
    if (onInteractionChange) onInteractionChange(true);
    setIsLoading(false);
  };

  const handleShare = async () => {
    if (!movie) return;
    const url = `${window.location.origin}/movies/${movie.id}${isTV ? "?type=tv" : ""}`;
    if (navigator.share) {
      try {
        await navigator.share({
          title: `Check out ${movie.title || movie.name} on MoviezWiki!`,
          url,
        });
      } catch {
        // User cancelled share sheet
      }
    } else {
      await navigator.clipboard.writeText(url);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    }
  };

  return (
    <>
      <div className="flex flex-wrap items-center gap-2.5 md:gap-3 pt-2 w-full sm:w-auto">
        <Link
          href={`/watch/${isTV ? "tv" : "movie"}/${movie?.id}`}
          className="flex-1 sm:flex-none bg-gradient-to-r from-[#F5C518] via-amber-400 to-yellow-500 hover:from-yellow-300 hover:to-amber-400 text-black font-black py-3.5 px-7 rounded-xl shadow-[0_10px_30px_rgba(245,197,24,0.32)] hover:shadow-[0_12px_36px_rgba(245,197,24,0.45)] hover:scale-[1.03] active:scale-[0.98] transition-all flex justify-center items-center gap-2 shrink-0 text-sm whitespace-nowrap"
        >
          <Play className="w-4 h-4 fill-current" />
          <span>Watch {isTV ? "Series" : "Movie"}</span>
        </Link>

        <button
          onClick={handlePlayTrailer}
          disabled={isLoading}
          className="flex-1 sm:flex-none bg-white/10 hover:bg-white hover:text-black text-white font-bold py-3.5 px-6 rounded-xl backdrop-blur-md border border-white/15 hover:border-white shadow-lg hover:scale-[1.03] active:scale-[0.98] transition-all flex justify-center items-center gap-2 disabled:opacity-50 shrink-0 text-sm whitespace-nowrap cursor-pointer"
        >
          {isLoading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Video className="w-4 h-4" />
          )}
          <span>Trailer</span>
        </button>

        <button
          onClick={handleAISummary}
          className="bg-indigo-500/15 hover:bg-indigo-500/30 text-indigo-100 font-bold py-3.5 px-5 rounded-xl backdrop-blur-md border border-indigo-400/30 hover:border-indigo-400/60 shadow-lg hover:scale-[1.03] active:scale-[0.98] transition-all flex justify-center items-center gap-2 shrink-0 text-sm whitespace-nowrap cursor-pointer"
        >
          <Sparkles className="w-4 h-4 text-[#F5C518]" />
          <span>AI Insights</span>
        </button>

        {showInfoButton && (
          <>
            {normalizedMovie && (
              <DownloadButton
                variant="glass"
                media={{
                  tmdbId: String(normalizedMovie.id),
                  type: isTV ? "tv" : "movie",
                  title: normalizedMovie.title || normalizedMovie.name || "Untitled",
                  posterPath: normalizedMovie.poster_path ?? null,
                  backdropPath: normalizedMovie.backdrop_path ?? null,
                  releaseYear: (normalizedMovie.release_date || normalizedMovie.first_air_date)
                    ? String(normalizedMovie.release_date || normalizedMovie.first_air_date).slice(0, 4)
                    : null,
                  originalLanguage: normalizedMovie.original_language ?? null,
                }}
                onOpenChange={(open) => {
                  if (onInteractionChange) onInteractionChange(open);
                }}
              />
            )}

            <button
              onClick={() => {
                setShowInfoModal(true);
                if (onInteractionChange) onInteractionChange(true);
              }}
              className="bg-white/[0.06] hover:bg-white/[0.14] text-white font-bold py-3.5 px-5 rounded-xl backdrop-blur-md border border-white/15 hover:border-[#F5C518]/50 shadow-lg hover:scale-[1.03] active:scale-[0.98] transition-all flex justify-center items-center gap-2 shrink-0 text-sm whitespace-nowrap cursor-pointer"
            >
              <Info className="w-4 h-4 text-[#F5C518]" />
              <span>More Info</span>
            </button>

            <div className="flex items-center gap-2">
              <button
                onClick={() => normalizedMovie && toggleWishlist(normalizedMovie)}
                title={isHearted ? "Remove from Wishlist" : "Save to Wishlist"}
                aria-label={isHearted ? "Remove from Wishlist" : "Save to Wishlist"}
                className={`p-3.5 rounded-xl border backdrop-blur-md transition-all hover:scale-105 active:scale-95 shadow-lg cursor-pointer ${
                  isHearted
                    ? "bg-rose-500/20 border-rose-500/50 text-rose-400"
                    : "bg-white/[0.06] hover:bg-white/[0.14] border-white/15 text-white"
                }`}
              >
                <Heart className={`w-4 h-4 ${isHearted ? "fill-rose-500 text-rose-500" : ""}`} />
              </button>

              <button
                onClick={handleShare}
                title={copiedLink ? "Link Copied!" : "Share"}
                aria-label={copiedLink ? "Link Copied!" : "Share"}
                className={`p-3.5 rounded-xl border backdrop-blur-md transition-all hover:scale-105 active:scale-95 shadow-lg cursor-pointer ${
                  copiedLink
                    ? "bg-emerald-500/20 border-emerald-500/50 text-emerald-300"
                    : "bg-white/[0.06] hover:bg-white/[0.14] border-white/15 text-white"
                }`}
              >
                {copiedLink ? <Check className="w-4 h-4" /> : <Share2 className="w-4 h-4" />}
              </button>
            </div>
          </>
        )}
      </div>

      {showModal && (
        <div className="fixed inset-0 z-[999] flex items-center justify-center bg-black/95 p-4 md:p-12">
          <div className="relative w-full max-w-5xl aspect-video bg-black rounded-2xl overflow-hidden shadow-2xl border border-white/10">
            <button
              onClick={() => {
                setShowModal(false);
                if (onInteractionChange) onInteractionChange(false);
              }}
              className="absolute top-4 right-4 z-10 text-white bg-black/60 hover:bg-red-600 rounded-full w-10 h-10 flex items-center justify-center transition-colors border border-white/15 cursor-pointer"
            >
              ✕
            </button>
            {trailerKey ? (
              <iframe
                width="100%"
                height="100%"
                src={`https://www.youtube.com/embed/${trailerKey}?autoplay=1&controls=1`}
                title="YouTube Trailer"
                frameBorder="0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              ></iframe>
            ) : (
              <div className="flex items-center justify-center h-full text-neutral-400">
                No official YouTube trailer available.
              </div>
            )}
          </div>
        </div>
      )}

      <AISummaryModal
        isOpen={showAIModal}
        onClose={() => {
          setShowAIModal(false);
          if (onInteractionChange) onInteractionChange(false);
        }}
        summary={aiSummary}
        title={movie?.title || movie?.name || "Untitled"}
        isLoading={isLoadingAI}
      />

      {showInfoModal && normalizedMovie && (
        <InfoModal
          movie={normalizedMovie}
          onClose={() => {
            setShowInfoModal(false);
            if (onInteractionChange) onInteractionChange(false);
          }}
        />
      )}
    </>
  );
}
