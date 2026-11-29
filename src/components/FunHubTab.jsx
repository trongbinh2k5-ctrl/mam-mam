import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Compass,
  Crown,
  Dices,
  Flame,
  HelpCircle,
  MapPin,
  Plus,
  RotateCcw,
  Trash2,
  Utensils,
  X,
  XCircle,
} from 'lucide-react';
import { DEFAULT_WHEEL_FOODS, formatDateVN, getMemoryReactionTotal } from '../data/members';
import { getOptimizedImageUrl } from '../services/cloudinary';
import { playFanfareSound, playPopSound, playSpinTickSound, playSuccessSound } from '../utils/sound';
import { MemberAvatar } from './MemberAvatar';

const WHEEL_COLORS = [
  '#6366f1',
  '#ec4899',
  '#f59e0b',
  '#10b981',
  '#06b6d4',
  '#8b5cf6',
  '#f43f5e',
  '#3b82f6',
  '#14b8a6',
  '#f97316',
];

function polarToCartesian(cx, cy, r, angleDeg) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeSlice(cx, cy, r, startAngle, endAngle) {
  const start = polarToCartesian(cx, cy, r, endAngle);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const largeArc = endAngle - startAngle <= 180 ? '0' : '1';
  return `M ${cx} ${cy} L ${start.x} ${start.y} A ${r} ${r} 0 ${largeArc} 0 ${end.x} ${end.y} Z`;
}

