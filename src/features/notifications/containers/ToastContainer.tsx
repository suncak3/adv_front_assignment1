import { useEffect, useRef } from 'react';
import { useAppDispatch, useAppSelector } from '@/app/hooks';
import { selectToasts, toastDismissed, type Toast } from '../model/notificationsSlice';
import { kindIcon } from '../ui/kindIcon';

function ToastItem({ toast, onDismiss }: { toast: Toast; onDismiss: () => void }) {
  const dismissRef = useRef(onDismiss);
  dismissRef.current = onDismiss;
  useEffect(() => {
    const id = window.setTimeout(() => dismissRef.current(), 5000);
    return () => window.clearTimeout(id);
  }, []);
  return (
    <div className={`toast toast--${toast.kind}`} role="status">
      <span aria-hidden>{kindIcon[toast.kind]}</span>
      <span>{toast.message}</span>
      <button type="button" className="icon-btn" aria-label="Dismiss" onClick={onDismiss}>
        ×
      </button>
    </div>
  );
}

export function ToastContainer() {
  const dispatch = useAppDispatch();
  const toasts = useAppSelector(selectToasts);
  return (
    <div className="toast-stack" aria-live="polite">
      {toasts.map((t) => (
        <ToastItem key={t.id} toast={t} onDismiss={() => dispatch(toastDismissed(t.id))} />
      ))}
    </div>
  );
}
