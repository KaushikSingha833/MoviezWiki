"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  LayoutGrid,
  Plus,
  Film,
  Lock,
  Globe,
  Trash2,
  ArrowRight,
  ListPlus,
  Copy,
  Check,
  Search,
  X,
  Sliders,
} from "lucide-react";
import {
  CustomListRecord,
  WishlistProfile,
  WishlistUser,
  getTmdbImageUrl,
  getItemTitle,
} from "./wishlistHelpers";

interface CustomListsSectionProps {
  user: WishlistUser;
  profile: WishlistProfile | null;
  customLists: CustomListRecord[];
  onOpenCreate: () => void;
  onRequestDelete: (list: CustomListRecord) => void;
  onTogglePrivacy: (listId: string, currentIsPrivate: boolean) => void;
  onManageItems: (list: CustomListRecord) => void;
}

export default function CustomListsSection({
  user,
  profile,
  customLists,
  onOpenCreate,
  onRequestDelete,
  onTogglePrivacy,
  onManageItems,
}: CustomListsSectionProps) {
  const [listSearch, setListSearch] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const normalized = listSearch.trim().toLowerCase();
  const visibleLists = customLists.filter((list) => {
    if (!normalized) return true;
    return (
      (list.title || "").toLowerCase().includes(normalized) ||
      (list.description || "").toLowerCase().includes(normalized)
    );
  });

  const handleCopyShareUrl = (listId: string) => {
    const ownerSlug = profile?.username || user.uid;
    const shareUrl = `${window.location.origin}/list/${ownerSlug}/${listId}`;
    navigator.clipboard.writeText(shareUrl);
    setCopiedId(listId);
    setTimeout(() => {
      setCopiedId((prev) => (prev === listId ? null : prev));
    }, 2000);
  };

  return (
    <div className="flex flex-col gap-8 pb-24">
      {/* Header & Search Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/[0.08] pb-6">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-2xl bg-[#F5C518]/10 border border-[#F5C518]/25 text-[#F5C518]">
            <LayoutGrid className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
              Curated Collections
            </h2>
            <p className="text-xs sm:text-sm text-neutral-400 font-medium">
              Build themed shelves with custom shareable URLs and granular privacy controls.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {customLists.length > 0 && (
            <div className="relative flex-1 sm:w-64">
              <Search className="w-4 h-4 text-neutral-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={listSearch}
                onChange={(e) => setListSearch(e.target.value)}
                placeholder="Search collections..."
                className="w-full bg-[#111116] border border-white/10 focus:border-[#F5C518]/60 rounded-xl pl-10 pr-8 py-2.5 text-xs sm:text-sm text-white placeholder-neutral-500 focus:outline-none transition-colors"
              />
              {listSearch && (
                <button
                  type="button"
                  onClick={() => setListSearch("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-500 hover:text-white"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={onOpenCreate}
            className="inline-flex items-center gap-2 bg-[#F5C518] hover:bg-yellow-400 text-black px-5 py-2.5 rounded-xl font-black text-xs sm:text-sm transition-all shadow-[0_0_25px_rgba(245,197,24,0.22)] hover:scale-[1.03] cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Create Collection</span>
          </button>
        </div>
      </div>

      {/* Lists Grid or Empty States */}
      {customLists.length === 0 ? (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col items-center justify-center py-24 px-6 bg-gradient-to-b from-[#121218]/80 to-[#09090c] border border-white/[0.08] rounded-[2.5rem] text-center shadow-2xl"
        >
          <div className="w-20 h-20 rounded-3xl bg-neutral-900 border border-white/10 flex items-center justify-center mb-6 shadow-xl">
            <ListPlus className="w-9 h-9 text-[#F5C518]" />
          </div>
          <h3 className="text-2xl sm:text-3xl font-black text-white mb-3">
            No Custom Collections Yet
          </h3>
          <p className="text-neutral-400 max-w-md text-sm sm:text-base mb-8 leading-relaxed">
            Organize your favorite eras, directors, or weekend marathons into dedicated lists and share them with friends.
          </p>
          <button
            type="button"
            onClick={onOpenCreate}
            className="inline-flex items-center gap-2 bg-[#F5C518] hover:bg-yellow-400 text-black font-black px-7 py-3.5 rounded-full transition-all hover:scale-105 shadow-[0_0_30px_rgba(245,197,24,0.25)] cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Build Your First List</span>
          </button>
        </motion.div>
      ) : visibleLists.length === 0 ? (
        <div className="py-16 text-center rounded-3xl bg-[#101015]/70 border border-white/[0.07]">
          <p className="text-neutral-300 font-bold mb-3">
            No collections match &ldquo;{listSearch}&rdquo;
          </p>
          <button
            type="button"
            onClick={() => setListSearch("")}
            className="text-xs font-bold text-[#F5C518] hover:underline cursor-pointer"
          >
            Clear search
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {visibleLists.map((list, idx) => {
            const items = Array.isArray(list.items) ? list.items : [];
            const previewItems = items.slice(0, 4);
            const ownerSlug = profile?.username || user.uid;
            const listHref = `/list/${ownerSlug}/${list.id}`;
            const isCopied = copiedId === list.id;

            return (
              <motion.div
                key={list.id}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, delay: idx * 0.04 }}
                className="group relative bg-[#111116]/90 backdrop-blur-2xl border border-white/[0.08] hover:border-[#F5C518]/45 rounded-[2rem] flex flex-col overflow-hidden transition-all duration-300 shadow-[0_20px_50px_rgba(0,0,0,0.55)] hover:-translate-y-1"
              >
                {/* Top Poster Collage Cover */}
                <div className="relative h-40 w-full bg-[#09090d] overflow-hidden border-b border-white/[0.06]">
                  {previewItems.length > 0 ? (
                    <div
                      className={`grid h-full w-full gap-0.5 ${
                        previewItems.length === 1
                          ? "grid-cols-1"
                          : previewItems.length === 2
                          ? "grid-cols-2"
                          : previewItems.length === 3
                          ? "grid-cols-3"
                          : "grid-cols-4"
                      }`}
                    >
                      {previewItems.map((item, pIdx) => {
                        const imgSrc = getTmdbImageUrl(
                          item.backdrop_path || item.poster_path || item.profile_path,
                          "w342"
                        );
                        return (
                          <div
                            key={`${list.id}-${item.id ?? pIdx}`}
                            className="relative h-full w-full overflow-hidden bg-neutral-900"
                          >
                            {imgSrc ? (
                              <img
                                src={imgSrc}
                                alt={getItemTitle(item)}
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 opacity-80"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center bg-neutral-900">
                                <Film className="w-5 h-5 text-neutral-700" />
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-neutral-900/90 via-[#121219] to-black">
                      <Film className="w-8 h-8 text-neutral-700 mb-1.5" />
                      <span className="text-[10px] font-bold uppercase tracking-widest text-neutral-600">
                        Empty Shelf
                      </span>
                    </div>
                  )}

                  <div className="absolute inset-0 bg-gradient-to-t from-[#111116] via-[#111116]/35 to-black/30 pointer-events-none" />

                  {/* Top Floating Controls */}
                  <div className="absolute top-3.5 left-3.5 right-3.5 flex items-center justify-between gap-2 z-10">
                    <button
                      type="button"
                      onClick={() => onTogglePrivacy(list.id, !!list.isPrivate)}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider backdrop-blur-xl border transition-all cursor-pointer ${
                        list.isPrivate
                          ? "bg-black/75 border-rose-500/40 text-rose-300 hover:bg-rose-500/20"
                          : "bg-black/75 border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/20"
                      }`}
                      title={list.isPrivate ? "Click to make Public" : "Click to make Private"}
                    >
                      {list.isPrivate ? (
                        <Lock className="w-3 h-3" />
                      ) : (
                        <Globe className="w-3 h-3" />
                      )}
                      <span>{list.isPrivate ? "Private" : "Public"}</span>
                    </button>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleCopyShareUrl(list.id)}
                        className="p-2 rounded-full bg-black/70 hover:bg-white text-neutral-300 hover:text-black border border-white/10 backdrop-blur-xl transition-colors cursor-pointer"
                        title="Copy Share Link"
                      >
                        {isCopied ? (
                          <Check className="w-3.5 h-3.5 text-emerald-500" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => onRequestDelete(list)}
                        className="p-2 rounded-full bg-black/70 hover:bg-rose-500/25 text-neutral-300 hover:text-rose-400 border border-white/10 hover:border-rose-500/40 backdrop-blur-xl transition-colors cursor-pointer"
                        title="Delete List"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Bottom Left Item Count Badge */}
                  <div className="absolute bottom-3 left-4 z-10">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-black/75 border border-white/10 text-[10px] font-black uppercase tracking-wider text-neutral-200 backdrop-blur-md">
                      <Film className="w-3 h-3 text-[#F5C518]" />
                      {items.length} {items.length === 1 ? "Title" : "Titles"}
                    </span>
                  </div>
                </div>

                {/* Body Content */}
                <div className="p-6 flex flex-col flex-1">
                  <h3 className="text-xl font-black text-white group-hover:text-[#F5C518] transition-colors line-clamp-1 mb-2">
                    {list.title}
                  </h3>
                  <p className="text-neutral-400 text-xs sm:text-sm line-clamp-2 min-h-[40px] leading-relaxed mb-6">
                    {list.description || "No curation notes added yet for this collection."}
                  </p>

                  {/* Footer Actions */}
                  <div className="mt-auto flex items-center gap-2.5 pt-4 border-t border-white/[0.06]">
                    <button
                      type="button"
                      onClick={() => onManageItems(list)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-neutral-200 text-xs font-bold transition-colors cursor-pointer"
                    >
                      <Sliders className="w-3.5 h-3.5 text-[#F5C518]" />
                      <span>Manage Titles</span>
                    </button>

                    <Link
                      href={listHref}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-[#F5C518]/15 hover:bg-[#F5C518] border border-[#F5C518]/30 text-[#F5C518] hover:text-black text-xs font-black transition-all group/open"
                    >
                      <span>Open List</span>
                      <ArrowRight className="w-3.5 h-3.5 group-hover/open:translate-x-0.5 transition-transform" />
                    </Link>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}
