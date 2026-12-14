import { AlertTriangle, X } from 'lucide-react';

export default function ConfirmDialog({
  isOpen,
  title = 'Delete Reading',
  message = 'Are you sure you want to delete this reading? This action cannot be undone.',
  confirmLabel = 'Delete',
  onConfirm,
  onCancel,
  isLoading = false,
}) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/40 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
    >
      <div className="w-full max-w-sm max-h-[92vh] overflow-y-auto bg-white rounded-[20px] border border-[#ECECF4] shadow-modal p-6 animate-page-enter">
        <div className="flex items-start justify-between gap-4">
          <div className="h-11 w-11 rounded-[12px] bg-coral-50 text-coral-600 flex items-center justify-center shrink-0">
            <AlertTriangle className="h-5 w-5" aria-hidden="true" />
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Close confirmation"
            className="h-8 w-8 rounded-[8px] flex items-center justify-center text-ink-muted hover:text-ink hover:bg-[#F4F5FA] transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <h3
          id="confirm-dialog-title"
          className="mt-4 text-base font-bold text-ink"
        >
          {title}
        </h3>
        <p className="mt-1.5 text-sm text-ink-muted leading-relaxed">
          {message}
        </p>

        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            disabled={isLoading}
            className="h-10 px-4 rounded-[12px] border border-[#E2E2EE] bg-white hover:bg-[#F8F9FC] text-sm font-semibold text-ink-muted transition-colors disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isLoading}
            className="h-10 px-4 rounded-[12px] bg-coral-500 hover:bg-coral-600 text-white text-sm font-semibold transition-colors shadow-sm disabled:opacity-60 inline-flex items-center gap-2"
          >
            {isLoading ? (
              <>
                <span className="h-3.5 w-3.5 rounded-full border-2 border-white/30 border-t-white animate-spin" />
                Deleting...
              </>
            ) : (
              confirmLabel
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
