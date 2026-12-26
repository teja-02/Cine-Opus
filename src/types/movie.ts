export type City = 'Chennai' | 'Thirukovilur';

export type WatchFormat = 'Theatre' | 'OTT' | 'Home';

export type ContentType = 'Movie' | 'Series';

export type ThemeMode = 'light' | 'dark';

export type NavTab = 'dashboard' | 'library' | 'top5' | 'settings';

export interface MovieEntry {
  id: string;
  tmdbId: number | null;
  title: string;
  releaseYear: number | null;
  posterUrl: string | null;
  language: string;
  genres: string[];
  director: string;
  musicDirector: string;
  hero: string | null;
  heroine: string | null;
  topCast: string[];
  format: WatchFormat;
  contentType: ContentType;
  watchDate: string;
  isRewatch: boolean;
  city: City | null;
  area: string | null;
  theatre: string | null;
  ticketPrice: number | null;
  rating: number;
  reviewText: string;
  tags: string[];
  createdAt: string;
  updatedAt: string;
}

export interface MovieDraft {
  id?: string | null;
  tmdbId?: number | null;
  title: string;
  releaseYear?: number | null;
  posterUrl?: string | null;
  language?: string;
  genres?: string[];
  director?: string;
  musicDirector?: string;
  hero?: string | null;
  heroine?: string | null;
  topCast?: string[];
  format: WatchFormat;
  contentType: ContentType;
  watchDate: string;
  isRewatch: boolean;
  city?: City | null;
  area?: string | null;
  theatre?: string | null;
  ticketPrice?: number | null;
  rating: number;
  reviewText?: string;
  tags?: string[];
  createdAt?: string;
  updatedAt?: string;
}

export interface Theatre {
  id: string;
  city: City;
  area: string;
  name: string;
}

export interface AppSettings {
  theme: ThemeMode;
  customTags: string[];
  customAreas: Record<City, string[]>;
  top5ByYear: Record<string, Array<string | null>>;
}

export interface BackupPayload {
  app: string;
  version: number;
  exportedAt: string;
  movies: MovieEntry[];
  theatres: Theatre[];
  settings: AppSettings;
}

export interface TmdbSearchResult {
  tmdbId: number;
  title: string;
  releaseYear: number | null;
  posterUrl: string | null;
  language: string;
  overview: string;
  contentType: ContentType;
}

export interface TmdbDetails {
  tmdbId: number;
  title: string;
  releaseYear: number | null;
  posterUrl: string | null;
  language: string;
  genres: string[];
  director: string;
  musicDirector: string;
  topCast: string[];
}

export interface ToastMessage {
  id: number;
  message: string;
  type: 'success' | 'error';
}
