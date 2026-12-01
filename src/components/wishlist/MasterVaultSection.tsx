"use client";

import Link from "next/link";
import { motion, AnimatePresence, Variants } from "framer-motion";
import {
  Film,
  Tv,
  User,
  Search,
  X,
  Heart,
  Sparkles,
  ArrowRight,
  Star,
  Play,
  ListPlus,
  Trash2,
  SlidersHorizontal,
  SearchX,
  Compass,
} from "lucide-react";
import MovieCard from "@/components/MovieCard";
import PersonCard from "@/components/PersonCard";
import MWPosterImage from "@/components/MWPosterImage";
import { getGenreNames } from "@/lib/genres";
import {
  MediaFilterType,
  SortOption,
  ViewMode,
  VaultStats,
  WishlistItem,
  isPersonItem,
  isTVItem,
  getItemTitle,
  getItemYear,
  getWatchHref,
  getTmdbImageUrl,
  filterWishlistItems,
} from "./wishlistHelpers";

const gridContainer: Variants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.045 },
  },
};

const cardItem: Variants = {
  hidden: { opacity: 0, y: 18, scale: 0.96 },
  show: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { type: "spring", stiffness: 160, damping: 18 },
  },
};

interface MasterVaultSectionProps {
  wishlist: WishlistItem[];
  stats: VaultStats;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  mediaFilter: MediaFilterType;
  onMediaFilterChange: (f: MediaFilterType) => void;
  selectedGenreId: number | null;
  onGenreChange: (id: number | null) => void;
  sortBy: SortOption;
  onSortChange: (s: SortOption) => void;
  viewMode: ViewMode;
  onToggleWishlist: (item: WishlistItem) => Promise<void>;
  onAssignToList: (item: WishlistItem) => void;
}

