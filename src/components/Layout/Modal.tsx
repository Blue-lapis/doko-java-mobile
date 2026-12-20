import { type ButtonHTMLAttributes, type ReactNode, useEffect, useId } from 'react';

interface ModalProps {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
}

/** alert/confirm の代わりに使うアプリ内モーダル（モバイルではボトムシート） */
export function Modal({ open, title, onClose, children, footer }: ModalProps) {
  const titleId = useId();
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center md:items-center" role="presentation">
      <div className="absolute inset-0 bg-slate-900/50" onClick={onClose} aria-hidden="true" />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="relative flex max-h-[88dvh] w-full flex-col rounded-t-2xl bg-white shadow-2xl md:max-w-lg md:rounded-2xl dark:bg-slate-900"
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3 dark:border-slate-700">
          <h2 id={titleId} className="text-base font-bold text-slate-800 dark:text-slate-100">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-2 py-1 text-xl leading-none text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label="閉じる"
          >
            ×
          </button>
        </div>
        <div className="overflow-y-auto px-4 py-3 text-sm text-slate-700 dark:text-slate-200">{children}</div>
        {footer && (
          <div className="flex flex-wrap justify-end gap-2 border-t border-slate-200 px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] dark:border-slate-700">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}

export interface ConfirmAction {
  label: string;
  onClick: () => void;
  tone?: 'primary' | 'danger' | 'neutral';
}

export interface ConfirmRequest {
  title: string;
  message: ReactNode;
  actions: ConfirmAction[];
}

export function ConfirmModal({ request, onClose }: { request: ConfirmRequest | null; onClose: () => void }) {
  return (
    <Modal
      open={request !== null}
      title={request?.title ?? ''}
      onClose={onClose}
      footer={
        <>
          <Button tone="neutral" onClick={onClose}>
            キャンセル
          </Button>
          {request?.actions.map((a) => (
            <Button
              key={a.label}
              tone={a.tone ?? 'primary'}
              onClick={() => {
                onClose();
                a.onClick();
              }}
            >
              {a.label}
            </Button>
          ))}
        </>
      }
    >
      <div className="leading-relaxed">{request?.message}</div>
    </Modal>
  );
}

const TONE: Record<'primary' | 'danger' | 'neutral' | 'ghost', string> = {
  primary: 'bg-teal-700 text-white hover:bg-teal-800 disabled:bg-teal-700/50',
  danger: 'bg-rose-600 text-white hover:bg-rose-700',
  neutral:
    'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700',
  ghost: 'text-teal-700 hover:bg-teal-50 dark:text-teal-300 dark:hover:bg-slate-800',
};

export function Button({
  tone = 'primary',
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { tone?: keyof typeof TONE }) {
  return (
    <button
      type="button"
      {...props}
      className={`rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${TONE[tone]} ${className}`}
    />
  );
}
