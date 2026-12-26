import { useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Info,
  Loader2,
  Plus,
  Repeat,
  Search,
  X,
} from 'lucide-react';
import { CITIES, FORMATS } from '../data/seedData';
import {
  fetchTmdbDetails,
  hasTmdbApiKey,
  searchTmdbTitles,
} from '../services/tmdb';
import type {
  AppSettings,
  City,
  ContentType,
  MovieDraft,
  MovieEntry,
  Theatre,
  TmdbSearchResult,
  WatchFormat,
} from '../types/movie';
import { getTodayDateString, splitCommaList } from '../utils/formatters';
import PosterImage from './PosterImage';
import StarRating from './StarRating';

interface LogFormState {
  id: string | null;
  tmdbId: number | null;
  title: string;
  releaseYear: string;
  posterUrl: string;
  language: string;
  genresInput: string;
  director: string;
  musicDirector: string;
  hero: string;
  heroine: string;
  topCastInput: string;
  format: WatchFormat;
  contentType: ContentType;
  watchDate: string;
  isRewatch: boolean;
  city: City;
  area: string;
  theatre: string;
  ticketPrice: string;
  rating: number;
  reviewText: string;
  tags: string[];
}

function buildInitialForm(entry: MovieEntry | null, defaultCity: City = 'Chennai'): LogFormState {
  if (entry) {
    return {
      id: entry.id,
      tmdbId: entry.tmdbId ?? null,
      title: entry.title || '',
      releaseYear: entry.releaseYear !== null && entry.releaseYear !== undefined ? String(entry.releaseYear) : '',
      posterUrl: entry.posterUrl || '',
      language: entry.language || 'Tamil',
      genresInput: Array.isArray(entry.genres) ? entry.genres.join(', ') : '',
      director: entry.director || '',
      musicDirector: entry.musicDirector || '',
      hero: entry.hero || '',
      heroine: entry.heroine || '',
      topCastInput: Array.isArray(entry.topCast) ? entry.topCast.join(', ') : '',
      format: entry.format || 'Theatre',
      contentType:
        entry.format === 'OTT' && entry.contentType === 'Series' ? 'Series' : 'Movie',
      watchDate: entry.watchDate || getTodayDateString(),
      isRewatch: Boolean(entry.isRewatch),
      city: entry.city || defaultCity,
      area: entry.area || '',
      theatre: entry.theatre || '',
      ticketPrice:
        entry.ticketPrice !== null && entry.ticketPrice !== undefined
          ? String(entry.ticketPrice)
          : '',
      rating: entry.rating || 0,
      reviewText: entry.reviewText || '',
      tags: Array.isArray(entry.tags) ? entry.tags : [],
    };
  }

  return {
    id: null,
    tmdbId: null,
    title: '',
    releaseYear: '',
    posterUrl: '',
    language: 'Tamil',
    genresInput: '',
    director: '',
    musicDirector: '',
    hero: '',
    heroine: '',
    topCastInput: '',
    format: 'Theatre',
    contentType: 'Movie',
    watchDate: getTodayDateString(),
    isRewatch: false,
    city: defaultCity,
    area: '',
    theatre: '',
    ticketPrice: '',
    rating: 0,
    reviewText: '',
    tags: [],
  };
}

interface LogModalProps {
  open: boolean;
  editingEntry: MovieEntry | null;
  theatres: Theatre[];
  settings: AppSettings;
  onClose: () => void;
  onSave: (payload: MovieDraft) => void;
  onAddArea: (city: City, areaName: string) => string;
  onAddTheatre: (input: { city: City; area: string; name: string }) => string;
  onAddTag: (tagName: string) => string;
}

