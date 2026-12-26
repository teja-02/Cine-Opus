import { useMemo, useState } from 'react';
import {
  Film,
  Plus,
  Repeat,
  RotateCcw,
  Star,
  Ticket,
} from 'lucide-react';
import { CITIES, FORMATS } from '../data/seedData';
import type { MovieEntry } from '../types/movie';
import {
  MONTHS,
  formatINR,
  getWatchMonth,
  getWatchYear,
} from '../utils/formatters';

interface FilterSelectOption {
  value: string;
  label: string;
}

interface FilterSelectProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: Array<string | FilterSelectOption>;
}

function FilterSelect({ label, value, onChange, options }: FilterSelectProps) {
  return (
    <select
      aria-label={label}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={`px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 focus:outline-none focus:ring-2 focus:ring-[#545454] ${
        value !== 'ALL'
          ? 'bg-[#545454] text-white dark:bg-[#F5F5F7] dark:text-[#121212] border-transparent'
          : 'bg-surface border-border-subtle text-text-secondary hover:bg-surface-hover'
      }`}
    >
      <option value="ALL" className="bg-canvas text-text-primary">
        {label}: All
      </option>
      {options.map((opt) => {
        const val = typeof opt === 'object' ? opt.value : opt;
        const text = typeof opt === 'object' ? opt.label : opt;
        return (
          <option key={val} value={val} className="bg-canvas text-text-primary">
            {text}
          </option>
        );
      })}
    </select>
  );
}

interface DashboardPageProps {
  movies: MovieEntry[];
  onOpenLog: () => void;
  onLoadSampleData: () => void;
}

