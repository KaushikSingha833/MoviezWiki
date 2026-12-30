"use client";

import { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { getMovieTrailer, getTVDetails, getTVSeasonTrailer, getStreamingProviders, getMediaCredits, getMediaReviews, getMediaAudioLanguages } from "@/actions/movieActions";
import { getAISummary } from "@/actions/aiActions";
import { X, Play, Sparkles, Star, Calendar, Tv, MessageCircle, User, Share2, Trash2, Heart, ListPlus, Check, Info, Volume2, Mic, Globe, ChevronDown, ChevronUp, ArrowLeft, Clock } from "lucide-react";
import type { TVEpisodeSummary } from "@/types/download";
import Link from "next/link";
import { getGenreNames } from "@/lib/genres";
import AISummaryModal from "./AISummaryModal";
import MovieCard from "./MovieCard";
import { getSimilarMedia } from "@/actions/movieActions";
import ActorModal from "./ActorModal";
import DownloadButton from "./download/DownloadButton";
import { useWishlist } from "@/context/WishlistContext";
import { useTaste } from "@/context/TasteContext";
import { addCommunityComment, getCommunityComments, deleteCommunityComment, CommunityComment } from "@/lib/comments";
import { addToList, removeFromList } from "@/lib/lists";
import { FastAverageColor } from "fast-average-color";

// Global stack to track the order of open modals for nested closing
let activeModalsStack: string[] = [];

const getDirectPlatformLink = (providerName: string, title: string) => {
  const query = encodeURIComponent(title);
  const name = providerName.toLowerCase();
  
  if (name.includes("netflix")) return `https://www.netflix.com/search?q=${query}`;
  if (name.includes("amazon") || name.includes("prime")) return `https://www.amazon.com/s?k=${query}&i=instant-video`;
  if (name.includes("hulu")) return `https://www.hulu.com/search?q=${query}`;
  if (name.includes("disney") || name.includes("hotstar")) return `https://www.hotstar.com/in/explore?searchQuery=${query}`;
  if (name.includes("apple")) return `https://tv.apple.com/us/search?q=${query}`;
  if (name.includes("peacock")) return `https://www.peacocktv.com/watch/search?q=${query}`;
  if (name.includes("max") || name.includes("hbo")) return `https://play.max.com/search?q=${query}`;
  if (name.includes("paramount")) return `https://www.paramountplus.com/search/?q=${query}`;
  if (name.includes("crunchyroll")) return `https://www.crunchyroll.com/search?q=${query}`;
  
  return `https://www.google.com/search?q=${encodeURIComponent(title + " streaming on " + providerName)}`;
};

export default function InfoModal({ movie, onClose }: { movie: any, onClose: () => void }) {
  const IMAGE_BASE_URL = "https://image.tmdb.org/t/p/original";
  const THUMB_BASE_URL = "https://image.tmdb.org/t/p/w500";
  
  const isTV = (movie.name && !movie.title) || movie.media_type === "tv";
  const title = movie.title || movie.name;
  const genres = getGenreNames(movie.genre_ids);
  
  const [mainTrailerKey, setMainTrailerKey] = useState<string | null>(null);
  const [showMainTrailer, setShowMainTrailer] = useState(false);
  const [showAIModal, setShowAIModal] = useState(false);
  const [aiSummary, setAiSummary] = useState("");
  const [isLoadingAction, setIsLoadingAction] = useState(false);
  
  const [tvSeasons, setTvSeasons] = useState<any[]>([]);
  const [isLoadingSeasons, setIsLoadingSeasons] = useState(isTV);
  const [selectedSeasonNumber, setSelectedSeasonNumber] = useState<number | null>(null);
  const [seasonEpisodesMap, setSeasonEpisodesMap] = useState<Record<number, TVEpisodeSummary[]>>({});
  const [isLoadingSeasonEpisodes, setIsLoadingSeasonEpisodes] = useState(false);
  const [seasonEpisodesError, setSeasonEpisodesError] = useState<string | null>(null);
  const [showTrailerDropdown, setShowTrailerDropdown] = useState(false);
  const trailerDropdownRef = useRef<HTMLDivElement>(null);

  const [providersData, setProvidersData] = useState<{ providers: any[], watchLink: string } | null>(null);
  const [isLoadingProviders, setIsLoadingProviders] = useState(true);

  const [audioData, setAudioData] = useState<any>(null);
  const [isLoadingAudio, setIsLoadingAudio] = useState(true);
  const [audioTab, setAudioTab] = useState<"moviezwiki" | "ott">("moviezwiki");
  const [showAllDubs, setShowAllDubs] = useState(false);

  const [similarMedia, setSimilarMedia] = useState<any[]>([]);
  const [isLoadingSimilar, setIsLoadingSimilar] = useState(true);
  const [similarPage, setSimilarPage] = useState(1);
  const [hasMoreSimilar, setHasMoreSimilar] = useState(true);
  const [isLoadingMoreSimilar, setIsLoadingMoreSimilar] = useState(false);

  // New Cast States
  const [cast, setCast] = useState<any[]>([]);
  const [isLoadingCast, setIsLoadingCast] = useState(true);

  // New Reviews States
  const [showReviews, setShowReviews] = useState(false);
  const [reviews, setReviews] = useState<any[]>([]);
  const [isLoadingReviews, setIsLoadingReviews] = useState(false);
  const [visibleReviewsCount, setVisibleReviewsCount] = useState(5);
  const [selectedActorId, setSelectedActorId] = useState<number | null>(null);

  // Native Comments State
  const { user, profile, customLists, toggleWishlist, isInWishlist } = useWishlist();
  const [nativeComments, setNativeComments] = useState<CommunityComment[]>([]);
  const [isFetchingNative, setIsFetchingNative] = useState(false);
  const [newCommentText, setNewCommentText] = useState("");
  const [newCommentRating, setNewCommentRating] = useState(0);
  const [isSubmittingComment, setIsSubmittingComment] = useState(false);
  const [hoverRating, setHoverRating] = useState(0);
  const [commentToDelete, setCommentToDelete] = useState<string | null>(null);

  // List Management State
  const [showListDropdown, setShowListDropdown] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const isHearted = isInWishlist(movie.id);

  // Dynamic Theming State
  const [dominantColor, setDominantColor] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);

  const { logInteraction } = useTaste();

  useEffect(() => {
    setMounted(true);
    // Log explicit interest (2 points) when they open a movie's info modal
    if (movie.genre_ids) {
      logInteraction(movie.genre_ids, 2.0);
    }
  }, [movie]);

  useEffect(() => {
    const imgUrl = `${THUMB_BASE_URL}${movie.poster_path || movie.backdrop_path}`;
    if (imgUrl) {
      const fac = new FastAverageColor();
      const img = new Image();
      img.crossOrigin = "Anonymous";
      
      img.onload = () => {
        try {
          const color = fac.getColor(img);
          setDominantColor(color.hex);
        } catch (e) {
          console.error("Color extraction failed", e);
        }
      };
      
      // Bypass cache to prevent CORS tainted canvas error from previously cached non-CORS images
      img.src = `${imgUrl}?c=${Date.now()}`;
    }
  }, [movie]);

  const handleToggleCustomList = async (listId: string, currentItems: any[]) => {
    if (!user) return;
    const exists = currentItems.some(i => i.id === movie.id);
    if (exists) {
       await removeFromList(user.uid, listId, movie);
    } else {
       await addToList(user.uid, listId, movie);
    }
  };

  const modalIdRef = useRef<string | null>(null);

  useEffect(() => {
    // Generate a unique ID for this specific modal instance
    const modalId = "modal-" + Date.now().toString(36) + Math.random().toString(36).substring(2, 6);
    modalIdRef.current = modalId;
    
    // Push this modal to the global stack
    activeModalsStack.push(modalId);
    
    // Prevent background scrolling
    document.body.style.overflow = "hidden";

    // Close on Escape key press (desktop)
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        // Only the TOPMOST modal in the stack should react to Escape
        if (activeModalsStack[activeModalsStack.length - 1] === modalId) {
          onClose();
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown);

    // Listen for global close event
    const handleCloseAll = () => {
      onClose();
    };
    window.addEventListener("closeAllModals", handleCloseAll);

    return () => {
      // Remove this modal from the global stack
      activeModalsStack = activeModalsStack.filter(id => id !== modalId);
      
      // When unmounting, only restore background scroll if no other modals are active
      if (activeModalsStack.length === 0) {
        document.body.style.overflow = "unset";
      }
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("closeAllModals", handleCloseAll);
    };
  }, [onClose]);

  const handleManualClose = () => {
    onClose();
  };

  const handleBackdropClick = () => {
    // Dispatch event to close all modals instantly
    window.dispatchEvent(new Event("closeAllModals"));
  };

  useEffect(() => {
    if (isTV) {
      loadTVData();
    }
    
    const loadProviders = async () => {
      setIsLoadingProviders(true);
      const data = await getStreamingProviders(movie.id, isTV ? "tv" : "movie");
      setProvidersData(data);
      setIsLoadingProviders(false);
    };

    const loadSimilar = async () => {
      setIsLoadingSimilar(true);
      const similar = await getSimilarMedia(
        movie.id,
        isTV ? "tv" : "movie",
        1,
        movie.original_language,
        movie.genre_ids
      );
      setSimilarMedia(similar);
      setHasMoreSimilar(similar.length > 0);
      setSimilarPage(1);
      setIsLoadingSimilar(false);
    };

    const loadCast = async () => {
      setIsLoadingCast(true);
      const castData = await getMediaCredits(movie.id, isTV ? "tv" : "movie");
      setCast(castData.slice(0, 15)); // Top 15 actors for the scroll UI
      setIsLoadingCast(false);
    };

    const loadAudio = async () => {
      setIsLoadingAudio(true);
      const data = await getMediaAudioLanguages(movie.id, isTV ? "tv" : "movie");
      setAudioData(data);
      setIsLoadingAudio(false);
    };
    
    loadProviders();
    loadCast();
    loadSimilar();
    loadAudio();
  }, [movie.id, isTV]);

  const loadTVData = async () => {
    setIsLoadingSeasons(true);
    const details = await getTVDetails(movie.id);
    if (details && details.seasons) {
      const validSeasons = details.seasons.filter((s: any) => s.season_number > 0);
      
      const seasonsWithTrailers = await Promise.all(
        validSeasons.map(async (season: any) => {
          const trailer = await getTVSeasonTrailer(movie.id, season.season_number);
          return { ...season, trailer_key: trailer };
        })
      );
      setTvSeasons(seasonsWithTrailers);
    }
    setIsLoadingSeasons(false);
  };

  // Close Trailer dropdown when clicking outside
  useEffect(() => {
    if (!showTrailerDropdown) return;
    const handleOutside = (e: MouseEvent) => {
      if (trailerDropdownRef.current && !trailerDropdownRef.current.contains(e.target as Node)) {
        setShowTrailerDropdown(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [showTrailerDropdown]);

  const handleSelectSeason = async (seasonNumber: number) => {
    setSelectedSeasonNumber(seasonNumber);
    setSeasonEpisodesError(null);
    if (seasonEpisodesMap[seasonNumber]) return;

    setIsLoadingSeasonEpisodes(true);
    try {
      const res = await fetch(
        `/api/downloads/episodes?id=${encodeURIComponent(String(movie.id))}&season=${encodeURIComponent(String(seasonNumber))}`,
        { cache: "no-store" }
      );
      if (!res.ok) {
        const errBody: unknown = await res.json().catch(() => null);
        const msg =
          typeof errBody === "object" &&
          errBody !== null &&
          "error" in errBody &&
          typeof (errBody as { error?: unknown }).error === "string"
            ? (errBody as { error: string }).error
            : `Unable to load episodes for this season (HTTP ${res.status}).`;
        throw new Error(msg);
      }
      const data: unknown = await res.json();
      const episodes =
        typeof data === "object" && data !== null && Array.isArray((data as { episodes?: unknown }).episodes)
          ? ((data as { episodes: TVEpisodeSummary[] }).episodes)
          : [];
      setSeasonEpisodesMap((prev) => ({ ...prev, [seasonNumber]: episodes }));
    } catch (err: unknown) {
      setSeasonEpisodesError(
        err instanceof Error ? err.message : "Could not load episode list."
      );
    } finally {
      setIsLoadingSeasonEpisodes(false);
    }
  };

  const handlePlayMainTrailer = async () => {
    setIsLoadingAction(true);
    const key = await getMovieTrailer(movie.id, isTV ? "tv" : "movie");
    setMainTrailerKey(key);
    setShowMainTrailer(true);
    setIsLoadingAction(false);
  };

  const loadMoreSimilar = async () => {
    if (!hasMoreSimilar || isLoadingMoreSimilar) return;
    setIsLoadingMoreSimilar(true);
    const nextPage = similarPage + 1;
    const more = await getSimilarMedia(
      movie.id,
      isTV ? "tv" : "movie",
      nextPage,
      movie.original_language,
      movie.genre_ids
    );
    
    setSimilarMedia(prev => {
      const existingIds = new Set(prev.map(item => item.id));
      const newItems = more.filter((item: any) => !existingIds.has(item.id));
      return [...prev, ...newItems];
    });
    
    setSimilarPage(nextPage);
    setHasMoreSimilar(more.length > 0);
    setIsLoadingMoreSimilar(false);
  };

  const handleAISummary = async () => {
    setShowAIModal(true);
    if (!aiSummary) {
      setIsLoadingAction(true);
      const summary = await getAISummary(title, movie.overview);
      setAiSummary(summary);
      setIsLoadingAction(false);
    }
  };

  const handleShowReviews = async () => {
    setShowReviews(!showReviews);
    if (!showReviews) {
      if (reviews.length === 0) {
        setIsLoadingReviews(true);
        const fetchedReviews = await getMediaReviews(movie.id, isTV ? "tv" : "movie");
        setReviews(fetchedReviews);
        setIsLoadingReviews(false);
      }
      if (nativeComments.length === 0) {
        setIsFetchingNative(true);
        const fetchedNative = await getCommunityComments(movie.id, isTV ? "tv" : "movie");
        setNativeComments(fetchedNative);
        setIsFetchingNative(false);
      }
    }
  };

  const handleSubmitNativeComment = async () => {
    if (!user) {
      alert("Please log in to join the discussion.");
      return;
    }
    if (!newCommentText.trim()) return;
    if (newCommentRating === 0) {
      alert("Please select a star rating!");
      return;
    }

    setIsSubmittingComment(true);
    const userName = profile?.username || user.displayName || user.email?.split("@")[0] || "Anonymous Master";
    const userPhotoURL = profile?.photoURL || user.photoURL || undefined;
    
    const newComment = await addCommunityComment(
      movie.id,
      isTV ? "tv" : "movie",
      user.uid,
      userName,
      newCommentText,
      newCommentRating,
      userPhotoURL
    );

    if (newComment) {
      setNativeComments(prev => [newComment, ...prev]);
      setNewCommentText("");
      setNewCommentRating(0);
      setHoverRating(0);
    } else {
      alert("Error submitting comment. Please try again later.");
    }
    setIsSubmittingComment(false);
  };

  const handleDeleteRequest = (commentId: string) => {
    setCommentToDelete(commentId);
  };

  const confirmDeleteComment = async () => {
    if (!commentToDelete) return;
    const success = await deleteCommunityComment(commentToDelete);
    if (success) {
       setNativeComments(prev => prev.filter(c => c.id !== commentToDelete));
    } else {
       alert("Failed to delete comment. Permissions may be missing.");
    }
    setCommentToDelete(null);
  };

  const handleShare = async () => {
    const url = `${window.location.origin}/movies/${movie.id}${isTV ? "?type=tv" : ""}`;
    if (navigator.share) {
      try {
        await navigator.share({
          title: `Check out ${title} on MoviezWiki!`,
          url: url
        });
      } catch (err) {
        console.log("Error sharing", err);
      }
    } else {
      await navigator.clipboard.writeText(url);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    }
  };

  const getAvatarFallback = (path: string | null) => {
    if (!path) return null;
    if (path.startsWith("/http")) return path.substring(1);
    return `https://image.tmdb.org/t/p/w200${path}`;
  };

  if (!mounted) return null;

  return createPortal(
    <>
      <div
        className="fixed inset-0 z-[9999] overflow-y-auto overscroll-contain bg-black/85 backdrop-blur-md"
        onClick={handleBackdropClick}
      >
        {/* Fixed Close Button (always reachable while scrolling) */}
        <button
          onClick={(e) => {
            e.stopPropagation();
            handleManualClose();
          }}
          aria-label="Close modal"
          data-modal-close
          className="fixed top-4 right-4 md:top-6 md:right-6 z-[10010] bg-black/75 hover:bg-white text-white hover:text-black p-2.5 rounded-full transition-colors backdrop-blur-md border border-white/20 shadow-2xl cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Scrollable Centering Wrapper */}
        <div className="min-h-full flex items-start sm:items-center justify-center p-0 sm:p-6 md:p-10">
          {/* Modal Container */}
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-5xl sm:rounded-3xl overflow-hidden border-y sm:border border-white/10"
            style={{
              backgroundColor: dominantColor ? `color-mix(in srgb, ${dominantColor} 14%, #0b0b10)` : '#0b0b10',
              boxShadow: dominantColor
                ? `0 30px 100px rgba(0,0,0,0.9), 0 0 90px -25px ${dominantColor}`
                : '0 30px 100px rgba(0,0,0,0.9)'
            }}
          >
            {/* Subtle Top Accent Edge */}
            <div
              className="h-[2px] w-full pointer-events-none"
              style={{
                background: dominantColor
                  ? `linear-gradient(90deg, transparent, ${dominantColor}, #F5C518, transparent)`
                  : 'linear-gradient(90deg, transparent, #F5C518, transparent)'
              }}
            />

            {/* Hero Section */}
            <div className="relative z-30 w-full min-h-[420px] md:min-h-[470px] flex flex-col justify-end">
              <div className="absolute inset-0 overflow-hidden pointer-events-none">
                <img 
                  src={`${IMAGE_BASE_URL}${movie.backdrop_path || movie.poster_path}`} 
                  className="absolute inset-0 w-full h-full object-cover object-top scale-[1.01]"
                  alt={title}
                />
                {/* Multi-layer Cinematic Vignettes */}
                <div 
                  className="absolute inset-0" 
                  style={{ 
                    background: `linear-gradient(to top, ${dominantColor ? `color-mix(in srgb, ${dominantColor} 14%, #0b0b10)` : '#0b0b10'} 0%, ${dominantColor ? `color-mix(in srgb, ${dominantColor} 10%, rgba(11,11,16,0.82))` : 'rgba(11,11,16,0.82)'} 32%, rgba(11,11,16,0.25) 75%, rgba(0,0,0,0.4) 100%)` 
                  }}
                />
                <div 
                  className="absolute inset-0"
                  style={{
                    background: `linear-gradient(to right, rgba(11,11,16,0.92) 0%, rgba(11,11,16,0.55) 45%, transparent 80%)`
                  }}
                />
              </div>
            
            {/* Hero Foreground: Poster + Editorial Title & Action Dock */}
            <div className="relative z-10 px-5 sm:px-8 md:px-10 pt-20 pb-7 md:pb-9 flex flex-col md:flex-row md:items-end gap-6 md:gap-8">
              {/* Floating Poster Card (Desktop) */}
              {movie.poster_path && (
                <div className="hidden md:block shrink-0 w-36 lg:w-44 aspect-[2/3] rounded-2xl overflow-hidden border border-white/15 shadow-[0_20px_50px_rgba(0,0,0,0.75)] bg-neutral-900">
                  <img
                    src={`${THUMB_BASE_URL}${movie.poster_path}`}
                    alt={title}
                    className="w-full h-full object-cover"
                  />
                </div>
              )}

              <div className="flex-1 min-w-0">
                {/* Metadata Badges */}
                <div className="flex flex-wrap items-center gap-2 mb-3">
                  <span className="inline-flex items-center gap-1 bg-[#F5C518] text-black px-2.5 py-1 rounded-lg font-black tracking-tight text-[11px] shadow-md">
                    <Star className="w-3 h-3 fill-black" />
                    {movie.vote_average ? movie.vote_average.toFixed(1) : "N/A"}
                  </span>

                  <span className="inline-flex items-center gap-1 text-emerald-300 font-bold text-[11px] bg-emerald-500/15 px-2.5 py-1 rounded-lg border border-emerald-500/25">
                    {movie.vote_average ? `${(movie.vote_average * 10).toFixed(0)}% Score` : "Unrated"}
                  </span>

                  <span className="inline-flex items-center gap-1.5 text-neutral-200 font-semibold text-[11px] bg-black/50 backdrop-blur-sm border border-white/10 px-2.5 py-1 rounded-lg">
                    <Calendar className="w-3 h-3 text-[#F5C518]" />
                    {movie.release_date ? movie.release_date.split('-')[0] : movie.first_air_date ? movie.first_air_date.split('-')[0] : "TBA"}
                  </span>

                  {movie.original_language && (
                    <span className="inline-flex items-center gap-1 text-neutral-200 font-bold text-[11px] bg-black/50 backdrop-blur-sm border border-white/10 px-2.5 py-1 rounded-lg uppercase tracking-wider">
                      <Globe className="w-3 h-3 text-amber-300" />
                      {movie.original_language}
                    </span>
                  )}
                  
                  {isTV && (
                    <span className="inline-flex items-center gap-1 bg-indigo-500/20 border border-indigo-400/30 px-2.5 py-1 rounded-lg text-indigo-200 font-black text-[11px] tracking-wider">
                      <Tv className="w-3 h-3" /> SERIES
                    </span>
                  )}
                </div>

                <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-black text-white mb-5 tracking-tight leading-[1.06] drop-shadow-[0_6px_24px_rgba(0,0,0,0.8)]">
                  {title}
                </h1>

                {/* Sleek Action Toolbar */}
                <div className="flex flex-col gap-3">
                  {/* Primary Row: Watch + Trailer + Compact Utility Icons */}
                  <div className="flex flex-wrap items-center gap-2.5">
                    <Link
                      href={`/watch/${isTV ? 'tv' : 'movie'}/${movie.id}`}
                      className="inline-flex items-center justify-center gap-2 bg-gradient-to-r from-[#F5C518] via-amber-400 to-yellow-500 hover:from-yellow-300 hover:to-amber-400 text-black px-6 md:px-7 py-3 rounded-xl font-black transition-all hover:scale-[1.03] active:scale-[0.98] shadow-[0_8px_28px_rgba(245,197,24,0.32)] text-sm whitespace-nowrap"
                    >
                      <Play className="w-4 h-4 fill-black" /> Watch Now
                    </Link>

                    {isTV ? (
                      <div className="relative" ref={trailerDropdownRef}>
                        <button
                          type="button"
                          onClick={() => setShowTrailerDropdown((prev) => !prev)}
                          disabled={isLoadingAction}
                          className={`inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl font-bold transition-all hover:scale-[1.03] active:scale-[0.98] shadow-lg text-sm backdrop-blur-md border whitespace-nowrap cursor-pointer disabled:opacity-50 ${
                            showTrailerDropdown
                              ? "bg-white text-black border-white"
                              : "bg-white/10 hover:bg-white hover:text-black text-white border-white/15"
                          }`}
                        >
                          <Play className="w-4 h-4" />
                          <span>{isLoadingAction ? "Loading..." : "Trailer"}</span>
                          <ChevronDown className={`w-4 h-4 transition-transform ${showTrailerDropdown ? "rotate-180" : ""}`} />
                        </button>

                        {showTrailerDropdown && (
                          <div className="absolute top-full right-0 sm:right-auto sm:left-0 mt-2 w-[min(15rem,calc(100vw-2.5rem))] bg-[#121218] border border-white/15 rounded-2xl shadow-[0_20px_50px_rgba(0,0,0,0.95)] z-[260] overflow-hidden">
                            <button
                              type="button"
                              onClick={() => {
                                setShowTrailerDropdown(false);
                                void handlePlayMainTrailer();
                              }}
                              className="w-full text-left px-4 py-3 text-xs font-bold text-white hover:bg-[#F5C518] hover:text-black flex items-center justify-between transition-colors cursor-pointer border-b border-white/10"
                            >
                              <span className="inline-flex items-center gap-2">
                                <Play className="w-3.5 h-3.5 fill-current" />
                                Main Series Trailer
                              </span>
                              <span className="text-[9px] uppercase font-black tracking-wider opacity-75">
                                Show
                              </span>
                            </button>

                            <div className="px-4 py-2 border-b border-white/[0.06] bg-white/[0.02]">
                              <span className="text-[10px] font-black tracking-widest text-[#F5C518] uppercase">
                                Season Trailers
                              </span>
                            </div>

                            <div className="max-h-56 overflow-y-auto">
                              {isLoadingSeasons ? (
                                <div className="px-4 py-3 text-xs text-neutral-400">
                                  Loading seasons...
                                </div>
                              ) : tvSeasons.length > 0 ? (
                                tvSeasons.map((season) => {
                                  const hasTrailer = Boolean(season.trailer_key);
                                  return (
                                    <button
                                      key={season.id}
                                      type="button"
                                      disabled={!hasTrailer}
                                      onClick={() => {
                                        setShowTrailerDropdown(false);
                                        setMainTrailerKey(season.trailer_key);
                                        setShowMainTrailer(true);
                                      }}
                                      className={`w-full text-left px-4 py-2.5 text-xs flex items-center justify-between transition-colors ${
                                        hasTrailer
                                          ? "text-white hover:bg-white/10 cursor-pointer"
                                          : "text-neutral-500 cursor-not-allowed opacity-60"
                                      }`}
                                    >
                                      <span className="font-semibold truncate pr-2">
                                        {season.name}
                                      </span>
                                      {hasTrailer ? (
                                        <Play className="w-3 h-3 text-[#F5C518] shrink-0 fill-[#F5C518]" />
                                      ) : (
                                        <span className="text-[9px] font-bold uppercase tracking-wider text-neutral-500 shrink-0">
                                          None
                                        </span>
                                      )}
                                    </button>
                                  );
                                })
                              ) : (
                                <div className="px-4 py-3 text-xs text-neutral-500 italic">
                                  No seasons available.
                                </div>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    ) : (
                      <button 
                        onClick={handlePlayMainTrailer}
                        disabled={isLoadingAction}
                        className="inline-flex items-center justify-center gap-2 bg-white/10 hover:bg-white hover:text-black text-white px-5 py-3 rounded-xl font-bold transition-all hover:scale-[1.03] active:scale-[0.98] shadow-lg text-sm backdrop-blur-md border border-white/15 whitespace-nowrap cursor-pointer disabled:opacity-50"
                      >
                        <Play className="w-4 h-4" />
                        {isLoadingAction ? 'Loading...' : 'Trailer'}
                      </button>
                    )}

                    <DownloadButton
                      variant="compact"
                      className="py-3 px-4 rounded-xl text-sm"
                      media={{
                        tmdbId: String(movie.id),
                        type: isTV ? "tv" : "movie",
                        title,
                        posterPath: movie.poster_path ?? null,
                        backdropPath: movie.backdrop_path ?? null,
                        releaseYear: (movie.release_date || movie.first_air_date)
                          ? String(movie.release_date || movie.first_air_date).slice(0, 4)
                          : null,
                        originalLanguage: movie.original_language ?? null,
                      }}
                    />

                    {/* Compact Icon Controls */}
                    <div className="flex items-center gap-2">
                      <button 
                        onClick={() => toggleWishlist(movie)}
                        title={isHearted ? "Remove from Wishlist" : "Save to Wishlist"}
                        aria-label={isHearted ? "Remove from Wishlist" : "Save to Wishlist"}
                        className={`p-3 rounded-xl border transition-all hover:scale-105 active:scale-95 shadow-lg backdrop-blur-md cursor-pointer ${
                          isHearted
                            ? 'bg-rose-500/20 border-rose-500/50 text-rose-400'
                            : 'bg-black/55 hover:bg-white/15 border-white/15 text-white'
                        }`}
                      >
                        <Heart className={`w-4 h-4 ${isHearted ? 'fill-rose-500 text-rose-500' : ''}`} />
                      </button>
                      
                      <div className="relative">
                        <button 
                          onClick={() => setShowListDropdown(!showListDropdown)}
                          title="Add to Custom List"
                          aria-label="Add to Custom List"
                          className={`p-3 rounded-xl border transition-all hover:scale-105 active:scale-95 shadow-lg backdrop-blur-md cursor-pointer ${
                            showListDropdown
                              ? 'bg-[#F5C518]/20 border-[#F5C518] text-[#F5C518]'
                              : 'bg-black/55 hover:bg-white/15 border-white/15 text-white'
                          }`}
                        >
                          <ListPlus className="w-4 h-4" />
                        </button>
                        
                        {showListDropdown && (
                          <div className="absolute top-full right-0 mt-2 w-[min(14rem,calc(100vw-2.5rem))] bg-[#121218] border border-white/15 rounded-2xl shadow-[0_20px_50px_rgba(0,0,0,0.95)] z-[250] overflow-hidden">
                            <div className="px-3.5 py-2.5 border-b border-white/10">
                              <span className="text-[10px] font-black tracking-widest text-[#F5C518] uppercase">Add to List</span>
                            </div>
                            <div className="max-h-48 overflow-y-auto">
                              {user && customLists && customLists.length > 0 ? (
                                customLists.map(list => {
                                  const inList = list.items?.some((i:any) => i.id === movie.id);
                                  return (
                                    <button 
                                      key={list.id} 
                                      onClick={() => handleToggleCustomList(list.id, list.items || [])}
                                      className="w-full text-left px-3.5 py-2.5 text-xs text-white hover:bg-white/10 flex items-center justify-between transition-colors cursor-pointer"
                                    >
                                      <span className="truncate pr-2 font-medium">{list.title}</span>
                                      {inList && <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />}
                                    </button>
                                  );
                                })
                              ) : (
                                <div className="px-3.5 py-3 text-xs text-neutral-500 italic">No lists created.</div>
                              )}
                            </div>
                          </div>
                        )}
                      </div>

                      <button 
                        onClick={handleShare}
                        title={copiedLink ? "Link Copied!" : "Share Title"}
                        aria-label={copiedLink ? "Link Copied!" : "Share Title"}
                        className={`p-3 rounded-xl border transition-all hover:scale-105 active:scale-95 shadow-lg backdrop-blur-md cursor-pointer ${
                          copiedLink
                            ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300'
                            : 'bg-black/55 hover:bg-white/15 border-white/15 text-white'
                        }`}
                      >
                        {copiedLink ? <Check className="w-4 h-4" /> : <Share2 className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  {/* Secondary Feature Row: Sleek Side-by-Side Pills */}
                  <div className="flex flex-wrap items-center gap-2">
                    <button 
                      onClick={handleAISummary}
                      className="inline-flex items-center gap-2 bg-white/[0.06] hover:bg-white/[0.12] text-neutral-100 px-4 py-2 rounded-xl font-bold transition-colors border border-white/12 text-xs cursor-pointer backdrop-blur-sm"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-[#F5C518]" />
                      <span>AI Insight Summaries</span>
                    </button>

                    <button 
                      onClick={handleShowReviews}
                      className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl font-bold transition-colors border text-xs cursor-pointer backdrop-blur-sm ${
                        showReviews 
                          ? "bg-[#F5C518] text-black border-[#F5C518]" 
                          : "bg-white/[0.06] hover:bg-white/[0.12] text-neutral-100 border-white/12"
                      }`}
                    >
                      <MessageCircle className={`w-3.5 h-3.5 ${showReviews ? "text-black" : "text-[#F5C518]"}`} />
                      <span>Audience Reviews</span>
                    </button>

                    {copiedLink && (
                      <span className="text-[11px] font-bold text-emerald-400 animate-in fade-in duration-200 px-2">
                        Link copied!
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Bento Box Dashboard Details */}
          <div className="p-4 sm:p-6 md:px-10 md:py-6 grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-5">
            
            {/* Bento Tile 1: Synopsis */}
            <div className="md:col-span-2 bg-white/[0.03] border border-white/[0.08] rounded-3xl p-6 shadow-xl flex flex-col justify-between gap-4 transition-colors hover:border-white/15">
              <div>
                <h3 className="text-[#F5C518] text-[11px] font-black uppercase tracking-[0.18em] mb-3 flex items-center gap-2">
                  <Info className="w-3.5 h-3.5" /> Storyline
                </h3>
                <p className="text-base md:text-lg text-neutral-200 leading-relaxed font-normal">
                  {movie.overview || "No synopsis is currently available for this title."}
                </p>
              </div>

              <div className="grid grid-cols-3 gap-3 pt-4 border-t border-white/[0.06]">
                <div className="bg-black/30 border border-white/[0.06] rounded-2xl px-3.5 py-2.5">
                  <span className="block text-[10px] font-bold uppercase tracking-wider text-neutral-500">Language</span>
                  <span className="text-xs sm:text-sm font-black text-white uppercase">
                    {movie.original_language || "EN"}
                  </span>
                </div>
                <div className="bg-black/30 border border-white/[0.06] rounded-2xl px-3.5 py-2.5">
                  <span className="block text-[10px] font-bold uppercase tracking-wider text-neutral-500">Votes</span>
                  <span className="text-xs sm:text-sm font-black text-white">
                    {movie.vote_count ? Number(movie.vote_count).toLocaleString() : "—"}
                  </span>
                </div>
                <div className="bg-black/30 border border-white/[0.06] rounded-2xl px-3.5 py-2.5">
                  <span className="block text-[10px] font-bold uppercase tracking-wider text-neutral-500">Popularity</span>
                  <span className="text-xs sm:text-sm font-black text-white">
                    {movie.popularity ? Math.round(movie.popularity).toLocaleString() : "—"}
                  </span>
                </div>
              </div>
            </div>
            
            {/* Bento Tile 2: Genres & Streaming Platforms */}
            <div className="md:col-span-1 bg-white/[0.03] border border-white/[0.08] rounded-3xl p-6 shadow-xl flex flex-col justify-between gap-5 transition-colors hover:border-white/15">
              <div>
                <span className="text-neutral-400 font-black text-[11px] uppercase tracking-[0.16em] block mb-3">Genres</span>
                <div className="flex flex-wrap gap-2">
                  {genres.length > 0 ? genres.map((g, idx) => (
                    <span key={idx} className="bg-white/[0.07] text-neutral-100 px-3 py-1.5 rounded-xl text-xs font-bold border border-white/10">
                      {g}
                    </span>
                  )) : (
                    <span className="text-xs text-neutral-500 italic">Uncategorized</span>
                  )}
                </div>
              </div>
              
              <div className="pt-4 border-t border-white/[0.06]">
                <span className="text-neutral-400 font-black text-[11px] uppercase tracking-[0.16em] mb-3 flex items-center gap-2">
                   <Tv className="w-3.5 h-3.5 text-[#F5C518]" /> Where to Stream
                </span>
                {isLoadingProviders ? (
                  <div className="text-neutral-400 text-xs flex items-center gap-2">
                    <div className="w-3 h-3 border border-[#F5C518] border-t-transparent rounded-full animate-spin"></div> Scanning platforms...
                  </div>
                ) : providersData && providersData.providers.length > 0 ? (
                  <div className="flex flex-wrap gap-2.5">
                    {providersData.providers.map((p: any) => {
                      const platformName = p.provider_name.toLowerCase().includes("hotstar") ? "Jio Hotstar" : p.provider_name;
                      return (
                      <a 
                        key={p.provider_id} 
                        href={getDirectPlatformLink(p.provider_name, title)} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="relative group/provider block"
                      >
                        <img 
                          src={`https://image.tmdb.org/t/p/w200${p.logo_path}`} 
                          alt={platformName}
                          className="w-11 h-11 rounded-xl shadow-lg border border-white/15 hover:scale-110 hover:border-[#F5C518] transition-transform duration-200"
                        />
                        <div className="absolute -bottom-8 left-1/2 -translate-x-1/2 bg-black text-white text-[10px] font-bold tracking-wide whitespace-nowrap px-2 py-1 rounded shadow-lg border border-white/10 opacity-0 group-hover/provider:opacity-100 pointer-events-none z-[150] transition-opacity">
                          Stream on {platformName}
                        </div>
                      </a>
                    )})}
                  </div>
                ) : (
                  <div className="rounded-xl bg-black/30 border border-white/[0.06] px-3.5 py-2.5 text-xs text-neutral-400 flex items-center gap-2">
                    <Globe className="w-3.5 h-3.5 text-neutral-500 shrink-0" />
                    <span>Available via MoviezWiki player above</span>
                  </div>
                )}
              </div>
            </div>

            {/* Bento Tile 3: Available Audio & Dubbed Voice Languages */}
            <div className="md:col-span-3 bg-neutral-900/40 backdrop-blur-xl border border-neutral-800 rounded-3xl p-5 md:p-6 shadow-2xl flex flex-col gap-4 transition-all hover:bg-neutral-900/60 hover:border-neutral-700">
              
              {/* Header with Segmented Switcher */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-neutral-800/80 pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 bg-[#F5C518]/10 rounded-xl border border-[#F5C518]/20 text-[#F5C518]">
                    <Volume2 className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-white text-base md:text-lg font-black tracking-tight flex items-center gap-2">
                      Audio & Dubbing Languages
                    </h3>
                    <p className="text-neutral-400 text-xs">
                      Official spoken voices across MoviezWiki & streaming platforms
                    </p>
                  </div>
                </div>

                {/* Segmented Tab Switcher */}
                <div className="flex items-center gap-1.5 bg-black/60 p-1 rounded-xl border border-neutral-800 self-start sm:self-auto">
                  <button
                    onClick={() => setAudioTab("moviezwiki")}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                      audioTab === "moviezwiki"
                        ? "bg-[#F5C518] text-black shadow-md"
                        : "text-neutral-400 hover:text-white"
                    }`}
                  >
                    <Play className="w-3 h-3 fill-current" />
                    <span>MoviezWiki Player</span>
                    {audioData?.moviezWikiTracks && (
                      <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-black ${
                        audioTab === "moviezwiki" ? "bg-black/20 text-black" : "bg-neutral-800 text-neutral-300"
                      }`}>
                        {audioData.moviezWikiTracks.length}
                      </span>
                    )}
                  </button>

                  <button
                    onClick={() => setAudioTab("ott")}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                      audioTab === "ott"
                        ? "bg-[#F5C518] text-black shadow-md"
                        : "text-neutral-400 hover:text-white"
                    }`}
                  >
                    <Globe className="w-3 h-3" />
                    <span>Global OTT Dubs</span>
                    {audioData && (
                      <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-black ${
                        audioTab === "ott" ? "bg-black/20 text-black" : "bg-neutral-800 text-neutral-300"
                      }`}>
                        {audioData.totalCount || 1}
                      </span>
                    )}
                  </button>
                </div>
              </div>

              {isLoadingAudio ? (
                <div className="flex items-center justify-center gap-3 py-6 text-neutral-400 text-xs font-bold">
                  <div className="w-4 h-4 border-2 border-[#F5C518] border-t-transparent rounded-full animate-spin" />
                  Analyzing audio streams & dubbing tracks...
                </div>
              ) : audioData ? (
                <div>
                  {/* TAB 1: MOVIEZWIKI PLAYER AUDIO */}
                  {audioTab === "moviezwiki" && (
                    <div className="flex flex-col gap-3">
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                        {audioData.moviezWikiTracks?.map((track: any, idx: number) => (
                          <div 
                            key={idx}
                            className="bg-black/40 border border-neutral-800 hover:border-neutral-700 rounded-xl p-3 flex items-center justify-between transition-all"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span className="text-xl leading-none shrink-0">{track.flag}</span>
                              <div className="min-w-0">
                                <p className="text-xs font-bold text-white truncate flex items-center gap-1.5">
                                  {track.language}
                                  <span className="text-[10px] text-[#F5C518] font-semibold">({track.label})</span>
                                </p>
                                <p className="text-[10px] text-neutral-400 truncate">{track.note}</p>
                              </div>
                            </div>
                            <span className="text-[9px] font-black uppercase px-2 py-0.5 rounded bg-neutral-900 border border-neutral-700 text-emerald-400 shrink-0 ml-2">
                              {track.badge}
                            </span>
                          </div>
                        ))}
                      </div>

                      <div className="p-2.5 rounded-xl bg-black/40 border border-neutral-800 text-[11px] text-neutral-400 flex items-center justify-between gap-3 flex-wrap">
                        <div className="flex items-center gap-2">
                          <span className="text-amber-400 text-xs">💡</span>
                          <span>
                            <strong className="text-white">To change voice:</strong> In the video player, select <span className="text-[#F5C518] font-bold">Server 1 (OllyEmbed)</span> for Hindi/dual audio or use the embed&apos;s settings icon.
                          </span>
                        </div>
                        <span className="text-[10px] font-semibold text-neutral-500">
                          Voice Tracks Only • Subtitles Managed Separately
                        </span>
                      </div>
                    </div>
                  )}

                  {/* TAB 2: GLOBAL STREAMING PLATFORMS (OTT) */}
                  {audioTab === "ott" && (
                    <div className="flex flex-col gap-3">
                      <div className="flex flex-wrap items-center gap-2">
                        {/* Original Language Chip */}
                        {audioData.originalLanguage && (
                          <div className="bg-[#F5C518]/10 border border-[#F5C518]/40 text-[#F5C518] px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-2 shadow-sm">
                            <span className="text-base leading-none">{audioData.originalLanguage.flag}</span>
                            <span>{audioData.originalLanguage.name}</span>
                            <span className="text-[9px] uppercase px-1.5 py-0.5 rounded bg-[#F5C518] text-black font-black">
                              Original Voice
                            </span>
                          </div>
                        )}

                        {/* Top Popular Dubs (Clean and uncluttered) */}
                        {(audioData.popularDubs || audioData.streamingDubs || [])
                          .map((dub: any) => (
                            <div 
                              key={dub.code}
                              className="bg-black/50 hover:bg-neutral-800/80 border border-neutral-800 hover:border-neutral-600 text-neutral-200 px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-2 transition-all shadow-sm"
                            >
                              <span className="text-base leading-none">{dub.flag}</span>
                              <span>{dub.name}</span>
                              <span className="text-[9px] uppercase px-1.5 py-0.5 rounded bg-neutral-900 text-emerald-400 font-extrabold border border-emerald-500/20">
                                Dub
                              </span>
                            </div>
                          ))}

                        {/* Show More Dubs Toggle if extra regional dubs exist */}
                        {audioData.otherDubs && audioData.otherDubs.length > 0 && !showAllDubs && (
                          <button
                            onClick={() => setShowAllDubs(true)}
                            className="bg-neutral-900 hover:bg-neutral-800 border border-dashed border-neutral-700 text-neutral-400 hover:text-white px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5"
                          >
                            <span>+ {audioData.otherDubs.length} More Dubs</span>
                            <ChevronDown className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>

                      {/* Expanded Extended Dubs Grid */}
                      {showAllDubs && audioData.otherDubs && audioData.otherDubs.length > 0 && (
                        <div className="mt-2 p-3 bg-black/40 border border-neutral-800/80 rounded-2xl flex flex-col gap-2 animate-in fade-in duration-200">
                          <div className="flex items-center justify-between text-[11px] text-neutral-400 font-bold border-b border-neutral-800/80 pb-2">
                            <span>Extended International Dubs ({audioData.otherDubs.length})</span>
                            <button
                              onClick={() => setShowAllDubs(false)}
                              className="text-[#F5C518] hover:underline flex items-center gap-1"
                            >
                              <span>Hide</span>
                              <ChevronUp className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <div className="flex flex-wrap gap-2 max-h-40 overflow-y-auto pr-1 custom-scrollbar">
                            {audioData.otherDubs.map((dub: any) => (
                              <div 
                                key={dub.code}
                                className="bg-neutral-900/80 border border-neutral-800 text-neutral-300 px-2.5 py-1 rounded-lg text-xs flex items-center gap-1.5"
                              >
                                <span>{dub.flag}</span>
                                <span>{dub.name}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      <div className="p-2.5 rounded-xl bg-black/40 border border-neutral-800 text-[11px] text-neutral-400 flex items-center justify-between gap-2 flex-wrap">
                        <span className="flex items-center gap-1.5">
                          <span>🌐</span>
                          <span>Available on <strong>Netflix, Prime Video, Disney+, Apple TV+</strong> (region-dependent).</span>
                        </span>
                        <span className="text-[10px] text-amber-400/90 font-medium">
                          Strictly Voice Dubbing • Subtitles are separate
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-neutral-500 text-xs italic p-4 text-center">
                  Language and dubbing metadata unavailable for this title.
                </div>
              )}
            </div>
          </div>

          {/* Top Cast Section */}
          <div className="px-6 md:px-12 pb-8">
            <div className="flex items-center gap-4 mb-5">
              <h3 className="text-xl font-bold text-white">Top Cast</h3>
              <div className="h-px bg-neutral-800 flex-1" />
            </div>

            {isLoadingCast ? (
               <div className="flex items-center gap-3 text-neutral-500 font-bold justify-center bg-neutral-900/40 rounded-xl border border-neutral-800 p-6">
                 <div className="w-4 h-4 border-2 border-[#F5C518] border-t-transparent rounded-full animate-spin" /> 
                 Extracting Cast Roster...
               </div>
            ) : cast.length > 0 ? (
               <div className="flex overflow-x-auto gap-4 md:gap-6 pb-2 scrollbar-hide snap-x">
                 {cast.map(c => (
                   <button 
                     key={c.id} 
                     onClick={() => setSelectedActorId(c.id)}
                     className="flex-shrink-0 w-24 snap-start group/cast flex flex-col items-center bg-transparent focus:outline-none"
                   >
                     <div className="w-20 h-20 md:w-24 md:h-24 rounded-full overflow-hidden bg-neutral-800 border-2 border-transparent group-hover/cast:border-[#F5C518] transition-all duration-300 shadow-xl mb-3">
                       {c.profile_path ? (
                         <img src={`${THUMB_BASE_URL}${c.profile_path}`} className="w-full h-full object-cover group-hover/cast:scale-110 transition-transform duration-500" alt={c.name} />
                       ) : (
                         <div className="w-full h-full flex flex-col items-center justify-center text-neutral-600 text-xs bg-neutral-900 font-medium">No Photo</div>
                       )}
                     </div>
                     <p className="text-white text-xs font-bold text-center w-full leading-tight mb-1 group-hover/cast:text-[#F5C518] transition-colors">{c.name}</p>
                     <p className="text-neutral-500 text-[10px] font-medium text-center w-full line-clamp-2">{c.character}</p>
                   </button>
                 ))}
               </div>
            ) : (
               <p className="text-neutral-500 text-sm italic">No cast information available.</p>
            )}
          </div>

          {/* Collapsible Reviews Section */}
          <div className={`overflow-hidden transition-all duration-500 ease-in-out ${showReviews ? "max-h-[800px] opacity-100" : "max-h-0 opacity-0"}`}>
            <div className="px-6 md:px-12 pb-8 py-8 relative">
              <div className="absolute top-0 left-12 right-12 h-px bg-gradient-to-r from-transparent via-white/10 to-transparent" />
              <div className="flex items-center gap-4 mb-6">
                <h3 className="text-2xl font-black text-white flex items-center gap-2">
                  <MessageCircle className="w-6 h-6 text-[#F5C518]" /> Audience Reviews
                </h3>
                <div className="h-px bg-neutral-800 flex-1" />
              </div>

              {/* Native Comment Input Box */}
              <div className="mb-10 rounded-2xl p-6 shadow-xl relative overflow-hidden">
                {!user && (
                  <div className="absolute inset-0 z-10 backdrop-blur-md bg-black/40 flex flex-col items-center justify-center rounded-2xl">
                    <p className="text-white font-bold mb-3 text-lg">Join the Discussion</p>
                    <a href="/login" className="bg-[#F5C518] text-black px-6 py-2 rounded-lg font-bold hover:scale-105 transition-transform shadow-lg">Login to Review</a>
                  </div>
                )}
                <div className={!user ? "opacity-30 pointer-events-none" : ""}>
                   <div className="flex gap-1 mb-4">
                     {[1,2,3,4,5,6,7,8,9,10].map(star => (
                        <button key={star} onClick={() => setNewCommentRating(star)} onMouseEnter={() => setHoverRating(star)} onMouseLeave={() => setHoverRating(0)} className="group outline-none hover:scale-110 transition-transform">
                          <Star className={`w-6 h-6 transition-colors ${star <= (hoverRating || newCommentRating) ? "fill-[#F5C518] text-[#F5C518]" : "text-neutral-700"}`} />
                        </button>
                     ))}
                   </div>
                   <textarea
                     value={newCommentText}
                     onChange={(e) => setNewCommentText(e.target.value)}
                     placeholder="What did you think about this?"
                     className="w-full bg-neutral-900 border border-neutral-700 rounded-xl p-4 text-white placeholder-neutral-500 focus:outline-none focus:border-[#F5C518] transition-colors resize-none min-h-[100px] shadow-inner"
                   />
                   <div className="mt-4 flex justify-end">
                     <button 
                       onClick={handleSubmitNativeComment}
                       disabled={isSubmittingComment || !newCommentText.trim() || newCommentRating === 0}
                       className="bg-[#F5C518] text-black font-bold px-6 py-2 rounded-lg disabled:opacity-50 transition-all shadow-lg hover:bg-[#d4a810]"
                     >
                       {isSubmittingComment ? "Posting..." : "Post Review"}
                     </button>
                   </div>
                </div>
              </div>

              {isLoadingReviews || isFetchingNative ? (
                 <div className="flex items-center gap-3 text-neutral-500 font-bold p-8 justify-center bg-neutral-900/40 rounded-xl border border-neutral-800">
                   <div className="w-5 h-5 border-2 border-[#F5C518] border-t-transparent rounded-full animate-spin" />
                   Fetching real user opinions...
                 </div>
              ) : (reviews.length > 0 || nativeComments.length > 0) ? (
                 <div className="flex overflow-x-auto gap-6 pb-4 scrollbar-hide snap-x items-stretch">
                   
                   {/* Native Community Reviews (Rendered First) */}
                   {nativeComments.map((nc) => (
                     <div key={nc.id} className="flex-shrink-0 w-[85vw] sm:w-96 snap-start bg-[#121212] border border-[#F5C518]/30 rounded-2xl p-5 md:p-6 shadow-xl relative overflow-hidden flex flex-col max-h-[350px] hover:border-[#F5C518]/60 transition-colors">
                       <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-[#F5C518] to-transparent/10" />
                       
                       <div className="flex justify-between items-start mb-4 relative z-10">
                         <div className="flex items-center gap-3">
                           <Link href={`/u/${nc.userName}`} className="w-10 h-10 rounded-full bg-black border border-[#F5C518]/50 overflow-hidden flex items-center justify-center shrink-0 hover:border-[#F5C518] hover:scale-105 transition-all">
                             {nc.userPhotoURL ? (
                               <img src={nc.userPhotoURL} alt={nc.userName} className="w-full h-full object-cover" onError={(e) => e.currentTarget.style.display = 'none'} />
                             ) : (
                               <User className="w-5 h-5 text-[#F5C518]" />
                             )}
                           </Link>
                           <div>
                             <p className="text-white text-sm font-bold line-clamp-1 flex items-center gap-2">
                               <Link href={`/u/${nc.userName}`} className="hover:text-[#F5C518] hover:underline transition-colors">
                                 {nc.userName}
                               </Link>
                               <span className="text-neutral-500 font-normal text-[10px] whitespace-nowrap">
                                 {nc.createdAt.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })}
                               </span>
                             </p>
                             <p className="text-[#F5C518] text-[10px] font-black tracking-wide uppercase drop-shadow">Community Member</p>
                           </div>
                         </div>
                         <div className="flex items-center gap-2">
                           <div className="flex items-center gap-1 bg-[#F5C518]/10 px-2 py-1 rounded border border-[#F5C518]/30 shrink-0">
                             <Star className="w-3.5 h-3.5 fill-[#F5C518] text-[#F5C518]" />
                             <span className="text-[#F5C518] font-bold text-xs">{nc.rating}/10</span>
                           </div>
                           {/* Owner Delete Button */}
                           {user?.uid === nc.userId && (
                             <button onClick={() => handleDeleteRequest(nc.id)} className="text-neutral-500 hover:text-red-500 hover:bg-red-500/10 p-1.5 rounded-lg transition-colors border border-transparent hover:border-red-500/30">
                               <Trash2 className="w-4 h-4" />
                             </button>
                           )}
                         </div>
                       </div>
                       <div className="text-neutral-100 text-sm leading-relaxed overflow-y-auto pr-2 custom-scrollbar flex-1 font-medium whitespace-pre-wrap">
                         {nc.text}
                       </div>
                     </div>
                   ))}

                   {/* Standard TMDB Reviews */}
                   {reviews.slice(0, visibleReviewsCount).map((r, i) => {
                     const avatarUrl = getAvatarFallback(r.author_details?.avatar_path);
                     const rating = r.author_details?.rating;
                     return (
                       <div key={i} className="flex-shrink-0 w-[85vw] sm:w-96 snap-start bg-[#1a1a1a] border border-neutral-800 rounded-2xl p-5 md:p-6 shadow-xl hover:border-neutral-700 transition-colors flex flex-col max-h-[350px]">
                         <div className="flex justify-between items-start mb-4">
                           <div className="flex items-center gap-3">
                             <div className="w-10 h-10 rounded-full bg-neutral-800 border-2 border-[#F5C518]/50 overflow-hidden flex items-center justify-center shrink-0">
                               {avatarUrl ? (
                                 <img src={avatarUrl} alt={r.author} className="w-full h-full object-cover" onError={(e) => e.currentTarget.style.display = 'none'} />
                               ) : (
                                 <User className="w-5 h-5 text-neutral-500" />
                               )}
                             </div>
                             <div>
                               <p className="text-white text-sm font-bold line-clamp-1">{r.author}</p>
                               <p className="text-neutral-500 text-[10px] font-medium tracking-wide uppercase">TMDB Member</p>
                             </div>
                           </div>
                           {rating && (
                             <div className="flex items-center gap-1 bg-[#F5C518]/10 px-2 py-1 rounded border border-[#F5C518]/20 shrink-0">
                               <Star className="w-3.5 h-3.5 fill-[#F5C518] text-[#F5C518]" />
                               <span className="text-[#F5C518] font-bold text-xs">{rating}/10</span>
                             </div>
                           )}
                         </div>
                         <div className="text-neutral-300 text-sm leading-relaxed overflow-y-auto pr-2 custom-scrollbar flex-1 font-light italic">
                           "{r.content.replace(/_|-|\*/g, '')}"
                         </div>
                       </div>
                     );
                   })}
                   
                   {visibleReviewsCount < reviews.length && (
                     <div 
                       onClick={() => setVisibleReviewsCount(prev => prev + 5)}
                       className="flex-shrink-0 w-80 sm:w-96 snap-start flex flex-col items-center justify-center p-6 bg-[#1a1a1a]/50 border-2 border-dashed border-neutral-800 rounded-2xl cursor-pointer hover:bg-neutral-800/50 hover:border-[#F5C518]/50 transition-all group"
                     >
                       <div className="w-12 h-12 rounded-full bg-[#141414] border border-neutral-700 flex items-center justify-center mb-3 group-hover:border-[#F5C518] transition-colors">
                          <MessageCircle className="w-5 h-5 text-neutral-400 group-hover:text-[#F5C518] transition-colors" />
                       </div>
                       <span className="text-white font-bold text-lg mb-1 group-hover:text-[#F5C518] transition-colors">Read More</span>
                       <span className="text-neutral-500 text-xs font-semibold">{reviews.length - visibleReviewsCount} remaining comments</span>
                     </div>
                   )}
                 </div>
              ) : (
                 <div className="text-neutral-500 italic bg-neutral-900/40 border border-neutral-800 rounded-xl p-8 text-center text-sm font-medium">
                   Be the first to review this!
                 </div>
              )}
            </div>
          </div>

          {/* TV Shows Exclusive: Season & Episode Browser */}
          {isTV && (
            <div className="px-4 sm:px-6 md:px-12 pb-8 md:pb-12 pt-0">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
                <div className="flex items-center gap-2.5 min-w-0">
                  <h3 className="text-lg sm:text-xl md:text-2xl font-black text-white whitespace-nowrap">
                    Episodes &amp; Seasons
                  </h3>
                  {selectedSeasonNumber !== null && (
                    <span className="shrink-0 whitespace-nowrap text-[10px] sm:text-[11px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full bg-[#F5C518]/15 border border-[#F5C518]/30 text-[#F5C518]">
                      Season {String(selectedSeasonNumber).padStart(2, "0")}
                    </span>
                  )}
                  <div className="hidden sm:block h-px bg-white/10 flex-1" />
                </div>

                {selectedSeasonNumber !== null && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedSeasonNumber(null);
                      setSeasonEpisodesError(null);
                    }}
                    className="self-start sm:self-auto shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-white/[0.06] hover:bg-white/15 border border-white/15 text-xs font-bold text-white transition-colors cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>All Seasons</span>
                  </button>
                )}
              </div>

              {isLoadingSeasons ? (
                <div className="flex items-center gap-3 text-neutral-500 font-bold p-8 justify-center bg-neutral-900/40 rounded-2xl border border-white/10">
                  <div className="w-5 h-5 border-2 border-[#F5C518] border-t-transparent rounded-full animate-spin" />
                  Extracting Season Data...
                </div>
              ) : tvSeasons.length > 0 ? (
                selectedSeasonNumber === null ? (
                  /* SEASON CARDS GRID — Click any season to open its episode list */
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                    {tvSeasons.map((season) => (
                      <button
                        key={season.id}
                        type="button"
                        onClick={() => void handleSelectSeason(season.season_number)}
                        className="group relative bg-white/[0.03] hover:bg-white/[0.06] rounded-2xl overflow-hidden border border-white/10 hover:border-[#F5C518]/60 transition-all duration-200 shadow-lg flex flex-col text-left cursor-pointer hover:-translate-y-0.5"
                      >
                        <div className="relative w-full aspect-video bg-black flex items-center justify-center overflow-hidden">
                          {season.poster_path ? (
                            <img
                              src={`${THUMB_BASE_URL}${season.poster_path}`}
                              className="w-full h-full object-cover object-[50%_20%] opacity-75 group-hover:scale-105 group-hover:opacity-55 transition-all duration-300"
                              alt={season.name}
                            />
                          ) : (
                            <div className="text-neutral-600 font-bold text-sm">
                              Season {season.season_number}
                            </div>
                          )}

                          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent" />

                          <div className="absolute inset-0 m-auto w-12 h-12 bg-black/55 group-hover:bg-[#F5C518] text-white group-hover:text-black backdrop-blur-md border border-white/20 group-hover:border-[#F5C518] rounded-full flex items-center justify-center transition-all duration-200 group-hover:scale-110 z-10 shadow-[0_0_24px_rgba(0,0,0,0.65)]">
                            <Play className="w-5 h-5 fill-current ml-0.5" />
                          </div>

                          <span className="absolute bottom-3 left-3 px-2.5 py-0.5 rounded-lg bg-black/75 border border-white/15 text-[10px] font-black uppercase tracking-wider text-[#F5C518]">
                            {season.episode_count} Episodes
                          </span>
                        </div>
                        <div className="p-4 flex-1 flex flex-col justify-between w-full">
                          <div>
                            <div className="flex items-center justify-between gap-2 mb-1">
                              <h4 className="font-black text-white group-hover:text-[#F5C518] transition-colors text-base">
                                {season.name}
                              </h4>
                              <span className="text-[11px] font-semibold text-neutral-400">
                                {season.air_date ? season.air_date.split("-")[0] : "TBA"}
                              </span>
                            </div>
                            {season.overview && (
                              <p className="text-neutral-400 text-xs line-clamp-2 leading-relaxed mt-1.5">
                                {season.overview}
                              </p>
                            )}
                          </div>
                          <span className="mt-3 text-[11px] font-bold text-[#F5C518] opacity-90 group-hover:underline">
                            Browse &amp; play episodes →
                          </span>
                        </div>
                      </button>
                    ))}
                  </div>
                ) : (
                  /* EPISODE LIST VIEW — Click any episode to open direct player */
                  <div className="space-y-4">
                    {/* Quick Season Switcher Pills */}
                    <div className="flex items-center gap-2 overflow-x-auto scrollbar-hide pb-1">
                      {tvSeasons.map((season) => {
                        const isActive = season.season_number === selectedSeasonNumber;
                        return (
                          <button
                            key={season.id}
                            type="button"
                            onClick={() => void handleSelectSeason(season.season_number)}
                            className={`shrink-0 px-3.5 py-1.5 rounded-xl text-xs font-black transition-colors border cursor-pointer ${
                              isActive
                                ? "bg-[#F5C518] text-black border-[#F5C518]"
                                : "bg-white/[0.04] hover:bg-white/10 text-neutral-300 border-white/10"
                            }`}
                          >
                            S{String(season.season_number).padStart(2, "0")}
                          </button>
                        );
                      })}
                    </div>

                    {isLoadingSeasonEpisodes ? (
                      <div className="space-y-3 animate-pulse">
                        {[0, 1, 2, 3].map((idx) => (
                          <div
                            key={idx}
                            className="flex flex-col sm:flex-row gap-4 p-3 rounded-2xl bg-white/[0.03] border border-white/[0.08]"
                          >
                            <div className="w-full sm:w-44 aspect-video rounded-xl bg-white/[0.07] shrink-0" />
                            <div className="flex-1 space-y-2.5 py-1">
                              <div className="h-4 w-48 rounded bg-white/10" />
                              <div className="h-3 w-28 rounded bg-white/[0.06]" />
                              <div className="h-3 w-full rounded bg-white/[0.06]" />
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : seasonEpisodesError ? (
                      <div className="rounded-2xl bg-rose-500/10 border border-rose-500/30 p-5 text-center space-y-3">
                        <p className="text-xs text-rose-200 font-semibold">{seasonEpisodesError}</p>
                        <div className="flex flex-wrap items-center justify-center gap-2.5">
                          <button
                            type="button"
                            onClick={() => void handleSelectSeason(selectedSeasonNumber)}
                            className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold border border-white/15 cursor-pointer transition-colors"
                          >
                            Retry
                          </button>
                          <Link
                            href={`/watch/tv/${movie.id}?season=${selectedSeasonNumber}&episode=1`}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#F5C518] hover:bg-yellow-400 text-black text-xs font-black transition-colors"
                          >
                            <Play className="w-3.5 h-3.5 fill-black" />
                            <span>Play S{String(selectedSeasonNumber).padStart(2, "0")}E01</span>
                          </Link>
                        </div>
                      </div>
                    ) : (seasonEpisodesMap[selectedSeasonNumber] || []).length > 0 ? (
                      <div className="space-y-3 max-h-[540px] overflow-y-auto pr-1 custom-scrollbar">
                        {(seasonEpisodesMap[selectedSeasonNumber] || []).map((ep) => (
                          <Link
                            key={ep.episode_number}
                            href={`/watch/tv/${movie.id}?season=${selectedSeasonNumber}&episode=${ep.episode_number}`}
                            className="group flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5 sm:gap-4 p-3 rounded-2xl bg-white/[0.03] hover:bg-white/[0.07] border border-white/[0.08] hover:border-[#F5C518]/60 transition-all shadow-md"
                          >
                            {/* Episode Thumbnail */}
                            <div className="relative w-full sm:w-44 aspect-video rounded-xl overflow-hidden bg-black border border-white/10 shrink-0">
                              {ep.still_path ? (
                                <img
                                  src={`https://image.tmdb.org/t/p/w300${ep.still_path}`}
                                  alt={ep.name}
                                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                  loading="lazy"
                                />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center text-neutral-600">
                                  <Tv className="w-6 h-6" />
                                </div>
                              )}
                              <div className="absolute inset-0 bg-black/25 group-hover:bg-black/45 transition-colors flex items-center justify-center">
                                <div className="w-10 h-10 rounded-full bg-black/65 group-hover:bg-[#F5C518] text-white group-hover:text-black border border-white/25 group-hover:border-[#F5C518] flex items-center justify-center transition-all group-hover:scale-110">
                                  <Play className="w-4 h-4 fill-current ml-0.5" />
                                </div>
                              </div>
                              <span className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-black/80 border border-white/15 text-[10px] font-black text-[#F5C518]">
                                E{String(ep.episode_number).padStart(2, "0")}
                              </span>
                            </div>

                            {/* Episode Info */}
                            <div className="flex-1 min-w-0 space-y-1.5">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <h4 className="text-sm sm:text-base font-black text-white group-hover:text-[#F5C518] transition-colors truncate">
                                  {ep.episode_number}. {ep.name}
                                </h4>
                                <div className="flex items-center gap-2.5 text-[11px] font-semibold text-neutral-400 shrink-0">
                                  {ep.runtime ? (
                                    <span className="inline-flex items-center gap-1">
                                      <Clock className="w-3 h-3 text-[#F5C518]" />
                                      {ep.runtime}m
                                    </span>
                                  ) : null}
                                  {ep.air_date && (
                                    <span>{ep.air_date}</span>
                                  )}
                                </div>
                              </div>

                              <p className="text-xs text-neutral-300/90 leading-relaxed line-clamp-2">
                                {ep.overview || "No description available for this episode."}
                              </p>
                            </div>
                          </Link>
                        ))}
                      </div>
                    ) : (
                      <div className="text-neutral-400 italic bg-white/[0.03] border border-white/10 rounded-2xl p-6 text-center text-sm">
                        No episodes found for Season {selectedSeasonNumber}.
                      </div>
                    )}
                  </div>
                )
              ) : (
                <div className="text-neutral-500 italic">Could not fetch season data.</div>
              )}
            </div>
          )}

          {/* Similar Media Section - Placed properly INSIDE the scroll view container */}
          <div className="p-6 md:p-12 relative z-20">
            <div className="absolute top-0 left-12 right-12 h-px bg-gradient-to-r from-transparent via-white/10 to-transparent" />
            <div className="flex items-center gap-3 mb-6">
              <h3 className="text-xl md:text-2xl font-black text-white">More Like This</h3>
              {movie.original_language && movie.original_language !== "en" && (
                <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full bg-[#F5C518]/15 border border-[#F5C518]/30 text-[#F5C518]">
                  {movie.original_language.toUpperCase()} Genre Picks
                </span>
              )}
              <div className="h-px bg-white/10 flex-1" />
            </div>

            {isLoadingSimilar ? (
              <div className="flex items-center gap-3 text-neutral-500 font-bold p-8 justify-center bg-neutral-900/40 rounded-xl border border-neutral-800">
                <div className="w-5 h-5 border-2 border-[#F5C518] border-t-transparent rounded-full animate-spin" />
                Finding similar titles...
              </div>
            ) : similarMedia.length > 0 ? (
              <div className="flex flex-col items-center">
                <div className="grid grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 gap-4 md:gap-6 pb-2 w-full">
                  {similarMedia.map((media) => (
                    <MovieCard key={media.id} movie={media} />
                  ))}
                </div>
                {hasMoreSimilar && (
                  <button 
                    onClick={loadMoreSimilar}
                    disabled={isLoadingMoreSimilar}
                    className="mt-8 mb-4 bg-neutral-900 border border-neutral-700 hover:border-[#F5C518] hover:text-[#F5C518] text-neutral-300 px-8 py-3 rounded-xl font-bold transition-all shadow-lg hover:shadow-[0_0_15px_rgba(245,197,24,0.3)] flex items-center justify-center min-w-[250px]"
                  >
                    {isLoadingMoreSimilar ? (
                      <div className="w-5 h-5 border-2 border-[#F5C518] border-t-transparent rounded-full animate-spin" />
                    ) : (
                      "Load More Suggestions"
                    )}
                  </button>
                )}
              </div>
            ) : (
              <div className="text-neutral-500 italic bg-neutral-900/40 border border-neutral-800 rounded-xl p-8 text-center text-sm font-medium">
                No similar media currently available.
              </div>
            )}
          </div>

          </div>
        </div>
      </div>

      {/* Embedded Main Trailer Modal */}
      {showMainTrailer && mainTrailerKey && (
        <div className="fixed inset-0 z-[10020] flex items-center justify-center bg-black/95 p-4 md:p-12">
          <div className="relative w-full max-w-5xl aspect-video bg-black rounded-xl overflow-hidden shadow-[0_0_50px_rgba(0,0,0,1)] border border-neutral-800">
            <button 
              data-modal-close
              aria-label="Close"
              onClick={() => setShowMainTrailer(false)} 
              className="absolute top-4 right-4 z-10 text-white bg-black/50 hover:bg-neutral-800 rounded-full w-10 h-10 flex items-center justify-center transition-colors border border-neutral-700"
            >
              <X className="w-6 h-6" />
            </button>
            <iframe
              width="100%"
              height="100%"
              src={`https://www.youtube.com/embed/${mainTrailerKey}?autoplay=1&controls=1`}
              title="YouTube Trailer"
              frameBorder="0"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            ></iframe>
          </div>
        </div>
      )}

      <AISummaryModal 
        isOpen={showAIModal}
        onClose={() => setShowAIModal(false)}
        summary={aiSummary}
        title={title}
        isLoading={isLoadingAction}
      />

      {/* Embedded Actor Modal */}
      {selectedActorId && (
        <ActorModal personId={selectedActorId} onClose={() => setSelectedActorId(null)} />
      )}

      {/* Delete Confirmation Modal */}
      {commentToDelete && (
        <div className="fixed inset-0 z-[10030] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="bg-[#1a1a1a] border border-neutral-800 rounded-2xl p-6 md:p-8 max-w-sm w-full text-center shadow-2xl animate-in zoom-in-95 duration-200">
            <Trash2 className="w-12 h-12 text-red-500 mx-auto mb-4 drop-shadow-[0_0_15px_rgba(220,38,38,0.5)]" />
            <h3 className="text-2xl font-black text-white mb-2 tracking-tight">Delete Review?</h3>
            <p className="text-neutral-400 text-sm mb-8 font-medium">This action cannot be undone. Are you sure you want to permanently obliterate this comment?</p>
            <div className="flex gap-4 w-full">
              <button 
                onClick={() => setCommentToDelete(null)}
                className="flex-1 bg-neutral-800 hover:bg-neutral-700 text-white py-3 rounded-xl font-bold transition-colors border border-neutral-700"
              >
                Cancel
              </button>
              <button 
                onClick={confirmDeleteComment}
                className="flex-1 bg-red-600 hover:bg-red-500 text-white py-3 rounded-xl font-bold transition-all shadow-[0_0_20px_rgba(220,38,38,0.3)] hover:shadow-[0_0_25px_rgba(220,38,38,0.6)]"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </>,
    document.body
  );
}
