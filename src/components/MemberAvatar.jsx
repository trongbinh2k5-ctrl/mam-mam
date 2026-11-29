import React, { useEffect, useRef } from 'react';
import { AlertCircle, CheckCircle2, X } from 'lucide-react';
import { getOptimizedImageUrl } from '../services/cloudinary';

export function MemberAvatar({ member, size = 'md', showRing = false, className = '' }) {
  const sizeClasses = {
    xs: 'w-5 h-5 text-[9px]',
    sm: 'w-7 h-7 text-[11px]',
    md: 'w-10 h-10 text-sm',
    lg: 'w-16 h-16 text-xl',
    xl: 'w-24 h-24 text-2xl',
  };

  if (!member) return null;

  return (
    <div
      className={`relative shrink-0 rounded-full overflow-hidden flex items-center justify-center font-bold text-white shadow-md select-none ${
        sizeClasses[size] || sizeClasses.md
      } ${!member.avatar ? `bg-gradient-to-br ${member.gradient}` : 'bg-slate-800'} ${
        showRing ? `ring-2 ${member.ring} ring-offset-2 ring-offset-slate-950` : ''
      } ${className}`}
    >
      {member.avatar ? (
        <img
          src={getOptimizedImageUrl(member.avatar, 240)}
          alt={member.name}
          className="w-full h-full object-cover"
        />
      ) : (
        <span>{member.initials}</span>
      )}
    </div>
  );
}

export function ToastNotification({ toast, onClose }) {
  const toastRef = useRef(null);

  useEffect(() => {
    const el = toastRef.current;
    if (!toast || !el) return undefined;
    if (typeof el.showPopover === 'function') {
      try {
        if (el.matches(':popover-open')) {
          el.hidePopover();
        }
        el.showPopover();
      } catch {
        // Fallback to fixed z-index when popover API is unavailable
      }
    }
    return () => {
      if (typeof el.hidePopover === 'function') {
        try {
          if (el.matches(':popover-open')) el.hidePopover();
        } catch {
          // ignore
        }
      }
    };
  }, [toast]);

  if (!toast) return null;
  const isError = toast.type === 'error';

  return (
    <div
      ref={toastRef}
      popover="manual"
      role="status"
      aria-live="polite"
      className="fixed inset-auto bottom-24 md:bottom-5 right-3 left-3 md:left-auto m-0 p-0 border-0 bg-transparent z-[100] animate-bounce-in md:max-w-sm"
    >
      <div
        className={`flex items-center gap-3 px-4 py-3 rounded-2xl shadow-2xl border backdrop-blur-xl ${
          isError
            ? 'bg-rose-950/95 border-rose-500/40 text-rose-100'
            : 'bg-slate-900/95 border-indigo-500/40 text-slate-100'
        }`}
      >
        {isError ? (
          <AlertCircle className="w-5 h-5 text-rose-400 shrink-0" aria-hidden="true" />
        ) : (
          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" aria-hidden="true" />
        )}
        <p className="text-sm font-medium leading-snug flex-1 min-w-0">{toast.message}</p>
        <button
          type="button"
          onClick={onClose}
          className="p-2 rounded-xl hover:bg-white/10 transition-colors shrink-0 flex items-center justify-center"
          aria-label="Đóng thông báo"
        >
          <X className="w-4 h-4 opacity-75" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
