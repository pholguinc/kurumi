import { env } from "~/shared/env.ts";

export interface AniListMedia {
  id: number;
  title: {
    romaji: string | null;
    english: string | null;
  };
  description?: string | null;
  episodes: number | null;
  status?: string | null;
  format?: string | null;
  averageScore?: number | null;
  seasonYear?: number | null;
  genres?: string[];
  siteUrl?: string | null;
  coverImage: {
    large: string | null;
  };
}

const SEARCH_QUERY = `
query ($search: String) {
  Media(search: $search, type: ANIME) {
    id
    title {
      romaji
      english
    }
    description(asHtml: false)
    episodes
    status
    format
    averageScore
    seasonYear
    genres
    siteUrl
    coverImage {
      large
    }
  }
}
`;

const SEARCH_LIST_QUERY = `
query ($search: String) {
  Page(page: 1, perPage: 10) {
    media(search: $search, type: ANIME, sort: POPULARITY_DESC) {
      id
      title {
        romaji
        english
      }
      episodes
    }
  }
}
`;

/**
 * Searches AniList GraphQL API for up to 10 matching anime (for autocomplete).
 */
export async function searchAniListAnimeList(
  search: string
): Promise<AniListMedia[]> {
  if (!search.trim()) return [];
  try {
    const response = await fetch(env.ANILIST_API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        query: SEARCH_LIST_QUERY,
        variables: { search },
      }),
    });

    if (!response.ok) return [];

    const json = (await response.json()) as {
      data?: { Page?: { media?: AniListMedia[] } };
    };
    return json.data?.Page?.media ?? [];
  } catch (error) {
    console.error("AniList list search error:", error);
    return [];
  }
}

/**
 * Searches AniList GraphQL API for an anime by title.
 */
export async function searchAniListAnime(
  search: string
): Promise<AniListMedia | null> {
  try {
    const response = await fetch(env.ANILIST_API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        query: SEARCH_QUERY,
        variables: { search },
      }),
    });

    if (!response.ok) return null;

    const json = (await response.json()) as {
      data?: { Media?: AniListMedia | null };
    };
    return json.data?.Media ?? null;
  } catch (error) {
    console.error("AniList search error:", error);
    return null;
  }
}
