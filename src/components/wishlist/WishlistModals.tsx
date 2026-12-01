"use client";

import { useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  FolderHeart,
  X,
  Plus,
  Lock,
  Globe,
  Trash2,
  AlertTriangle,
  Search,
  Check,
  Film,
  Sparkles,
  Play,
  Shuffle,
  Star,
  ListPlus,
} from "lucide-react";
import { slugify } from "@/lib/lists";
import { getGenreNames } from "@/lib/genres";
import {
  CustomListRecord,
  WishlistItem,
  getItemTitle,
  getItemYear,
  getTmdbImageUrl,
  getWatchHref,
  isPersonItem,
  isTVItem,
  toggleItemInCustomList,
} from "./wishlistHelpers";

/* -------------------------------------------------------------------------- */
/* 1. CREATE CUSTOM LIST MODAL                                                */
/* -------------------------------------------------------------------------- */
interface CreateListModalProps {
  open: boolean;
  username?: string;
  onClose: () => void;
  onCreate: (title: string, description: string, isPrivate: boolean) => Promise<boolean>;
}

function CreateListDialog({
  username,
  onClose,
  onCreate,
}: Omit<CreateListModalProps, "open">) {
  const [title, setTitle] = useState("");
  const [desc, setDesc] = useState("");
  const [isPrivate, setIsPrivate] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const slugPreview = slugify(title) || "your-collection-slug";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || isSubmitting) return;
    setErrorMsg("");
    setIsSubmitting(true);
    const success = await onCreate(title.trim(), desc.trim(), isPrivate);
    setIsSubmitting(false);
    if (!success) {
      setErrorMsg("A collection with this name/URL already exists. Please try another title.");
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
      className="fixed inset-0 z-[300] flex items-center justify-center bg-black/80 backdrop-blur-md p-4"
    >
      <motion.form
        initial={{ opacity: 0, scale: 0.94, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.94, y: 12 }}
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="bg-[#121218] border border-white/15 rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-[0_30px_80px_rgba(0,0,0,0.85)]"
      >
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-[#F5C518]/15 border border-[#F5C518]/30 text-[#F5C518]">
              <FolderHeart className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-xl font-black text-white tracking-tight">
                New Collection
              </h3>
              <p className="text-xs text-neutral-400">
                Curate titles under a shareable URL
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full text-neutral-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            title="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-4">
          <div>
            <label className="text-[11px] font-bold uppercase tracking-widest text-neutral-400 mb-2 block">
              Collection Title
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (errorMsg) setErrorMsg("");
              }}
              placeholder="e.g. Midnight Cyberpunk Essentials"
              autoFocus
              className="w-full bg-black/50 border border-white/10 focus:border-[#F5C518] rounded-xl px-4 py-3 text-sm text-white font-bold placeholder-neutral-600 focus:outline-none transition-colors"
            />
          </div>

          <div className="rounded-xl bg-black/40 border border-white/[0.06] px-3.5 py-2.5 flex items-center justify-between gap-2 text-[11px]">
            <span className="text-neutral-500 font-bold uppercase tracking-wider shrink-0">
              Slug Preview
            </span>
            <span className="font-mono text-indigo-400 truncate">
              /list/{username || "you"}/{slugPreview}
            </span>
          </div>

          <div>
            <label className="text-[11px] font-bold uppercase tracking-widest text-neutral-400 mb-2 block">
              Curation Notes (Optional)
            </label>
            <textarea
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
              placeholder="Describe the theme, mood, or viewing order..."
              rows={3}
              className="w-full bg-black/50 border border-white/10 focus:border-[#F5C518] rounded-xl px-4 py-3 text-sm text-white placeholder-neutral-600 focus:outline-none resize-none transition-colors"
            />
          </div>

          <div className="flex items-center justify-between p-3.5 rounded-2xl bg-white/[0.03] border border-white/[0.08]">
            <div className="flex items-center gap-2.5">
              {isPrivate ? (
                <Lock className="w-4 h-4 text-rose-400" />
              ) : (
                <Globe className="w-4 h-4 text-emerald-400" />
              )}
              <div>
                <div className="text-xs font-bold text-white">
                  {isPrivate ? "Private Collection" : "Public Collection"}
                </div>
                <div className="text-[10px] text-neutral-500">
                  {isPrivate
                    ? "Only approved users can view"
                    : "Anyone with the link can explore"}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsPrivate((v) => !v)}
              className={`px-3 py-1.5 rounded-full text-xs font-bold border transition-colors cursor-pointer ${
                isPrivate
                  ? "bg-rose-500/20 border-rose-500/40 text-rose-300"
                  : "bg-emerald-500/20 border-emerald-500/40 text-emerald-300"
              }`}
            >
              {isPrivate ? "Private" : "Public"}
            </button>
          </div>

          {errorMsg && (
            <p className="text-xs font-bold text-rose-400 bg-rose-500/10 border border-rose-500/25 rounded-xl px-3.5 py-2.5">
              {errorMsg}
            </p>
          )}
        </div>

        <button
          type="submit"
          disabled={!title.trim() || !slugify(title) || isSubmitting}
          className="mt-6 w-full bg-[#F5C518] hover:bg-yellow-400 disabled:opacity-45 text-black py-3.5 rounded-xl font-black text-sm transition-all shadow-[0_0_25px_rgba(245,197,24,0.28)] flex items-center justify-center gap-2 cursor-pointer"
        >
          {isSubmitting ? (
            <div className="w-5 h-5 border-2 border-black border-t-transparent rounded-full animate-spin" />
          ) : (
            <>
              <Plus className="w-4 h-4" />
              <span>Create Collection</span>
            </>
          )}
        </button>
      </motion.form>
    </motion.div>
  );
}

