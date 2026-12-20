import * as React from 'react';

export interface ConfirmModalProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  message?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  loading?: boolean;
  onConfirm: () => void;
}

const ConfirmModal = React.forwardRef<HTMLDivElement, ConfirmModalProps>(
  (
    { open, onClose, title, message, confirmLabel = 'Confirm', cancelLabel = 'Cancel', loading, onConfirm },
    ref,
  ) => {
    const dialogRef = React.useRef<HTMLDivElement | null>(null);

    // Return focus to whatever opened the dialog once it closes.
    React.useEffect(() => {
      if (!open) return;
      const opener = document.activeElement as HTMLElement | null;
      return () => opener?.focus?.();
    }, [open]);

    if (!open) return null;

    const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
      if (e.key === 'Escape') {
        onClose();
        return;
      }
      // Keep Tab inside the dialog while it is open.
      if (e.key === 'Tab' && dialogRef.current) {
        const focusable = dialogRef.current.querySelectorAll<HTMLElement>('button:not([disabled])');
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    const handleBackdropClick = (e: React.MouseEvent<HTMLDivElement>) => {
      if (e.target === e.currentTarget) onClose();
    };

    return (
      <div
        ref={ref}
        role='dialog'
        aria-modal='true'
        aria-labelledby={title ? 'modal-title' : undefined}
        aria-describedby={message ? 'modal-message' : undefined}
        className='fixed inset-0 z-50 flex items-end justify-center bg-ink/40 p-4 backdrop-blur-sm sm:items-center'
        onClick={handleBackdropClick}
        onKeyDown={handleKeyDown}
      >
        <div ref={dialogRef} className='rise w-full max-w-md rounded-3xl border border-rule bg-card p-6 shadow-lift'>
          {title && (
            <h2 id='modal-title' className='font-serif text-2xl'>
              {title}
            </h2>
          )}
          {message && (
            <p id='modal-message' className='mt-3 text-ink-soft'>
              {message}
            </p>
          )}
          <div className='mt-6 flex items-center justify-end gap-3'>
            <button
              type='button'
              onClick={onClose}
              disabled={loading}
              autoFocus
              className='min-h-12 rounded-full px-5 text-ink-soft transition hover:bg-paper-sunk hover:text-ink disabled:opacity-40'
            >
              {cancelLabel}
            </button>
            <button
              type='button'
              onClick={onConfirm}
              disabled={loading}
              className='min-h-12 rounded-full bg-accent px-6 font-medium text-card shadow-card transition hover:opacity-90 active:scale-[0.97] disabled:opacity-40'
            >
              {loading ? 'Deleting…' : confirmLabel}
            </button>
          </div>
        </div>
      </div>
    );
  },
);

ConfirmModal.displayName = 'ConfirmModal';

export default ConfirmModal;