export default function FunHubTab({
  members,
  membersMap,
  memories,
  plans,
  wheelFoods,
  currentMemberName,
  onRequireIdentity,
  onSaveWheelFoods,
  onCreatePlan,
  onVotePlan,
  onDeletePlan,
  onOpenMemory,
  onFilterByPlace,
  showToast,
}) {
  const [wheelMode, setWheelMode] = useState('food'); // 'food' | 'member'
  const [newFoodItem, setNewFoodItem] = useState('');
  const [rotation, setRotation] = useState(0);
  const [isSpinning, setIsSpinning] = useState(false);
  const [wheelWinner, setWheelWinner] = useState('');
  const spinTimersRef = useRef([]);

  useEffect(() => {
    return () => {
      spinTimersRef.current.forEach(clearTimeout);
    };
  }, []);

  const [isPlanFormOpen, setIsPlanFormOpen] = useState(false);
  const [planTitle, setPlanTitle] = useState('');
  const [planDate, setPlanDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [planLocation, setPlanLocation] = useState('');
  const [isSavingPlan, setIsSavingPlan] = useState(false);

  const activeName = currentMemberName || '';

  const handlePlanVoteClick = (planId, status) => {
    if (!activeName) {
      showToast('Hãy chọn bạn là ai trước khi chốt kèo nhé!', 'error');
      onRequireIdentity?.();
      return;
    }
    onVotePlan(planId, activeName, status);
  };

  const wheelItems = useMemo(() => {
    if (wheelMode === 'member') {
      return members.map((m) => m.name);
    }
    return wheelFoods.length > 0 ? wheelFoods : DEFAULT_WHEEL_FOODS;
  }, [wheelMode, members, wheelFoods]);

  const handleSpin = () => {
    if (isSpinning || wheelItems.length === 0) return;
    setIsSpinning(true);
    setWheelWinner('');

    const sliceAngle = 360 / wheelItems.length;
    const chosenIndex = Math.floor(Math.random() * wheelItems.length);
    const sliceCenter = chosenIndex * sliceAngle + sliceAngle / 2;
    const jitter = (Math.random() - 0.5) * sliceAngle * 0.55;
    const targetMod = (360 - ((sliceCenter + jitter) % 360) + 360) % 360;
    const currentMod = rotation % 360;
    const delta = (targetMod - currentMod + 360) % 360;
    const nextRotation = rotation + 360 * 5 + delta;

    setRotation(nextRotation);
    spinTimersRef.current.forEach(clearTimeout);
    const tickMoments = [80, 200, 340, 500, 680, 880, 1110, 1370, 1660, 1980, 2340, 2740, 3190, 3680];
    spinTimersRef.current = tickMoments.map((ms) => setTimeout(playSpinTickSound, ms));

    const finishTimer = setTimeout(() => {
      setIsSpinning(false);
      setWheelWinner(wheelItems[chosenIndex]);
      playFanfareSound();
    }, 4100);
    spinTimersRef.current.push(finishTimer);
  };

  const handleAddFood = (e) => {
    e.preventDefault();
    const cleaned = newFoodItem.trim();
    if (!cleaned) return;
    if (wheelFoods.includes(cleaned)) {
      showToast('Món này có trong vòng quay rồi!', 'error');
      return;
    }
    playPopSound();
    onSaveWheelFoods([...wheelFoods, cleaned]);
    setNewFoodItem('');
  };

  const handleRemoveFood = (item) => {
    if (wheelFoods.length <= 2) {
      showToast('Giữ lại ít nhất 2 lựa chọn để quay nhé!', 'error');
      return;
    }
    onSaveWheelFoods(wheelFoods.filter((f) => f !== item));
  };

  const handleCreatePlanSubmit = async (e) => {
    e.preventDefault();
    if (!activeName) {
      showToast('Hãy chọn bạn là ai trước khi tạo kèo nhé!', 'error');
      onRequireIdentity?.();
      return;
    }
    if (!planTitle.trim()) {
      showToast('Hãy nhập tên kèo trước nhé!', 'error');
      return;
    }
    setIsSavingPlan(true);
    try {
      await onCreatePlan({
        title: planTitle.trim(),
        date: planDate,
        location: planLocation.trim(),
        createdBy: activeName,
      });
      setPlanTitle('');
      setPlanLocation('');
      setIsPlanFormOpen(false);
    } finally {
      setIsSavingPlan(false);
    }
  };

  const placesList = useMemo(() => {
    const map = {};
    memories.forEach((m) => {
      const loc = (m.location || '').trim();
      if (!loc) return;
      if (!map[loc]) {
        map[loc] = { name: loc, count: 0, reactions: 0 };
      }
      map[loc].count += 1;
      map[loc].reactions += getMemoryReactionTotal(m);
    });
    return Object.values(map).sort((a, b) => b.count - a.count || b.reactions - a.reactions);
  }, [memories]);

  const topMemories = useMemo(() => {
    return [...memories]
      .sort((a, b) => getMemoryReactionTotal(b) - getMemoryReactionTotal(a))
      .slice(0, 3);
  }, [memories]);

  const topMembers = useMemo(() => {
    const counts = {};
    members.forEach((m) => {
      counts[m.name] = 0;
    });
    memories.forEach((item) => {
      (item.members || []).forEach((name) => {
        if (counts[name] !== undefined) counts[name] += 1;
      });
    });
    return members
      .map((m) => ({ member: m, count: counts[m.name] || 0 }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 3);
  }, [members, memories]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-white flex items-center gap-2.5">
            <Utensils className="w-6 h-6 text-amber-400" aria-hidden="true" />
            Góc Măm Măm
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Quay chọn món hôm nay, chốt kèo đi chơi và xem bảng vàng kỷ niệm của cả hội
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* 1. VÒNG QUAY MĂM MĂM */}
        <section className="lg:col-span-6 rounded-3xl bg-slate-900/80 border border-slate-800/90 p-4 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2">
              <Dices className="w-5 h-5 text-pink-400" aria-hidden="true" />
              <h3 className="text-base sm:text-lg font-bold text-white">Vòng Quay Măm Măm</h3>
            </div>

            <div className="flex p-1 rounded-xl bg-slate-950 border border-slate-800">
              <button
                type="button"
                onClick={() => {
                  setWheelMode('food');
                  setWheelWinner('');
                }}
                className={`no-min-target px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  wheelMode === 'food'
                    ? 'bg-pink-500/25 text-pink-200 border border-pink-500/40'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                🍜 Chọn món
              </button>
              <button
                type="button"
                onClick={() => {
                  setWheelMode('member');
                  setWheelWinner('');
                }}
                className={`no-min-target px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  wheelMode === 'member'
                    ? 'bg-indigo-500/25 text-indigo-200 border border-indigo-500/40'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                🙋 Chọn người
              </button>
            </div>
          </div>

          <div className="relative flex flex-col items-center py-2">
            <div
              className="w-0 h-0 border-l-[12px] border-r-[12px] border-t-[20px] border-l-transparent border-r-transparent border-t-amber-400 drop-shadow-md z-10 -mb-2"
              aria-hidden="true"
            />
            <div className="relative w-64 h-64 sm:w-72 sm:h-72 rounded-full p-1.5 bg-gradient-to-br from-indigo-500 via-pink-500 to-amber-400 shadow-2xl">
              <div
                className="w-full h-full rounded-full overflow-hidden bg-slate-950 transition-transform duration-[4000ms] ease-[cubic-bezier(0.15,0.85,0.2,1)]"
                style={{ transform: `rotate(${rotation}deg)` }}
              >
                <svg viewBox="0 0 200 200" className="w-full h-full">
                  {wheelItems.map((label, idx) => {
                    const sliceDeg = 360 / wheelItems.length;
                    const startAngle = idx * sliceDeg;
                    const endAngle = startAngle + sliceDeg;
                    const midAngle = startAngle + sliceDeg / 2;
                    const pos = polarToCartesian(100, 100, 62, midAngle);
                    const color = WHEEL_COLORS[idx % WHEEL_COLORS.length];
                    const shortLabel = label.length > 13 ? `${label.slice(0, 12)}…` : label;

                    return (
                      <g key={`${label}-${idx}`}>
                        <path
                          d={describeSlice(100, 100, 99, startAngle, endAngle)}
                          fill={color}
                          stroke="#020617"
                          strokeWidth="1.5"
                        />
                        <text
                          x={pos.x}
                          y={pos.y}
                          fill="#ffffff"
                          fontSize={wheelItems.length > 8 ? '6.5' : '7.5'}
                          fontWeight="700"
                          textAnchor="middle"
                          dominantBaseline="middle"
                          transform={`rotate(${midAngle - 90}, ${pos.x}, ${pos.y})`}
                        >
                          {shortLabel}
                        </text>
                      </g>
                    );
                  })}
                  <circle cx="100" cy="100" r="14" fill="#0f172a" stroke="#ffffff" strokeWidth="2.5" />
                </svg>
              </div>
            </div>

            <button
              type="button"
              onClick={handleSpin}
              disabled={isSpinning}
              className="mt-4 px-7 py-3 rounded-2xl bg-gradient-to-r from-indigo-500 via-pink-500 to-amber-500 hover:from-indigo-400 hover:via-pink-400 hover:to-amber-400 disabled:opacity-60 text-white text-sm font-extrabold shadow-lg shadow-pink-500/20 active:scale-95 transition-all"
            >
              {isSpinning ? 'Đang quay...' : 'Quay ngay!'}
            </button>

            {wheelWinner && (
              <div className="mt-3 w-full rounded-2xl bg-gradient-to-r from-amber-500/20 via-pink-500/20 to-indigo-500/20 border border-amber-400/40 px-4 py-3 text-center animate-bounce-in">
                <p className="text-[11px] uppercase tracking-wider font-bold text-amber-300">
                  Kết quả chốt đơn
                </p>
                <p className="text-lg font-extrabold text-white mt-0.5">{wheelWinner}</p>
              </div>
            )}
          </div>

          {wheelMode === 'food' && (
            <div className="space-y-2.5 pt-2 border-t border-slate-800/80">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-400">
                  Danh sách món ({wheelFoods.length})
                </span>
                <button
                  type="button"
                  onClick={() => onSaveWheelFoods(DEFAULT_WHEEL_FOODS)}
                  className="no-min-target inline-flex items-center gap-1 text-xs text-slate-400 hover:text-white"
                >
                  <RotateCcw className="w-3 h-3" aria-hidden="true" />
                  Mặc định
                </button>
              </div>
              <form onSubmit={handleAddFood} className="flex gap-2">
                <input
                  type="text"
                  value={newFoodItem}
                  onChange={(e) => setNewFoodItem(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && (e.nativeEvent.isComposing || e.keyCode === 229)) {
                      e.preventDefault();
                    }
                  }}
                  placeholder="Thêm món / quán muốn quay..."
                  className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 focus:border-pink-500 text-base sm:text-xs text-white placeholder-slate-500 outline-none"
                />
                <button
                  type="submit"
                  className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-pink-600 text-xs font-bold text-white transition-colors shrink-0"
                >
                  Thêm
                </button>
              </form>
              <div className="flex flex-wrap gap-1.5">
                {wheelFoods.map((item) => (
                  <span
                    key={item}
                    className="inline-flex items-center gap-1 pl-2.5 pr-1 py-1 rounded-full bg-slate-950 border border-slate-800 text-xs text-slate-300"
                  >
                    <span>{item}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveFood(item)}
                      aria-label={`Xóa ${item}`}
                      className="no-min-target p-1 rounded-full text-slate-500 hover:text-rose-400"
                    >
                      <X className="w-3 h-3" aria-hidden="true" />
                    </button>
                  </span>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* 2. KÈO TỤ TẬP & BÌNH CHỌN */}
        <section className="lg:col-span-6 rounded-3xl bg-slate-900/80 border border-slate-800/90 p-4 sm:p-6 space-y-4 flex flex-col">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2">
              <Calendar className="w-5 h-5 text-indigo-400" aria-hidden="true" />
              <h3 className="text-base sm:text-lg font-bold text-white">Kèo Sắp Tới</h3>
            </div>
            <button
              type="button"
              onClick={() => setIsPlanFormOpen((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-bold text-white transition-colors"
            >
              {isPlanFormOpen ? (
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              {isPlanFormOpen ? 'Đóng' : 'Tạo kèo mới'}
            </button>
          </div>

          {isPlanFormOpen && (
            <form
              onSubmit={handleCreatePlanSubmit}
              className="p-4 rounded-2xl bg-slate-950/80 border border-indigo-500/30 space-y-3"
            >
              <input
                type="text"
                value={planTitle}
                onChange={(e) => setPlanTitle(e.target.value)}
                placeholder="VD: Cuối tuần làm nồi lẩu Thái..."
                className="w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-base sm:text-sm text-white placeholder-slate-500 outline-none focus:border-indigo-500"
                required
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  type="date"
                  value={planDate}
                  onChange={(e) => setPlanDate(e.target.value)}
                  className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-base sm:text-xs text-white outline-none"
                  required
                />
                <input
                  type="text"
                  value={planLocation}
                  onChange={(e) => setPlanLocation(e.target.value)}
                  placeholder="Địa điểm dự kiến..."
                  className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-base sm:text-xs text-white placeholder-slate-500 outline-none"
                />
              </div>
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={isSavingPlan}
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-bold text-white"
                >
                  {isSavingPlan ? 'Đang tạo...' : 'Chốt kèo lên lịch'}
                </button>
              </div>
            </form>
          )}

          {plans.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-6 rounded-2xl bg-slate-950/50 border border-dashed border-slate-800 space-y-2">
              <Compass className="w-8 h-8 text-slate-600" aria-hidden="true" />
              <p className="text-sm font-semibold text-slate-300">Chưa có kèo nào được lên lịch</p>
              <p className="text-xs text-slate-500">
                Bấm "Tạo kèo mới" để cả 8 người điểm danh đi ăn uống, tụ tập nhé!
              </p>
            </div>
          ) : (
            <div className="space-y-3 overflow-y-auto max-h-[520px] pr-0.5">
              {plans.map((plan) => {
                const votes = plan.votes || {};
                const going = Object.entries(votes).filter(([, v]) => v === 'going').map(([k]) => k);
                const maybe = Object.entries(votes).filter(([, v]) => v === 'maybe').map(([k]) => k);
                const busy = Object.entries(votes).filter(([, v]) => v === 'busy').map(([k]) => k);
                const myVote = votes[activeName] || '';

                return (
                  <div
                    key={plan.id}
                    className="p-4 rounded-2xl bg-slate-950/70 border border-slate-800 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h4 className="text-sm sm:text-base font-bold text-white">{plan.title}</h4>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-400 mt-1">
                          <span className="inline-flex items-center gap-1">
                            <Calendar className="w-3.5 h-3.5 text-indigo-400" aria-hidden="true" />
                            {formatDateVN(plan.date)}
                          </span>
                          {plan.location && (
                            <span className="inline-flex items-center gap-1 text-pink-300">
                              <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                              {plan.location}
                            </span>
                          )}
                          {plan.createdBy && <span>• Tạo bởi {plan.createdBy}</span>}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onDeletePlan(plan.id)}
                        aria-label={`Xóa kèo ${plan.title}`}
                        className="p-2 rounded-xl text-slate-500 hover:text-rose-400 hover:bg-slate-900 shrink-0"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      <button
                        type="button"
                        onClick={() => handlePlanVoteClick(plan.id, 'going')}
                        className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-xl border text-xs font-bold transition-all ${
                          myVote === 'going'
                            ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                            : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700'
                        }`}
                      >
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" aria-hidden="true" />
                        <span>Đi ({going.length})</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handlePlanVoteClick(plan.id, 'maybe')}
                        className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-xl border text-xs font-bold transition-all ${
                          myVote === 'maybe'
                            ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                            : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700'
                        }`}
                      >
                        <HelpCircle className="w-3.5 h-3.5 text-amber-400 shrink-0" aria-hidden="true" />
                        <span>Hóng ({maybe.length})</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handlePlanVoteClick(plan.id, 'busy')}
                        className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-xl border text-xs font-bold transition-all ${
                          myVote === 'busy'
                            ? 'bg-rose-500/20 border-rose-400 text-rose-200'
                            : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700'
                        }`}
                      >
                        <XCircle className="w-3.5 h-3.5 text-rose-400 shrink-0" aria-hidden="true" />
                        <span>Bận ({busy.length})</span>
                      </button>
                    </div>

                    {(going.length > 0 || maybe.length > 0) && (
                      <div className="flex flex-wrap gap-1.5 pt-1 text-[11px]">
                        {going.map((name) => (
                          <span
                            key={`going-${name}`}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/25"
                          >
                            <MemberAvatar member={membersMap[name]} size="xs" />
                            {name}
                          </span>
                        ))}
                        {maybe.map((name) => (
                          <span
                            key={`maybe-${name}`}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/25"
                          >
                            {name} (hóng)
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* 3. QUÁN TỦ ĐÃ ĐI & BẢNG VÀNG */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <section className="rounded-3xl bg-slate-900/80 border border-slate-800/90 p-4 sm:p-6 space-y-3">
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <MapPin className="w-4 h-4 text-pink-400" aria-hidden="true" />
            Địa điểm & Quán tủ đã ghé ({placesList.length})
          </h3>
          {placesList.length === 0 ? (
            <p className="text-xs text-slate-500 py-4">
              Khi đăng ảnh có điền Địa điểm / Sự kiện, danh sách quán tủ của Măm Măm sẽ tự hiện ở đây.
            </p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {placesList.map((place) => (
                <button
                  key={place.name}
                  type="button"
                  onClick={() => onFilterByPlace(place.name)}
                  className="inline-flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-slate-950/70 hover:bg-pink-500/15 border border-slate-800 hover:border-pink-500/40 text-xs font-semibold text-slate-200 transition-all"
                >
                  <MapPin className="w-3.5 h-3.5 text-pink-400 shrink-0" aria-hidden="true" />
                  <span>{place.name}</span>
                  <span className="px-1.5 py-0.5 rounded-full bg-slate-800 text-[10px] text-slate-300">
                    {place.count} ảnh
                  </span>
                </button>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-3xl bg-slate-900/80 border border-slate-800/90 p-4 sm:p-6 space-y-4">
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <Crown className="w-4 h-4 text-amber-400" aria-hidden="true" />
            Bảng Vàng Măm Măm
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-3 rounded-2xl bg-slate-950/70 border border-slate-800 space-y-2.5">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Top ăn ảnh nhất
              </p>
              {topMembers.map((entry, idx) => (
                <div key={entry.member.id} className="flex items-center gap-2.5">
                  <span className="w-5 text-xs font-extrabold text-amber-400">#{idx + 1}</span>
                  <MemberAvatar member={entry.member} size="sm" />
                  <span className="text-xs font-semibold text-slate-200 flex-1 truncate">
                    {entry.member.name}
                  </span>
                  <span className="text-xs font-bold text-indigo-300">{entry.count} ảnh</span>
                </div>
              ))}
            </div>

            <div className="p-3 rounded-2xl bg-slate-950/70 border border-slate-800 space-y-2.5">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                <Flame className="w-3.5 h-3.5 text-rose-400" aria-hidden="true" />
                Khoảnh khắc hot nhất
              </p>
              {topMemories.length === 0 ? (
                <p className="text-xs text-slate-500">Chưa có ảnh kỷ niệm nào.</p>
              ) : (
                topMemories.map((mem) => (
                  <button
                    key={mem.id}
                    type="button"
                    onClick={() => onOpenMemory(mem.id)}
                    className="w-full flex items-center gap-2.5 p-1.5 rounded-xl hover:bg-slate-900 text-left transition-colors"
                  >
                    <img
                      src={getOptimizedImageUrl(mem.imageUrl, 160)}
                      alt={mem.caption || 'Ảnh nổi bật'}
                      className="w-10 h-10 rounded-lg object-cover shrink-0 bg-slate-800"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-slate-200 truncate">
                        {mem.caption || mem.location || formatDateVN(mem.date)}
                      </p>
                      <p className="text-[11px] text-rose-300">
                        {getMemoryReactionTotal(mem)} tương tác
                      </p>
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
