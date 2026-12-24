import type {
  AudioDownloadRow,
  AudioTrackType,
  DownloadFileFormat,
  DownloadLookupResult,
  DownloadOption,
  DownloadProvider,
  DownloadRequest,
  SubtitleTrack,
  VideoQuality,
} from "@/types/download";

/**
 * Default verified NHDAPI stream base URL observed on https://nhdapi.com/
 * Note: https://nhdapi.st/ is documented in DNS as custom nameserver infrastructure
 * and currently fails direct HTTP requests. Override via NHDAPI_BASE_URL if needed.
 */
const DEFAULT_NHDAPI_BASE_URL = "https://nhdapi.com/stream";
const DEFAULT_TIMEOUT_MS = 10_000;
const API_KEY_PATTERN = /^VYLA-AF-[A-Z0-9]{4}-[A-Z0-9]{4}$/i;

export const PRIORITY_LANGUAGES = ["hi", "en", "ta", "te"] as const;

export const LANGUAGE_LABELS: Record<string, string> = {
  hi: "Hindi",
  en: "English",
  ta: "Tamil",
  te: "Telugu",
  ml: "Malayalam",
  kn: "Kannada",
  bn: "Bengali",
  mr: "Marathi",
  pa: "Punjabi",
  gu: "Gujarati",
  ko: "Korean",
  ja: "Japanese",
  zh: "Chinese",
  es: "Spanish",
  fr: "French",
  de: "German",
  it: "Italian",
  pt: "Portuguese",
  ru: "Russian",
  tr: "Turkish",
  ar: "Arabic",
  th: "Thai",
  id: "Indonesian",
  vi: "Vietnamese",
};

const LANGUAGE_NAME_TO_CODE: Record<string, string> = Object.entries(LANGUAGE_LABELS).reduce<
  Record<string, string>
>((acc, [code, name]) => {
  acc[name.toLowerCase()] = code;
  acc[code.toLowerCase()] = code;
  return acc;
}, {});

const DIRECT_FILE_EXTENSIONS: Record<string, DownloadFileFormat> = {
  mp4: "mp4",
  mkv: "mkv",
  webm: "webm",
  avi: "avi",
  mov: "mov",
};

const STANDARD_LIMITATIONS = [
  "NHDAPI's public documentation covers streaming SSE sources (meta, source, done) and subtitles; it does not expose a dedicated direct-download catalog or guaranteed static file sizes.",
  "Availability of Hindi, Tamil, Telugu, and other dubbed tracks depends on what the upstream provider returns for each title.",
  "Only verified direct HTTPS video files are marked downloadable; HLS/manifest streams are never disguised as direct MP4 downloads.",
];

export function formatBytes(bytes?: number): string | undefined {
  if (typeof bytes !== "number" || !Number.isFinite(bytes) || bytes <= 0) {
    return undefined;
  }
  const units = ["B", "KB", "MB", "GB", "TB"];
  let value = bytes;
  let unitIdx = 0;
  while (value >= 1024 && unitIdx < units.length - 1) {
    value /= 1024;
    unitIdx += 1;
  }
  const decimals = value >= 100 || unitIdx === 0 ? 0 : value >= 10 ? 1 : 2;
  return `${value.toFixed(decimals)} ${units[unitIdx]}`;
}

function isPrivateOrLocalHostname(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (
    host === "localhost" ||
    host === "0.0.0.0" ||
    host === "::1" ||
    host.endsWith(".localhost") ||
    host.endsWith(".local")
  ) {
    return true;
  }

  // IPv4 private/link-local ranges
  const ipv4Match = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4Match) {
    const a = Number(ipv4Match[1]);
    const b = Number(ipv4Match[2]);
    if (a === 10 || a === 127 || a === 0) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
  }

  // IPv6 unique local / link-local
  if (/^(fc|fd|fe80:)/i.test(host)) return true;

  return false;
}

/**
 * Validates that an external download URL uses HTTPS and does not point to
 * local/private network addresses or executable URI schemes.
 */
