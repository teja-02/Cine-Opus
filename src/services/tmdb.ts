import type { ContentType, TmdbDetails, TmdbSearchResult } from '../types/movie';
import { mapLanguageCode } from '../utils/formatters';

const TMDB_BASE_URL = 'https://api.themoviedb.org/3';
const TMDB_IMAGE_BASE = 'https://image.tmdb.org/t/p/w500';

export function hasTmdbApiKey(): boolean {
  const key = import.meta.env.VITE_TMDB_API_KEY;
  return Boolean(key && String(key).trim() && key !== 'your_tmdb_api_key_here');
}

function getApiKey(): string {
  return String(import.meta.env.VITE_TMDB_API_KEY || '').trim();
}

interface RawTmdbSearchItem {
  id: number;
  title?: string;
  original_title?: string;
  name?: string;
  original_name?: string;
  release_date?: string;
  first_air_date?: string;
  poster_path?: string | null;
  original_language?: string;
  overview?: string;
}

interface RawCrewMember {
  name?: string;
  job?: string;
  jobs?: Array<{ job?: string }>;
}

interface RawCastMember {
  name?: string;
}

interface RawTmdbDetailsResponse {
  id: number;
  title?: string;
  original_title?: string;
  name?: string;
  original_name?: string;
  release_date?: string;
  first_air_date?: string;
  poster_path?: string | null;
  original_language?: string;
  genres?: Array<{ name?: string }>;
  created_by?: Array<{ name?: string }>;
  credits?: {
    crew?: RawCrewMember[];
    cast?: RawCastMember[];
  };
  aggregate_credits?: {
    crew?: RawCrewMember[];
    cast?: RawCastMember[];
  };
}

export async function searchTmdbTitles(
  query: string,
  contentType: ContentType = 'Movie'
): Promise<{ results: TmdbSearchResult[]; missingKey: boolean; error: string | null }> {
  const trimmed = String(query || '').trim();
  if (!trimmed) return { results: [], missingKey: false, error: null };

  if (!hasTmdbApiKey()) {
    return {
      results: [],
      missingKey: true,
      error: 'TMDB API key not configured. Use "+ Add Manually" to log any title.',
    };
  }

  const endpoint = contentType === 'Series' ? 'search/tv' : 'search/movie';
  const url = `${TMDB_BASE_URL}/${endpoint}?api_key=${encodeURIComponent(
    getApiKey()
  )}&query=${encodeURIComponent(trimmed)}&include_adult=false&page=1`;

  try {
    const res = await fetch(url);
    if (!res.ok) {
      throw new Error(`TMDB returned status ${res.status}`);
    }
    const data = (await res.json()) as { results?: RawTmdbSearchItem[] };
    const rawResults = Array.isArray(data.results) ? data.results.slice(0, 8) : [];

    const results: TmdbSearchResult[] = rawResults.map((item) => {
      const dateField = contentType === 'Series' ? item.first_air_date : item.release_date;
      const year = dateField ? Number(dateField.slice(0, 4)) : null;

      return {
        tmdbId: item.id,
        title:
          contentType === 'Series'
            ? item.name || item.original_name || 'Untitled'
            : item.title || item.original_title || 'Untitled',
        releaseYear: year !== null && Number.isFinite(year) ? year : null,
        posterUrl: item.poster_path ? `${TMDB_IMAGE_BASE}${item.poster_path}` : null,
        language: mapLanguageCode(item.original_language),
        overview: item.overview || '',
        contentType,
      };
    });

    return { results, missingKey: false, error: null };
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : 'Unable to reach TMDB right now. You can add metadata manually.';
    return {
      results: [],
      missingKey: false,
      error: message,
    };
  }
}

export async function fetchTmdbDetails(
  tmdbId: number | null,
  contentType: ContentType = 'Movie'
): Promise<TmdbDetails | null> {
  if (!hasTmdbApiKey() || !tmdbId) {
    return null;
  }

  const isSeries = contentType === 'Series';
  const resource = isSeries ? 'tv' : 'movie';
  const append = isSeries ? 'credits,aggregate_credits' : 'credits';
  const url = `${TMDB_BASE_URL}/${resource}/${tmdbId}?api_key=${encodeURIComponent(
    getApiKey()
  )}&append_to_response=${append}`;

  try {
    const res = await fetch(url);
    if (!res.ok) {
      throw new Error(`TMDB details failed (${res.status})`);
    }
    const data = (await res.json()) as RawTmdbDetailsResponse;

    const dateField = isSeries ? data.first_air_date : data.release_date;
    const releaseYear = dateField ? Number(dateField.slice(0, 4)) : null;
    const genres = Array.isArray(data.genres)
      ? data.genres.map((g) => g.name || '').filter(Boolean)
      : [];

    const crew = data.credits?.crew || [];
    const aggCrew = data.aggregate_credits?.crew || [];
    const combinedCrew = [...crew, ...aggCrew];

    let directors: string[] = [];
    if (isSeries && Array.isArray(data.created_by) && data.created_by.length > 0) {
      directors = data.created_by.map((c) => c.name || '').filter(Boolean);
    } else {
      directors = combinedCrew
        .filter((c) => {
          if (c.job === 'Director') return true;
          if (Array.isArray(c.jobs)) {
            return c.jobs.some((j) => j.job === 'Director');
          }
          return false;
        })
        .map((c) => c.name || '')
        .filter(Boolean);
    }

    const musicJobs = ['Original Music Composer', 'Music', 'Composer'];
    const musicDirectors = combinedCrew
      .filter((c) => {
        if (c.job && musicJobs.includes(c.job)) return true;
        if (Array.isArray(c.jobs)) {
          return c.jobs.some((j) => j.job && musicJobs.includes(j.job));
        }
        return false;
      })
      .map((c) => c.name || '')
      .filter(Boolean);

    const rawCast =
      data.credits?.cast && data.credits.cast.length > 0
        ? data.credits.cast
        : data.aggregate_credits?.cast || [];

    const topCast = rawCast
      .slice(0, 6)
      .map((actor) => actor.name || '')
      .filter(Boolean);

    return {
      tmdbId: data.id,
      title: isSeries
        ? data.name || data.original_name || 'Untitled'
        : data.title || data.original_title || 'Untitled',
      releaseYear: releaseYear !== null && Number.isFinite(releaseYear) ? releaseYear : null,
      posterUrl: data.poster_path ? `${TMDB_IMAGE_BASE}${data.poster_path}` : null,
      language: mapLanguageCode(data.original_language),
      genres,
      director: Array.from(new Set(directors)).slice(0, 2).join(', '),
      musicDirector: Array.from(new Set(musicDirectors)).slice(0, 2).join(', '),
      topCast: Array.from(new Set(topCast)),
    };
  } catch {
    return null;
  }
}
