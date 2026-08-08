import { useEffect } from "react";
import { useAppDispatch, useAppSelector } from "@/app/store/hooks";
import { dismissToast, type Toast } from "@/app/store/toastSlice";
import "./ToastStack.css";

const AUTO_DISMISS_MS = 5000;

function ToastItem({ toast }: { toast: Toast }) {
  const dispatch = useAppDispatch();

  useEffect(() => {
    const timeout = setTimeout(
      () => dispatch(dismissToast(toast.id)),
      AUTO_DISMISS_MS
    );
    return () => clearTimeout(timeout);
  }, [dispatch, toast.id]);

  return (
    <div className={`toast toast--${toast.severity}`} role="alert">
      <span className="toast__message">{toast.message}</span>
      <button
        className="toast__dismiss"
        onClick={() => dispatch(dismissToast(toast.id))}
        aria-label="Dismiss notification"
      >
        ×
      </button>
    </div>
  );
}

export default function ToastStack() {
  const toasts = useAppSelector((state) => state.toasts.items);

  if (toasts.length === 0) return null;

  return (
    <div className="toast-stack">
      {toasts.map((toast) => (
        <ToastItem key={toast.id} toast={toast} />
      ))}
    </div>
  );
}
