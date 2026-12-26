import { useEffect } from 'react';
import {
  Calendar,
  MapPin,
  Pencil,
  Repeat,
  Ticket,
  Trash2,
  X,
} from 'lucide-react';
import type { MovieEntry } from '../types/movie';
import {
  formatDateReadable,
  formatINR,
  getFormatLabel,
} from '../utils/formatters';
import PosterImage from './PosterImage';
import StarRating from './StarRating';

interface DetailModalProps {
  entry: MovieEntry | null;
  onClose: () => void;
  onEdit: (entry: MovieEntry) => void;
  onDelete: (entry: MovieEntry) => void;
}

export default function DetailModal({
  entry,
  onClose,
  onEdit,
  onDelete,
}: DetailModalProps) {
  useEffect(() => {
    if (!entry) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [entry, onClose]);

  if (!entry) return null;

  const isTheatre = entry.format === 'Theatre';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/55 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label={entry.title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-2xl max-h-[90vh] rounded-2xl border border-border-subtle bg-canvas shadow-2xl flex flex-col overflow-hidden">
        {/* Top Bar */}
        <div className="px-5 py-3.5 border-b border-border-subtle flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2 text-xs text-text-secondary">
            <span className="font-medium">{getFormatLabel(entry)}</span>
            {entry.isRewatch && (
              <>
                <span aria-hidden="true" className="text-text-muted">·</span>
                <span className="inline-flex items-center gap-1 text-text-muted">
                  <Repeat className="w-3 h-3" />
                  <span>Rewatch</span>
                </span>
              </>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close detail modal"
            className="p-1.5 rounded-lg text-text-muted hover:text-text-primary hover:bg-surface-hover transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#545454]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6">
          <div className="grid grid-cols-1 sm:grid-cols-[190px_1fr] gap-6">
            {/* Left Column: Poster & Rating */}
            <div className="flex flex-col items-center sm:items-start">
              <div className="w-44 sm:w-full aspect-[2/3] rounded-xl overflow-hidden border border-border-subtle shadow-sm">
                <PosterImage
                  posterUrl={entry.posterUrl}
                  title={entry.title}
                  releaseYear={entry.releaseYear}
                  className="w-full h-full"
                />
              </div>
              <div className="mt-3.5 flex items-center gap-2">
                <StarRating value={entry.rating} size="md" />
                <span className="text-sm font-semibold text-text-primary tabular-nums">
                  {entry.rating}/5
                </span>
              </div>
            </div>

            {/* Right Column: Info, Credits, Theatre Receipt, Review */}
            <div className="space-y-4 min-w-0">
              <div>
                <h2 className="text-xl font-semibold text-text-primary tracking-tight leading-snug">
                  {entry.title}
                </h2>
                <p className="mt-1 text-sm text-text-secondary tabular-nums">
                  {[
                    entry.releaseYear,
                    entry.language,
                    entry.genres?.length > 0 ? entry.genres.join(', ') : null,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
              </div>

              {/* Crew Grid */}
              {(entry.director ||
                entry.musicDirector ||
                entry.hero ||
                entry.heroine ||
                entry.topCast?.length > 0) && (
                <div className="grid grid-cols-2 gap-x-4 gap-y-2.5 pt-3 border-t border-border-subtle text-xs">
                  {entry.director && (
                    <div>
                      <span className="block text-text-muted">
                        {entry.format === 'OTT' && entry.contentType === 'Series'
                          ? 'Director / Creator'
                          : 'Director'}
                      </span>
                      <span className="font-medium text-text-primary">{entry.director}</span>
                    </div>
                  )}
                  {entry.musicDirector && (
                    <div>
                      <span className="block text-text-muted">Music</span>
                      <span className="font-medium text-text-primary">
                        {entry.musicDirector}
                      </span>
                    </div>
                  )}
                  {entry.hero && (
                    <div>
                      <span className="block text-text-muted">Hero</span>
                      <span className="font-medium text-text-primary">{entry.hero}</span>
                    </div>
                  )}
                  {entry.heroine && (
                    <div>
                      <span className="block text-text-muted">Heroine</span>
                      <span className="font-medium text-text-primary">{entry.heroine}</span>
                    </div>
                  )}
                  {entry.topCast?.length > 0 && (
                    <div className="col-span-2">
                      <span className="block text-text-muted">Cast</span>
                      <span className="font-medium text-text-primary">
                        {entry.topCast.join(', ')}
                      </span>
                    </div>
                  )}
                </div>
              )}

              {/* Theatre Receipt / Watch Date */}
              {isTheatre ? (
                <div className="rounded-xl border border-border-subtle bg-surface p-3.5 space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-text-primary">
                      <Ticket className="w-3.5 h-3.5 text-text-muted" />
                      <span>Theatre Receipt</span>
                    </span>
                    <span className="font-semibold text-text-primary tabular-nums">
                      {entry.ticketPrice && entry.ticketPrice > 0
                        ? formatINR(entry.ticketPrice)
                        : 'Free / ₹0'}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-text-secondary">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-text-muted shrink-0" />
                      <span>
                        {[entry.theatre, entry.area, entry.city].filter(Boolean).join(', ') ||
                          entry.city ||
                          'Unspecified theatre'}
                      </span>
                    </span>
                    <span className="inline-flex items-center gap-1 tabular-nums">
                      <Calendar className="w-3.5 h-3.5 text-text-muted shrink-0" />
                      <span>{formatDateReadable(entry.watchDate)}</span>
                    </span>
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-2 text-xs text-text-secondary tabular-nums pt-1">
                  <Calendar className="w-3.5 h-3.5 text-text-muted" />
                  <span>Watched on {formatDateReadable(entry.watchDate)}</span>
                </div>
              )}

              {/* Tags (clean inline metadata) */}
              {entry.tags?.length > 0 && (
                <div className="pt-2 border-t border-border-subtle">
                  <span className="block text-xs text-text-muted mb-1">Tags</span>
                  <p className="text-xs font-medium text-text-secondary">
                    {entry.tags.join(' · ')}
                  </p>
                </div>
              )}

              {/* Review */}
              {entry.reviewText && (
                <div className="pt-3 border-t border-border-subtle">
                  <span className="block text-xs text-text-muted mb-1">Review</span>
                  <p className="text-sm text-text-primary leading-relaxed whitespace-pre-line">
                    {entry.reviewText}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-5 py-3.5 border-t border-border-subtle bg-canvas flex items-center justify-between shrink-0">
          <button
            type="button"
            onClick={() => onDelete(entry)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium text-danger hover:bg-surface-hover transition-colors whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D93025]"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Delete</span>
          </button>

          <button
            type="button"
            onClick={() => onEdit(entry)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-medium bg-[#545454] text-white dark:bg-[#F5F5F7] dark:text-[#121212] hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#545454]"
          >
            <Pencil className="w-3.5 h-3.5" />
            <span>Edit Entry</span>
          </button>
        </div>
      </div>
    </div>
  );
}
