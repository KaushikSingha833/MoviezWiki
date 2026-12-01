"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  Lock,
  ArrowRight,
  FolderHeart,
  ListPlus,
  LayoutGrid,
  List,
  Shuffle,
  ShieldCheck,
} from "lucide-react";
import { useWishlist } from "@/context/WishlistContext";
import { createList, deleteList, toggleListPrivacy } from "@/lib/lists";
import { toggleMainWishlistPrivacy } from "@/lib/profiles";
import WishlistHero from "@/components/wishlist/WishlistHero";
import MasterVaultSection from "@/components/wishlist/MasterVaultSection";
import CustomListsSection from "@/components/wishlist/CustomListsSection";
import {
  CreateListModal,
  DeleteListModal,
  ManageListItemsModal,
  AssignItemToListModal,
  TonightPickModal,
} from "@/components/wishlist/WishlistModals";
import {
  computeVaultStats,
  CustomListRecord,
  isPersonItem,
  MediaFilterType,
  SortOption,
  ViewMode,
  WishlistItem,
} from "@/components/wishlist/wishlistHelpers";

export default function WishlistPage() {
  const { wishlist, toggleWishlist, user, authLoaded, customLists, profile } =
    useWishlist();

  // Tab & View State
  const [activeTab, setActiveTab] = useState<"wishlist" | "lists">("wishlist");
  const [viewMode, setViewMode] = useState<ViewMode>("grid");

  // Master Vault Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [mediaFilter, setMediaFilter] = useState<MediaFilterType>("all");
  const [selectedGenreId, setSelectedGenreId] = useState<number | null>(null);
  const [sortBy, setSortBy] = useState<SortOption>("recent");

  // Action & Modal States
  const [isTogglingPrivacy, setIsTogglingPrivacy] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [listToDelete, setListToDelete] = useState<CustomListRecord | null>(null);
  const [managingListId, setManagingListId] = useState<string | null>(null);
  const [itemToAssign, setItemToAssign] = useState<WishlistItem | null>(null);
  const [tonightPick, setTonightPick] = useState<WishlistItem | null>(null);

  const stats = useMemo(
    () => computeVaultStats(wishlist, customLists),
    [wishlist, customLists]
  );

  const savedMedia = useMemo(
    () => wishlist.filter((item) => !isPersonItem(item)),
    [wishlist]
  );

  // Derive live list object from realtime customLists so modal state stays in sync
  const managingList = useMemo(
    () => customLists.find((l) => l.id === managingListId) || null,
    [customLists, managingListId]
  );

  const handleToggleMainPrivacy = async () => {
    if (!user || !profile || isTogglingPrivacy) return;
    setIsTogglingPrivacy(true);
    await toggleMainWishlistPrivacy(user.uid, !!profile.isMainWishlistPrivate);
    setIsTogglingPrivacy(false);
  };

  const handleCreateList = async (
    title: string,
    description: string,
    startPrivate: boolean
  ): Promise<boolean> => {
    if (!user) return false;
    const createdId = await createList(user.uid, title, description);
    if (!createdId) return false;

    if (startPrivate && typeof createdId === "string") {
      await toggleListPrivacy(user.uid, createdId, false);
    }
    setShowCreateModal(false);
    return true;
  };

  const handleConfirmDeleteList = async (listId: string) => {
    if (!user) return;
    await deleteList(user.uid, listId);
  };

  const handleToggleListPrivacy = async (
    listId: string,
    currentIsPrivate: boolean
  ) => {
    if (!user) return;
    await toggleListPrivacy(user.uid, listId, currentIsPrivate);
  };

  const pickRandomTitle = () => {
    if (savedMedia.length === 0) return;
    if (savedMedia.length === 1) {
      setTonightPick(savedMedia[0]);
      return;
    }
    const pool = tonightPick
      ? savedMedia.filter((item) => item.id !== tonightPick.id)
      : savedMedia;
    const chosen = pool[Math.floor(Math.random() * pool.length)];
    setTonightPick(chosen);
  };

  return (
    <div className="min-h-screen bg-[#070709] text-white font-sans overflow-x-hidden">
      {/* Hero Banner & Vault Telemetry */}
      <WishlistHero
        user={user}
        profile={profile}
        stats={stats}
        isTogglingPrivacy={isTogglingPrivacy}
        onToggleMainPrivacy={handleToggleMainPrivacy}
      />

      {/* Sticky Navigation & View Command Bar */}
      {authLoaded && user && (
        <div className="sticky top-[68px] sm:top-[73px] z-30 bg-[#070709]/85 backdrop-blur-2xl border-b border-white/[0.06]">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-3.5 flex flex-wrap items-center justify-between gap-3">
            {/* Segmented Tab Switcher */}
            <div className="inline-flex items-center p-1 rounded-2xl bg-[#111116] border border-white/[0.08]">
              <button
                type="button"
                onClick={() => setActiveTab("wishlist")}
                className={`relative px-4 sm:px-5 py-2 rounded-xl text-xs sm:text-sm font-black transition-colors flex items-center gap-2 cursor-pointer ${
                  activeTab === "wishlist"
                    ? "text-black"
                    : "text-neutral-400 hover:text-white"
                }`}
              >
                {activeTab === "wishlist" && (
                  <motion.span
                    layoutId="wishlistActiveTabPill"
                    transition={{ type: "spring", stiffness: 360, damping: 28 }}
                    className="absolute inset-0 rounded-xl bg-white shadow-md"
                  />
                )}
                <FolderHeart className="w-4 h-4 relative z-10" />
                <span className="relative z-10">Master Vault</span>
                <span
                  className={`relative z-10 text-[10px] px-1.5 py-0.5 rounded-md font-black ${
                    activeTab === "wishlist"
                      ? "bg-black/10 text-black"
                      : "bg-white/[0.07] text-neutral-400"
                  }`}
                >
                  {wishlist.length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("lists")}
                className={`relative px-4 sm:px-5 py-2 rounded-xl text-xs sm:text-sm font-black transition-colors flex items-center gap-2 cursor-pointer ${
                  activeTab === "lists"
                    ? "text-black"
                    : "text-neutral-400 hover:text-white"
                }`}
              >
                {activeTab === "lists" && (
                  <motion.span
                    layoutId="wishlistActiveTabPill"
                    transition={{ type: "spring", stiffness: 360, damping: 28 }}
                    className="absolute inset-0 rounded-xl bg-[#F5C518] shadow-[0_0_20px_rgba(245,197,24,0.3)]"
                  />
                )}
                <ListPlus className="w-4 h-4 relative z-10" />
                <span className="relative z-10">Custom Lists</span>
                <span
                  className={`relative z-10 text-[10px] px-1.5 py-0.5 rounded-md font-black ${
                    activeTab === "lists"
                      ? "bg-black/15 text-black"
                      : "bg-white/[0.07] text-neutral-400"
                  }`}
                >
                  {customLists.length}
                </span>
              </button>
            </div>

            {/* Right Context Actions */}
            {activeTab === "wishlist" && (
              <div className="flex items-center gap-2.5 ml-auto">
                {savedMedia.length > 0 && (
                  <button
                    type="button"
                    onClick={pickRandomTitle}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#F5C518]/12 hover:bg-[#F5C518] border border-[#F5C518]/35 text-[#F5C518] hover:text-black text-xs font-black transition-all cursor-pointer"
                    title="Pick a random movie or show to watch tonight"
                  >
                    <Shuffle className="w-3.5 h-3.5" />
                    <span>Surprise Me</span>
                  </button>
                )}

                <div
                  className="inline-flex items-center p-1 rounded-xl bg-[#111116] border border-white/[0.08]"
                  role="group"
                  aria-label="Layout view mode"
                >
                  <button
                    type="button"
                    onClick={() => setViewMode("grid")}
                    className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                      viewMode === "grid"
                        ? "bg-white/15 text-[#F5C518]"
                        : "text-neutral-500 hover:text-white"
                    }`}
                    title="Poster Grid View"
                  >
                    <LayoutGrid className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode("list")}
                    className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                      viewMode === "list"
                        ? "bg-white/15 text-[#F5C518]"
                        : "text-neutral-500 hover:text-white"
                    }`}
                    title="Editorial List View"
                  >
                    <List className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-10 md:py-12 min-h-[55vh]">
        {!authLoaded ? (
          /* Loading Skeleton while Firebase initializes */
          <div className="space-y-8 animate-pulse">
            <div className="h-16 rounded-3xl bg-white/[0.04] border border-white/[0.06]" />
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-5">
              {Array.from({ length: 12 }).map((_, i) => (
                <div
                  key={i}
                  className="aspect-[2/3] rounded-2xl bg-white/[0.04] border border-white/[0.06]"
                />
              ))}
            </div>
          </div>
        ) : !user ? (
          /* Logged-Out Encrypted Vault State */
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="flex flex-col items-center justify-center text-center py-24 px-6 bg-gradient-to-b from-[#121218] to-[#08080b] rounded-[2.5rem] border border-white/[0.08] shadow-2xl relative overflow-hidden"
          >
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="w-72 h-72 bg-[#F5C518]/[0.08] rounded-full blur-[95px]" />
            </div>

            <div className="w-20 h-20 bg-black/80 border border-[#F5C518]/30 rounded-3xl flex items-center justify-center mb-6 shadow-2xl relative z-10">
              <Lock className="w-8 h-8 text-[#F5C518]" />
            </div>

            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/[0.05] border border-white/10 text-[11px] font-bold uppercase tracking-widest text-neutral-300 mb-4 relative z-10">
              <ShieldCheck className="w-3.5 h-3.5 text-[#F5C518]" />
              <span>Encrypted Sync Required</span>
            </div>

            <h2 className="text-3xl sm:text-5xl font-black text-white mb-4 relative z-10 tracking-tight">
              Unlock Your Cinema Vault
            </h2>
            <p className="text-neutral-400 text-sm sm:text-lg mb-10 max-w-md relative z-10 leading-relaxed">
              Sign in to synchronize your saved movies, custom collections, and privacy settings across every screen.
            </p>

            <Link
              href="/login"
              className="relative z-10 group inline-flex items-center gap-3 bg-[#F5C518] text-black font-black py-4 px-10 rounded-full hover:bg-yellow-400 hover:scale-105 transition-all shadow-[0_0_40px_rgba(245,197,24,0.25)]"
            >
              <span>Sign In to Continue</span>
              <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
            </Link>
          </motion.div>
        ) : activeTab === "lists" ? (
          <CustomListsSection
            user={user}
            profile={profile}
            customLists={customLists}
            onOpenCreate={() => setShowCreateModal(true)}
            onRequestDelete={(list) => setListToDelete(list)}
            onTogglePrivacy={handleToggleListPrivacy}
            onManageItems={(list) => setManagingListId(list.id)}
          />
        ) : (
          <MasterVaultSection
            wishlist={wishlist}
            stats={stats}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            mediaFilter={mediaFilter}
            onMediaFilterChange={setMediaFilter}
            selectedGenreId={selectedGenreId}
            onGenreChange={setSelectedGenreId}
            sortBy={sortBy}
            onSortChange={setSortBy}
            viewMode={viewMode}
            onToggleWishlist={toggleWishlist}
            onAssignToList={(item) => setItemToAssign(item)}
          />
        )}
      </main>

      {/* Modals */}
      <CreateListModal
        open={showCreateModal}
        username={profile?.username}
        onClose={() => setShowCreateModal(false)}
        onCreate={handleCreateList}
      />

      <DeleteListModal
        list={listToDelete}
        onClose={() => setListToDelete(null)}
        onConfirmDelete={handleConfirmDeleteList}
      />

      <ManageListItemsModal
        list={managingList}
        wishlist={wishlist}
        userId={user?.uid}
        onClose={() => setManagingListId(null)}
      />

      <AssignItemToListModal
        item={itemToAssign}
        customLists={customLists}
        userId={user?.uid}
        onClose={() => setItemToAssign(null)}
        onOpenCreate={() => setShowCreateModal(true)}
      />

      <TonightPickModal
        pick={tonightPick}
        canShuffle={savedMedia.length > 1}
        onClose={() => setTonightPick(null)}
        onShuffle={pickRandomTitle}
      />
    </div>
  );
}