export function CreateListModal({
  open,
  username,
  onClose,
  onCreate,
}: CreateListModalProps) {
  return (
    <AnimatePresence>
      {open && (
        <CreateListDialog
          username={username}
          onClose={onClose}
          onCreate={onCreate}
        />
      )}
    </AnimatePresence>
  );
}

/* -------------------------------------------------------------------------- */
/* 2. DELETE LIST CONFIRMATION MODAL                                          */
/* -------------------------------------------------------------------------- */
interface DeleteListModalProps {
  list: CustomListRecord | null;
  onClose: () => void;
  onConfirmDelete: (listId: string) => Promise<void>;
}

export function DeleteListModal({
  list,
  onClose,
  onConfirmDelete,
}: DeleteListModalProps) {
  const [isDeleting, setIsDeleting] = useState(false);

  const handleConfirm = async () => {
    if (!list || isDeleting) return;
    setIsDeleting(true);
    await onConfirmDelete(list.id);
    setIsDeleting(false);
    onClose();
  };

  return (
    <AnimatePresence>
      {list && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-[320] flex items-center justify-center bg-black/80 backdrop-blur-md p-4"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.94 }}
            onClick={(e) => e.stopPropagation()}
            className="bg-[#121218] border border-rose-500/30 rounded-3xl p-6 sm:p-7 max-w-md w-full shadow-2xl"
          >
            <div className="flex items-start gap-4 mb-5">
              <div className="p-3 rounded-2xl bg-rose-500/15 border border-rose-500/30 text-rose-400 shrink-0">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-lg font-black text-white">
                  Delete Collection?
                </h3>
                <p className="text-xs sm:text-sm text-neutral-400 mt-1 leading-relaxed">
                  You are about to permanently delete{" "}
                  <span className="text-white font-bold">
                    &ldquo;{list.title}&rdquo;
                  </span>{" "}
                  ({list.items?.length || 0} items). Titles in your Master Wishlist will not be removed.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-neutral-200 text-xs font-bold transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirm}
                disabled={isDeleting}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-rose-500 hover:bg-rose-400 text-white text-xs font-black transition-colors disabled:opacity-50 cursor-pointer"
              >
                {isDeleting ? (
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <Trash2 className="w-4 h-4" />
                )}
                <span>Delete Permanently</span>
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* -------------------------------------------------------------------------- */
/* 3. MANAGE ITEMS IN A CUSTOM LIST MODAL                                     */
/* -------------------------------------------------------------------------- */
interface ManageListItemsModalProps {
  list: CustomListRecord | null;
  wishlist: WishlistItem[];
  userId?: string;
  onClose: () => void;
}

function ManageListItemsDialog({
  list,
  wishlist,
  userId,
  onClose,
}: {
  list: CustomListRecord;
  wishlist: WishlistItem[];
  userId?: string;
  onClose: () => void;
}) {
  const [query, setQuery] = useState("");
  const [busyId, setBusyId] = useState<number | null>(null);

  const storedItems = Array.isArray(list.items) ? list.items : [];

  const combinedMap = new Map<number, WishlistItem>();
  for (const item of storedItems) {
    if (item?.id) combinedMap.set(item.id, item);
  }
  for (const item of wishlist) {
    if (item?.id && !combinedMap.has(item.id)) combinedMap.set(item.id, item);
  }

  const allCandidates = Array.from(combinedMap.values()).filter((item) => {
    if (!query.trim()) return true;
    return getItemTitle(item).toLowerCase().includes(query.trim().toLowerCase());
  });

  const handleToggleItem = async (candidate: WishlistItem) => {
    if (!userId || busyId === candidate.id) return;
    setBusyId(candidate.id);
    await toggleItemInCustomList(userId, list, candidate);
    setBusyId(null);
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
      className="fixed inset-0 z-[310] flex items-center justify-center bg-black/80 backdrop-blur-md p-4"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 12 }}
        onClick={(e) => e.stopPropagation()}
        className="bg-[#121218] border border-white/15 rounded-3xl p-6 max-w-xl w-full max-h-[82vh] flex flex-col shadow-2xl"
      >
        <div className="flex items-center justify-between gap-3 pb-4 border-b border-white/10">
          <div className="min-w-0">
            <h3 className="text-lg font-black text-white truncate">
              Curate &ldquo;{list.title}&rdquo;
            </h3>
            <p className="text-xs text-neutral-400">
              Toggle items from your Vault to add or remove them instantly.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full text-neutral-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="relative my-4">
          <Search className="w-4 h-4 text-neutral-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search your saved titles..."
            className="w-full bg-black/50 border border-white/10 focus:border-[#F5C518] rounded-xl pl-10 pr-4 py-2.5 text-sm text-white placeholder-neutral-500 focus:outline-none"
          />
        </div>

        <div className="flex-1 overflow-y-auto space-y-2 pr-1">
          {allCandidates.length === 0 ? (
            <div className="py-12 text-center text-sm text-neutral-500">
              No saved titles available to add yet.
            </div>
          ) : (
            allCandidates.map((item) => {
              const inList = storedItems.some((i) => i.id === item.id);
              const thumb = getTmdbImageUrl(
                item.poster_path || item.profile_path,
                "w185"
              );
              const title = getItemTitle(item);
              const year = getItemYear(item);

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleToggleItem(item)}
                  disabled={busyId === item.id}
                  className={`w-full flex items-center gap-3.5 p-2.5 rounded-2xl border text-left transition-all cursor-pointer ${
                    inList
                      ? "bg-[#F5C518]/10 border-[#F5C518]/40"
                      : "bg-white/[0.03] border-white/[0.06] hover:bg-white/[0.07]"
                  }`}
                >
                  <div className="w-11 h-14 rounded-lg overflow-hidden bg-neutral-900 border border-white/10 shrink-0 flex items-center justify-center">
                    {thumb ? (
                      <img
                        src={thumb}
                        alt={title}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <Film className="w-4 h-4 text-neutral-600" />
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-bold text-white truncate">
                      {title}
                    </div>
                    <div className="text-[11px] text-neutral-400 flex items-center gap-2 mt-0.5">
                      <span>
                        {isPersonItem(item)
                          ? "Talent"
                          : isTVItem(item)
                          ? "TV Series"
                          : "Movie"}
                      </span>
                      {year && <span>· {year}</span>}
                    </div>
                  </div>

                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                      inList
                        ? "bg-[#F5C518] text-black"
                        : "bg-white/10 text-neutral-400"
                    }`}
                  >
                    {busyId === item.id ? (
                      <div className="w-3.5 h-3.5 border-2 border-current border-t-transparent rounded-full animate-spin" />
                    ) : inList ? (
                      <Check className="w-4 h-4" />
                    ) : (
                      <Plus className="w-4 h-4" />
                    )}
                  </div>
                </button>
              );
            })
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}

export function ManageListItemsModal({
  list,
  wishlist,
  userId,
  onClose,
}: ManageListItemsModalProps) {
  return (
    <AnimatePresence>
      {list && (
        <ManageListItemsDialog
          key={list.id}
          list={list}
          wishlist={wishlist}
          userId={userId}
          onClose={onClose}
        />
      )}
    </AnimatePresence>
  );
}

/* -------------------------------------------------------------------------- */
/* 4. ASSIGN ONE TITLE TO MULTIPLE CUSTOM LISTS MODAL                         */
/* -------------------------------------------------------------------------- */
interface AssignItemToListModalProps {
  item: WishlistItem | null;
  customLists: CustomListRecord[];
  userId?: string;
  onClose: () => void;
  onOpenCreate: () => void;
}

export function AssignItemToListModal({
  item,
  customLists,
  userId,
  onClose,
  onOpenCreate,
}: AssignItemToListModalProps) {
  const [busyListId, setBusyListId] = useState<string | null>(null);

  const handleToggle = async (list: CustomListRecord) => {
    if (!userId || !item || busyListId === list.id) return;
    setBusyListId(list.id);
    await toggleItemInCustomList(userId, list, item);
    setBusyListId(null);
  };

  return (
    <AnimatePresence>
      {item && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-[315] flex items-center justify-center bg-black/80 backdrop-blur-md p-4"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.94 }}
            onClick={(e) => e.stopPropagation()}
            className="bg-[#121218] border border-white/15 rounded-3xl p-6 max-w-md w-full shadow-2xl"
          >
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-white/10">
              <div className="min-w-0 pr-3">
                <h3 className="text-base font-black text-white truncate flex items-center gap-2">
                  <ListPlus className="w-4 h-4 text-[#F5C518] shrink-0" />
                  <span>Save to Collection</span>
                </h3>
                <p className="text-xs text-neutral-400 truncate mt-0.5">
                  {getItemTitle(item)}
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-full text-neutral-400 hover:text-white hover:bg-white/10 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {customLists.length === 0 ? (
              <div className="py-8 text-center">
                <p className="text-sm text-neutral-400 mb-5">
                  You don&apos;t have any custom collections yet.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenCreate();
                  }}
                  className="inline-flex items-center gap-2 bg-[#F5C518] hover:bg-yellow-400 text-black font-black px-5 py-2.5 rounded-xl text-xs cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Create First Collection</span>
                </button>
              </div>
            ) : (
              <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                {customLists.map((list) => {
                  const listItems = Array.isArray(list.items) ? list.items : [];
                  const isPresent = listItems.some((i) => i.id === item.id);
                  return (
                    <button
                      key={list.id}
                      type="button"
                      onClick={() => handleToggle(list)}
                      disabled={busyListId === list.id}
                      className={`w-full flex items-center justify-between p-3 rounded-2xl border text-left transition-colors cursor-pointer ${
                        isPresent
                          ? "bg-[#F5C518]/12 border-[#F5C518]/45 text-white"
                          : "bg-white/[0.03] border-white/[0.08] text-neutral-300 hover:bg-white/[0.07]"
                      }`}
                    >
                      <div className="min-w-0 pr-3">
                        <div className="text-sm font-bold truncate">
                          {list.title}
                        </div>
                        <div className="text-[11px] text-neutral-500">
                          {listItems.length} titles
                        </div>
                      </div>
                      <div
                        className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${
                          isPresent
                            ? "bg-[#F5C518] text-black"
                            : "bg-white/10 text-neutral-400"
                        }`}
                      >
                        {busyListId === list.id ? (
                          <div className="w-3.5 h-3.5 border-2 border-current border-t-transparent rounded-full animate-spin" />
                        ) : isPresent ? (
                          <Check className="w-4 h-4" />
                        ) : (
                          <Plus className="w-4 h-4" />
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* -------------------------------------------------------------------------- */
/* 5. TONIGHT'S FEATURE PICK (SURPRISE ME) MODAL                              */
/* -------------------------------------------------------------------------- */
interface TonightPickModalProps {
  pick: WishlistItem | null;
  canShuffle: boolean;
  onClose: () => void;
  onShuffle: () => void;
}

export function TonightPickModal({
  pick,
  canShuffle,
  onClose,
  onShuffle,
}: TonightPickModalProps) {
  const backdropUrl = pick
    ? getTmdbImageUrl(pick.backdrop_path || pick.poster_path, "w780")
    : null;
  const genres = pick ? getGenreNames(pick.genre_ids) : [];
  const rating = pick ? Number(pick.vote_average) : 0;

  return (
    <AnimatePresence>
      {pick && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-[310] flex items-center justify-center bg-black/85 backdrop-blur-md p-4"
        >
          <motion.div
            key={pick.id}
            initial={{ opacity: 0, scale: 0.94, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94 }}
            onClick={(e) => e.stopPropagation()}
            className="bg-[#111116] border border-[#F5C518]/35 rounded-3xl overflow-hidden max-w-lg w-full shadow-[0_30px_90px_rgba(0,0,0,0.9)]"
          >
            <div className="relative h-56 w-full bg-neutral-900 overflow-hidden">
              {backdropUrl && (
                <img
                  src={backdropUrl}
                  alt={getItemTitle(pick)}
                  className="w-full h-full object-cover"
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-[#111116] via-[#111116]/45 to-black/40" />

              <div className="absolute top-4 left-4 right-4 flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-black/75 border border-[#F5C518]/40 text-[#F5C518] text-[11px] font-black uppercase tracking-wider backdrop-blur-md">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Tonight&apos;s Spotlight Pick</span>
                </span>
                <button
                  type="button"
                  onClick={onClose}
                  className="p-2 rounded-full bg-black/70 text-neutral-300 hover:text-white border border-white/10 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="p-6 sm:p-7 -mt-8 relative z-10">
              <div className="flex flex-wrap items-center gap-2.5 mb-2">
                <span className="px-2.5 py-0.5 rounded-md bg-white/10 text-[10px] font-bold uppercase tracking-wider text-neutral-200">
                  {isTVItem(pick) ? "TV Series" : "Movie"}
                </span>
                {getItemYear(pick) && (
                  <span className="text-xs font-bold text-neutral-400">
                    {getItemYear(pick)}
                  </span>
                )}
                {Number.isFinite(rating) && rating > 0 && (
                  <span className="inline-flex items-center gap-1 text-xs font-black text-[#F5C518]">
                    <Star className="w-3.5 h-3.5 fill-[#F5C518]" />
                    {rating.toFixed(1)}
                  </span>
                )}
              </div>

              <h3 className="text-2xl sm:text-3xl font-black text-white tracking-tight mb-3">
                {getItemTitle(pick)}
              </h3>

              {genres.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mb-4">
                  {genres.slice(0, 4).map((g) => (
                    <span
                      key={g}
                      className="text-[11px] font-semibold text-neutral-300 bg-white/[0.05] border border-white/10 px-2.5 py-0.5 rounded-full"
                    >
                      {g}
                    </span>
                  ))}
                </div>
              )}

              <p className="text-xs sm:text-sm text-neutral-400 leading-relaxed line-clamp-3 mb-6">
                {pick.overview || "Selected directly from your personal MoviezWiki wishlist."}
              </p>

              <div className="flex flex-wrap items-center gap-3">
                <Link
                  href={getWatchHref(pick)}
                  onClick={onClose}
                  className="flex-1 inline-flex items-center justify-center gap-2 bg-[#F5C518] hover:bg-yellow-400 text-black font-black py-3 px-5 rounded-xl text-sm transition-all shadow-[0_0_25px_rgba(245,197,24,0.3)]"
                >
                  <Play className="w-4 h-4 fill-black" />
                  <span>Watch Now</span>
                </Link>

                {canShuffle && (
                  <button
                    type="button"
                    onClick={onShuffle}
                    className="inline-flex items-center justify-center gap-2 bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-white font-bold py-3 px-5 rounded-xl text-sm transition-colors cursor-pointer"
                  >
                    <Shuffle className="w-4 h-4 text-[#F5C518]" />
                    <span>Pick Another</span>
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
