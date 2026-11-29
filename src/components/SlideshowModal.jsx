import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Calendar, ChevronLeft, ChevronRight, Heart, MapPin, Pause, Play, Shuffle, X } from 'lucide-react';
import { formatDateVN, getMemoryReactionTotal } from '../data/members';
import { MemberAvatar } from './MemberAvatar';
import ModalDialog from './ModalDialog';

export default function SlideshowModal({ isOpen, memories, membersMap, onClose }) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isShuffled, setIsShuffled] = useState(false);
  const [intervalMs, setIntervalMs] = useState(4500);
  const touchStartX = useRef(0);

  const orderedMemories = useMemo(() => {
    if (!isShuffled) return memories;
    const copy = [...memories];
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }, [memories, isShuffled]);

  const total = orderedMemories.length;

  useEffect(() => {
    if (isOpen) {
      setCurrentIndex(0);
      setIsPlaying(true);
    }
  }, [isOpen]);

  const goNext = useCallback(() => {
    if (total === 0) return;
    setCurrentIndex((prev) => (prev + 1) % total);
  }, [total]);

  const goPrev = useCallback(() => {
    if (total === 0) return;
    setCurrentIndex((prev) => (prev - 1 + total) % total);
  }, [total]);

  useEffect(() => {
    if (!isOpen || !isPlaying || total <= 1) return undefined;
    const timer = setInterval(goNext, intervalMs);
    return () => clearInterval(timer);
  }, [isOpen, isPlaying, intervalMs, total, goNext]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKey = (e) => {
      const tag = e.target?.tagName;
      if (e.key === 'ArrowRight') goNext();
      if (e.key === 'ArrowLeft') goPrev();
      if (e.key === ' ' && tag !== 'BUTTON' && tag !== 'SELECT') {
        e.preventDefault();
        setIsPlaying((p) => !p);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, goNext, goPrev]);

  const current = orderedMemories[currentIndex] || orderedMemories[0];

  return (
    <ModalDialog
      isOpen={isOpen && total > 0}
      onClose={onClose}
      ariaLabel="Slideshow kỷ niệm Măm Măm"
      preventLightDismiss
      className="m-0 w-[100dvw] h-[100dvh] max-w-none max-h-none bg-slate-950 overflow-hidden"
    >
      {current && (
        <div
          className="h-[100dvh] w-full flex flex-col justify-between select-none safe-pt safe-pb"
          onTouchStart={(e) => {
            touchStartX.current = e.touches[0].clientX;
          }}
          onTouchEnd={(e) => {
            const diff = touchStartX.current - e.changedTouches[0].clientX;
            if (diff > 50) goNext();
            if (diff < -50) goPrev();
          }}
        >
          <div className="flex gap-1.5 px-4 pt-2 z-20">
            {orderedMemories.map((m, idx) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setCurrentIndex(idx)}
                className="no-min-target h-1.5 flex-1 rounded-full bg-white/20 overflow-hidden"
                aria-label={`Chuyển đến ảnh ${idx + 1}`}
              >
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    idx < currentIndex
                      ? 'w-full bg-indigo-400'
                      : idx === currentIndex
                      ? 'w-full bg-gradient-to-r from-indigo-400 via-pink-400 to-amber-300'
                      : 'w-0'
                  }`}
                />
              </button>
            ))}
          </div>

          <div className="flex items-center justify-between gap-2 px-4 sm:px-6 py-2.5 z-20 flex-wrap">
            <div className="flex items-center gap-2 flex-wrap">
              <div className="px-3 py-1.5 rounded-full bg-white/10 backdrop-blur-md text-xs font-bold text-white border border-white/10">
                Slideshow Măm Măm • {currentIndex + 1} / {total}
              </div>
              <button
                type="button"
                onClick={() => setIsPlaying((p) => !p)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-indigo-500/20 hover:bg-indigo-500/35 border border-indigo-400/40 text-indigo-200 text-xs font-semibold transition-colors"
              >
                {isPlaying ? (
                  <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <Play className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                {isPlaying ? 'Tạm dừng' : 'Tiếp tục'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsShuffled((s) => !s);
                  setCurrentIndex(0);
                }}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-semibold transition-colors ${
                  isShuffled
                    ? 'bg-pink-500/25 border-pink-400/50 text-pink-200'
                    : 'bg-white/10 border-white/15 text-slate-200 hover:bg-white/15'
                }`}
                title="Trộn ngẫu nhiên"
              >
                <Shuffle className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Ngẫu nhiên</span>
              </button>
              <select
                value={intervalMs}
                onChange={(e) => setIntervalMs(Number(e.target.value))}
                aria-label="Tốc độ trình chiếu"
                className="px-2.5 py-1.5 rounded-full bg-white/10 border border-white/15 text-base sm:text-xs text-slate-200 outline-none"
              >
                <option value={3000} className="bg-slate-900">Nhanh (3s)</option>
                <option value={4500} className="bg-slate-900">Vừa (4.5s)</option>
                <option value={7000} className="bg-slate-900">Chậm (7s)</option>
              </select>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="p-2.5 rounded-full bg-white/10 hover:bg-rose-500/80 text-white transition-colors flex items-center justify-center"
              aria-label="Đóng trình chiếu"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>

          <div className="relative flex-1 flex items-center justify-center px-3 sm:px-16 overflow-hidden">
            <img
              key={current.id}
              src={current.imageUrl}
              alt={current.caption || 'Kỷ niệm Măm Măm'}
              className="max-h-[60dvh] sm:max-h-[68dvh] max-w-full object-contain rounded-2xl shadow-2xl transition-all duration-500"
            />

            {total > 1 && (
              <>
                <button
                  type="button"
                  onClick={goPrev}
                  className="absolute left-2.5 sm:left-6 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-white/15 hover:bg-white/30 backdrop-blur-md text-white flex items-center justify-center transition-all"
                  aria-label="Ảnh trước"
                >
                  <ChevronLeft className="w-6 h-6" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={goNext}
                  className="absolute right-2.5 sm:right-6 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-white/15 hover:bg-white/30 backdrop-blur-md text-white flex items-center justify-center transition-all"
                  aria-label="Ảnh sau"
                >
                  <ChevronRight className="w-6 h-6" aria-hidden="true" />
                </button>
              </>
            )}
          </div>

          <div className="px-4 sm:px-8 py-4 bg-gradient-to-t from-black via-black/80 to-transparent z-20">
            <div className="max-w-3xl mx-auto text-center space-y-2">
              <div className="flex items-center justify-center flex-wrap gap-3 text-xs text-slate-300">
                <span className="inline-flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-indigo-400" aria-hidden="true" />
                  {formatDateVN(current.date)}
                </span>
                {current.location && (
                  <span className="inline-flex items-center gap-1 text-pink-300">
                    <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                    {current.location}
                  </span>
                )}
                <span className="inline-flex items-center gap-1 text-rose-300">
                  <Heart className="w-3.5 h-3.5 fill-rose-500 text-rose-500" aria-hidden="true" />
                  {getMemoryReactionTotal(current)}
                </span>
              </div>

              <p className="text-sm sm:text-xl font-semibold text-white leading-snug">
                {current.caption || 'Khoảnh khắc đáng nhớ của Măm Măm ✨'}
              </p>

              {current.members && current.members.length > 0 && (
                <div className="flex items-center justify-center flex-wrap gap-1.5 pt-1">
                  {current.members.map((name) => {
                    const mInfo = membersMap[name];
                    return (
                      <span
                        key={name}
                        className={`inline-flex items-center gap-1 pl-1 pr-2.5 py-0.5 rounded-full border text-[11px] font-medium ${
                          mInfo?.badgeBg || 'bg-white/10 text-white border-white/20'
                        }`}
                      >
                        <MemberAvatar member={mInfo} size="xs" />
                        {name}
                      </span>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </ModalDialog>
  );
}
