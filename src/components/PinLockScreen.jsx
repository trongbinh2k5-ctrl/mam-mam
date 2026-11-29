import React, { useState } from 'react';
import { Eye, EyeOff, Lock, Sparkles, Unlock } from 'lucide-react';
import { sha256Hex } from '../utils/image';

export default function PinLockScreen({ expectedHash, onUnlock }) {
  const [pin, setPin] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [error, setError] = useState('');
  const [isChecking, setIsChecking] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const cleaned = pin.trim();
    if (!cleaned) {
      setError('Vui lòng nhập mã PIN của nhóm.');
      return;
    }

    setIsChecking(true);
    setError('');
    try {
      const hashed = await sha256Hex(cleaned);
      if (hashed === expectedHash) {
        onUnlock();
      } else {
        setError('Mã PIN chưa đúng. Hỏi lại hội Măm Măm nhé!');
      }
    } finally {
      setIsChecking(false);
    }
  };

  return (
    <div className="min-h-[100dvh] bg-slate-950 text-slate-100 flex items-center justify-center p-4 safe-pt safe-pb relative overflow-hidden">
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-32 -left-24 w-80 h-80 rounded-full bg-indigo-600/20 blur-[110px]" />
        <div className="absolute -bottom-32 -right-24 w-80 h-80 rounded-full bg-pink-600/20 blur-[110px]" />
      </div>

      <form
        onSubmit={handleSubmit}
        className="relative z-10 w-full max-w-sm bg-slate-900/90 backdrop-blur-xl border border-slate-800 rounded-3xl p-6 shadow-2xl space-y-5 text-center"
      >
        <div className="w-16 h-16 mx-auto rounded-2xl bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500 flex items-center justify-center shadow-lg shadow-indigo-500/25">
          <Lock className="w-8 h-8 text-white" aria-hidden="true" />
        </div>

        <div className="space-y-1.5">
          <h1 className="text-xl font-extrabold text-white">Măm Măm - Kỷ Niệm</h1>
          <p className="text-sm text-slate-400">
            Nhập mã PIN bí mật của nhóm để xem kho ảnh và kỷ niệm chung
          </p>
        </div>

        <div className="space-y-2 text-left">
          <label htmlFor="group-pin-input" className="block text-xs font-semibold uppercase tracking-wider text-slate-400">
            Mã PIN nhóm
          </label>
          <div className="relative">
            <input
              id="group-pin-input"
              type={showPin ? 'text' : 'password'}
              inputMode="numeric"
              autoComplete="one-time-code"
              value={pin}
              onChange={(e) => {
                setPin(e.target.value);
                if (error) setError('');
              }}
              placeholder="Nhập mã PIN..."
              className="w-full pl-4 pr-12 py-3 rounded-2xl bg-slate-950 border border-slate-700 focus:border-indigo-500 text-base tracking-widest text-white placeholder-slate-500 outline-none"
              autoFocus
            />
            <button
              type="button"
              onClick={() => setShowPin((v) => !v)}
              className="absolute right-2 top-1/2 -translate-y-1/2 p-2 rounded-xl text-slate-400 hover:text-white"
              aria-label={showPin ? 'Ẩn mã PIN' : 'Hiện mã PIN'}
            >
              {showPin ? (
                <EyeOff className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Eye className="w-4 h-4" aria-hidden="true" />
              )}
            </button>
          </div>
          {error && <p className="text-xs text-rose-400 font-medium">{error}</p>}
        </div>

        <button
          type="submit"
          disabled={isChecking}
          className="w-full py-3 px-4 rounded-2xl bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 hover:from-indigo-400 hover:via-purple-400 hover:to-pink-400 disabled:opacity-50 text-white text-sm font-bold shadow-lg shadow-indigo-500/25 flex items-center justify-center gap-2 transition-all"
        >
          <Unlock className="w-4 h-4" aria-hidden="true" />
          <span>{isChecking ? 'Đang kiểm tra...' : 'Mở khóa vào Măm Măm'}</span>
        </button>

        <p className="text-[11px] text-slate-500 flex items-center justify-center gap-1">
          <Sparkles className="w-3 h-3 text-amber-400" aria-hidden="true" />
          Chỉ cần nhập 1 lần trên trình duyệt này
        </p>
      </form>
    </div>
  );
}
