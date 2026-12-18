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

const ConfirmModal = React.forwardRef<HTMLDivElement, ConfirmModalProps>(({ open, onClose, title, message, confirmLabel = 'Confirm', cancelLabel = 'Cancel', loading, onConfirm }, ref) => {
  if (!open) return null;

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Escape') {
      onClose();
    }
  };

  const handleBackdropClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  return (
    <div
      ref={ref}
      role='dialog'
      aria-modal='true'
      aria-labelledby={`${title ? 'modal-title' : undefined}`}
      aria-describedby={message ? 'modal-message' : undefined}
      className='fixed inset-0 z-50 flex items-center justify-center'
      onClick={handleBackdropClick}
      onKeyDown={handleKeyDown}
    >
      <div className='absolute inset-0 bg-black/40 backdrop-blur-sm' />
      <div className='relative w-full max-w-md p-6 bg-bg-surface border border-border-card rounded-lg shadow-2xl'>
        {title && (
          <h2 id='modal-title' className='text-lg font-medium text-text-primary'>
            {title}
          </h2>
        )}
        {message && (
          <p id='modal-message' className='mt-2 text-text-secondary'>
            {message}
          </p>
        )}
        <div className='mt-6 flex items-center gap-3'>
          <button
            type='button'
            onClick={onClose}
            disabled={loading}
            className='flex-1 h-10 rounded-md border border-border-card bg-bg-surface text-text-secondary hover:bg-bg-elevated disabled:opacity-50 disabled:pointer-events-none'
          >
            {cancelLabel}
          </button>
          <button
            type='button'
            onClick={onConfirm}
            disabled={loading}
            className='flex-1 h-10 rounded-md bg-accent-amber text-[#060608] hover:bg-accent-amber-hover disabled:opacity-50 disabled:pointer-events-none'
          >
            {loading ? 'Confirming...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
});

ConfirmModal.displayName = 'ConfirmModal';

export default ConfirmModal;
