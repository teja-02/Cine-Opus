import { useMemo, useState } from 'react';
import {
  Film,
  Home,
  LayoutGrid,
  List,
  Plus,
  Repeat,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Ticket,
  Tv,
} from 'lucide-react';
import PosterImage from '../components/PosterImage';
import StarRating from '../components/StarRating';
import { CITIES, FORMATS } from '../data/seedData';
import type { MovieEntry, WatchFormat } from '../types/movie';
import {
  MONTHS,
  formatDateReadable,
  formatINR,
  getFormatLabel,
  getWatchMonth,
  getWatchYear,
} from '../utils/formatters';

function FormatIcon({ format }: { format: WatchFormat }) {
  if (format === 'Theatre') return <Ticket className="w-3 h-3 text-text-muted shrink-0" />;
  if (format === 'OTT') return <Tv className="w-3 h-3 text-text-muted shrink-0" />;
  return <Home className="w-3 h-3 text-text-muted shrink-0" />;
}

interface LibraryPageProps {
  movies: MovieEntry[];
  onSelectEntry: (entry: MovieEntry) => void;
  onOpenLog: () => void;
  onLoadSampleData: () => void;
}

export default function LibraryPage({
  movies,
  onSelectEntry,
  onOpenLog,
  onLoadSampleData,
}: LibraryPageProps) {
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('date-desc');
  const [showFilters, setShowFilters] = useState(false);

  const [filters, setFilters] = useState({
    year: 'ALL',
    month: 'ALL',
    format: 'ALL',
    contentType: 'ALL',
    city: 'ALL',
    theatre: 'ALL',
    language: 'ALL',
    rating: 'ALL',
    tag: 'ALL',
    rewatch: 'ALL',
  });

  const options = useMemo(() => {
    const years = Array.from(
      new Set(movies.map((m) => getWatchYear(m.watchDate)).filter((y): y is string => Boolean(y)))
    ).sort((a, b) => b.localeCompare(a));

    const theatres = Array.from(
      new Set(movies.map((m) => m.theatre).filter((t): t is string => Boolean(t)))
    ).sort();

    const languages = Array.from(
      new Set(movies.map((m) => m.language).filter(Boolean))
    ).sort();

    const tags = Array.from(
      new Set(movies.flatMap((m) => m.tags || []).filter(Boolean))
    ).sort();

    return { years, theatres, languages, tags };
  }, [movies]);

  const activeFilterCount = Object.values(filters).filter((v) => v !== 'ALL').length;

  const filteredAndSorted = useMemo(() => {
    const q = search.trim().toLowerCase();

    const filtered = movies.filter((m) => {
      if (q) {
        const haystack = [
          m.title,
          m.director,
          m.musicDirector,
          m.hero,
          m.heroine,
          ...(m.topCast || []),
          m.reviewText,
          m.theatre,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      if (filters.year !== 'ALL' && getWatchYear(m.watchDate) !== filters.year) return false;
      if (filters.month !== 'ALL' && getWatchMonth(m.watchDate) !== filters.month) return false;
      if (filters.format !== 'ALL' && m.format !== filters.format) return false;
      if (filters.contentType !== 'ALL' && m.contentType !== filters.contentType) return false;
      if (filters.city !== 'ALL' && m.city !== filters.city) return false;
      if (filters.theatre !== 'ALL' && m.theatre !== filters.theatre) return false;
      if (filters.language !== 'ALL' && m.language !== filters.language) return false;
      if (filters.rating !== 'ALL' && String(m.rating) !== filters.rating) return false;
      if (filters.tag !== 'ALL' && !(m.tags || []).includes(filters.tag)) return false;
      if (filters.rewatch === 'YES' && !m.isRewatch) return false;
      if (filters.rewatch === 'NO' && m.isRewatch) return false;

      return true;
    });

    return [...filtered].sort((a, b) => {
      switch (sortBy) {
        case 'date-asc':
          return (a.watchDate || '').localeCompare(b.watchDate || '');
        case 'rating-desc':
          return (
            (b.rating || 0) - (a.rating || 0) ||
            (b.watchDate || '').localeCompare(a.watchDate || '')
          );
        case 'rating-asc':
          return (a.rating || 0) - (b.rating || 0);
        case 'price-desc':
          return (b.ticketPrice || 0) - (a.ticketPrice || 0);
        case 'price-asc':
          return (a.ticketPrice || 0) - (b.ticketPrice || 0);
        case 'title-asc':
          return (a.title || '').localeCompare(b.title || '');
        case 'date-desc':
        default:
          return (
            (b.watchDate || '').localeCompare(a.watchDate || '') ||
            (b.createdAt || '').localeCompare(a.createdAt || '')
          );
      }
    });
  }, [movies, search, filters, sortBy]);

  const resetFilters = () => {
    setSearch('');
    setFilters({
      year: 'ALL',
      month: 'ALL',
      format: 'ALL',
      contentType: 'ALL',
      city: 'ALL',
      theatre: 'ALL',
      language: 'ALL',
      rating: 'ALL',
      tag: 'ALL',
      rewatch: 'ALL',
    });
  };

  if (movies.length === 0) {
    return (
      <div className="py-20 flex flex-col items-center justify-center text-center">
        <div className="w-12 h-12 rounded-2xl border border-border-subtle bg-surface flex items-center justify-center mb-4">
          <Film className="w-6 h-6 text-text-muted" strokeWidth={1.6} />
        </div>
        <h2 className="text-lg font-semibold text-text-primary">Your library is empty</h2>
        <p className="mt-1.5 text-sm text-text-secondary max-w-sm">
          Start building your poster wall by logging your latest movie or series.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={onOpenLog}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-medium bg-[#545454] text-white dark:bg-[#F5F5F7] dark:text-[#121212] hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Log Watch</span>
          </button>
          <button
            type="button"
            onClick={onLoadSampleData}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-border-subtle bg-surface hover:bg-surface-hover text-sm font-medium text-text-secondary transition-colors whitespace-nowrap shrink-0"
          >
            <span>Load Sample Entries</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Page Title & Toolbar */}
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h1 className="hidden md:block text-2xl font-semibold tracking-tight text-text-primary">
            Library
          </h1>
          <span className="text-xs text-text-muted tabular-nums">
            {filteredAndSorted.length} of {movies.length} entries
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Search Input */}
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 text-text-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search title, actor, director, music, review..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-border-subtle bg-surface text-sm text-text-primary placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-[#545454]"
            />
          </div>

          {/* Filter Drawer Toggle */}
          <button
            type="button"
            onClick={() => setShowFilters((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              showFilters || activeFilterCount > 0
                ? 'bg-[#545454] text-white dark:bg-[#F5F5F7] dark:text-[#121212] border-transparent'
                : 'bg-surface border-border-subtle text-text-secondary hover:bg-surface-hover'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}</span>
          </button>

          {/* Sort Dropdown */}
          <select
            aria-label="Sort library"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="px-3 py-2 rounded-xl border border-border-subtle bg-surface text-xs font-medium text-text-primary focus:outline-none focus:ring-2 focus:ring-[#545454]"
          >
            <option value="date-desc">Watch Date: Newest</option>
            <option value="date-asc">Watch Date: Oldest</option>
            <option value="rating-desc">Rating: High to Low</option>
            <option value="rating-asc">Rating: Low to High</option>
            <option value="price-desc">Ticket Price: High to Low</option>
            <option value="price-asc">Ticket Price: Low to High</option>
            <option value="title-asc">Title: A–Z</option>
          </select>

          {/* Grid / List Toggle */}
          <div className="inline-flex p-0.5 rounded-xl border border-border-subtle bg-surface gap-0.5 shrink-0">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              aria-label="Poster grid view"
              className={`p-1.5 rounded-lg transition-colors ${
                viewMode === 'grid'
                  ? 'bg-canvas text-text-primary shadow-sm'
                  : 'text-text-muted hover:text-text-primary'
              }`}
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              aria-label="Compact list view"
              className={`p-1.5 rounded-lg transition-colors ${
                viewMode === 'list'
                  ? 'bg-canvas text-text-primary shadow-sm'
                  : 'text-text-muted hover:text-text-primary'
              }`}
            >
              <List className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Collapsible Filter Panel */}
        {showFilters && (
          <div className="rounded-2xl border border-border-subtle bg-surface p-3.5 space-y-3">
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2.5">
              <select
                value={filters.year}
                onChange={(e) => setFilters({ ...filters, year: e.target.value })}
                className="px-2.5 py-2 rounded-lg border border-border-subtle bg-canvas text-xs text-text-primary"
              >
                <option value="ALL">Year: All</option>
                {options.years.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>

              <select
                value={filters.month}
                onChange={(e) => setFilters({ ...filters, month: e.target.value })}
                className="px-2.5 py-2 rounded-lg border border-border-subtle bg-canvas text-xs text-text-primary"
              >
                <option value="ALL">Month: All</option>
                {MONTHS.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label}
                  </option>
                ))}
              </select>

              <select
                value={filters.format}
                onChange={(e) => setFilters({ ...filters, format: e.target.value })}
                className="px-2.5 py-2 rounded-lg border border-border-subtle bg-canvas text-xs text-text-primary"
              >
                <option value="ALL">Format: All</option>
                {FORMATS.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>

              <select
                value={filters.contentType}
                onChange={(e) => setFilters({ ...filters, contentType: e.target.value })}
                className="px-2.5 py-2 rounded-lg border border-border-subtle bg-canvas text-xs text-text-primary"
              >
                <option value="ALL">Type: All</option>
                <option value="Movie">Movie</option>
                <option value="Series">Series</option>
              </select>

              <select
                value={filters.city}
                onChange={(e) => setFilters({ ...filters, city: e.target.value })}
                className="px-2.5 py-2 rounded-lg border border-border-subtle bg-canvas text-xs text-text-primary"
              >
                <option value="ALL">City: All</option>
                {CITIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>

              <select
                value={filters.theatre}
                onChange={(e) => setFilters({ ...filters, theatre: e.target.value })}
                className="px-2.5 py-2 rounded-lg border border-border-subtle bg-canvas text-xs text-text-primary"
              >
                <option value="ALL">Theatre: All</option>
                {options.theatres.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>

              <select
                value={filters.language}
                onChange={(e) => setFilters({ ...filters, language: e.target.value })}
                className="px-2.5 py-2 rounded-lg border border-border-subtle bg-canvas text-xs text-text-primary"
              >
                <option value="ALL">Language: All</option>
                {options.languages.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>

              <select
                value={filters.rating}
                onChange={(e) => setFilters({ ...filters, rating: e.target.value })}
                className="px-2.5 py-2 rounded-lg border border-border-subtle bg-canvas text-xs text-text-primary"
              >
                <option value="ALL">Rating: All</option>
                {[5, 4, 3, 2, 1].map((r) => (
                  <option key={r} value={String(r)}>
                    {r} Star{r > 1 ? 's' : ''}
                  </option>
                ))}
              </select>

              <select
                value={filters.tag}
                onChange={(e) => setFilters({ ...filters, tag: e.target.value })}
                className="px-2.5 py-2 rounded-lg border border-border-subtle bg-canvas text-xs text-text-primary"
              >
                <option value="ALL">Tag: All</option>
                {options.tags.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>

              <select
                value={filters.rewatch}
                onChange={(e) => setFilters({ ...filters, rewatch: e.target.value })}
                className="px-2.5 py-2 rounded-lg border border-border-subtle bg-canvas text-xs text-text-primary"
              >
                <option value="ALL">Rewatch: All</option>
                <option value="YES">Rewatches Only</option>
                <option value="NO">First Watches Only</option>
              </select>
            </div>

            {(activeFilterCount > 0 || search) && (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={resetFilters}
                  className="inline-flex items-center gap-1 text-xs font-medium text-text-secondary hover:text-text-primary"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Clear all filters</span>
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Empty Search Result */}
      {filteredAndSorted.length === 0 ? (
        <div className="py-16 text-center rounded-2xl border border-border-subtle bg-surface">
          <p className="text-sm font-medium text-text-primary">No matching entries found</p>
          <p className="mt-1 text-xs text-text-muted">Try adjusting your search or filters.</p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-3 text-xs font-medium text-text-primary underline underline-offset-2"
          >
            Reset filters
          </button>
        </div>
      ) : viewMode === 'grid' ? (
        /* Letterboxd-Style Poster Grid View */
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-3.5 sm:gap-4">
          {filteredAndSorted.map((entry) => {
            const isSeries = entry.format === 'OTT' && entry.contentType === 'Series';

            return (
              <button
                key={entry.id}
                type="button"
                onClick={() => onSelectEntry(entry)}
                className="group text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#545454] rounded-lg"
              >
                <div className="relative aspect-[2/3] rounded-lg overflow-hidden border border-border-subtle bg-surface transition-transform duration-150 group-hover:scale-[1.02]">
                  <PosterImage
                    posterUrl={entry.posterUrl}
                    title={entry.title}
                    releaseYear={entry.releaseYear}
                    className="w-full h-full"
                  />

                  {/* Minimal Rewatch Icon (top-left) */}
                  {entry.isRewatch && (
                    <span
                      title="Rewatch"
                      className="absolute top-2 left-2 p-1 rounded-md bg-black/65 text-white backdrop-blur-[2px]"
                    >
                      <Repeat className="w-3 h-3" />
                    </span>
                  )}

                  {/* Minimal Series Micro-pill (top-right) */}
                  {isSeries && (
                    <span className="absolute top-2 right-2 px-1.5 py-0.5 rounded bg-black/70 text-white text-[9px] font-semibold tracking-wider uppercase backdrop-blur-[2px]">
                      SERIES
                    </span>
                  )}

                  {/* Desktop Hover Scrim */}
                  <div className="hidden md:flex absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-150 flex-col justify-end p-2.5">
                    <p className="text-xs font-medium text-white line-clamp-2 leading-snug">
                      {entry.title}
                    </p>
                    {entry.releaseYear && (
                      <span className="text-[11px] text-white/75 tabular-nums">
                        {entry.releaseYear}
                      </span>
                    )}
                  </div>
                </div>

                {/* Below Poster Meta Row */}
                <div className="mt-2 px-0.5 flex items-center justify-between gap-1">
                  <StarRating value={entry.rating} size="sm" showEmpty={false} />
                  <div className="flex items-center gap-1 text-[11px] text-text-muted tabular-nums truncate">
                    <FormatIcon format={entry.format} />
                    <span className="truncate">
                      {entry.format === 'Theatre' && entry.city
                        ? entry.city
                        : entry.releaseYear || entry.format}
                    </span>
                  </div>
                </div>
                <p className="md:hidden mt-0.5 px-0.5 text-xs font-medium text-text-primary truncate">
                  {entry.title}
                </p>
              </button>
            );
          })}
        </div>
      ) : (
        /* Compact List View */
        <div className="rounded-2xl border border-border-subtle bg-surface divide-y divide-border-subtle overflow-hidden">
          {filteredAndSorted.map((entry) => (
            <button
              key={entry.id}
              type="button"
              onClick={() => onSelectEntry(entry)}
              className="w-full px-4 py-3 flex items-center gap-3.5 text-left hover:bg-surface-hover transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#545454]"
            >
              <div className="w-10 h-[60px] rounded-md overflow-hidden border border-border-subtle shrink-0">
                <PosterImage
                  posterUrl={entry.posterUrl}
                  title={entry.title}
                  compact
                  className="w-full h-full"
                />
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <p className="text-sm font-medium text-text-primary truncate">
                    {entry.title}
                  </p>
                  {entry.releaseYear && (
                    <span className="text-xs text-text-muted tabular-nums">
                      ({entry.releaseYear})
                    </span>
                  )}
                  <span className="text-xs text-text-muted" aria-hidden="true">
                    ·
                  </span>
                  <span className="text-xs font-medium text-text-secondary">
                    {getFormatLabel(entry)}
                  </span>
                  {entry.isRewatch && (
                    <span title="Rewatch" className="inline-flex text-text-muted">
                      <Repeat className="w-3 h-3" />
                    </span>
                  )}
                </div>

                <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs text-text-muted tabular-nums">
                  <span>{formatDateReadable(entry.watchDate)}</span>
                  {entry.director && <span className="truncate">Dir: {entry.director}</span>}
                  {entry.format === 'Theatre' && (
                    <span className="truncate">
                      {[entry.theatre, entry.city].filter(Boolean).join(', ')}
                      {entry.ticketPrice && entry.ticketPrice > 0
                        ? ` · ${formatINR(entry.ticketPrice)}`
                        : ''}
                    </span>
                  )}
                </div>
              </div>

              <div className="shrink-0">
                <StarRating value={entry.rating} size="sm" />
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
