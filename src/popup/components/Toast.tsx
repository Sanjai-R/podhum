import type { ToastData } from '../hooks';

interface ToastProps {
  toast: ToastData | null;
  onDismiss: () => void;
}

export function Toast({ toast, onDismiss }: ToastProps) {
  return (
    <div
      aria-live="polite"
      className="pointer-events-none absolute inset-x-3 bottom-1.5 flex justify-center"
    >
      {toast && (
        <div
          key={toast.id}
          className="pointer-events-auto flex w-full animate-rise items-center justify-between gap-3 rounded-xl bg-surface-3 py-2 pr-2 pl-3.5 text-[13px] text-ink shadow-[0_12px_32px_-12px_rgb(0_0_0/0.7)] ring-1 ring-line-strong ring-inset"
        >
          <span className="truncate">{toast.text}</span>
          {toast.undo && (
            <button
              type="button"
              onClick={() => {
                toast.undo?.();
                onDismiss();
              }}
              className="shrink-0 rounded-lg px-2.5 py-1 font-semibold text-accent hover:bg-accent/12"
            >
              Undo
            </button>
          )}
        </div>
      )}
    </div>
  );
}
