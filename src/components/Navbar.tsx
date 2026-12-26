import {
  BarChart3,
  Library,
  Moon,
  Plus,
  Settings,
  Sun,
  Trophy,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { NavTab, ThemeMode } from '../types/movie';

interface NavItem {
  id: NavTab;
  label: string;
  icon: LucideIcon;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: BarChart3 },
  { id: 'library', label: 'Library', icon: Library },
  { id: 'top5', label: 'Top 5', icon: Trophy },
  { id: 'settings', label: 'Settings', icon: Settings },
];

interface NavbarProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  onOpenLog: () => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
}

export default function Navbar({
  activeTab,
  onSelectTab,
  onOpenLog,
  theme,
  onToggleTheme,
}: NavbarProps) {
  const currentTitle = NAV_ITEMS.find((item) => item.id === activeTab)?.label || 'ReelLog';

  return (
    <>
      {/* Desktop Sticky Top Bar */}
      <header className="hidden md:block sticky top-0 z-40 border-b border-border-subtle bg-canvas/95 backdrop-blur-sm">
        <div className="max-w-[1160px] mx-auto px-6 lg:px-8 h-[60px] flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => onSelectTab('dashboard')}
            className="text-lg font-semibold tracking-tight text-text-primary whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#545454] rounded-md px-1"
          >
            Cine Opus
          </button>

          <nav className="flex items-center gap-7 h-full" aria-label="Primary navigation">
            {NAV_ITEMS.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  className={`relative h-full flex items-center text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus:outline-none focus-visible:text-text-primary ${
                    active
                      ? 'text-text-primary'
                      : 'text-text-muted hover:text-text-primary'
                  }`}
                >
                  {item.label}
                  {active && (
                    <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#545454] dark:bg-[#F5F5F7] rounded-full" />
                  )}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
              className="w-9 h-9 flex items-center justify-center rounded-lg text-text-muted hover:text-text-primary hover:bg-surface-hover transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#545454]"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={onOpenLog}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium bg-[#545454] text-white dark:bg-[#F5F5F7] dark:text-[#121212] hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F5B400]"
            >
              <Plus className="w-4 h-4" strokeWidth={2.2} />
              <span>Log</span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Top Header */}
      <header className="md:hidden sticky top-0 z-40 border-b border-border-subtle bg-canvas/95 backdrop-blur-sm">
        <div className="px-4 h-[52px] flex items-center justify-between">
          <h1 className="text-base font-semibold tracking-tight text-text-primary truncate">
            {currentTitle}
          </h1>
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg text-text-muted hover:text-text-primary hover:bg-surface-hover transition-colors"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* Mobile Fixed Bottom Tab Bar */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 border-t border-border-subtle bg-canvas/95 backdrop-blur-md pb-safe"
      >
        <div className="grid grid-cols-5 items-center h-[60px] px-1">
          {NAV_ITEMS.slice(0, 2).map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`flex flex-col items-center justify-center gap-0.5 min-h-[44px] text-[10px] font-medium transition-colors whitespace-nowrap ${
                  active ? 'text-text-primary' : 'text-text-muted'
                }`}
              >
                <Icon className="w-5 h-5" strokeWidth={active ? 2.1 : 1.75} />
                <span>{item.label}</span>
              </button>
            );
          })}

          <div className="flex items-center justify-center">
            <button
              type="button"
              onClick={onOpenLog}
              aria-label="Log watch entry"
              className="w-12 h-12 -mt-4 rounded-full flex items-center justify-center shadow-md bg-[#545454] text-white dark:bg-[#F5F5F7] dark:text-[#121212] hover:opacity-90 active:scale-95 transition-all"
            >
              <Plus className="w-6 h-6" strokeWidth={2.3} />
            </button>
          </div>

          {NAV_ITEMS.slice(2).map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`flex flex-col items-center justify-center gap-0.5 min-h-[44px] text-[10px] font-medium transition-colors whitespace-nowrap ${
                  active ? 'text-text-primary' : 'text-text-muted'
                }`}
              >
                <Icon className="w-5 h-5" strokeWidth={active ? 2.1 : 1.75} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}
