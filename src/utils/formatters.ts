import type { MovieEntry } from '../types/movie';

export interface MonthOption {
  value: string;
  label: string;
}

export const MONTHS: MonthOption[] = [
  { value: '01', label: 'Jan' },
  { value: '02', label: 'Feb' },
  { value: '03', label: 'Mar' },
  { value: '04', label: 'Apr' },
  { value: '05', label: 'May' },
  { value: '06', label: 'Jun' },
  { value: '07', label: 'Jul' },
  { value: '08', label: 'Aug' },
  { value: '09', label: 'Sep' },
  { value: '10', label: 'Oct' },
  { value: '11', label: 'Nov' },
  { value: '12', label: 'Dec' },
];

export function generateId(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export function getTodayDateString(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getCurrentYearString(): string {
  return String(new Date().getFullYear());
}

export function formatINR(amount: number | null | undefined): string {
  const num = Number(amount || 0);
  const hasDecimals = num % 1 !== 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: hasDecimals ? 2 : 0,
    maximumFractionDigits: hasDecimals ? 2 : 0,
  }).format(num);
}

export function formatDateReadable(dateStr: string | null | undefined): string {
  if (!dateStr) return '—';
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return dateStr;
  const date = new Date(y, m - 1, d);
  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function getWatchYear(watchDate: string | null | undefined): string | null {
  if (!watchDate || typeof watchDate !== 'string') return null;
  const year = watchDate.slice(0, 4);
  return /^\d{4}$/.test(year) ? year : null;
}

export function getWatchMonth(watchDate: string | null | undefined): string | null {
  if (!watchDate || typeof watchDate !== 'string') return null;
  const month = watchDate.slice(5, 7);
  return /^\d{2}$/.test(month) ? month : null;
}

export function getFormatLabel(entry: Pick<MovieEntry, 'format' | 'contentType'>): string {
  if (entry.format === 'OTT') {
    return `OTT · ${entry.contentType || 'Movie'}`;
  }
  return entry.format || 'Movie';
}

export function splitCommaList(value: string | string[] | null | undefined): string[] {
  if (Array.isArray(value)) return value.map((v) => String(v).trim()).filter(Boolean);
  if (!value) return [];
  return String(value)
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

const LANGUAGE_MAP: Record<string, string> = {
  ta: 'Tamil',
  en: 'English',
  te: 'Telugu',
  ml: 'Malayalam',
  hi: 'Hindi',
  kn: 'Kannada',
  ko: 'Korean',
  ja: 'Japanese',
  fr: 'French',
  es: 'Spanish',
  de: 'German',
  it: 'Italian',
  zh: 'Chinese',
  mr: 'Marathi',
  bn: 'Bengali',
};

export function mapLanguageCode(code: string | null | undefined): string {
  if (!code) return 'Tamil';
  const normalized = String(code).toLowerCase().trim();
  return LANGUAGE_MAP[normalized] || normalized.toUpperCase();
}