export default function MasterVaultSection({
  wishlist,
  stats,
  searchQuery,
  onSearchChange,
  mediaFilter,
  onMediaFilterChange,
  selectedGenreId,
  onGenreChange,
  sortBy,
  onSortChange,
  viewMode,
  onToggleWishlist,
  onAssignToList,
}: MasterVaultSectionProps) {
  if (wishlist.length === 0) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.97 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.45 }}
        className="flex flex-col items-center justify-center text-center py-24 sm:py-32 px-6 bg-gradient-to-b from-[#121218]/90 to-[#09090c] rounded-[2.5rem] border border-white/[0.08] shadow-2xl relative overflow-hidden"
      >
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="w-[26rem] h-[26rem] bg-[#F5C518]/[0.06] rounded-full blur-[110px]" />
        </div>

        <motion.div
          animate={{ y: [0, -10, 0] }}
          transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
          className="relative z-10 mb-8"
        >
          <div className="w-24 h-24 rounded-3xl bg-neutral-900/90 border border-white/10 flex items-center justify-center shadow-[0_20px_50px_rgba(0,0,0,0.8)]">
            <Heart className="w-11 h-11 text-neutral-600" />
          </div>
          <div className="absolute -top-2 -right-2 p-2 bg-[#16161d] rounded-full border border-[#F5C518]/40 shadow-lg">
            <Sparkles className="w-4 h-4 text-[#F5C518]" />
          </div>
        </motion.div>

        <h2 className="text-3xl sm:text-5xl font-black text-white mb-4 relative z-10 tracking-tight">
          Your Cinema Vault Awaits
        </h2>
        <p className="text-neutral-400 text-sm sm:text-lg mb-10 max-w-lg relative z-10 leading-relaxed">
          Start curating your personal collection. Save movies, TV series, or favorite actors anywhere on MoviezWiki and access them instantly here.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-4 relative z-10">
          <Link
            href="/"
            className="group inline-flex items-center gap-2.5 bg-[#F5C518] text-black font-black py-3.5 px-8 rounded-full hover:bg-yellow-400 hover:scale-[1.03] transition-all shadow-[0_0_35px_rgba(245,197,24,0.25)]"
          >
            <span>Explore Top Titles</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </Link>
          <Link
            href="/country"
            className="inline-flex items-center gap-2 bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-white font-bold py-3.5 px-7 rounded-full transition-all"
          >
            <Compass className="w-4 h-4 text-[#F5C518]" />
            <span>Global Atlas</span>
          </Link>
        </div>
      </motion.div>
    );
  }

  const filteredItems = filterWishlistItems(
    wishlist,
    searchQuery,
    mediaFilter,
    selectedGenreId,
    sortBy
  );

  const filteredMedia = filteredItems.filter((item) => !isPersonItem(item));
  const filteredPeople = filteredItems.filter((item) => isPersonItem(item));

  const hasActiveFilters =
    searchQuery.trim().length > 0 ||
    mediaFilter !== "all" ||
    selectedGenreId !== null ||
    sortBy !== "recent";

  const resetFilters = () => {
    onSearchChange("");
    onMediaFilterChange("all");
    onGenreChange(null);
    onSortChange("recent");
  };

  const mediaCategories: { id: MediaFilterType; label: string; count: number }[] = [
    { id: "all", label: "All", count: wishlist.length },
    { id: "movie", label: "Movies", count: stats.moviesCount },
    { id: "tv", label: "TV Series", count: stats.tvCount },
    { id: "person", label: "Cast & Crew", count: stats.peopleCount },
  ];

  return (
    <div className="flex flex-col gap-8 pb-24">
      {/* Filter & Search Command Deck */}
      <div className="rounded-3xl bg-[#0e0e13]/90 border border-white/[0.08] p-4 sm:p-5 backdrop-blur-2xl shadow-xl flex flex-col gap-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          {/* Search Input */}
          <div className="relative flex-1 max-w-xl">
            <Search className="w-4 h-4 text-neutral-500 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Filter saved titles, genres, or actors..."
              className="w-full bg-black/50 border border-white/10 focus:border-[#F5C518]/60 rounded-2xl pl-11 pr-10 py-2.5 text-sm text-white placeholder-neutral-500 focus:outline-none transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-white p-1 rounded-full"
                title="Clear search"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Media Filter Tabs & Sort */}
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex flex-wrap items-center gap-1.5 bg-black/40 p-1 rounded-2xl border border-white/[0.06]">
              {mediaCategories.map((cat) => {
                const active = mediaFilter === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      onMediaFilterChange(cat.id);
                      if (cat.id === "person") onGenreChange(null);
                    }}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                      active
                        ? "bg-white text-black shadow-md"
                        : "text-neutral-400 hover:text-white hover:bg-white/[0.04]"
                    }`}
                  >
                    <span>{cat.label}</span>
                    <span
                      className={`text-[10px] px-1.5 py-0.5 rounded-md font-black ${
                        active
                          ? "bg-black/10 text-black"
                          : "bg-white/[0.06] text-neutral-500"
                      }`}
                    >
                      {cat.count}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Sort Control */}
            <div className="flex items-center gap-2 bg-black/40 border border-white/10 rounded-2xl px-3 py-1.5">
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#F5C518] shrink-0" />
              <select
                value={sortBy}
                onChange={(e) => onSortChange(e.target.value as SortOption)}
                aria-label="Sort saved items"
                className="bg-transparent text-xs font-bold text-neutral-200 focus:outline-none cursor-pointer pr-1"
              >
                <option value="recent" className="bg-[#121216] text-white">
                  Default Order
                </option>
                <option value="rating" className="bg-[#121216] text-white">
                  Highest Rated
                </option>
                <option value="title" className="bg-[#121216] text-white">
                  Title (A–Z)
                </option>
                <option value="year" className="bg-[#121216] text-white">
                  Newest Release
                </option>
              </select>
            </div>
          </div>
        </div>

        {/* Dynamic Genre Filter Strip */}
        {mediaFilter !== "person" && stats.availableGenres.length > 0 && (
          <div className="flex items-center gap-2 overflow-x-auto pb-1 pt-2 border-t border-white/[0.06] scrollbar-hide smooth-scroll-x">
            <button
              type="button"
              onClick={() => onGenreChange(null)}
              className={`px-3 py-1 rounded-full text-[11px] font-bold whitespace-nowrap transition-all border cursor-pointer ${
                selectedGenreId === null
                  ? "bg-[#F5C518]/15 border-[#F5C518]/50 text-[#F5C518]"
                  : "bg-white/[0.03] border-white/[0.07] text-neutral-400 hover:text-white"
              }`}
            >
              All Genres
            </button>
            {stats.availableGenres.map((genre) => {
              const active = selectedGenreId === genre.id;
              return (
                <button
                  key={genre.id}
                  type="button"
                  onClick={() =>
                    onGenreChange(active ? null : genre.id)
                  }
                  className={`px-3 py-1 rounded-full text-[11px] font-bold whitespace-nowrap transition-all border cursor-pointer inline-flex items-center gap-1.5 ${
                    active
                      ? "bg-[#F5C518] border-[#F5C518] text-black shadow-[0_0_14px_rgba(245,197,24,0.3)]"
                      : "bg-white/[0.03] border-white/[0.07] text-neutral-400 hover:text-white hover:border-white/20"
                  }`}
                >
                  <span>{genre.name}</span>
                  <span
                    className={`text-[9px] font-black ${
                      active ? "text-black/70" : "text-neutral-600"
                    }`}
                  >
                    {genre.count}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Results Content */}
      <AnimatePresence mode="wait">
        {filteredItems.length === 0 ? (
          <motion.div
            key="filtered-empty"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="flex flex-col items-center justify-center py-20 px-6 rounded-3xl bg-[#101015]/70 border border-white/[0.07] text-center"
          >
            <SearchX className="w-12 h-12 text-neutral-600 mb-4" />
            <h3 className="text-xl font-black text-white mb-2">
              No Matches in Your Vault
            </h3>
            <p className="text-sm text-neutral-400 max-w-md mb-6">
              Try adjusting your search query, media filter, or selected genre tag.
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="px-5 py-2.5 rounded-full bg-white text-black font-bold text-xs hover:bg-neutral-200 transition-colors cursor-pointer"
              >
                Reset All Filters
              </button>
            )}
          </motion.div>
        ) : (
          <motion.div
            key={`${viewMode}-${mediaFilter}-${selectedGenreId ?? "all"}-${sortBy}`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="flex flex-col gap-14"
          >
            {/* Saved Movies & TV Series */}
            {filteredMedia.length > 0 && (
              <section>
                <div className="flex items-center justify-between border-b border-white/[0.08] pb-4 mb-7">
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-xl bg-[#F5C518]/10 border border-[#F5C518]/20 text-[#F5C518]">
                      <Film className="w-5 h-5" />
                    </div>
                    <div>
                      <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight">
                        Saved Titles
                      </h2>
                      <p className="text-xs text-neutral-500 font-medium">
                        {filteredMedia.length}{" "}
                        {filteredMedia.length === 1 ? "title" : "titles"} ready to stream
                      </p>
                    </div>
                  </div>
                </div>

                {viewMode === "grid" ? (
                  <motion.div
                    variants={gridContainer}
                    initial="hidden"
                    animate="show"
                    className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-x-4 sm:gap-x-6 gap-y-10"
                  >
                    {filteredMedia.map((movie, idx) => (
                      <motion.div key={movie.id} variants={cardItem}>
                        <MovieCard movie={movie} index={idx} />
                      </motion.div>
                    ))}
                  </motion.div>
                ) : (
                  <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                    {filteredMedia.map((movie) => {
                      const title = getItemTitle(movie);
                      const year = getItemYear(movie);
                      const isTV = isTVItem(movie);
                      const genres = getGenreNames(movie.genre_ids);
                      const rating = Number(movie?.vote_average);
                      const posterUrl = getTmdbImageUrl(movie.poster_path, "w342");

                      return (
                        <div
                          key={movie.id}
                          className="group flex gap-4 p-4 rounded-2xl bg-[#111116]/90 border border-white/[0.08] hover:border-[#F5C518]/40 transition-all shadow-lg"
                        >
                          <Link
                            href={getWatchHref(movie)}
                            className="relative w-20 sm:w-24 aspect-[2/3] rounded-xl overflow-hidden shrink-0 border border-white/10"
                          >
                            <MWPosterImage
                              src={posterUrl}
                              alt={title}
                              title={title}
                              className="group-hover:scale-105 transition-transform duration-300"
                            />
                          </Link>

                          <div className="flex-1 min-w-0 flex flex-col">
                            <div className="flex items-start justify-between gap-2 mb-1.5">
                              <div className="min-w-0">
                                <Link
                                  href={getWatchHref(movie)}
                                  className="text-base sm:text-lg font-black text-white hover:text-[#F5C518] transition-colors line-clamp-1"
                                >
                                  {title}
                                </Link>
                                <div className="flex flex-wrap items-center gap-2 mt-1">
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white/[0.06] text-[10px] font-bold uppercase tracking-wider text-neutral-300">
                                    {isTV ? (
                                      <>
                                        <Tv className="w-2.5 h-2.5 text-indigo-400" />
                                        TV Series
                                      </>
                                    ) : (
                                      <>
                                        <Film className="w-2.5 h-2.5 text-[#F5C518]" />
                                        Movie
                                      </>
                                    )}
                                  </span>
                                  {year && (
                                    <span className="text-xs font-semibold text-neutral-500">
                                      {year}
                                    </span>
                                  )}
                                  {Number.isFinite(rating) && rating > 0 && (
                                    <span className="inline-flex items-center gap-1 text-xs font-bold text-[#F5C518]">
                                      <Star className="w-3 h-3 fill-[#F5C518]" />
                                      {rating.toFixed(1)}
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>

                            {genres.length > 0 && (
                              <div className="flex flex-wrap gap-1.5 my-2">
                                {genres.slice(0, 3).map((g) => (
                                  <span
                                    key={g}
                                    className="text-[10px] font-semibold text-neutral-400 bg-black/40 border border-white/[0.07] px-2 py-0.5 rounded-full"
                                  >
                                    {g}
                                  </span>
                                ))}
                              </div>
                            )}

                            <p className="text-xs text-neutral-400 line-clamp-2 leading-relaxed mb-3">
                              {movie.overview || "No synopsis available."}
                            </p>

                            <div className="mt-auto flex flex-wrap items-center gap-2 pt-1">
                              <Link
                                href={getWatchHref(movie)}
                                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-white hover:bg-neutral-200 text-black text-xs font-black transition-colors"
                              >
                                <Play className="w-3 h-3 fill-black" />
                                Watch
                              </Link>
                              <button
                                type="button"
                                onClick={() => onAssignToList(movie)}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/[0.05] hover:bg-[#F5C518]/15 border border-white/10 hover:border-[#F5C518]/40 text-neutral-200 hover:text-[#F5C518] text-xs font-bold transition-colors cursor-pointer"
                              >
                                <ListPlus className="w-3.5 h-3.5" />
                                Add to List
                              </button>
                              <button
                                type="button"
                                onClick={() => onToggleWishlist(movie)}
                                className="ml-auto inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-neutral-500 hover:text-rose-400 hover:bg-rose-500/10 text-xs font-bold transition-colors cursor-pointer"
                                title="Remove from Wishlist"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span className="hidden sm:inline">Remove</span>
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            )}

            {/* Favorite Cast & Crew */}
            {filteredPeople.length > 0 && (
              <section>
                <div className="flex items-center justify-between border-b border-white/[0.08] pb-4 mb-7">
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400">
                      <User className="w-5 h-5" />
                    </div>
                    <div>
                      <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight">
                        Favorite Cast &amp; Crew
                      </h2>
                      <p className="text-xs text-neutral-500 font-medium">
                        {filteredPeople.length}{" "}
                        {filteredPeople.length === 1 ? "person" : "people"} followed in your vault
                      </p>
                    </div>
                  </div>
                </div>

                {viewMode === "grid" ? (
                  <motion.div
                    variants={gridContainer}
                    initial="hidden"
                    animate="show"
                    className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-x-4 sm:gap-x-6 gap-y-10"
                  >
                    {filteredPeople.map((person) => (
                      <motion.div key={person.id} variants={cardItem}>
                        <PersonCard person={person} />
                      </motion.div>
                    ))}
                  </motion.div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {filteredPeople.map((person) => {
                      const imgUrl = getTmdbImageUrl(person.profile_path, "w185");
                      const knownForTitles = Array.isArray(person.known_for)
                        ? person.known_for
                            .map((k) => k.title || k.name)
                            .filter(Boolean)
                            .slice(0, 3)
                        : [];

                      return (
                        <div
                          key={person.id}
                          className="flex items-center gap-4 p-4 rounded-2xl bg-[#111116]/90 border border-white/[0.08] hover:border-rose-500/30 transition-all"
                        >
                          <div className="w-16 h-20 rounded-xl overflow-hidden bg-neutral-900 border border-white/10 shrink-0 flex items-center justify-center">
                            {imgUrl ? (
                              <img
                                src={imgUrl}
                                alt={person.name}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <User className="w-7 h-7 text-neutral-600" />
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <h3 className="text-base font-black text-white truncate">
                              {person.name}
                            </h3>
                            <p className="text-[11px] font-bold uppercase tracking-wider text-rose-400 mt-0.5">
                              {person.known_for_department || "Talent"}
                            </p>
                            {knownForTitles.length > 0 && (
                              <p className="text-xs text-neutral-400 truncate mt-1.5">
                                Known for: {knownForTitles.join(" · ")}
                              </p>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => onToggleWishlist(person)}
                            className="p-2 rounded-xl text-neutral-500 hover:text-rose-400 hover:bg-rose-500/10 transition-colors shrink-0 cursor-pointer"
                            title="Remove from Wishlist"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
