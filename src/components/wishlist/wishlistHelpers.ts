import { GENRE_MAP } from "@/lib/genres";
import { addToList, removeFromList } from "@/lib/lists";

export interface WishlistKnownForItem {
  id?: number;
  title?: string;
  name?: string;
  poster_path?: string | null;
}

export interface WishlistItem {
  id: number;
  title?: string;
  name?: string;
  media_type?: "movie" | "tv" | "person" | string;
  poster_path?: string | null;
  backdrop_path?: string | null;
  profile_path?: string | null;
  vote_average?: number;
  release_date?: string;
  first_air_date?: string;
  genre_ids?: number[];
  overview?: string;
  known_for_department?: string;
  known_for?: WishlistKnownForItem[];
}

export interface WishlistUser {
  uid: string;
  email?: string | null;
}

export interface WishlistProfile {
  uid?: string;
  username?: string;
  displayName?: string;
  photoURL?: string;
  isMainWishlistPrivate?: boolean;
}

export interface CustomListRecord {
  id: string;
  title: string;
  description?: string;
  items?: WishlistItem[];
  isPrivate?: boolean;
  approvedUsers?: string[];
}

export type MediaFilterType = "all" | "movie" | "tv" | "person";
export type SortOption = "recent" | "rating" | "title" | "year";
export type ViewMode = "grid" | "list";

export function isPersonItem(item: WishlistItem): boolean {
  return item?.media_type === "person";
}

export function isTVItem(item: WishlistItem): boolean {
  return !isPersonItem(item) && (item?.media_type === "tv" || Boolean(item?.name && !item?.title));
}

export function getItemTitle(item: WishlistItem): string {
  return item?.title || item?.name || "Untitled";
}

export function getItemYear(item: WishlistItem): string {
  const rawDate = item?.release_date || item?.first_air_date;
  if (!rawDate || typeof rawDate !== "string") return "";
  return rawDate.slice(0, 4);
}

export function getWatchHref(item: WishlistItem): string {
  const mediaType = isTVItem(item) ? "tv" : "movie";
  return `/watch/${mediaType}/${item.id}`;
}

export function getTmdbImageUrl(
  path?: string | null,
  size: "w185" | "w342" | "w500" | "w780" | "original" = "w500"
): string | null {
  if (!path) return null;
  if (path.startsWith("http")) return path;
  return `https://image.tmdb.org/t/p/${size}${path}`;
}

export interface VaultStats {
  totalAssets: number;
  moviesCount: number;
  tvCount: number;
  peopleCount: number;
  listsCount: number;
  averageRating: string;
  backdrops: string[];
  availableGenres: { id: number; name: string; count: number }[];
}

/**
 * Computes summary telemetry, ambient hero backdrops, and genre breakdown from the user's vault.
 */
export function computeVaultStats(
  wishlist: WishlistItem[],
  customLists: CustomListRecord[]
): VaultStats {
  let moviesCount = 0;
  let tvCount = 0;
  let peopleCount = 0;
  let ratingSum = 0;
  let ratingItems = 0;
  const backdrops: string[] = [];
  const genreCounts = new Map<number, number>();

  for (const item of wishlist) {
    if (isPersonItem(item)) {
      peopleCount += 1;
      continue;
    }

    if (isTVItem(item)) {
      tvCount += 1;
    } else {
      moviesCount += 1;
    }

    const vote = Number(item?.vote_average);
    if (Number.isFinite(vote) && vote > 0) {
      ratingSum += vote;
      ratingItems += 1;
    }

    if (backdrops.length < 4 && (item?.backdrop_path || item?.poster_path)) {
      const url = getTmdbImageUrl(item.backdrop_path || item.poster_path, "w780");
      if (url) backdrops.push(url);
    }

    if (Array.isArray(item?.genre_ids)) {
      for (const gid of item.genre_ids) {
        if (GENRE_MAP[gid]) {
          genreCounts.set(gid, (genreCounts.get(gid) || 0) + 1);
        }
      }
    }
  }

  const availableGenres = Array.from(genreCounts.entries())
    .map(([id, count]) => ({ id, name: GENRE_MAP[id], count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));

  return {
    totalAssets: wishlist.length + customLists.length,
    moviesCount,
    tvCount,
    peopleCount,
    listsCount: customLists.length,
    averageRating: ratingItems > 0 ? (ratingSum / ratingItems).toFixed(1) : "—",
    backdrops,
    availableGenres,
  };
}

/**
 * Filters and sorts saved wishlist items consistently for both grid and list views.
 */
export function filterWishlistItems(
  items: WishlistItem[],
  query: string,
  mediaFilter: MediaFilterType,
  genreId: number | null,
  sortBy: SortOption
): WishlistItem[] {
  const normalizedQuery = query.trim().toLowerCase();

  const filtered = items.filter((item) => {
    if (mediaFilter === "movie" && (isPersonItem(item) || isTVItem(item))) return false;
    if (mediaFilter === "tv" && !isTVItem(item)) return false;
    if (mediaFilter === "person" && !isPersonItem(item)) return false;

    if (genreId !== null) {
      if (isPersonItem(item)) return false;
      if (!Array.isArray(item?.genre_ids) || !item.genre_ids.includes(genreId)) return false;
    }

    if (normalizedQuery) {
      const title = getItemTitle(item).toLowerCase();
      const overview = (item?.overview || "").toLowerCase();
      const dept = (item?.known_for_department || "").toLowerCase();
      if (!title.includes(normalizedQuery) && !overview.includes(normalizedQuery) && !dept.includes(normalizedQuery)) {
        return false;
      }
    }

    return true;
  });

  if (sortBy === "recent") {
    return filtered;
  }

  return [...filtered].sort((a, b) => {
    if (sortBy === "rating") {
      return (Number(b?.vote_average) || 0) - (Number(a?.vote_average) || 0);
    }
    if (sortBy === "title") {
      return getItemTitle(a).localeCompare(getItemTitle(b));
    }
    if (sortBy === "year") {
      return (Number(getItemYear(b)) || 0) - (Number(getItemYear(a)) || 0);
    }
    return 0;
  });
}

/**
 * Toggles an item in/out of a custom Firestore list, matching the exact stored object for arrayRemove.
 */
export async function toggleItemInCustomList(
  userId: string,
  list: CustomListRecord,
  candidateItem: WishlistItem
): Promise<boolean> {
  const storedItems = Array.isArray(list?.items) ? list.items : [];
  const existingExact = storedItems.find((i) => i.id === candidateItem.id);
  if (existingExact) {
    return removeFromList(userId, list.id, existingExact);
  }
  return addToList(userId, list.id, candidateItem);
}