export default function LogModal({
  open,
  editingEntry,
  theatres,
  settings,
  onClose,
  onSave,
  onAddArea,
  onAddTheatre,
  onAddTag,
}: LogModalProps) {
  const [form, setForm] = useState<LogFormState>(() => buildInitialForm(editingEntry));
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<TmdbSearchResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [tmdbNotice, setTmdbNotice] = useState('');
  const [manualMode, setManualMode] = useState(false);
  const [showMetadataEditor, setShowMetadataEditor] = useState(false);

  const [addingArea, setAddingArea] = useState(false);
  const [newAreaInput, setNewAreaInput] = useState('');
  const [addingTheatre, setAddingTheatre] = useState(false);
  const [newTheatreInput, setNewTheatreInput] = useState('');
  const [newTagInput, setNewTagInput] = useState('');
  const [formError, setFormError] = useState('');

  const tmdbConfigured = hasTmdbApiKey();

  useEffect(() => {
    if (!open) return;
    setForm(buildInitialForm(editingEntry));
    setSearchQuery('');
    setSearchResults([]);
    setTmdbNotice('');
    setManualMode(Boolean(editingEntry));
    setShowMetadataEditor(Boolean(editingEntry));
    setAddingArea(false);
    setNewAreaInput('');
    setAddingTheatre(false);
    setNewTheatreInput('');
    setNewTagInput('');
    setFormError('');
  }, [open, editingEntry]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const availableAreas = useMemo(() => {
    const fromTheatres = theatres
      .filter((t) => t.city === form.city)
      .map((t) => t.area);
    const fromCustom = settings.customAreas?.[form.city] || [];
    return Array.from(new Set([...fromTheatres, ...fromCustom])).sort((a, b) =>
      a.localeCompare(b)
    );
  }, [theatres, settings.customAreas, form.city]);

  const availableTheatres = useMemo(() => {
    if (!form.area) return [];
    return theatres
      .filter(
        (t) =>
          t.city === form.city && t.area.toLowerCase() === form.area.toLowerCase()
      )
      .map((t) => t.name)
      .sort((a, b) => a.localeCompare(b));
  }, [theatres, form.city, form.area]);

  const castSuggestions = useMemo(() => splitCommaList(form.topCastInput), [form.topCastInput]);

  if (!open) return null;

  const handleFormatChange = (nextFormat: WatchFormat) => {
    setForm((prev) => ({
      ...prev,
      format: nextFormat,
      contentType: nextFormat === 'OTT' ? prev.contentType : 'Movie',
    }));
  };

  const handleContentTypeChange = (nextType: ContentType) => {
    setForm((prev) => ({ ...prev, contentType: nextType }));
    setSearchResults([]);
  };

  const handleSearch = async () => {
    if (!searchQuery.trim()) return;
    setSearching(true);
    setTmdbNotice('');
    const targetType: ContentType = form.format === 'OTT' ? form.contentType : 'Movie';
    const { results, error } = await searchTmdbTitles(searchQuery, targetType);
    setSearching(false);
    setSearchResults(results);
    if (error) {
      setTmdbNotice(error);
    } else if (results.length === 0) {
      setTmdbNotice('No matches found on TMDB. You can add details manually.');
    }
  };

  const handleSelectTmdbResult = async (item: TmdbSearchResult) => {
    setLoadingDetails(true);
    setSearchResults([]);
    setTmdbNotice('');
    const details = await fetchTmdbDetails(item.tmdbId, item.contentType);
    setLoadingDetails(false);

    const merged = details || item;
    setForm((prev) => ({
      ...prev,
      tmdbId: merged.tmdbId,
      title: merged.title || item.title || '',
      releaseYear:
        merged.releaseYear !== null && merged.releaseYear !== undefined
          ? String(merged.releaseYear)
          : '',
      posterUrl: merged.posterUrl || item.posterUrl || '',
      language: merged.language || item.language || 'Tamil',
      genresInput:
        'genres' in merged && Array.isArray(merged.genres) ? merged.genres.join(', ') : '',
      director: 'director' in merged ? merged.director || '' : '',
      musicDirector: 'musicDirector' in merged ? merged.musicDirector || '' : '',
      topCastInput:
        'topCast' in merged && Array.isArray(merged.topCast) ? merged.topCast.join(', ') : '',
      hero: '',
      heroine: '',
    }));
    setManualMode(true);
    setShowMetadataEditor(false);
  };

  const handleSaveNewArea = () => {
    const clean = newAreaInput.trim();
    if (!clean) return;
    const resolvedArea = onAddArea(form.city, clean);
    setForm((prev) => ({ ...prev, area: resolvedArea, theatre: '' }));
    setNewAreaInput('');
    setAddingArea(false);
  };

  const handleSaveNewTheatre = () => {
    const clean = newTheatreInput.trim();
    if (!clean || !form.area) return;
    const resolvedName = onAddTheatre({
      city: form.city,
      area: form.area,
      name: clean,
    });
    setForm((prev) => ({ ...prev, theatre: resolvedName }));
    setNewTheatreInput('');
    setAddingTheatre(false);
  };

  const toggleTag = (tag: string) => {
    setForm((prev) => {
      const exists = prev.tags.includes(tag);
      return {
        ...prev,
        tags: exists ? prev.tags.filter((t) => t !== tag) : [...prev.tags, tag],
      };
    });
  };

  const handleAddCustomTag = () => {
    const clean = newTagInput.trim();
    if (!clean) return;
    const savedTag = onAddTag(clean);
    setForm((prev) => ({
      ...prev,
      tags: prev.tags.includes(savedTag) ? prev.tags : [...prev.tags, savedTag],
    }));
    setNewTagInput('');
  };

  const handleSubmit = (e?: FormEvent) => {
    if (e) e.preventDefault();
    setFormError('');

    if (!form.title.trim()) {
      setFormError('Please enter or select a title.');
      return;
    }
    if (!form.rating || form.rating < 1 || form.rating > 5) {
      setFormError('Please select a star rating from 1 to 5.');
      return;
    }

    const payload: MovieDraft = {
      id: form.id,
      tmdbId: form.tmdbId,
      title: form.title.trim(),
      releaseYear: form.releaseYear ? Number(form.releaseYear) : null,
      posterUrl: form.posterUrl.trim() || null,
      language: form.language.trim() || 'Tamil',
      genres: splitCommaList(form.genresInput),
      director: form.director.trim(),
      musicDirector: form.musicDirector.trim(),
      hero: form.hero.trim() || null,
      heroine: form.heroine.trim() || null,
      topCast: splitCommaList(form.topCastInput),
      format: form.format,
      contentType: form.format === 'OTT' ? form.contentType : 'Movie',
      watchDate: form.watchDate || getTodayDateString(),
      isRewatch: Boolean(form.isRewatch),
      city: form.format === 'Theatre' ? form.city : null,
      area: form.format === 'Theatre' ? form.area || null : null,
      theatre: form.format === 'Theatre' ? form.theatre || null : null,
      ticketPrice:
        form.format === 'Theatre'
          ? form.ticketPrice !== ''
            ? Math.max(0, Number(form.ticketPrice))
            : 0
          : null,
      rating: form.rating,
      reviewText: form.reviewText.trim(),
      tags: form.tags,
    };

    onSave(payload);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label={editingEntry ? 'Edit Watch Entry' : 'Log Watch Entry'}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full md:max-w-[540px] h-full bg-canvas border-l border-border-subtle flex flex-col shadow-2xl">
        {/* Sticky Header */}
        <div className="px-5 py-4 border-b border-border-subtle flex items-center justify-between shrink-0">
          <div>
            <h2 className="text-lg font-semibold text-text-primary tracking-tight">
              {editingEntry ? 'Edit Entry' : 'Log a Watch'}
            </h2>
            <p className="text-xs text-text-muted">
              {form.format === 'OTT' ? `OTT · ${form.contentType}` : form.format}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-2 rounded-lg text-text-muted hover:text-text-primary hover:bg-surface-hover transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#545454]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-5 py-5 space-y-6">
          {/* SECTION 1: Title & Format */}
          <section className="space-y-3.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-text-secondary">
                1. Title & Format
              </span>
              {!manualMode && (
                <button
                  type="button"
                  onClick={() => {
                    setManualMode(true);
                    setShowMetadataEditor(true);
                  }}
                  className="text-xs font-medium text-text-secondary hover:text-text-primary underline underline-offset-2 whitespace-nowrap shrink-0"
                >
                  + Add Manually
                </button>
              )}
            </div>

            {/* Watch Format Segmented Toggle */}
            <div className="grid grid-cols-3 p-1 rounded-xl border border-border-subtle bg-surface gap-1">
              {FORMATS.map((fmt) => {
                const active = form.format === fmt;
                return (
                  <button
                    key={fmt}
                    type="button"
                    onClick={() => handleFormatChange(fmt)}
                    className={`py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-canvas text-text-primary shadow-sm border border-border-subtle'
                        : 'text-text-muted hover:text-text-primary border border-transparent'
                    }`}
                  >
                    {fmt}
                  </button>
                );
              })}
            </div>

            {/* Conditional OTT Movie / Series Toggle */}
            {form.format === 'OTT' && (
              <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl border border-border-subtle bg-surface">
                <span className="text-xs font-medium text-text-secondary">OTT Content Type</span>
                <div className="inline-flex p-0.5 rounded-lg border border-border-subtle bg-canvas gap-0.5">
                  {(['Movie', 'Series'] as ContentType[]).map((type) => {
                    const active = form.contentType === type;
                    return (
                      <button
                        key={type}
                        type="button"
                        onClick={() => handleContentTypeChange(type)}
                        className={`px-3 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                          active
                            ? 'bg-[#545454] text-white dark:bg-[#F5F5F7] dark:text-[#121212]'
                            : 'text-text-muted hover:text-text-primary'
                        }`}
                      >
                        {type}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* TMDB Search Bar */}
            <div className="space-y-2">
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-text-muted absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        void handleSearch();
                      }
                    }}
                    placeholder={`Search TMDB ${
                      form.format === 'OTT' && form.contentType === 'Series' ? 'series' : 'movie'
                    }...`}
                    className="w-full pl-9 pr-3 py-2 rounded-xl border border-border-subtle bg-surface text-sm text-text-primary placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-[#545454]"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => void handleSearch()}
                  disabled={searching}
                  className="px-4 py-2 rounded-xl border border-border-subtle bg-surface hover:bg-surface-hover text-sm font-medium text-text-primary transition-colors disabled:opacity-50 whitespace-nowrap shrink-0"
                >
                  {searching ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Search'}
                </button>
              </div>

              {!tmdbConfigured && !manualMode && (
                <div className="flex items-start gap-2 p-3 rounded-xl border border-border-subtle bg-surface text-xs text-text-secondary">
                  <Info className="w-4 h-4 text-text-muted shrink-0 mt-0.5" />
                  <span>
                    TMDB API key is not configured in <code className="font-mono">.env</code>.{' '}
                    <button
                      type="button"
                      onClick={() => {
                        setManualMode(true);
                        setShowMetadataEditor(true);
                      }}
                      className="font-medium text-text-primary underline underline-offset-2"
                    >
                      Add Manually
                    </button>{' '}
                    to log immediately.
                  </span>
                </div>
              )}

              {tmdbNotice && (
                <p className="text-xs text-text-secondary px-1">{tmdbNotice}</p>
              )}

              {/* TMDB Results Dropdown */}
              {searchResults.length > 0 && (
                <div className="rounded-xl border border-border-subtle bg-surface divide-y divide-border-subtle max-h-64 overflow-y-auto">
                  {searchResults.map((item) => (
                    <button
                      key={`${item.contentType}-${item.tmdbId}`}
                      type="button"
                      onClick={() => void handleSelectTmdbResult(item)}
                      className="w-full flex items-center gap-3 p-2.5 text-left hover:bg-surface-hover transition-colors"
                    >
                      <PosterImage
                        posterUrl={item.posterUrl}
                        title={item.title}
                        compact
                        className="w-10 h-14 rounded border border-border-subtle shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-text-primary truncate">
                          {item.title}
                        </p>
                        <p className="text-xs text-text-muted tabular-nums">
                          {item.releaseYear || 'Year N/A'} · {item.language}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              )}

              {loadingDetails && (
                <div className="flex items-center gap-2 text-xs text-text-muted py-2">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Fetching credits & poster...</span>
                </div>
              )}
            </div>

            {/* Selected Preview Card / Manual Fields */}
            {(manualMode || form.title) && (
              <div className="rounded-xl border border-border-subtle bg-surface p-3.5 space-y-3">
                <div className="flex items-start gap-3">
                  <PosterImage
                    posterUrl={form.posterUrl}
                    title={form.title}
                    releaseYear={form.releaseYear ? Number(form.releaseYear) : null}
                    compact
                    className="w-12 h-[72px] rounded-md border border-border-subtle shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-text-primary truncate">
                      {form.title || 'New Manual Entry'}
                    </p>
                    <p className="text-xs text-text-secondary mt-0.5 tabular-nums">
                      {[form.releaseYear, form.language].filter(Boolean).join(' · ') ||
                        'Fill title & metadata below'}
                    </p>
                    {form.director && (
                      <p className="text-xs text-text-muted mt-0.5 truncate">
                        Dir: {form.director}
                      </p>
                    )}
                    <button
                      type="button"
                      onClick={() => setShowMetadataEditor((prev) => !prev)}
                      className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-text-secondary hover:text-text-primary"
                    >
                      <span>{showMetadataEditor ? 'Hide' : 'Edit'} Metadata</span>
                      {showMetadataEditor ? (
                        <ChevronUp className="w-3.5 h-3.5" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                </div>

                {showMetadataEditor && (
                  <div className="pt-3 border-t border-border-subtle grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-medium text-text-secondary mb-1">
                        Title <span className="text-danger">*</span>
                      </label>
                      <input
                        type="text"
                        value={form.title}
                        onChange={(e) => setForm({ ...form, title: e.target.value })}
                        placeholder="Movie or Series title"
                        className="w-full px-3 py-2 rounded-lg border border-border-subtle bg-canvas text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-[#545454]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-text-secondary mb-1">
                        Release Year
                      </label>
                      <input
                        type="number"
                        value={form.releaseYear}
                        onChange={(e) => setForm({ ...form, releaseYear: e.target.value })}
                        placeholder="2026"
                        className="w-full px-3 py-2 rounded-lg border border-border-subtle bg-canvas text-sm text-text-primary tabular-nums focus:outline-none focus:ring-2 focus:ring-[#545454]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-text-secondary mb-1">
                        Language
                      </label>
                      <input
                        type="text"
                        value={form.language}
                        onChange={(e) => setForm({ ...form, language: e.target.value })}
                        placeholder="Tamil, English..."
                        className="w-full px-3 py-2 rounded-lg border border-border-subtle bg-canvas text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-[#545454]"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-xs font-medium text-text-secondary mb-1">
                        Poster URL (optional)
                      </label>
                      <input
                        type="url"
                        value={form.posterUrl}
                        onChange={(e) => setForm({ ...form, posterUrl: e.target.value })}
                        placeholder="https://image.tmdb.org/..."
                        className="w-full px-3 py-2 rounded-lg border border-border-subtle bg-canvas text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-[#545454]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-text-secondary mb-1">
                        {form.format === 'OTT' && form.contentType === 'Series'
                          ? 'Director / Creator'
                          : 'Director'}
                      </label>
                      <input
                        type="text"
                        value={form.director}
                        onChange={(e) => setForm({ ...form, director: e.target.value })}
                        placeholder="Director name"
                        className="w-full px-3 py-2 rounded-lg border border-border-subtle bg-canvas text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-[#545454]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-text-secondary mb-1">
                        Music Director
                      </label>
                      <input
                        type="text"
                        value={form.musicDirector}
                        onChange={(e) => setForm({ ...form, musicDirector: e.target.value })}
                        placeholder="Composer name"
                        className="w-full px-3 py-2 rounded-lg border border-border-subtle bg-canvas text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-[#545454]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-text-secondary mb-1">
                        Hero (optional)
                      </label>
                      <input
                        type="text"
                        value={form.hero}
                        onChange={(e) => setForm({ ...form, hero: e.target.value })}
                        placeholder="Lead actor"
                        className="w-full px-3 py-2 rounded-lg border border-border-subtle bg-canvas text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-[#545454]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-text-secondary mb-1">
                        Heroine (optional)
                      </label>
                      <input
                        type="text"
                        value={form.heroine}
                        onChange={(e) => setForm({ ...form, heroine: e.target.value })}
                        placeholder="Lead actress"
                        className="w-full px-3 py-2 rounded-lg border border-border-subtle bg-canvas text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-[#545454]"
                      />
                    </div>

                    {castSuggestions.length > 0 && (!form.hero || !form.heroine) && (
                      <div className="sm:col-span-2 flex flex-wrap items-center gap-1.5">
                        <span className="text-[11px] text-text-muted">Quick fill:</span>
                        {castSuggestions.slice(0, 4).map((actor) => (
                          <button
                            key={actor}
                            type="button"
                            onClick={() =>
                              setForm((prev) => ({
                                ...prev,
                                hero: !prev.hero ? actor : prev.hero,
                                heroine:
                                  prev.hero && !prev.heroine && prev.hero !== actor
                                    ? actor
                                    : prev.heroine,
                              }))
                            }
                            className="px-2 py-0.5 rounded-md border border-border-subtle bg-canvas hover:bg-surface-hover text-[11px] text-text-secondary whitespace-nowrap"
                          >
                            + {actor}
                          </button>
                        ))}
                      </div>
                    )}

                    <div className="sm:col-span-2">
                      <label className="block text-xs font-medium text-text-secondary mb-1">
                        Top Cast (comma-separated)
                      </label>
                      <input
                        type="text"
                        value={form.topCastInput}
                        onChange={(e) => setForm({ ...form, topCastInput: e.target.value })}
                        placeholder="Actor 1, Actor 2, Actor 3"
                        className="w-full px-3 py-2 rounded-lg border border-border-subtle bg-canvas text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-[#545454]"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-xs font-medium text-text-secondary mb-1">
                        Genres (comma-separated)
                      </label>
                      <input
                        type="text"
                        value={form.genresInput}
                        onChange={(e) => setForm({ ...form, genresInput: e.target.value })}
                        placeholder="Action, Thriller, Drama"
                        className="w-full px-3 py-2 rounded-lg border border-border-subtle bg-canvas text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-[#545454]"
                      />
                    </div>
                  </div>
                )}
              </div>
            )}
          </section>

          {/* SECTION 2: Watch Details */}
          <section className="space-y-3.5 pt-4 border-t border-border-subtle">
            <span className="block text-xs font-semibold text-text-secondary">
              2. Watch Details
            </span>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-text-secondary mb-1">
                  Watch Date
                </label>
                <input
                  type="date"
                  value={form.watchDate}
                  onChange={(e) => setForm({ ...form, watchDate: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-border-subtle bg-surface text-sm text-text-primary tabular-nums focus:outline-none focus:ring-2 focus:ring-[#545454]"
                />
              </div>

              <div className="flex items-end">
                <button
                  type="button"
                  onClick={() => setForm((prev) => ({ ...prev, isRewatch: !prev.isRewatch }))}
                  className={`w-full py-2 px-3 rounded-xl border text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap ${
                    form.isRewatch
                      ? 'bg-[#545454] text-white dark:bg-[#F5F5F7] dark:text-[#121212] border-transparent'
                      : 'bg-surface border-border-subtle text-text-secondary hover:bg-surface-hover'
                  }`}
                >
                  <Repeat className="w-4 h-4" />
                  <span>Rewatch</span>
                </button>
              </div>
            </div>

            {/* Conditional Theatre Fields */}
            {form.format === 'Theatre' && (
              <div className="rounded-xl border border-border-subtle bg-surface p-3.5 space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-text-secondary mb-1">
                      City
                    </label>
                    <select
                      value={form.city}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          city: e.target.value as City,
                          area: '',
                          theatre: '',
                        }))
                      }
                      className="w-full px-3 py-2 rounded-lg border border-border-subtle bg-canvas text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-[#545454]"
                    >
                      {CITIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-text-secondary mb-1">
                      Ticket Price (₹)
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="1"
                      value={form.ticketPrice}
                      onChange={(e) => setForm({ ...form, ticketPrice: e.target.value })}
                      placeholder="0"
                      className="w-full px-3 py-2 rounded-lg border border-border-subtle bg-canvas text-sm text-text-primary tabular-nums focus:outline-none focus:ring-2 focus:ring-[#545454]"
                    />
                  </div>
                </div>

                {/* Area Dropdown + Inline Add */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-medium text-text-secondary">Area</label>
                    <button
                      type="button"
                      onClick={() => setAddingArea((prev) => !prev)}
                      className="text-xs font-medium text-text-secondary hover:text-text-primary whitespace-nowrap"
                    >
                      {addingArea ? 'Cancel' : '+ Add New Area'}
                    </button>
                  </div>

                  {addingArea ? (
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={newAreaInput}
                        onChange={(e) => setNewAreaInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleSaveNewArea();
                          }
                        }}
                        placeholder={`New area in ${form.city}`}
                        className="flex-1 px-3 py-2 rounded-lg border border-border-subtle bg-canvas text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-[#545454]"
                      />
                      <button
                        type="button"
                        onClick={handleSaveNewArea}
                        className="px-3.5 py-2 rounded-lg bg-[#545454] text-white dark:bg-[#F5F5F7] dark:text-[#121212] text-xs font-medium whitespace-nowrap shrink-0"
                      >
                        Add
                      </button>
                    </div>
                  ) : (
                    <select
                      value={form.area}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          area: e.target.value,
                          theatre: '',
                        }))
                      }
                      className="w-full px-3 py-2 rounded-lg border border-border-subtle bg-canvas text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-[#545454]"
                    >
                      <option value="">Select Area...</option>
                      {availableAreas.map((area) => (
                        <option key={area} value={area}>
                          {area}
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                {/* Theatre Dropdown + Inline Add */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-medium text-text-secondary">Theatre</label>
                    {form.area && (
                      <button
                        type="button"
                        onClick={() => setAddingTheatre((prev) => !prev)}
                        className="text-xs font-medium text-text-secondary hover:text-text-primary whitespace-nowrap"
                      >
                        {addingTheatre ? 'Cancel' : '+ Add New Theatre'}
                      </button>
                    )}
                  </div>

                  {addingTheatre ? (
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={newTheatreInput}
                        onChange={(e) => setNewTheatreInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleSaveNewTheatre();
                          }
                        }}
                        placeholder={`New theatre in ${form.area}`}
                        className="flex-1 px-3 py-2 rounded-lg border border-border-subtle bg-canvas text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-[#545454]"
                      />
                      <button
                        type="button"
                        onClick={handleSaveNewTheatre}
                        className="px-3.5 py-2 rounded-lg bg-[#545454] text-white dark:bg-[#F5F5F7] dark:text-[#121212] text-xs font-medium whitespace-nowrap shrink-0"
                      >
                        Add
                      </button>
                    </div>
                  ) : (
                    <select
                      value={form.theatre}
                      disabled={!form.area}
                      onChange={(e) => setForm({ ...form, theatre: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-border-subtle bg-canvas text-sm text-text-primary disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-[#545454]"
                    >
                      <option value="">
                        {form.area ? 'Select Theatre...' : 'Select an area first'}
                      </option>
                      {availableTheatres.map((th) => (
                        <option key={th} value={th}>
                          {th}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              </div>
            )}
          </section>

          {/* SECTION 3: Rating & Tags */}
          <section className="space-y-3.5 pt-4 border-t border-border-subtle">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-text-secondary">
                3. Rating & Tags <span className="text-danger">*</span>
              </span>
              {form.rating > 0 && (
                <span className="text-xs font-medium text-text-secondary tabular-nums">
                  {form.rating} / 5
                </span>
              )}
            </div>

            <div className="flex items-center justify-center py-2 rounded-xl border border-border-subtle bg-surface">
              <StarRating
                value={form.rating}
                onChange={(val) => setForm({ ...form, rating: val })}
                size="lg"
              />
            </div>

            <div className="space-y-2.5">
              <div className="flex flex-wrap gap-1.5">
                {settings.customTags.map((tag) => {
                  const selected = form.tags.includes(tag);
                  return (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => toggleTag(tag)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap ${
                        selected
                          ? 'bg-[#545454] text-white dark:bg-[#F5F5F7] dark:text-[#121212] border-transparent'
                          : 'bg-surface border-border-subtle text-text-secondary hover:bg-surface-hover'
                      }`}
                    >
                      {tag}
                    </button>
                  );
                })}
              </div>

              <div className="flex gap-2">
                <input
                  type="text"
                  value={newTagInput}
                  onChange={(e) => setNewTagInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddCustomTag();
                    }
                  }}
                  placeholder="+ Add custom tag..."
                  className="flex-1 px-3 py-2 rounded-lg border border-border-subtle bg-surface text-xs text-text-primary placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-[#545454]"
                />
                <button
                  type="button"
                  onClick={handleAddCustomTag}
                  className="px-3 py-2 rounded-lg border border-border-subtle bg-surface hover:bg-surface-hover text-xs font-medium text-text-primary inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Tag</span>
                </button>
              </div>
            </div>
          </section>

          {/* SECTION 4: Review */}
          <section className="space-y-2 pt-4 border-t border-border-subtle">
            <label
              htmlFor="review-input"
              className="block text-xs font-semibold text-text-secondary"
            >
              4. Review (Optional)
            </label>
            <textarea
              id="review-input"
              rows={3}
              value={form.reviewText}
              onChange={(e) => setForm({ ...form, reviewText: e.target.value })}
              placeholder="Quick thought or full review..."
              className="w-full px-3 py-2.5 rounded-xl border border-border-subtle bg-surface text-sm text-text-primary placeholder:text-text-muted leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#545454]"
            />
          </section>

          {formError && (
            <p className="text-xs font-medium text-danger bg-surface border border-border-subtle rounded-lg px-3 py-2">
              {formError}
            </p>
          )}
        </form>

        {/* Sticky Footer */}
        <div className="px-5 py-3.5 border-t border-border-subtle bg-canvas flex items-center justify-end gap-2.5 shrink-0 pb-safe">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-border-subtle bg-surface hover:bg-surface-hover text-sm font-medium text-text-primary transition-colors whitespace-nowrap shrink-0"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => handleSubmit()}
            className="px-5 py-2 rounded-xl text-sm font-medium bg-[#545454] text-white dark:bg-[#F5F5F7] dark:text-[#121212] hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
          >
            {editingEntry ? 'Save Changes' : 'Save Entry'}
          </button>
        </div>
      </div>
    </div>
  );
}
