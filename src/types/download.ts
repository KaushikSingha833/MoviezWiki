export type MediaKind = "movie" | "tv";

export type AudioTrackType = "original" | "dubbed" | "dual" | "multi";

export type VideoQuality = "480p" | "720p" | "1080p" | "2160p";

export type DownloadFileFormat = "mp4" | "mkv" | "webm" | "avi" | "mov" | "unknown";

export type DownloadResolutionStatus =
  | "ok"
  | "auth_required"
  | "unavailable"
  | "streaming_only"
  | "timeout"
  | "error";

export interface DownloadOption {
  id: string;
  quality: VideoQuality;
  url: string;
  format: DownloadFileFormat;
  /** Exact size in bytes when provided by the upstream API. Undefined if unknown. */
  sizeBytes?: number;
  /** Pre-formatted size string only when provided by the upstream API. */
  sizeLabel?: string;
  providerName: string;
  /** Indicates whether the upstream link is a direct downloadable file vs stream-only. */
  isDirectFile: boolean;
  /** Optional ISO expiry timestamp reported by the provider. */
  expiresAt?: string;
}

export interface AudioDownloadRow {
  languageCode: string;
  languageName: string;
  trackType: AudioTrackType;
  /** Optional descriptive label returned by provider (e.g., "Hindi + English"). */
  audioLabel?: string;
  qualities: Partial<Record<VideoQuality, DownloadOption>>;
}

export interface SubtitleTrack {
  languageCode: string;
  languageName: string;
  url?: string;
  format?: string;
}

export interface DownloadLookupResult {
  status: DownloadResolutionStatus;
  provider: string;
  mediaType: MediaKind;
  tmdbId: string;
  season?: number;
  episode?: number;
  title?: string;
  originalLanguage?: string;
  /** Available audio rows sorted with Hindi, English, Tamil, Telugu prioritized. */
  audioRows: AudioDownloadRow[];
  /** Distinct subtitle tracks (never mixed into audioRows). */
  subtitles: SubtitleTrack[];
  /** True only if at least one row exposes a real 2160p / 4K option. */
  has4K: boolean;
  /** True when the upstream provider only returned non-direct stream manifests (e.g., HLS .m3u8). */
  streamingOnlyCount: number;
  /** Human-readable explanation when status !== "ok" or extra context is helpful. */
  message?: string;
  /** Explicit provider limitations disclosed transparently. */
  limitations: string[];
  fetchedAt: string;
}

export interface DownloadRequest {
  type: MediaKind;
  tmdbId: string;
  season?: number;
  episode?: number;
  originalLanguage?: string;
}

export interface DownloadProvider {
  readonly name: string;
  fetchOptions(request: DownloadRequest): Promise<DownloadLookupResult>;
}

export interface TVSeasonSummary {
  season_number: number;
  name: string;
  episode_count: number;
  air_date?: string | null;
  poster_path?: string | null;
}

export interface TVEpisodeSummary {
  episode_number: number;
  name: string;
  overview?: string;
  air_date?: string | null;
  runtime?: number | null;
  still_path?: string | null;
}

export interface DownloadPreferences {
  audioLanguageCode: string;
  quality: VideoQuality;
}

export interface DownloadModalMedia {
  tmdbId: string;
  type: MediaKind;
  title: string;
  posterPath?: string | null;
  backdropPath?: string | null;
  releaseYear?: string | null;
  originalLanguage?: string | null;
  initialSeason?: number;
  initialEpisode?: number;
}

