import { AlertCircle, Check, X } from 'lucide-react';
import type { ToastMessage } from '../types/movie';

interface ToastProps {
  toast: ToastMessage | null;
  onDismiss: () => void;
}

export default function Toast({ toast, onDismiss }: ToastProps) {
  if (!toast) return null;

  const isError = toast.type === 'error';

  return (
    <div className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-[60] px-4 w-full max-w-sm pointer-events-none">
      <div
        role="status"
        className="pointer-events-auto flex items-center justify-between gap-3 px-4 py-2.5 rounded-xl border border-border-subtle bg-surface shadow-lg text-sm text-text-primary"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          {isError ? (
            <AlertCircle className="w-4 h-4 text-danger shrink-0" />
          ) : (
            <Check className="w-4 h-4 text-[#F5B400] shrink-0" />
          )}
          <span className="truncate font-medium">{toast.message}</span>
        </div>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss notification"
          className="text-text-muted hover:text-text-primary p-1 rounded-md transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#545454]"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
