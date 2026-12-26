import { useMemo, useRef, useState } from 'react';
import type { ChangeEvent } from 'react';
import {
  Check,
  ChevronDown,
  ChevronRight,
  Database,
  Download,
  Moon,
  Pencil,
  Plus,
  Sun,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { CITIES } from '../data/seedData';
import type { AppSettings, City, Theatre } from '../types/movie';

interface SettingsPageProps {
  settings: AppSettings;
  theatres: Theatre[];
  moviesCount: number;
  onToggleTheme: () => void;
  onAddArea: (city: City, areaName: string) => string;
  onRenameArea: (city: City, oldArea: string, newArea: string) => void;
  onDeleteArea: (city: City, areaName: string) => void;
  onAddTheatre: (input: { city: City; area: string; name: string }) => string;
  onUpdateTheatre: (id: string, updates: Partial<Pick<Theatre, 'city' | 'area' | 'name'>>) => void;
  onDeleteTheatre: (id: string) => void;
  onAddTag: (tagName: string) => string;
  onRemoveTag: (tagName: string) => void;
  onExportJson: () => void;
  onImportJson: (rawText: string) => void;
  onLoadSampleData: () => void;
  onRequestClearData: () => void;
}

export default function SettingsPage({
  settings,
  theatres,
  moviesCount,
  onToggleTheme,
  onAddArea,
  onRenameArea,
  onDeleteArea,
  onAddTheatre,
  onUpdateTheatre,
  onDeleteTheatre,
  onAddTag,
  onRemoveTag,
  onExportJson,
  onImportJson,
  onLoadSampleData,
  onRequestClearData,
}: SettingsPageProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [expandedCity, setExpandedCity] = useState<City | null>('Chennai');
  const [newAreaByCity, setNewAreaByCity] = useState<Record<City, string>>({
    Chennai: '',
    Thirukovilur: '',
  });
  const [newTheatreByArea, setNewTheatreByArea] = useState<Record<string, string>>({});
  const [editingArea, setEditingArea] = useState<{
    city: City;
    oldArea: string;
    value: string;
  } | null>(null);
  const [editingTheatre, setEditingTheatre] = useState<{
    id: string;
    value: string;
  } | null>(null);
  const [newTag, setNewTag] = useState('');

  const groupedTheatres = useMemo(() => {
    const result: Record<City, Array<{ area: string; items: Theatre[] }>> = {
      Chennai: [],
      Thirukovilur: [],
    };
    for (const city of CITIES) {
      const cityTheatres = theatres.filter((t) => t.city === city);
      const customCityAreas = settings.customAreas?.[city] || [];
      const allAreas = Array.from(
        new Set([...cityTheatres.map((t) => t.area), ...customCityAreas])
      ).sort((a, b) => a.localeCompare(b));

      result[city] = allAreas.map((area) => ({
        area,
        items: cityTheatres
          .filter((t) => t.area.toLowerCase() === area.toLowerCase())
          .sort((a, b) => a.name.localeCompare(b.name)),
      }));
    }
    return result;
  }, [theatres, settings.customAreas]);

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onImportJson(reader.result);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="max-w-3xl space-y-6">
      <h1 className="hidden md:block text-2xl font-semibold tracking-tight text-text-primary">
        Settings
      </h1>

      {/* Appearance */}
      <section className="rounded-2xl border border-border-subtle bg-surface p-5">
        <h2 className="text-base font-semibold text-text-primary mb-3">Appearance</h2>
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-text-primary">Theme</p>
            <p className="text-xs text-text-muted">
              Switch between clean Light Mode and cinema Dark Mode.
            </p>
          </div>
          <div className="inline-flex p-1 rounded-xl border border-border-subtle bg-canvas gap-0.5 shrink-0">
            <button
              type="button"
              onClick={() => settings.theme !== 'light' && onToggleTheme()}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                settings.theme === 'light'
                  ? 'bg-[#545454] text-white'
                  : 'text-text-muted hover:text-text-primary'
              }`}
            >
              <Sun className="w-3.5 h-3.5" />
              <span>Light</span>
            </button>
            <button
              type="button"
              onClick={() => settings.theme !== 'dark' && onToggleTheme()}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                settings.theme === 'dark'
                  ? 'bg-[#F5F5F7] text-[#121212]'
                  : 'text-text-muted hover:text-text-primary'
              }`}
            >
              <Moon className="w-3.5 h-3.5" />
              <span>Dark</span>
            </button>
          </div>
        </div>
      </section>

      {/* Theatres Directory */}
      <section className="rounded-2xl border border-border-subtle bg-surface p-5 space-y-4">
        <div>
          <h2 className="text-base font-semibold text-text-primary">Theatres Directory</h2>
          <p className="text-xs text-text-muted mt-0.5">
            Add, rename, or remove areas and screens across Chennai and Thirukovilur.
          </p>
        </div>

        <div className="space-y-3">
          {CITIES.map((city) => {
            const isExpanded = expandedCity === city;
            const areas = groupedTheatres[city] || [];

            return (
              <div
                key={city}
                className="rounded-xl border border-border-subtle bg-canvas overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => setExpandedCity(isExpanded ? null : city)}
                  className="w-full px-4 py-3 flex items-center justify-between text-left hover:bg-surface-hover transition-colors"
                >
                  <div className="flex items-center gap-2">
                    {isExpanded ? (
                      <ChevronDown className="w-4 h-4 text-text-muted" />
                    ) : (
                      <ChevronRight className="w-4 h-4 text-text-muted" />
                    )}
                    <span className="text-sm font-semibold text-text-primary">{city}</span>
                  </div>
                  <span className="text-xs text-text-muted tabular-nums">
                    {areas.length} areas ·{' '}
                    {areas.reduce((sum, a) => sum + a.items.length, 0)} screens
                  </span>
                </button>

                {isExpanded && (
                  <div className="p-4 border-t border-border-subtle space-y-4 bg-surface/40">
                    {/* Add Area */}
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={newAreaByCity[city] || ''}
                        onChange={(e) =>
                          setNewAreaByCity({ ...newAreaByCity, [city]: e.target.value })
                        }
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && newAreaByCity[city]?.trim()) {
                            e.preventDefault();
                            onAddArea(city, newAreaByCity[city]);
                            setNewAreaByCity({ ...newAreaByCity, [city]: '' });
                          }
                        }}
                        placeholder={`Add new area in ${city}...`}
                        className="flex-1 px-3 py-2 rounded-lg border border-border-subtle bg-canvas text-xs text-text-primary placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-[#545454]"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (!newAreaByCity[city]?.trim()) return;
                          onAddArea(city, newAreaByCity[city]);
                          setNewAreaByCity({ ...newAreaByCity, [city]: '' });
                        }}
                        className="px-3 py-2 rounded-lg bg-[#545454] text-white dark:bg-[#F5F5F7] dark:text-[#121212] text-xs font-medium inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add Area</span>
                      </button>
                    </div>

                    {/* Areas List */}
                    <div className="divide-y divide-border-subtle">
                      {areas.map(({ area, items }) => {
                        const areaKey = `${city}__${area}`;
                        const isEditingThisArea =
                          editingArea?.city === city && editingArea?.oldArea === area;

                        return (
                          <div key={areaKey} className="py-3.5 first:pt-1 last:pb-0 space-y-2.5">
                            <div className="flex items-center justify-between gap-2">
                              {isEditingThisArea ? (
                                <div className="flex-1 flex items-center gap-1.5">
                                  <input
                                    type="text"
                                    value={editingArea.value}
                                    onChange={(e) =>
                                      setEditingArea({ ...editingArea, value: e.target.value })
                                    }
                                    className="flex-1 px-2.5 py-1.5 rounded border border-border-subtle bg-canvas text-xs text-text-primary"
                                  />
                                  <button
                                    type="button"
                                    onClick={() => {
                                      onRenameArea(city, area, editingArea.value);
                                      setEditingArea(null);
                                    }}
                                    aria-label="Save area name"
                                    className="p-1.5 rounded bg-canvas hover:bg-surface-hover text-text-primary"
                                  >
                                    <Check className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setEditingArea(null)}
                                    aria-label="Cancel rename"
                                    className="p-1.5 rounded bg-canvas hover:bg-surface-hover text-text-muted"
                                  >
                                    <X className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              ) : (
                                <>
                                  <span className="text-xs font-semibold text-text-primary">
                                    {area}
                                  </span>
                                  <div className="flex items-center gap-1">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setEditingArea({ city, oldArea: area, value: area })
                                      }
                                      aria-label={`Rename ${area}`}
                                      className="p-1 rounded text-text-muted hover:text-text-primary"
                                    >
                                      <Pencil className="w-3 h-3" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => onDeleteArea(city, area)}
                                      aria-label={`Delete ${area}`}
                                      className="p-1 rounded text-text-muted hover:text-danger"
                                    >
                                      <Trash2 className="w-3 h-3" />
                                    </button>
                                  </div>
                                </>
                              )}
                            </div>

                            {/* Theatres in Area */}
                            <div className="pl-2 divide-y divide-border-subtle/70">
                              {items.map((th) => {
                                const isEditingTh = editingTheatre?.id === th.id;
                                return (
                                  <div
                                    key={th.id}
                                    className="py-1.5 flex items-center justify-between gap-2 text-xs"
                                  >
                                    {isEditingTh ? (
                                      <div className="flex-1 flex items-center gap-1.5">
                                        <input
                                          type="text"
                                          value={editingTheatre.value}
                                          onChange={(e) =>
                                            setEditingTheatre({
                                              ...editingTheatre,
                                              value: e.target.value,
                                            })
                                          }
                                          className="flex-1 px-2 py-1 rounded border border-border-subtle bg-canvas text-xs text-text-primary"
                                        />
                                        <button
                                          type="button"
                                          onClick={() => {
                                            if (editingTheatre.value.trim()) {
                                              onUpdateTheatre(th.id, {
                                                name: editingTheatre.value.trim(),
                                              });
                                            }
                                            setEditingTheatre(null);
                                          }}
                                          className="p-1 rounded bg-canvas text-text-primary"
                                        >
                                          <Check className="w-3 h-3" />
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => setEditingTheatre(null)}
                                          className="p-1 rounded bg-canvas text-text-muted"
                                        >
                                          <X className="w-3 h-3" />
                                        </button>
                                      </div>
                                    ) : (
                                      <>
                                        <span className="text-text-secondary truncate">
                                          {th.name}
                                        </span>
                                        <div className="flex items-center gap-1 shrink-0">
                                          <button
                                            type="button"
                                            onClick={() =>
                                              setEditingTheatre({ id: th.id, value: th.name })
                                            }
                                            aria-label={`Rename ${th.name}`}
                                            className="p-1 rounded text-text-muted hover:text-text-primary"
                                          >
                                            <Pencil className="w-3 h-3" />
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() => onDeleteTheatre(th.id)}
                                            aria-label={`Delete ${th.name}`}
                                            className="p-1 rounded text-text-muted hover:text-danger"
                                          >
                                            <Trash2 className="w-3 h-3" />
                                          </button>
                                        </div>
                                      </>
                                    )}
                                  </div>
                                );
                              })}
                            </div>

                            {/* Add Theatre inside Area */}
                            <div className="flex gap-1.5 pt-1 pl-2">
                              <input
                                type="text"
                                value={newTheatreByArea[areaKey] || ''}
                                onChange={(e) =>
                                  setNewTheatreByArea({
                                    ...newTheatreByArea,
                                    [areaKey]: e.target.value,
                                  })
                                }
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter' && newTheatreByArea[areaKey]?.trim()) {
                                    e.preventDefault();
                                    onAddTheatre({
                                      city,
                                      area,
                                      name: newTheatreByArea[areaKey],
                                    });
                                    setNewTheatreByArea({ ...newTheatreByArea, [areaKey]: '' });
                                  }
                                }}
                                placeholder={`Add screen in ${area}...`}
                                className="flex-1 px-2.5 py-1.5 rounded-lg border border-border-subtle bg-canvas text-xs text-text-primary placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-[#545454]"
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  if (!newTheatreByArea[areaKey]?.trim()) return;
                                  onAddTheatre({
                                    city,
                                    area,
                                    name: newTheatreByArea[areaKey],
                                  });
                                  setNewTheatreByArea({ ...newTheatreByArea, [areaKey]: '' });
                                }}
                                className="px-2.5 py-1.5 rounded-lg border border-border-subtle bg-canvas hover:bg-surface-hover text-xs font-medium text-text-primary whitespace-nowrap shrink-0"
                              >
                                + Add
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Custom Tags */}
      <section className="rounded-2xl border border-border-subtle bg-surface p-5 space-y-3.5">
        <div>
          <h2 className="text-base font-semibold text-text-primary">Custom Tags</h2>
          <p className="text-xs text-text-muted mt-0.5">
            Manage quick-select tags shown in the Log modal.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {settings.customTags.map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={() => onRemoveTag(tag)}
              aria-label={`Remove tag ${tag}`}
              title={`Remove "${tag}"`}
              className="group inline-flex items-center gap-1.5 pl-2.5 pr-2 py-1 rounded-lg border border-border-subtle bg-canvas hover:bg-surface-hover text-xs font-medium text-text-primary transition-colors whitespace-nowrap"
            >
              <span>{tag}</span>
              <X className="w-3 h-3 text-text-muted group-hover:text-danger transition-colors" />
            </button>
          ))}
        </div>

        <div className="flex gap-2">
          <input
            type="text"
            value={newTag}
            onChange={(e) => setNewTag(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && newTag.trim()) {
                e.preventDefault();
                onAddTag(newTag);
                setNewTag('');
              }
            }}
            placeholder="New tag name..."
            className="flex-1 px-3 py-2 rounded-lg border border-border-subtle bg-canvas text-xs text-text-primary placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-[#545454]"
          />
          <button
            type="button"
            onClick={() => {
              if (!newTag.trim()) return;
              onAddTag(newTag);
              setNewTag('');
            }}
            className="px-3.5 py-2 rounded-lg bg-[#545454] text-white dark:bg-[#F5F5F7] dark:text-[#121212] text-xs font-medium inline-flex items-center gap-1 whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Tag</span>
          </button>
        </div>
      </section>

      {/* Backup & Data */}
      <section className="rounded-2xl border border-border-subtle bg-surface p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-text-primary">Backup & Data</h2>
            <p className="text-xs text-text-muted mt-0.5 tabular-nums">
              {moviesCount} logged entr{moviesCount === 1 ? 'y' : 'ies'} stored locally in browser
            </p>
          </div>
          <Database className="w-4 h-4 text-text-muted shrink-0" />
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={onExportJson}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-border-subtle bg-canvas hover:bg-surface-hover text-xs sm:text-sm font-medium text-text-primary transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-4 h-4" />
            <span>Export JSON</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-border-subtle bg-canvas hover:bg-surface-hover text-xs sm:text-sm font-medium text-text-primary transition-colors whitespace-nowrap shrink-0"
          >
            <Upload className="w-4 h-4" />
            <span>Import JSON</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleFileChange}
            className="hidden"
          />

          <button
            type="button"
            onClick={onLoadSampleData}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-border-subtle bg-canvas hover:bg-surface-hover text-xs sm:text-sm font-medium text-text-secondary transition-colors whitespace-nowrap shrink-0"
          >
            <span>Load Sample Watches</span>
          </button>

          {moviesCount > 0 && (
            <button
              type="button"
              onClick={onRequestClearData}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-border-subtle bg-canvas hover:bg-surface-hover text-xs sm:text-sm font-medium text-danger transition-colors whitespace-nowrap shrink-0"
            >
              <Trash2 className="w-4 h-4" />
              <span>Clear All Watches</span>
            </button>
          )}
        </div>
      </section>

      {/* Storage Architecture Note */}
      <section className="rounded-2xl border border-border-subtle bg-surface p-5">
        <h2 className="text-base font-semibold text-text-primary">Account & Storage</h2>
        <p className="mt-1 text-xs text-text-secondary leading-relaxed">
          Data is persisted in private local-first mode (<code className="font-mono">localStorage</code> via{' '}
          <code className="font-mono">src/services/storage.ts</code>), structured as a clean
          repository layer so it can be swapped directly to Firebase Auth and Firestore whenever
          you want cloud sync.
        </p>
      </section>
    </div>
  );
}
