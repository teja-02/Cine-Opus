import {
  CITIES,
  DEFAULT_SETTINGS,
  DEFAULT_TAGS,
  SAMPLE_MOVIES,
  SEED_THEATRES,
} from '../data/seedData';
import type {
  AppSettings,
  BackupPayload,
  City,
  MovieDraft,
  MovieEntry,
  Theatre,
  WatchFormat,
} from '../types/movie';
import { generateId, getTodayDateString } from '../utils/formatters';

const STORAGE_KEYS = {
  MOVIES: 'reellog_movies_v1',
  THEATRES: 'reellog_theatres_v1',
  SETTINGS: 'reellog_settings_v1',
} as const;

function safeParse<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function normalizeMovie(movie: Partial<MovieDraft> & { id?: string | null }): MovieEntry {
  const format: WatchFormat =
    movie.format && ['Theatre', 'OTT', 'Home'].includes(movie.format)
      ? movie.format
      : 'Theatre';
  const contentType = format === 'OTT' && movie.contentType === 'Series' ? 'Series' : 'Movie';
  const isTheatre = format === 'Theatre';

  const city: City | null =
    isTheatre && movie.city && CITIES.includes(movie.city) ? movie.city : null;

  const rawPrice = movie.ticketPrice;
  const ticketPrice = isTheatre
    ? rawPrice !== null && rawPrice !== undefined && !Number.isNaN(Number(rawPrice))
      ? Math.max(0, Number(rawPrice))
      : 0
    : null;

  const rawYear = movie.releaseYear;
  const releaseYear =
    rawYear !== null && rawYear !== undefined && !Number.isNaN(Number(rawYear))
      ? Number(rawYear)
      : null;

  const now = new Date().toISOString();

  return {
    id: movie.id || generateId('mov'),
    tmdbId: movie.tmdbId ?? null,
    title: String(movie.title || '').trim(),
    releaseYear,
    posterUrl: movie.posterUrl ? String(movie.posterUrl).trim() : null,
    language: String(movie.language || 'Tamil').trim(),
    genres: Array.isArray(movie.genres) ? movie.genres.filter(Boolean) : [],
    director: String(movie.director || '').trim(),
    musicDirector: String(movie.musicDirector || '').trim(),
    hero: movie.hero ? String(movie.hero).trim() : null,
    heroine: movie.heroine ? String(movie.heroine).trim() : null,
    topCast: Array.isArray(movie.topCast) ? movie.topCast.filter(Boolean) : [],
    format,
    contentType,
    watchDate: movie.watchDate || getTodayDateString(),
    isRewatch: Boolean(movie.isRewatch),
    city,
    area: isTheatre && movie.area ? String(movie.area).trim() : null,
    theatre: isTheatre && movie.theatre ? String(movie.theatre).trim() : null,
    ticketPrice,
    rating: Math.min(5, Math.max(1, Math.round(Number(movie.rating || 3)))),
    reviewText: String(movie.reviewText || ''),
    tags: Array.isArray(movie.tags) ? movie.tags.filter(Boolean) : [],
    createdAt: movie.createdAt || now,
    updatedAt: movie.updatedAt || now,
  };
}

function normalizeSettings(raw: Partial<AppSettings> | null | undefined): AppSettings {
  const mergedTags = Array.isArray(raw?.customTags)
    ? Array.from(new Set(raw.customTags.map((t) => String(t).trim()).filter(Boolean)))
    : [...DEFAULT_TAGS];

  const customAreas: Record<City, string[]> = {
    Chennai: Array.isArray(raw?.customAreas?.Chennai) ? raw.customAreas.Chennai : [],
    Thirukovilur: Array.isArray(raw?.customAreas?.Thirukovilur)
      ? raw.customAreas.Thirukovilur
      : [],
  };

  return {
    theme: raw?.theme === 'dark' ? 'dark' : 'light',
    customTags: mergedTags,
    customAreas,
    top5ByYear: raw?.top5ByYear && typeof raw.top5ByYear === 'object' ? raw.top5ByYear : {},
  };
}

