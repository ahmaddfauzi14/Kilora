'use client';

import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';

const ToastContext = createContext(null);

const TONE_STYLES = {
  success: {
    box: 'border-emerald-500/50 bg-emerald-50/90 text-emerald-950 backdrop-blur-xl dark:border-emerald-400/50 dark:bg-emerald-950/85 dark:text-emerald-100',
    badge: 'Berhasil',
  },
  error: {
    box: 'border-red-500/50 bg-red-50/90 text-red-950 backdrop-blur-xl dark:border-red-400/50 dark:bg-red-950/85 dark:text-red-100',
    badge: 'Gagal',
  },
  info: {
    box: 'border-cyan-500/50 bg-white/90 text-slate-900 backdrop-blur-xl dark:border-cyan-400/50 dark:bg-slate-900/85 dark:text-cyan-100',
    badge: 'Info',
  },
};

function ToastItem({ toast, onDismiss, index }) {
  const ref = useRef(null);
  const timerRef = useRef(null);
  const tone = TONE_STYLES[toast.type] || TONE_STYLES.info;

  const scheduleDismiss = useCallback(() => {
    clearTimeout(timerRef.current);
    if (toast.type === 'error') return;
    timerRef.current = setTimeout(() => {
      onDismiss(toast.id);
    }, 4500);
  }, [onDismiss, toast.id, toast.type]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    try {
      el.setAttribute('popover', 'manual');
      if (typeof el.showPopover === 'function' && !el.matches(':popover-open')) {
        el.showPopover();
      } else {
        el.classList.add(':popover-open');
      }
    } catch {
      el.classList.add(':popover-open');
    }
    scheduleDismiss();
    return () => clearTimeout(timerRef.current);
  }, [scheduleDismiss]);

  return (
    <div
      ref={ref}
      id={`toast-${toast.id}`}
      popover="manual"
      style={{ insetBlockEnd: `${1.25 + index * 5.25}rem` }}
      onMouseEnter={() => clearTimeout(timerRef.current)}
      onMouseLeave={scheduleDismiss}
      onFocus={() => clearTimeout(timerRef.current)}
      onBlur={scheduleDismiss}
      className={`kilora-toast items-start gap-3 rounded-xl border-2 px-4 py-3 shadow-lg ${tone.box}`}
    >
      <div className="min-w-0 flex-1 text-sm">
        <p className="font-bold tracking-tight">{tone.badge}</p>
        <p className="mt-0.5 break-words font-medium">{toast.message}</p>
      </div>
      <button
        type="button"
        onClick={() => onDismiss(toast.id)}
        aria-label="Tutup notifikasi"
        className="tombol tombol-kaca shrink-0 px-2.5 py-1 text-xs font-semibold"
      >
        Tutup
      </button>
    </div>
  );
}

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const [liveText, setLiveText] = useState('');
  const nextIdRef = useRef(1);

  const dismiss = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback((message, type = 'info') => {
    if (typeof document !== 'undefined' && document.querySelector('dialog[open]')) {
      setLiveText(message);
      return;
    }
    const id = nextIdRef.current++;
    setToasts((prev) => [...prev.slice(-3), { id, message, type }]);
    setLiveText('');
    requestAnimationFrame(() => {
      setLiveText(message);
    });
  }, []);

  const api = {
    success: (msg) => showToast(msg, 'success'),
    error: (msg) => showToast(msg, 'error'),
    info: (msg) => showToast(msg, 'info'),
  };

  return (
    <ToastContext.Provider value={api}>
      {children}
      <p className="visually-hidden">Pengumuman notifikasi sistem</p>
      <div role="region" aria-label="Notifikasi" className="contents">
        {toasts.map((t, idx) => (
          <ToastItem key={t.id} toast={t} index={idx} onDismiss={dismiss} />
        ))}
      </div>
      <div aria-live="polite" className="visually-hidden">
        {liveText}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast harus digunakan di dalam ToastProvider');
  }
  return ctx;
}