export function validateExternalDownloadUrl(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:") return null;
    if (!parsed.hostname || isPrivateOrLocalHostname(parsed.hostname)) return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

function detectFileFormat(url: string, explicitType?: unknown): { format: DownloadFileFormat; isDirectFile: boolean; isHls: boolean } {
  const typeStr = typeof explicitType === "string" ? explicitType.toLowerCase() : "";
  let pathname = "";
  try {
    pathname = new URL(url).pathname.toLowerCase();
  } catch {
    pathname = url.toLowerCase();
  }

  const isHls =
    pathname.endsWith(".m3u8") ||
    pathname.endsWith(".mpd") ||
    typeStr.includes("hls") ||
    typeStr.includes("mpegurl") ||
    typeStr.includes("dash");

  if (isHls) {
    return { format: "unknown", isDirectFile: false, isHls: true };
  }

  for (const [ext, fmt] of Object.entries(DIRECT_FILE_EXTENSIONS)) {
    if (pathname.endsWith(`.${ext}`) || typeStr.includes(ext)) {
      return { format: fmt, isDirectFile: true, isHls: false };
    }
  }

  // Treat explicit video/* MIME or download flag as direct file only when non-manifest
  if (typeStr.startsWith("video/") && !typeStr.includes("mpegurl")) {
    return { format: "mp4", isDirectFile: true, isHls: false };
  }

  return { format: "unknown", isDirectFile: false, isHls: false };
}

function normalizeQuality(raw: unknown): VideoQuality | null {
  if (typeof raw !== "string" && typeof raw !== "number") return null;
  const s = String(raw).toLowerCase();
  if (s.includes("2160") || s.includes("4k") || s.includes("uhd")) return "2160p";
  if (s.includes("1080") || s.includes("fhd")) return "1080p";
  if (s.includes("720") || s === "hd") return "720p";
  if (s.includes("480") || s === "sd") return "480p";
  return null;
}

function normalizeLanguage(raw: unknown): { code: string; name: string } | null {
  if (typeof raw !== "string") return null;
  const cleaned = raw.trim();
  if (!cleaned) return null;
  const lower = cleaned.toLowerCase();

  // Check exact code or full name
  if (LANGUAGE_NAME_TO_CODE[lower]) {
    const code = LANGUAGE_NAME_TO_CODE[lower];
    return { code, name: LANGUAGE_LABELS[code] || cleaned };
  }

  // Handle combined tags like "hi-IN" or "en-US"
  const prefix = lower.split(/[-_]/)[0];
  if (LANGUAGE_LABELS[prefix]) {
    return { code: prefix, name: LANGUAGE_LABELS[prefix] };
  }

  // Search for known language names inside labels (e.g., "Hindi Audio")
  for (const [name, code] of Object.entries(LANGUAGE_NAME_TO_CODE)) {
    if (name.length >= 3 && new RegExp(`\\b${name}\\b`, "i").test(cleaned)) {
      return { code, name: LANGUAGE_LABELS[code] };
    }
  }

  return { code: lower.slice(0, 12), name: cleaned };
}

function detectTrackType(
  rawLabel: string,
  langCode: string,
  originalLanguage?: string
): AudioTrackType {
  const lower = rawLabel.toLowerCase();
  if (lower.includes("multi")) return "multi";
  if (lower.includes("dual")) return "dual";
  if (lower.includes("dub")) return "dubbed";
  if (originalLanguage && langCode === originalLanguage.toLowerCase()) {
    return "original";
  }
  return originalLanguage ? "dubbed" : "original";
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

interface ParsedSseEvent {
  event: string;
  data: unknown;
}

/**
 * Parses a Server-Sent Events (SSE) text payload into structured { event, data } frames.
 */
export function parseSseEvents(raw: string): ParsedSseEvent[] {
  const events: ParsedSseEvent[] = [];
  const blocks = raw.split(/\r?\n\r?\n/);

  for (const block of blocks) {
    if (!block.trim()) continue;
    let eventName = "message";
    const dataLines: string[] = [];

    for (const line of block.split(/\r?\n/)) {
      if (line.startsWith(":")) continue;
      if (line.startsWith("event:")) {
        eventName = line.slice(6).trim() || "message";
      } else if (line.startsWith("data:")) {
        dataLines.push(line.slice(5).trim());
      }
    }

    if (dataLines.length === 0) continue;
    const joined = dataLines.join("\n");
    try {
      events.push({ event: eventName, data: JSON.parse(joined) });
    } catch {
      events.push({ event: eventName, data: joined });
    }
  }

  return events;
}

function parseSourcePayload(
  payload: unknown,
  fallbackIndex: number,
  originalLanguage?: string
): { option?: DownloadOption; rowMeta?: { code: string; name: string; trackType: AudioTrackType; audioLabel?: string }; isStreamingOnly?: boolean; isDrm?: boolean } {
  if (!isRecord(payload)) return {};

  // Respect DRM/encrypted flags strictly — never bypass access controls or DRM
  if (payload.drm === true || payload.encrypted === true || Boolean(payload.licenseUrl)) {
    return { isDrm: true };
  }

  const rawUrl = payload.downloadUrl ?? payload.url ?? payload.src ?? payload.file;
  const safeUrl = validateExternalDownloadUrl(rawUrl);
  if (!safeUrl) return {};

  const { format, isDirectFile, isHls } = detectFileFormat(
    safeUrl,
    payload.format ?? payload.mimeType ?? payload.type
  );

  // Explicit download-eligible flag or verified direct file extension
  const explicitlyDownloadable = payload.downloadable === true && !isHls;
  const direct = isDirectFile || explicitlyDownloadable;
  if (!direct) {
    return { isStreamingOnly: true };
  }

  const quality = normalizeQuality(payload.quality ?? payload.resolution ?? payload.label);
  if (!quality) {
    return { isStreamingOnly: true };
  }

  // Strictly extract audio language; never guess or silently substitute another language
  const langInput = payload.audioLanguage ?? payload.language ?? payload.lang ?? payload.audio;
  const normalizedLang = normalizeLanguage(langInput);
  if (!normalizedLang) {
    return { isStreamingOnly: true };
  }

  const rawLabel =
    typeof payload.label === "string"
      ? payload.label
      : typeof payload.audio === "string"
      ? payload.audio
      : normalizedLang.name;

  const trackType = detectTrackType(rawLabel, normalizedLang.code, originalLanguage);

  const rawBytes =
    typeof payload.sizeBytes === "number"
      ? payload.sizeBytes
      : typeof payload.size === "number"
      ? payload.size
      : undefined;
  const sizeBytes = rawBytes && rawBytes > 0 ? rawBytes : undefined;
  const sizeLabel =
    typeof payload.sizeLabel === "string" && payload.sizeLabel.trim()
      ? payload.sizeLabel.trim()
      : formatBytes(sizeBytes);

  const providerName =
    typeof payload.provider === "string" && payload.provider.trim()
      ? payload.provider.trim()
      : "NHDAPI";

  const expiresAt =
    typeof payload.expiresAt === "string" && payload.expiresAt.trim()
      ? payload.expiresAt.trim()
      : undefined;

  return {
    option: {
      id: `${normalizedLang.code}-${quality}-${fallbackIndex}`,
      quality,
      url: safeUrl,
      format,
      sizeBytes,
      sizeLabel,
      providerName,
      isDirectFile: true,
      expiresAt,
    },
    rowMeta: {
      code: normalizedLang.code,
      name: normalizedLang.name,
      trackType,
      audioLabel:
        trackType === "dual" || trackType === "multi" ? rawLabel : undefined,
    },
  };
}

function sortAudioRows(rows: AudioDownloadRow[]): AudioDownloadRow[] {
  return [...rows].sort((a, b) => {
    const idxA = PRIORITY_LANGUAGES.indexOf(a.languageCode as (typeof PRIORITY_LANGUAGES)[number]);
    const idxB = PRIORITY_LANGUAGES.indexOf(b.languageCode as (typeof PRIORITY_LANGUAGES)[number]);
    if (idxA !== -1 && idxB !== -1) return idxA - idxB;
    if (idxA !== -1) return -1;
    if (idxB !== -1) return 1;
    if (a.trackType === "original" && b.trackType !== "original") return -1;
    if (b.trackType === "original" && a.trackType !== "original") return 1;
    return a.languageName.localeCompare(b.languageName);
  });
}

function parseSubtitlesPayload(payload: unknown): SubtitleTrack[] {
  const list = Array.isArray(payload)
    ? payload
    : isRecord(payload) && Array.isArray(payload.subtitles)
    ? payload.subtitles
    : isRecord(payload) && Array.isArray(payload.tracks)
    ? payload.tracks
    : [];

  const tracks: SubtitleTrack[] = [];
  const seen = new Set<string>();

  for (const item of list) {
    if (!isRecord(item)) continue;
    const norm = normalizeLanguage(item.lang ?? item.language ?? item.label ?? item.srclang);
    if (!norm || seen.has(norm.code)) continue;
    seen.add(norm.code);

    const safeUrl = validateExternalDownloadUrl(item.url ?? item.src ?? item.file);
    tracks.push({
      languageCode: norm.code,
      languageName: norm.name,
      url: safeUrl ?? undefined,
      format: typeof item.format === "string" ? item.format.toUpperCase() : undefined,
    });
  }

  return tracks;
}

function buildEmptyResult(
  request: DownloadRequest,
  status: DownloadLookupResult["status"],
  message: string,
  extra: Partial<DownloadLookupResult> = {}
): DownloadLookupResult {
  return {
    status,
    provider: "NHDAPI",
    mediaType: request.type,
    tmdbId: request.tmdbId,
    season: request.season,
    episode: request.episode,
    originalLanguage: request.originalLanguage,
    audioRows: [],
    subtitles: [],
    has4K: false,
    streamingOnlyCount: 0,
    message,
    limitations: STANDARD_LIMITATIONS,
    fetchedAt: new Date().toISOString(),
    ...extra,
  };
}

/**
 * Pure transformer converting parsed NHDAPI SSE events + subtitle payload into
 * a normalized, validated DownloadLookupResult. Exported for deterministic unit testing.
 */
export function normalizeNhdapiResponse(
  request: DownloadRequest,
  sseEvents: ParsedSseEvent[],
  subtitlePayload?: unknown
): DownloadLookupResult {
  let metaTitle: string | undefined;
  let originalLanguage = request.originalLanguage;
  let streamingOnlyCount = 0;
  let has4K = false;

  const rowMap = new Map<string, AudioDownloadRow>();
  let sourceIdx = 0;

  for (const evt of sseEvents) {
    if (evt.event === "meta" && isRecord(evt.data)) {
      if (typeof evt.data.title === "string") metaTitle = evt.data.title;
      if (!originalLanguage && typeof evt.data.original_language === "string") {
        originalLanguage = evt.data.original_language;
      }
      continue;
    }

    if (evt.event === "source") {
      const candidates = Array.isArray(evt.data)
        ? evt.data
        : isRecord(evt.data) && Array.isArray(evt.data.sources)
        ? evt.data.sources
        : [evt.data];

      for (const candidate of candidates) {
        const parsed = parseSourcePayload(candidate, sourceIdx, originalLanguage);
        sourceIdx += 1;

        if (parsed.isStreamingOnly) {
          streamingOnlyCount += 1;
          continue;
        }
        if (parsed.isDrm || !parsed.option || !parsed.rowMeta) {
          continue;
        }

        const key = `${parsed.rowMeta.code}:${parsed.rowMeta.trackType}`;
        const existing = rowMap.get(key) ?? {
          languageCode: parsed.rowMeta.code,
          languageName: parsed.rowMeta.name,
          trackType: parsed.rowMeta.trackType,
          audioLabel: parsed.rowMeta.audioLabel,
          qualities: {},
        };

        const currentOption = existing.qualities[parsed.option.quality];
        // Prefer entries that include real file size info if duplicate quality appears
        if (!currentOption || (!currentOption.sizeBytes && parsed.option.sizeBytes)) {
          existing.qualities[parsed.option.quality] = parsed.option;
        }
        if (parsed.option.quality === "2160p") {
          has4K = true;
        }

        rowMap.set(key, existing);
      }
    }
  }

  const audioRows = sortAudioRows(Array.from(rowMap.values()));
  const subtitles = parseSubtitlesPayload(subtitlePayload);

  if (audioRows.length === 0) {
    if (streamingOnlyCount > 0) {
      return buildEmptyResult(
        request,
        "streaming_only",
        `NHDAPI returned ${streamingOnlyCount} stream-only source(s) (e.g., HLS manifests) without direct downloadable video files for this title.`,
        {
          title: metaTitle,
          originalLanguage,
          subtitles,
          streamingOnlyCount,
        }
      );
    }

    return buildEmptyResult(
      request,
      "unavailable",
      "No authorized downloadable files were returned by NHDAPI for this selection.",
      {
        title: metaTitle,
        originalLanguage,
        subtitles,
      }
    );
  }

  return {
    status: "ok",
    provider: "NHDAPI",
    mediaType: request.type,
    tmdbId: request.tmdbId,
    season: request.season,
    episode: request.episode,
    title: metaTitle,
    originalLanguage,
    audioRows,
    subtitles,
    has4K,
    streamingOnlyCount,
    limitations: STANDARD_LIMITATIONS,
    fetchedAt: new Date().toISOString(),
  };
}

export const nhdapiProvider: DownloadProvider = {
  name: "NHDAPI",

  async fetchOptions(request: DownloadRequest): Promise<DownloadLookupResult> {
    const apiKey = (process.env.NHDAPI_KEY || "").trim();
    const baseUrl = (process.env.NHDAPI_BASE_URL || DEFAULT_NHDAPI_BASE_URL)
      .trim()
      .replace(/\/+$/, "");
    const siteDomain = (process.env.NHDAPI_SITE_DOMAIN || "").trim().toLowerCase();

    if (!apiKey) {
      return buildEmptyResult(
        request,
        "auth_required",
        "Downloads are coming soon to MoviezWiki."
      );
    }

    if (apiKey && !API_KEY_PATTERN.test(apiKey)) {
      // Allow non-default operator key formats while keeping header server-side only
    }

    const streamPath =
      request.type === "tv"
        ? `/tv?id=${encodeURIComponent(request.tmdbId)}&season=${encodeURIComponent(
            String(request.season ?? 1)
          )}&episode=${encodeURIComponent(String(request.episode ?? 1))}`
        : `/movie?id=${encodeURIComponent(request.tmdbId)}`;

    const subtitlePath =
      request.type === "tv"
        ? `/subtitles/tv/${encodeURIComponent(request.tmdbId)}/${encodeURIComponent(
            String(request.season ?? 1)
          )}/${encodeURIComponent(String(request.episode ?? 1))}`
        : `/subtitles/movie/${encodeURIComponent(request.tmdbId)}`;

    const headers: Record<string, string> = {
      Accept: "text/event-stream",
      "x-vyla-key": apiKey,
    };
    if (siteDomain) {
      headers["x-vyla-site"] = siteDomain;
    }

    try {
      const [streamRes, subtitleRes] = await Promise.all([
        fetch(`${baseUrl}${streamPath}`, {
          headers,
          cache: "no-store",
          signal: AbortSignal.timeout(DEFAULT_TIMEOUT_MS),
        }),
        fetch(`${baseUrl}${subtitlePath}`, {
          headers: { Accept: "application/json", "x-vyla-key": apiKey },
          cache: "no-store",
          signal: AbortSignal.timeout(5_000),
        }).catch(() => null),
      ]);

      if (streamRes.status === 401 || streamRes.status === 403) {
        let errorDetail = "NHDAPI rejected the configured API key.";
        try {
          const json: unknown = await streamRes.json();
          if (isRecord(json) && typeof json.error === "string") {
            errorDetail = json.error;
          }
        } catch {
          // Ignore non-JSON error body
        }
        return buildEmptyResult(request, "auth_required", errorDetail);
      }

      if (streamRes.status === 404) {
        return buildEmptyResult(
          request,
          "unavailable",
          "No sources were found on NHDAPI for this title or episode."
        );
      }

      if (!streamRes.ok) {
        return buildEmptyResult(
          request,
          "error",
          `NHDAPI returned HTTP ${streamRes.status}. Please try again shortly.`
        );
      }

      const rawBody = await streamRes.text();
      const events = parseSseEvents(rawBody);

      let subtitlePayload: unknown;
      if (subtitleRes && subtitleRes.ok) {
        try {
          subtitlePayload = await subtitleRes.json();
        } catch {
          subtitlePayload = undefined;
        }
      }

      return normalizeNhdapiResponse(request, events, subtitlePayload);
    } catch (error: unknown) {
      const errObj = error as { name?: string; cause?: { code?: string } } | null;
      const isTimeout =
        errObj?.name === "TimeoutError" ||
        errObj?.name === "AbortError" ||
        errObj?.cause?.code === "UND_ERR_CONNECT_TIMEOUT";

      if (isTimeout) {
        return buildEmptyResult(
          request,
          "timeout",
          "The request to NHDAPI timed out. Please check connectivity and retry."
        );
      }

      return buildEmptyResult(
        request,
        "error",
        "Unable to contact NHDAPI right now. Please try again later."
      );
    }
  },
};

/**
 * Resolves download options via the active server-side DownloadProvider.
 * Isolated here so another authorized provider can be substituted cleanly.
 */
export async function getDownloadOptions(
  request: DownloadRequest,
  provider: DownloadProvider = nhdapiProvider
): Promise<DownloadLookupResult> {
  return provider.fetchOptions(request);
}