export default function DashboardPage({
  movies,
  onOpenLog,
  onLoadSampleData,
}: DashboardPageProps) {
  const [filters, setFilters] = useState({
    year: 'ALL',
    month: 'ALL',
    format: 'ALL',
    contentType: 'ALL',
    city: 'ALL',
    language: 'ALL',
    rating: 'ALL',
    tag: 'ALL',
  });

  const [theatreTab, setTheatreTab] = useState<'theatres' | 'areas' | 'cities'>('theatres');
  const [crewTab, setCrewTab] = useState<'actors' | 'directors' | 'music'>('actors');

  const filterOptions = useMemo(() => {
    const years = Array.from(
      new Set(movies.map((m) => getWatchYear(m.watchDate)).filter((y): y is string => Boolean(y)))
    ).sort((a, b) => b.localeCompare(a));

    const languages = Array.from(
      new Set(movies.map((m) => m.language).filter(Boolean))
    ).sort();

    const tags = Array.from(
      new Set(movies.flatMap((m) => m.tags || []).filter(Boolean))
    ).sort();

    return { years, languages, tags };
  }, [movies]);

  const hasActiveFilter = Object.values(filters).some((v) => v !== 'ALL');

  const filteredMovies = useMemo(() => {
    return movies.filter((m) => {
      if (filters.year !== 'ALL' && getWatchYear(m.watchDate) !== filters.year) return false;
      if (filters.month !== 'ALL' && getWatchMonth(m.watchDate) !== filters.month) return false;
      if (filters.format !== 'ALL' && m.format !== filters.format) return false;
      if (filters.contentType !== 'ALL' && m.contentType !== filters.contentType) return false;
      if (filters.city !== 'ALL' && m.city !== filters.city) return false;
      if (filters.language !== 'ALL' && m.language !== filters.language) return false;
      if (filters.rating !== 'ALL' && String(m.rating) !== filters.rating) return false;
      if (filters.tag !== 'ALL' && !(m.tags || []).includes(filters.tag)) return false;
      return true;
    });
  }, [movies, filters]);

  const stats = useMemo(() => {
    const totalWatched = filteredMovies.length;
    const movieCount = filteredMovies.filter((m) => m.contentType !== 'Series').length;
    const seriesCount = filteredMovies.filter((m) => m.contentType === 'Series').length;
    const rewatchCount = filteredMovies.filter((m) => m.isRewatch).length;

    const avgRating =
      totalWatched > 0
        ? (
            filteredMovies.reduce((sum, m) => sum + Number(m.rating || 0), 0) / totalWatched
          ).toFixed(1)
        : '0.0';

    const theatreEntries = filteredMovies.filter((m) => m.format === 'Theatre');
    const totalSpend = theatreEntries.reduce((sum, m) => sum + Number(m.ticketPrice || 0), 0);
    const paidTickets = theatreEntries.filter((m) => Number(m.ticketPrice || 0) > 0);
    const avgTicketPrice =
      paidTickets.length > 0
        ? Math.round(
            paidTickets.reduce((sum, m) => sum + Number(m.ticketPrice || 0), 0) /
              paidTickets.length
          )
        : 0;

    // Monthly Trend (Jan - Dec)
    const monthlyCounts = MONTHS.map((m) => ({ ...m, count: 0 }));
    for (const entry of filteredMovies) {
      const mo = getWatchMonth(entry.watchDate);
      const idx = MONTHS.findIndex((m) => m.value === mo);
      if (idx >= 0) monthlyCounts[idx].count += 1;
    }
    const maxMonthly = Math.max(0, ...monthlyCounts.map((m) => m.count));

    // Format Breakdown
    const formatCounts = [
      { label: 'Theatre', count: filteredMovies.filter((m) => m.format === 'Theatre').length },
      {
        label: 'OTT · Movie',
        count: filteredMovies.filter(
          (m) => m.format === 'OTT' && m.contentType !== 'Series'
        ).length,
      },
      {
        label: 'OTT · Series',
        count: filteredMovies.filter(
          (m) => m.format === 'OTT' && m.contentType === 'Series'
        ).length,
      },
      { label: 'Home', count: filteredMovies.filter((m) => m.format === 'Home').length },
    ];

    const ottEntries = filteredMovies.filter((m) => m.format === 'OTT');
    const ottMovies = ottEntries.filter((m) => m.contentType !== 'Series').length;
    const ottSeries = ottEntries.filter((m) => m.contentType === 'Series').length;

    // Language Distribution
    const langMap: Record<string, number> = {};
    for (const m of filteredMovies) {
      const lang = m.language || 'Unknown';
      langMap[lang] = (langMap[lang] || 0) + 1;
    }
    const languages = Object.entries(langMap)
      .map(([label, count]) => ({ label, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);

    // Theatre Analytics
    const theatreMap: Record<
      string,
      { name: string; area: string; city: string; visits: number; spend: number }
    > = {};
    const areaMap: Record<
      string,
      { name: string; area: string; city: string; visits: number; spend: number }
    > = {};
    const cityMap: Record<string, { visits: number; spend: number }> = {
      Chennai: { visits: 0, spend: 0 },
      Thirukovilur: { visits: 0, spend: 0 },
    };

    for (const entry of theatreEntries) {
      const city = entry.city || 'Chennai';
      const price = Number(entry.ticketPrice || 0);

      if (cityMap[city]) {
        cityMap[city].visits += 1;
        cityMap[city].spend += price;
      }

      const thName = entry.theatre || 'Unspecified Theatre';
      const thKey = `${thName}__${city}`;
      if (!theatreMap[thKey]) {
        theatreMap[thKey] = {
          name: thName,
          area: entry.area || '',
          city,
          visits: 0,
          spend: 0,
        };
      }
      theatreMap[thKey].visits += 1;
      theatreMap[thKey].spend += price;

      const areaName = entry.area || 'Unspecified Area';
      const areaKey = `${areaName}__${city}`;
      if (!areaMap[areaKey]) {
        areaMap[areaKey] = { name: areaName, area: areaName, city, visits: 0, spend: 0 };
      }
      areaMap[areaKey].visits += 1;
      areaMap[areaKey].spend += price;
    }

    const topTheatres = Object.values(theatreMap).sort(
      (a, b) => b.visits - a.visits || b.spend - a.spend
    );
    const topAreas = Object.values(areaMap).sort(
      (a, b) => b.visits - a.visits || b.spend - a.spend
    );

    // Top Artists & Crew
    const actorCounts: Record<string, number> = {};
    const directorCounts: Record<string, number> = {};
    const musicCounts: Record<string, number> = {};

    for (const entry of filteredMovies) {
      const actorsInEntry = new Set(
        [entry.hero, entry.heroine, ...(entry.topCast || [])]
          .map((n) => (n ? String(n).trim() : ''))
          .filter(Boolean)
      );
      actorsInEntry.forEach((name) => {
        actorCounts[name] = (actorCounts[name] || 0) + 1;
      });

      if (entry.director) {
        entry.director
          .split(',')
          .map((d) => d.trim())
          .filter(Boolean)
          .forEach((d) => {
            directorCounts[d] = (directorCounts[d] || 0) + 1;
          });
      }

      if (entry.musicDirector) {
        entry.musicDirector
          .split(',')
          .map((m) => m.trim())
          .filter(Boolean)
          .forEach((m) => {
            musicCounts[m] = (musicCounts[m] || 0) + 1;
          });
      }
    }

    const toTop5 = (map: Record<string, number>) =>
      Object.entries(map)
        .map(([name, count]) => ({ name, count }))
        .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
        .slice(0, 5);

    return {
      totalWatched,
      movieCount,
      seriesCount,
      rewatchCount,
      avgRating,
      theatreVisits: theatreEntries.length,
      paidTicketCount: paidTickets.length,
      totalSpend,
      avgTicketPrice,
      monthlyCounts,
      maxMonthly,
      formatCounts,
      ottMovies,
      ottSeries,
      languages,
      topTheatres,
      topAreas,
      cityMap,
      topActors: toTop5(actorCounts),
      topDirectors: toTop5(directorCounts),
      topMusic: toTop5(musicCounts),
    };
  }, [filteredMovies]);

  const resetFilters = () => {
    setFilters({
      year: 'ALL',
      month: 'ALL',
      format: 'ALL',
      contentType: 'ALL',
      city: 'ALL',
      language: 'ALL',
      rating: 'ALL',
      tag: 'ALL',
    });
  };

  if (movies.length === 0) {
    return (
      <div className="py-20 flex flex-col items-center justify-center text-center">
        <div className="w-12 h-12 rounded-2xl border border-border-subtle bg-surface flex items-center justify-center mb-4">
          <Film className="w-6 h-6 text-text-muted" strokeWidth={1.6} />
        </div>
        <h2 className="text-lg font-semibold text-text-primary">No watches logged yet</h2>
        <p className="mt-1.5 text-sm text-text-secondary max-w-sm">
          Log your first theatre visit, OTT movie, or series to see your viewing stats and theatre spend breakdown.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={onOpenLog}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-medium bg-[#545454] text-white dark:bg-[#F5F5F7] dark:text-[#121212] hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Log First Watch</span>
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

  const activeCrewList =
    crewTab === 'actors'
      ? stats.topActors
      : crewTab === 'directors'
      ? stats.topDirectors
      : stats.topMusic;

  return (
    <div className="space-y-6">
      {/* Header & Filters */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h1 className="hidden md:block text-2xl font-semibold tracking-tight text-text-primary">
            Dashboard
          </h1>
          {hasActiveFilter && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 text-xs font-medium text-text-secondary hover:text-text-primary whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Filters</span>
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <FilterSelect
            label="Year"
            value={filters.year}
            onChange={(val) => setFilters({ ...filters, year: val })}
            options={filterOptions.years}
          />
          <FilterSelect
            label="Month"
            value={filters.month}
            onChange={(val) => setFilters({ ...filters, month: val })}
            options={MONTHS}
          />
          <FilterSelect
            label="Format"
            value={filters.format}
            onChange={(val) => setFilters({ ...filters, format: val })}
            options={FORMATS}
          />
          <FilterSelect
            label="Type"
            value={filters.contentType}
            onChange={(val) => setFilters({ ...filters, contentType: val })}
            options={['Movie', 'Series']}
          />
          <FilterSelect
            label="City"
            value={filters.city}
            onChange={(val) => setFilters({ ...filters, city: val })}
            options={CITIES}
          />
          <FilterSelect
            label="Language"
            value={filters.language}
            onChange={(val) => setFilters({ ...filters, language: val })}
            options={filterOptions.languages}
          />
          <FilterSelect
            label="Rating"
            value={filters.rating}
            onChange={(val) => setFilters({ ...filters, rating: val })}
            options={['5', '4', '3', '2', '1'].map((r) => ({
              value: r,
              label: `${r} Stars`,
            }))}
          />
          {filterOptions.tags.length > 0 && (
            <FilterSelect
              label="Tag"
              value={filters.tag}
              onChange={(val) => setFilters({ ...filters, tag: val })}
              options={filterOptions.tags}
            />
          )}
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
        <div className="rounded-2xl border border-border-subtle bg-surface p-4 sm:p-5">
          <span className="text-xs font-medium text-text-muted">Total Watched</span>
          <div className="mt-1.5 text-2xl sm:text-[30px] font-semibold text-text-primary tabular-nums leading-tight">
            {stats.totalWatched}
          </div>
          <p className="mt-1.5 text-xs text-text-secondary tabular-nums">
            {stats.movieCount} Movie{stats.movieCount === 1 ? '' : 's'} · {stats.seriesCount}{' '}
            Series
          </p>
        </div>

        <div className="rounded-2xl border border-border-subtle bg-surface p-4 sm:p-5">
          <span className="text-xs font-medium text-text-muted">Average Rating</span>
          <div className="mt-1.5 flex items-center gap-2">
            <Star className="w-5 h-5 fill-[#F5B400] text-[#F5B400] shrink-0" />
            <span className="text-2xl sm:text-[30px] font-semibold text-text-primary tabular-nums leading-tight">
              {stats.avgRating}
            </span>
            <span className="text-sm text-text-muted font-medium">/ 5</span>
          </div>
          <p className="mt-1.5 text-xs text-text-secondary inline-flex items-center gap-1 tabular-nums">
            <Repeat className="w-3 h-3 text-text-muted" />
            <span>
              {stats.rewatchCount} rewatch{stats.rewatchCount === 1 ? '' : 'es'}
            </span>
          </p>
        </div>

        <div className="rounded-2xl border border-border-subtle bg-surface p-4 sm:p-5">
          <span className="text-xs font-medium text-text-muted">Total Theatre Spend</span>
          <div className="mt-1.5 text-2xl sm:text-[30px] font-semibold text-text-primary tabular-nums leading-tight">
            {formatINR(stats.totalSpend)}
          </div>
          <p className="mt-1.5 text-xs text-text-secondary tabular-nums">
            {stats.theatreVisits} theatre visit{stats.theatreVisits === 1 ? '' : 's'}
          </p>
        </div>

        <div className="rounded-2xl border border-border-subtle bg-surface p-4 sm:p-5">
          <span className="text-xs font-medium text-text-muted">Avg Ticket Price</span>
          <div className="mt-1.5 text-2xl sm:text-[30px] font-semibold text-text-primary tabular-nums leading-tight">
            {formatINR(stats.avgTicketPrice)}
          </div>
          <p className="mt-1.5 text-xs text-text-secondary tabular-nums">
            {stats.paidTicketCount > 0
              ? `Across ${stats.paidTicketCount} paid ticket${stats.paidTicketCount === 1 ? '' : 's'}`
              : 'No paid tickets logged'}
          </p>
        </div>
      </div>

      {/* Charts & Breakdowns Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Monthly Watch Trend */}
        <div className="rounded-2xl border border-border-subtle bg-surface p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-text-primary">Monthly Watch Trend</h2>
            <span className="text-xs text-text-muted tabular-nums">Jan–Dec</span>
          </div>

          <div className="h-44 flex items-end gap-1.5 sm:gap-2 pt-4">
            {stats.monthlyCounts.map((item) => {
              const heightPct =
                stats.maxMonthly > 0 ? Math.round((item.count / stats.maxMonthly) * 100) : 0;
              const isPeak = stats.maxMonthly > 0 && item.count === stats.maxMonthly;

              return (
                <div
                  key={item.value}
                  className="flex-1 h-full flex flex-col items-center justify-end gap-1.5"
                >
                  <span className="text-[11px] font-medium text-text-muted tabular-nums h-4">
                    {item.count > 0 ? item.count : ''}
                  </span>
                  <div className="w-full flex-1 flex items-end justify-center">
                    <div
                      title={`${item.label}: ${item.count}`}
                      style={{ height: item.count > 0 ? `${Math.max(12, heightPct)}%` : '3px' }}
                      className={`w-full max-w-[22px] rounded-t-md transition-all duration-200 ${
                        item.count === 0
                          ? 'bg-border-subtle'
                          : isPeak
                          ? 'bg-[#F5B400]'
                          : 'bg-[#808080] dark:bg-[#545454]'
                      }`}
                    />
                  </div>
                  <span className="text-[10px] font-medium text-text-muted">{item.label}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Theatre Visits & Spend */}
        <div className="rounded-2xl border border-border-subtle bg-surface p-5 flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-4">
            <h2 className="text-base font-semibold text-text-primary">Theatre Analytics</h2>
            <div className="inline-flex p-0.5 rounded-lg border border-border-subtle bg-canvas text-xs gap-0.5">
              {(
                [
                  { id: 'theatres', label: 'Theatres' },
                  { id: 'areas', label: 'Areas' },
                  { id: 'cities', label: 'Cities' },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTheatreTab(t.id)}
                  className={`px-2.5 py-1 rounded-md font-medium transition-colors whitespace-nowrap ${
                    theatreTab === t.id
                      ? 'bg-[#545454] text-white dark:bg-[#F5F5F7] dark:text-[#121212]'
                      : 'text-text-muted hover:text-text-primary'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          {stats.theatreVisits === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center py-8 text-center">
              <Ticket className="w-5 h-5 text-text-muted mb-2" />
              <p className="text-xs text-text-muted">No theatre visits in current filter.</p>
            </div>
          ) : theatreTab === 'cities' ? (
            <div className="space-y-4 pt-1">
              {CITIES.map((city) => {
                const data = stats.cityMap[city];
                const pct =
                  stats.theatreVisits > 0
                    ? Math.round((data.visits / stats.theatreVisits) * 100)
                    : 0;
                return (
                  <div key={city} className="space-y-2 pb-3 border-b border-border-subtle last:border-b-0 last:pb-0">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-medium text-text-primary">{city}</span>
                      <span className="text-xs text-text-secondary tabular-nums">
                        {data.visits} visit{data.visits === 1 ? '' : 's'} · {formatINR(data.spend)}
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-canvas overflow-hidden">
                      <div
                        style={{ width: `${pct}%` }}
                        className="h-full rounded-full bg-[#545454] dark:bg-[#A1A1A6]"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="divide-y divide-border-subtle max-h-56 overflow-y-auto pr-1">
              {(theatreTab === 'theatres' ? stats.topTheatres : stats.topAreas)
                .slice(0, 6)
                .map((item) => (
                  <div
                    key={`${item.name}-${item.city}`}
                    className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-text-primary truncate">
                        {item.name}
                      </p>
                      <p className="text-xs text-text-muted truncate">
                        {theatreTab === 'theatres' && item.area
                          ? `${item.area} · ${item.city}`
                          : item.city}
                      </p>
                    </div>
                    <div className="text-right shrink-0 tabular-nums">
                      <p className="text-xs font-semibold text-text-primary">
                        {item.visits} visit{item.visits === 1 ? '' : 's'}
                      </p>
                      <p className="text-xs text-text-muted">{formatINR(item.spend)}</p>
                    </div>
                  </div>
                ))}
            </div>
          )}
        </div>

        {/* Format & Language Breakdown */}
        <div className="rounded-2xl border border-border-subtle bg-surface p-5 space-y-5">
          <div>
            <div className="flex items-center justify-between mb-3 gap-2">
              <h2 className="text-base font-semibold text-text-primary">Format Breakdown</h2>
              <span className="text-xs text-text-muted tabular-nums whitespace-nowrap">
                OTT: {stats.ottMovies} Movie · {stats.ottSeries} Series
              </span>
            </div>
            <div className="space-y-3">
              {stats.formatCounts.map((item) => {
                const pct =
                  stats.totalWatched > 0
                    ? Math.round((item.count / stats.totalWatched) * 100)
                    : 0;
                return (
                  <div key={item.label} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-text-secondary">{item.label}</span>
                      <span className="text-text-muted tabular-nums">
                        {item.count} ({pct}%)
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-canvas overflow-hidden">
                      <div
                        style={{ width: `${pct}%` }}
                        className="h-full rounded-full bg-[#545454] dark:bg-[#A1A1A6]"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="pt-4 border-t border-border-subtle">
            <h3 className="text-sm font-semibold text-text-primary mb-2.5">Languages</h3>
            {stats.languages.length === 0 ? (
              <p className="text-xs text-text-muted">No language data</p>
            ) : (
              <div className="divide-y divide-border-subtle">
                {stats.languages.map((lang) => (
                  <div
                    key={lang.label}
                    className="py-1.5 flex items-center justify-between text-xs"
                  >
                    <span className="font-medium text-text-primary">{lang.label}</span>
                    <span className="text-text-muted tabular-nums">
                      {lang.count} {lang.count === 1 ? 'watch' : 'watches'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Top Artists & Crew */}
        <div className="rounded-2xl border border-border-subtle bg-surface p-5 flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-4">
            <h2 className="text-base font-semibold text-text-primary">Top Artists & Crew</h2>
            <div className="inline-flex p-0.5 rounded-lg border border-border-subtle bg-canvas text-xs gap-0.5">
              {(
                [
                  { id: 'actors', label: 'Actors' },
                  { id: 'directors', label: 'Directors' },
                  { id: 'music', label: 'Music' },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setCrewTab(t.id)}
                  className={`px-2.5 py-1 rounded-md font-medium transition-colors whitespace-nowrap ${
                    crewTab === t.id
                      ? 'bg-[#545454] text-white dark:bg-[#F5F5F7] dark:text-[#121212]'
                      : 'text-text-muted hover:text-text-primary'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          {activeCrewList.length === 0 ? (
            <div className="flex-1 flex items-center justify-center py-8">
              <p className="text-xs text-text-muted">
                No {crewTab} credits recorded in current filter.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-border-subtle">
              {activeCrewList.map((person, index) => (
                <div
                  key={person.name}
                  className="py-2.5 flex items-center justify-between gap-3 first:pt-0 last:pb-0"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-5 text-xs font-medium text-text-muted tabular-nums">
                      #{index + 1}
                    </span>
                    <span className="text-sm font-medium text-text-primary truncate">
                      {person.name}
                    </span>
                  </div>
                  <span className="text-xs font-medium text-text-muted tabular-nums shrink-0">
                    {person.count} {person.count === 1 ? 'watch' : 'watches'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
