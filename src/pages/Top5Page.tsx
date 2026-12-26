import { useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Search,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react';
import PosterImage from '../components/PosterImage';
import StarRating from '../components/StarRating';
import type { MovieEntry } from '../types/movie';
import {
  getCurrentYearString,
  getFormatLabel,
  getWatchYear,
} from '../utils/formatters';

interface Top5PageProps {
  movies: MovieEntry[];
  top5ByYear: Record<string, Array<string | null>>;
  onUpdateTop5: (year: string, slotIds: Array<string | null>) => void;
  onSelectEntry: (entry: MovieEntry) => void;
}

export default function Top5Page({
  movies,
  top5ByYear,
  onUpdateTop5,
  onSelectEntry,
}: Top5PageProps) {
  const currentYear = getCurrentYearString();

  const availableYears = useMemo(() => {
    const years = new Set<string>([
      currentYear,
      ...movies.map((m) => getWatchYear(m.watchDate)).filter((y): y is string => Boolean(y)),
      ...Object.keys(top5ByYear || {}),
    ]);
    return Array.from(years).sort((a, b) => b.localeCompare(a));
  }, [movies, top5ByYear, currentYear]);

  const [selectedYear, setSelectedYear] = useState<string>(currentYear);
  const [pickerSlot, setPickerSlot] = useState<number | null>(null);
  const [pickerSearch, setPickerSearch] = useState('');

  const yearMovies = useMemo(() => {
    return movies
      .filter((m) => getWatchYear(m.watchDate) === selectedYear)
      .sort(
        (a, b) =>
          (b.rating || 0) - (a.rating || 0) ||
          (b.watchDate || '').localeCompare(a.watchDate || '')
      );
  }, [movies, selectedYear]);

  const slotIds = useMemo<Array<string | null>>(() => {
    const saved = top5ByYear?.[selectedYear] || [];
    return [0, 1, 2, 3, 4].map((idx) => {
      const id = saved[idx];
      if (!id) return null;
      return movies.some((m) => m.id === id) ? id : null;
    });
  }, [top5ByYear, selectedYear, movies]);

  const slotEntries = useMemo(() => {
    return slotIds.map((id) => (id ? movies.find((m) => m.id === id) || null : null));
  }, [slotIds, movies]);

  const pickerCandidates = useMemo(() => {
    const q = pickerSearch.trim().toLowerCase();
    return yearMovies.filter((m) => {
      if (!q) return true;
      return (
        m.title.toLowerCase().includes(q) ||
        (m.director || '').toLowerCase().includes(q)
      );
    });
  }, [yearMovies, pickerSearch]);

  const handleAssignSlot = (slotIndex: number, movieId: string) => {
    const next = [...slotIds];
    const existingIdx = next.findIndex((id) => id === movieId);
    if (existingIdx >= 0) {
      next[existingIdx] = null;
    }
    next[slotIndex] = movieId;
    onUpdateTop5(selectedYear, next);
    setPickerSlot(null);
    setPickerSearch('');
  };

  const handleClearSlot = (slotIndex: number) => {
    const next = [...slotIds];
    next[slotIndex] = null;
    onUpdateTop5(selectedYear, next);
  };

  const handleSwap = (idxA: number, idxB: number) => {
    if (idxB < 0 || idxB > 4) return;
    const next = [...slotIds];
    const temp = next[idxA];
    next[idxA] = next[idxB];
    next[idxB] = temp;
    onUpdateTop5(selectedYear, next);
  };

  const handleSuggestHighestRated = () => {
    const next = [...slotIds];
    const alreadyPicked = new Set(next.filter((id): id is string => Boolean(id)));
    const candidates = yearMovies.filter((m) => !alreadyPicked.has(m.id));

    let candidateIdx = 0;
    for (let i = 0; i < 5; i += 1) {
      if (!next[i] && candidateIdx < candidates.length) {
        next[i] = candidates[candidateIdx].id;
        candidateIdx += 1;
      }
    }
    onUpdateTop5(selectedYear, next);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="hidden md:block text-2xl font-semibold tracking-tight text-text-primary">
            Top 5 of {selectedYear}
          </h1>
          <p className="text-xs sm:text-sm text-text-secondary">
            Curate your five favourite watches from {selectedYear}.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <select
            aria-label="Select Top 5 Year"
            value={selectedYear}
            onChange={(e) => setSelectedYear(e.target.value)}
            className="px-3 py-2 rounded-xl border border-border-subtle bg-surface text-sm font-medium text-text-primary tabular-nums focus:outline-none focus:ring-2 focus:ring-[#545454]"
          >
            {availableYears.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>

          <button
            type="button"
            disabled={yearMovies.length === 0}
            onClick={handleSuggestHighestRated}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-border-subtle bg-surface hover:bg-surface-hover text-xs sm:text-sm font-medium text-text-primary disabled:opacity-45 transition-colors whitespace-nowrap shrink-0"
          >
            <Sparkles className="w-4 h-4 text-[#F5B400]" />
            <span>Suggest Highest Rated</span>
          </button>
        </div>
      </div>

      {/* 5-Slot Shelf */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
        {slotEntries.map((entry, idx) => {
          const rank = idx + 1;

          if (!entry) {
            return (
              <button
                key={rank}
                type="button"
                onClick={() => {
                  setPickerSlot(idx);
                  setPickerSearch('');
                }}
                className="group relative aspect-[2/3] rounded-xl border-2 border-dashed border-[#808080]/55 hover:border-[#545454] dark:hover:border-[#F5F5F7] bg-surface/50 flex flex-col items-center justify-center gap-2 p-4 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F5B400]"
              >
                <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-md bg-[#F5B400] text-[#121212] text-xs font-bold tabular-nums shadow-sm">
                  #{rank}
                </span>
                <Plus className="w-6 h-6 text-text-muted group-hover:text-text-primary transition-colors" />
                <span className="text-xs font-medium text-text-muted group-hover:text-text-primary">
                  Pick #{rank}
                </span>
              </button>
            );
          }

          const isSeries = entry.format === 'OTT' && entry.contentType === 'Series';

          return (
            <div key={rank} className="flex flex-col">
              <div className="relative aspect-[2/3] rounded-xl overflow-hidden border border-border-subtle bg-surface group">
                <button
                  type="button"
                  onClick={() => onSelectEntry(entry)}
                  className="w-full h-full block focus:outline-none"
                >
                  <PosterImage
                    posterUrl={entry.posterUrl}
                    title={entry.title}
                    releaseYear={entry.releaseYear}
                    className="w-full h-full transition-transform duration-150 group-hover:scale-[1.02]"
                  />
                </button>

                {/* Gold Rank Badge */}
                <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-md bg-[#F5B400] text-[#121212] text-xs font-bold tabular-nums shadow-sm pointer-events-none">
                  #{rank}
                </span>

                {/* Series Micro-pill */}
                {isSeries && (
                  <span className="absolute top-2.5 right-2.5 px-1.5 py-0.5 rounded bg-black/75 text-white text-[9px] font-semibold uppercase tracking-wider pointer-events-none">
                    SERIES
                  </span>
                )}

                {/* Clear Slot Button */}
                <button
                  type="button"
                  onClick={() => handleClearSlot(idx)}
                  aria-label={`Remove rank #${rank}`}
                  className="absolute bottom-2 right-2 p-1.5 rounded-full bg-black/70 text-white opacity-90 md:opacity-0 md:group-hover:opacity-100 hover:bg-black transition-opacity"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="mt-2 px-0.5 space-y-1">
                <button
                  type="button"
                  onClick={() => onSelectEntry(entry)}
                  className="block w-full text-left text-sm font-medium text-text-primary truncate hover:underline"
                >
                  {entry.title}
                </button>

                <div className="flex items-center justify-between gap-1">
                  <StarRating value={entry.rating} size="sm" showEmpty={false} />
                  <span className="text-[11px] text-text-muted truncate">
                    {getFormatLabel(entry)}
                  </span>
                </div>

                {/* Reorder & Replace Controls */}
                <div className="pt-1 flex items-center justify-between">
                  <div className="inline-flex items-center gap-1">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => handleSwap(idx, idx - 1)}
                      aria-label={`Move #${rank} left`}
                      className="p-1.5 rounded border border-border-subtle bg-surface hover:bg-surface-hover disabled:opacity-30 text-text-secondary"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === 4}
                      onClick={() => handleSwap(idx, idx + 1)}
                      aria-label={`Move #${rank} right`}
                      className="p-1.5 rounded border border-border-subtle bg-surface hover:bg-surface-hover disabled:opacity-30 text-text-secondary"
                    >
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setPickerSlot(idx);
                      setPickerSearch('');
                    }}
                    className="text-[11px] font-medium text-text-muted hover:text-text-primary"
                  >
                    Change
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {yearMovies.length === 0 && (
        <div className="rounded-2xl border border-border-subtle bg-surface p-6 text-center">
          <Trophy className="w-5 h-5 text-text-muted mx-auto mb-2" />
          <p className="text-sm font-medium text-text-primary">
            No entries logged for {selectedYear} yet
          </p>
          <p className="mt-1 text-xs text-text-muted">
            Log movies or series watched in {selectedYear} to add them to this shelf.
          </p>
        </div>
      )}

      {/* Picker Modal */}
      {pickerSlot !== null && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-label={`Select Rank #${pickerSlot + 1}`}
          onClick={(e) => {
            if (e.target === e.currentTarget) setPickerSlot(null);
          }}
        >
          <div className="w-full max-w-md rounded-2xl border border-border-subtle bg-canvas shadow-2xl flex flex-col max-h-[80vh] overflow-hidden">
            <div className="px-4 py-3.5 border-b border-border-subtle flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded-md bg-[#F5B400] text-[#121212] text-xs font-bold tabular-nums">
                  #{pickerSlot + 1}
                </span>
                <h2 className="text-sm font-semibold text-text-primary">
                  Pick from {selectedYear} Watches
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setPickerSlot(null)}
                aria-label="Close picker"
                className="p-1.5 rounded-lg text-text-muted hover:text-text-primary hover:bg-surface-hover"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 border-b border-border-subtle">
              <div className="relative">
                <Search className="w-4 h-4 text-text-muted absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  autoFocus
                  value={pickerSearch}
                  onChange={(e) => setPickerSearch(e.target.value)}
                  placeholder={`Search ${selectedYear} watches...`}
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-border-subtle bg-surface text-sm text-text-primary placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-[#545454]"
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-border-subtle">
              {pickerCandidates.length === 0 ? (
                <p className="p-6 text-center text-xs text-text-muted">
                  No watches found for {selectedYear}.
                </p>
              ) : (
                pickerCandidates.map((item) => {
                  const alreadyRank = slotIds.indexOf(item.id);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleAssignSlot(pickerSlot, item.id)}
                      className="w-full px-4 py-2.5 flex items-center gap-3 text-left hover:bg-surface-hover transition-colors"
                    >
                      <div className="w-9 h-[54px] rounded border border-border-subtle overflow-hidden shrink-0">
                        <PosterImage
                          posterUrl={item.posterUrl}
                          title={item.title}
                          compact
                          className="w-full h-full"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-text-primary truncate">
                          {item.title}
                        </p>
                        <div className="mt-0.5 flex items-center gap-2">
                          <StarRating value={item.rating} size="sm" showEmpty={false} />
                          <span className="text-xs text-text-muted">
                            {getFormatLabel(item)}
                          </span>
                        </div>
                      </div>
                      {alreadyRank >= 0 && (
                        <span className="text-xs font-semibold text-[#D49B00] dark:text-[#F5B400] tabular-nums shrink-0">
                          #{alreadyRank + 1}
                        </span>
                      )}
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
