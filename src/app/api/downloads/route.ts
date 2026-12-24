import { NextRequest, NextResponse } from "next/server";
import { getDownloadOptions } from "@/lib/nhdapi";
import type { MediaKind } from "@/types/download";

const DIGITS_ONLY = /^\d+$/;

function parsePositiveInt(raw: string | null): number | undefined {
  if (!raw || !DIGITS_ONLY.test(raw)) return undefined;
  const num = Number(raw);
  if (!Number.isSafeInteger(num) || num <= 0) return undefined;
  return num;
}

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const rawType = searchParams.get("type");
  const rawId = searchParams.get("id");
  const rawLang = searchParams.get("lang") ?? undefined;

  if (rawType !== "movie" && rawType !== "tv") {
    return NextResponse.json(
      { error: "Invalid media type. Expected 'movie' or 'tv'." },
      { status: 400, headers: { "Cache-Control": "no-store" } }
    );
  }

  if (!rawId || !DIGITS_ONLY.test(rawId)) {
    return NextResponse.json(
      { error: "Invalid TMDB id. Must be a numeric identifier." },
      { status: 400, headers: { "Cache-Control": "no-store" } }
    );
  }

  const type: MediaKind = rawType;
  let season: number | undefined;
  let episode: number | undefined;

  if (type === "tv") {
    season = parsePositiveInt(searchParams.get("season") ?? "1");
    episode = parsePositiveInt(searchParams.get("episode") ?? "1");
    if (!season || !episode) {
      return NextResponse.json(
        { error: "Invalid TV season or episode number." },
        { status: 400, headers: { "Cache-Control": "no-store" } }
      );
    }
  }

  const originalLanguage =
    rawLang && /^[a-z]{2,3}$/i.test(rawLang) ? rawLang.toLowerCase() : undefined;

  const result = await getDownloadOptions({
    type,
    tmdbId: rawId,
    season,
    episode,
    originalLanguage,
  });

  return NextResponse.json(result, {
    status: 200,
    headers: { "Cache-Control": "no-store" },
  });
}

