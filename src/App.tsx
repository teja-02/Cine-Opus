import { useCallback, useEffect, useState } from 'react';
import ConfirmDialog from './components/ConfirmDialog';
import DetailModal from './components/DetailModal';
import LogModal from './components/LogModal';
import Navbar from './components/Navbar';
import Toast from './components/Toast';
import DashboardPage from './pages/DashboardPage';
import LibraryPage from './pages/LibraryPage';
import SettingsPage from './pages/SettingsPage';
import Top5Page from './pages/Top5Page';
import { storageService } from './services/storage';
import type {
  AppSettings,
  City,
  MovieDraft,
  MovieEntry,
  NavTab,
  Theatre,
  ToastMessage,
} from './types/movie';
import { getTodayDateString } from './utils/formatters';

function initializeState(): {
  movies: MovieEntry[];
  theatres: Theatre[];
  settings: AppSettings;
} {
  storageService.init();
  return {
    movies: storageService.getMovies(),
    theatres: storageService.getTheatres(),
    settings: storageService.getSettings(),
  };
}

export default function App() {
  const [initial] = useState(initializeState);
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [movies, setMovies] = useState<MovieEntry[]>(initial.movies);
  const [theatres, setTheatres] = useState<Theatre[]>(initial.theatres);
  const [settings, setSettings] = useState<AppSettings>(initial.settings);

  const [logModalOpen, setLogModalOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState<MovieEntry | null>(null);
  const [selectedEntry, setSelectedEntry] = useState<MovieEntry | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<MovieEntry | null>(null);
  const [clearAllConfirmOpen, setClearAllConfirmOpen] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const showToast = useCallback((message: string, type: 'success' | 'error' = 'success') => {
    setToast({ id: Date.now(), message, type });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 2800);
    return () => clearTimeout(timer);
  }, [toast]);

  // Apply Light/Dark class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [settings.theme]);

  const handleToggleTheme = () => {
    const nextTheme = settings.theme === 'dark' ? 'light' : 'dark';
    const nextSettings = storageService.saveSettings({ ...settings, theme: nextTheme });
    setSettings(nextSettings);
  };

  const handleOpenNewLog = () => {
    setEditingEntry(null);
    setLogModalOpen(true);
  };

  const handleSaveEntry = (payload: MovieDraft) => {
    const { movies: nextMovies, saved } = storageService.upsertMovie(payload);
    setMovies(nextMovies);
    setLogModalOpen(false);
    setEditingEntry(null);
    if (selectedEntry?.id === saved.id) {
      setSelectedEntry(saved);
    }
    showToast(payload.id ? 'Updated watch entry' : 'Saved watch entry');
  };

  const handleConfirmDelete = () => {
    if (!deleteTarget) return;
    const { movies: nextMovies, settings: nextSettings } = storageService.deleteMovie(
      deleteTarget.id
    );
    setMovies(nextMovies);
    setSettings(nextSettings);
    setSelectedEntry(null);
    setDeleteTarget(null);
    showToast('Deleted entry');
  };

  const handleAddArea = (city: City, areaName: string): string => {
    const { settings: nextSettings, area, isDuplicate } = storageService.addCustomArea(
      city,
      areaName
    );
    setSettings(nextSettings);
    showToast(isDuplicate ? `Using existing area "${area}"` : `Added area "${area}"`);
    return area;
  };

  const handleRenameArea = (city: City, oldArea: string, newArea: string) => {
    const { theatres: nextTheatres, settings: nextSettings } = storageService.renameArea(
      city,
      oldArea,
      newArea
    );
    setTheatres(nextTheatres);
    setSettings(nextSettings);
    showToast(`Renamed area to "${newArea}"`);
  };

  const handleDeleteArea = (city: City, areaName: string) => {
    const { theatres: nextTheatres, settings: nextSettings } = storageService.deleteArea(
      city,
      areaName
    );
    setTheatres(nextTheatres);
    setSettings(nextSettings);
    showToast(`Removed area "${areaName}"`);
  };

  const handleAddTheatre = ({
    city,
    area,
    name,
  }: {
    city: City;
    area: string;
    name: string;
  }): string => {
    const { theatres: nextTheatres, added, isDuplicate } = storageService.addTheatre({
      city,
      area,
      name,
    });
    setTheatres(nextTheatres);
    showToast(
      isDuplicate ? `Using existing theatre "${added.name}"` : `Added "${added.name}"`
    );
    return added.name;
  };

  const handleUpdateTheatre = (
    id: string,
    updates: Partial<Pick<Theatre, 'city' | 'area' | 'name'>>
  ) => {
    const nextTheatres = storageService.updateTheatre(id, updates);
    setTheatres(nextTheatres);
    showToast('Updated theatre');
  };

  const handleDeleteTheatre = (id: string) => {
    const nextTheatres = storageService.deleteTheatre(id);
    setTheatres(nextTheatres);
    showToast('Deleted theatre');
  };

  const handleAddTag = (tagName: string): string => {
    const clean = String(tagName || '').trim();
    const nextSettings = storageService.addTag(clean);
    setSettings(nextSettings);
    return (
      nextSettings.customTags.find((t) => t.toLowerCase() === clean.toLowerCase()) || clean
    );
  };

  const handleRemoveTag = (tagName: string) => {
    const nextSettings = storageService.removeTag(tagName);
    setSettings(nextSettings);
    showToast(`Removed tag "${tagName}"`);
  };

  const handleUpdateTop5 = (year: string, slotIds: Array<string | null>) => {
    const nextSettings = storageService.saveSettings({
      ...settings,
      top5ByYear: {
        ...(settings.top5ByYear || {}),
        [year]: slotIds,
      },
    });
    setSettings(nextSettings);
  };

  const handleExportJson = () => {
    const data = storageService.exportBackup();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `reellog-backup-${getTodayDateString()}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast('Exported JSON backup');
  };

  const handleImportJson = (rawText: string) => {
    try {
      const parsed: unknown = JSON.parse(rawText);
      const { movies: nextMovies, theatres: nextTheatres, settings: nextSettings } =
        storageService.importBackup(parsed);
      setMovies(nextMovies);
      setTheatres(nextTheatres);
      setSettings(nextSettings);
      showToast(`Imported ${nextMovies.length} entries`);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Failed to import JSON backup';
      showToast(message, 'error');
    }
  };

  const handleLoadSampleData = () => {
    const nextMovies = storageService.loadSampleData();
    setMovies(nextMovies);
    showToast('Loaded sample watches');
  };

  const handleConfirmClearAll = () => {
    const { movies: nextMovies, settings: nextSettings } = storageService.clearMovies();
    setMovies(nextMovies);
    setSettings(nextSettings);
    setClearAllConfirmOpen(false);
    showToast('Cleared all watch entries');
  };

  return (
    <div className="min-h-screen bg-canvas text-text-primary pb-24 md:pb-12">
      <Navbar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onOpenLog={handleOpenNewLog}
        theme={settings.theme}
        onToggleTheme={handleToggleTheme}
      />

      <main className="max-w-[1160px] mx-auto px-4 sm:px-6 lg:px-8 pt-5 sm:pt-7">
        {activeTab === 'dashboard' && (
          <DashboardPage
            movies={movies}
            onOpenLog={handleOpenNewLog}
            onLoadSampleData={handleLoadSampleData}
          />
        )}

        {activeTab === 'library' && (
          <LibraryPage
            movies={movies}
            onSelectEntry={(entry) => setSelectedEntry(entry)}
            onOpenLog={handleOpenNewLog}
            onLoadSampleData={handleLoadSampleData}
          />
        )}

        {activeTab === 'top5' && (
          <Top5Page
            movies={movies}
            top5ByYear={settings.top5ByYear}
            onUpdateTop5={handleUpdateTop5}
            onSelectEntry={(entry) => setSelectedEntry(entry)}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsPage
            settings={settings}
            theatres={theatres}
            moviesCount={movies.length}
            onToggleTheme={handleToggleTheme}
            onAddArea={handleAddArea}
            onRenameArea={handleRenameArea}
            onDeleteArea={handleDeleteArea}
            onAddTheatre={handleAddTheatre}
            onUpdateTheatre={handleUpdateTheatre}
            onDeleteTheatre={handleDeleteTheatre}
            onAddTag={handleAddTag}
            onRemoveTag={handleRemoveTag}
            onExportJson={handleExportJson}
            onImportJson={handleImportJson}
            onLoadSampleData={handleLoadSampleData}
            onRequestClearData={() => setClearAllConfirmOpen(true)}
          />
        )}
      </main>

      <LogModal
        open={logModalOpen}
        editingEntry={editingEntry}
        theatres={theatres}
        settings={settings}
        onClose={() => {
          setLogModalOpen(false);
          setEditingEntry(null);
        }}
        onSave={handleSaveEntry}
        onAddArea={handleAddArea}
        onAddTheatre={handleAddTheatre}
        onAddTag={handleAddTag}
      />

      <DetailModal
        entry={selectedEntry}
        onClose={() => setSelectedEntry(null)}
        onEdit={(entry) => {
          setSelectedEntry(null);
          setEditingEntry(entry);
          setLogModalOpen(true);
        }}
        onDelete={(entry) => setDeleteTarget(entry)}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete watch entry?"
        message={`Are you sure you want to delete "${deleteTarget?.title || ''}"? This action cannot be undone.`}
        confirmLabel="Delete"
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />

      <ConfirmDialog
        open={clearAllConfirmOpen}
        title="Clear all watches?"
        message="This will remove all logged movies and series from local storage. Your theatres directory and tags will be preserved."
        confirmLabel="Clear All"
        onConfirm={handleConfirmClearAll}
        onCancel={() => setClearAllConfirmOpen(false)}
      />

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
