import { NextRequest, NextResponse } from "next/server";
import { fetchTMDB } from "@/lib/tmdb";
import type { TVEpisodeSummary, TVSeasonSummary } from "@/types/download";

const DIGITS_ONLY = /^\d+$/;

interface TMDBSeasonRaw {
  season_number?: number;
  name?: string;
  episode_count?: number;
  air_date?: string | null;
  poster_path?: string | null;
}

interface TMDBEpisodeRaw {
  episode_number?: number;
  name?: string;
  overview?: string;
  air_date?: string | null;
  runtime?: number | null;
  still_path?: string | null;
}

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const rawId = searchParams.get("id");
  const rawSeason = searchParams.get("season");

  if (!rawId || !DIGITS_ONLY.test(rawId)) {
    return NextResponse.json(
      { error: "Invalid TV show TMDB id." },
      { status: 400, headers: { "Cache-Control": "no-store" } }
    );
  }

  const seasonNumber = rawSeason && DIGITS_ONLY.test(rawSeason) ? Number(rawSeason) : undefined;

  try {
    if (seasonNumber !== undefined) {
      const seasonData = await fetchTMDB(`/tv/${rawId}/season/${seasonNumber}`);
      if (seasonData?.error === "fetch_failed") {
        return NextResponse.json(
          { error: "Could not reach TMDB for episode metadata.", episodes: [] },
          { status: 502, headers: { "Cache-Control": "no-store" } }
        );
      }

      const rawEpisodes: TMDBEpisodeRaw[] = Array.isArray(seasonData?.episodes)
        ? seasonData.episodes
        : [];

      const episodes: TVEpisodeSummary[] = rawEpisodes
        .filter(
          (ep): ep is TMDBEpisodeRaw & { episode_number: number } =>
            typeof ep.episode_number === "number" && ep.episode_number > 0
        )
        .map((ep) => ({
          episode_number: ep.episode_number,
          name: ep.name || `Episode ${ep.episode_number}`,
          overview: ep.overview || undefined,
          air_date: ep.air_date ?? null,
          runtime: typeof ep.runtime === "number" ? ep.runtime : null,
          still_path: ep.still_path ?? null,
        }));

      return NextResponse.json(
        { season: seasonNumber, episodes },
        { status: 200, headers: { "Cache-Control": "private, max-age=300" } }
      );
    }

    const showData = await fetchTMDB(`/tv/${rawId}`);
    if (showData?.error === "fetch_failed") {
      return NextResponse.json(
        { error: "Could not reach TMDB for season metadata.", seasons: [] },
        { status: 502, headers: { "Cache-Control": "no-store" } }
      );
    }

    const rawSeasons: TMDBSeasonRaw[] = Array.isArray(showData?.seasons)
      ? showData.seasons
      : [];

    const seasons: TVSeasonSummary[] = rawSeasons
      .filter(
        (s): s is TMDBSeasonRaw & { season_number: number } =>
          typeof s.season_number === "number" && s.season_number > 0
      )
      .map((s) => ({
        season_number: s.season_number,
        name: s.name || `Season ${s.season_number}`,
        episode_count: typeof s.episode_count === "number" ? s.episode_count : 0,
        air_date: s.air_date ?? null,
        poster_path: s.poster_path ?? null,
      }));

    return NextResponse.json(
      {
        title: typeof showData?.name === "string" ? showData.name : undefined,
        originalLanguage:
          typeof showData?.original_language === "string"
            ? showData.original_language
            : undefined,
        seasons,
      },
      { status: 200, headers: { "Cache-Control": "private, max-age=300" } }
    );
  } catch {
    return NextResponse.json(
      { error: "Failed to load TV metadata." },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}