export const storageService = {
  init(): void {
    if (!localStorage.getItem(STORAGE_KEYS.THEATRES)) {
      localStorage.setItem(STORAGE_KEYS.THEATRES, JSON.stringify(SEED_THEATRES));
    }

    if (!localStorage.getItem(STORAGE_KEYS.SETTINGS)) {
      localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(DEFAULT_SETTINGS));
    }

    if (!localStorage.getItem(STORAGE_KEYS.MOVIES)) {
      localStorage.setItem(STORAGE_KEYS.MOVIES, JSON.stringify([]));
    }
  },

  getMovies(): MovieEntry[] {
    const raw = safeParse<Partial<MovieDraft>[]>(localStorage.getItem(STORAGE_KEYS.MOVIES), []);
    return Array.isArray(raw) ? raw.map(normalizeMovie) : [];
  },

  saveMovies(movies: Array<Partial<MovieDraft> & { id?: string | null }>): MovieEntry[] {
    const normalized = movies.map(normalizeMovie);
    localStorage.setItem(STORAGE_KEYS.MOVIES, JSON.stringify(normalized));
    return normalized;
  },

  upsertMovie(movieInput: MovieDraft): { movies: MovieEntry[]; saved: MovieEntry } {
    const movies = this.getMovies();
    const now = new Date().toISOString();
    const existingIndex = movieInput.id
      ? movies.findIndex((m) => m.id === movieInput.id)
      : -1;

    const normalized = normalizeMovie({
      ...movieInput,
      id: movieInput.id || generateId('mov'),
      createdAt:
        existingIndex >= 0 ? movies[existingIndex].createdAt : movieInput.createdAt || now,
      updatedAt: now,
    });

    if (existingIndex >= 0) {
      movies[existingIndex] = normalized;
    } else {
      movies.unshift(normalized);
    }

    this.saveMovies(movies);
    return { movies, saved: normalized };
  },

  deleteMovie(movieId: string): { movies: MovieEntry[]; settings: AppSettings } {
    const movies = this.getMovies().filter((m) => m.id !== movieId);
    this.saveMovies(movies);

    const settings = this.getSettings();
    const nextTop5: Record<string, Array<string | null>> = {};
    for (const [year, ids] of Object.entries(settings.top5ByYear || {})) {
      nextTop5[year] = (ids || []).map((id) => (id === movieId ? null : id));
    }
    const nextSettings = this.saveSettings({ ...settings, top5ByYear: nextTop5 });

    return { movies, settings: nextSettings };
  },

  getTheatres(): Theatre[] {
    const raw = safeParse<Theatre[] | null>(localStorage.getItem(STORAGE_KEYS.THEATRES), null);
    if (!Array.isArray(raw)) {
      localStorage.setItem(STORAGE_KEYS.THEATRES, JSON.stringify(SEED_THEATRES));
      return [...SEED_THEATRES];
    }
    return raw;
  },

  saveTheatres(theatres: Theatre[]): Theatre[] {
    localStorage.setItem(STORAGE_KEYS.THEATRES, JSON.stringify(theatres));
    return theatres;
  },

  addTheatre({ city, area, name }: { city: City; area: string; name: string }): {
    theatres: Theatre[];
    added: Theatre;
    isDuplicate: boolean;
  } {
    const cleanArea = String(area || '').trim();
    const cleanName = String(name || '').trim();
    if (!CITIES.includes(city) || !cleanArea || !cleanName) {
      throw new Error('City, area, and theatre name are required.');
    }

    const theatres = this.getTheatres();
    const duplicate = theatres.find(
      (t) =>
        t.city === city &&
        t.area.toLowerCase() === cleanArea.toLowerCase() &&
        t.name.toLowerCase() === cleanName.toLowerCase()
    );

    if (duplicate) {
      return { theatres, added: duplicate, isDuplicate: true };
    }

    const newEntry: Theatre = {
      id: generateId('th'),
      city,
      area: cleanArea,
      name: cleanName,
    };

    const next = [...theatres, newEntry];
    this.saveTheatres(next);
    return { theatres: next, added: newEntry, isDuplicate: false };
  },

  updateTheatre(theatreId: string, updates: Partial<Pick<Theatre, 'city' | 'area' | 'name'>>): Theatre[] {
    const theatres = this.getTheatres();
    const next = theatres.map((t) =>
      t.id === theatreId
        ? {
            ...t,
            city: updates.city && CITIES.includes(updates.city) ? updates.city : t.city,
            area: updates.area ? String(updates.area).trim() : t.area,
            name: updates.name ? String(updates.name).trim() : t.name,
          }
        : t
    );
    return this.saveTheatres(next);
  },

  deleteTheatre(theatreId: string): Theatre[] {
    const next = this.getTheatres().filter((t) => t.id !== theatreId);
    return this.saveTheatres(next);
  },

  getSettings(): AppSettings {
    const raw = safeParse<Partial<AppSettings>>(
      localStorage.getItem(STORAGE_KEYS.SETTINGS),
      DEFAULT_SETTINGS
    );
    return normalizeSettings(raw);
  },

  saveSettings(settingsInput: AppSettings): AppSettings {
    const normalized = normalizeSettings(settingsInput);
    localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(normalized));
    return normalized;
  },

  addCustomArea(city: City, areaName: string): {
    settings: AppSettings;
    area: string;
    isDuplicate: boolean;
  } {
    const cleanArea = String(areaName || '').trim();
    if (!CITIES.includes(city) || !cleanArea) {
      throw new Error('Valid city and area name are required.');
    }

    const theatres = this.getTheatres();
    const settings = this.getSettings();

    const existingAreas = [
      ...theatres.filter((t) => t.city === city).map((t) => t.area),
      ...(settings.customAreas?.[city] || []),
    ];

    const match = existingAreas.find((a) => a.toLowerCase() === cleanArea.toLowerCase());
    if (match) {
      return { settings, area: match, isDuplicate: true };
    }

    const nextSettings = this.saveSettings({
      ...settings,
      customAreas: {
        ...settings.customAreas,
        [city]: [...(settings.customAreas?.[city] || []), cleanArea],
      },
    });

    return { settings: nextSettings, area: cleanArea, isDuplicate: false };
  },

  renameArea(city: City, oldArea: string, newArea: string): {
    theatres: Theatre[];
    settings: AppSettings;
  } {
    const cleanNew = String(newArea || '').trim();
    if (!cleanNew) {
      return { theatres: this.getTheatres(), settings: this.getSettings() };
    }

    const theatres = this.getTheatres().map((t) =>
      t.city === city && t.area.toLowerCase() === oldArea.toLowerCase()
        ? { ...t, area: cleanNew }
        : t
    );
    this.saveTheatres(theatres);

    const settings = this.getSettings();
    const cityAreas = (settings.customAreas?.[city] || []).map((a) =>
      a.toLowerCase() === oldArea.toLowerCase() ? cleanNew : a
    );
    const nextSettings = this.saveSettings({
      ...settings,
      customAreas: {
        ...settings.customAreas,
        [city]: Array.from(new Set(cityAreas)),
      },
    });

    return { theatres, settings: nextSettings };
  },

  deleteArea(city: City, areaName: string): {
    theatres: Theatre[];
    settings: AppSettings;
  } {
    const theatres = this.getTheatres().filter(
      (t) => !(t.city === city && t.area.toLowerCase() === areaName.toLowerCase())
    );
    this.saveTheatres(theatres);

    const settings = this.getSettings();
    const cityAreas = (settings.customAreas?.[city] || []).filter(
      (a) => a.toLowerCase() !== areaName.toLowerCase()
    );
    const nextSettings = this.saveSettings({
      ...settings,
      customAreas: {
        ...settings.customAreas,
        [city]: cityAreas,
      },
    });

    return { theatres, settings: nextSettings };
  },

  addTag(tagName: string): AppSettings {
    const clean = String(tagName || '').trim();
    if (!clean) return this.getSettings();
    const settings = this.getSettings();
    const exists = settings.customTags.some((t) => t.toLowerCase() === clean.toLowerCase());
    if (exists) return settings;

    return this.saveSettings({
      ...settings,
      customTags: [...settings.customTags, clean],
    });
  },

  removeTag(tagName: string): AppSettings {
    const settings = this.getSettings();
    return this.saveSettings({
      ...settings,
      customTags: settings.customTags.filter((t) => t !== tagName),
    });
  },

  exportBackup(): BackupPayload {
    return {
      app: 'ReelLog',
      version: 1,
      exportedAt: new Date().toISOString(),
      movies: this.getMovies(),
      theatres: this.getTheatres(),
      settings: this.getSettings(),
    };
  },

  importBackup(payload: unknown): {
    movies: MovieEntry[];
    theatres: Theatre[];
    settings: AppSettings;
  } {
    if (!payload || typeof payload !== 'object') {
      throw new Error('Invalid JSON backup file.');
    }
    const candidate = payload as Partial<BackupPayload>;
    if (!Array.isArray(candidate.movies) || !Array.isArray(candidate.theatres)) {
      throw new Error('Backup file is missing required movies or theatres collections.');
    }

    const movies = this.saveMovies(candidate.movies);
    const theatres = this.saveTheatres(candidate.theatres);
    const settings = this.saveSettings(candidate.settings || DEFAULT_SETTINGS);

    return { movies, theatres, settings };
  },

  loadSampleData(): MovieEntry[] {
    const current = this.getMovies();
    const existingIds = new Set(current.map((m) => m.id));
    const merged = [...current];
    for (const sample of SAMPLE_MOVIES) {
      if (!existingIds.has(sample.id)) {
        merged.push(normalizeMovie(sample));
      }
    }
    return this.saveMovies(merged);
  },

  clearMovies(): { movies: MovieEntry[]; settings: AppSettings } {
    const movies = this.saveMovies([]);
    const settings = this.getSettings();
    const nextSettings = this.saveSettings({ ...settings, top5ByYear: {} });
    return { movies, settings: nextSettings };
  },
};
