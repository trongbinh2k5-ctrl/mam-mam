import React, { useEffect, useState } from 'react';
import {
  Camera,
  Check,
  Clock,
  Lock,
  Palette,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trash2,
  Unlock,
  X,
} from 'lucide-react';
import {
  ADMIN_MEMBER_ID,
  MOOD_PRESETS,
  THEME_PRESETS,
  formatTimeAgo,
} from '../data/members';
import { uploadImageToCloudinary } from '../services/cloudinary';
import { compressImage, sha256Hex } from '../utils/image';
import { playErrorSound, playPopSound, playSuccessSound } from '../utils/sound';
import { MemberAvatar } from './MemberAvatar';
import ModalDialog from './ModalDialog';

export default function PersonalizeModal({
  isOpen,
  onClose,
  member,
  allMembers,
  initialTab = 'profile',
  onSaveProfile,
  showToast,
}) {
  const [activeSection, setActiveSection] = useState(initialTab);
  const [nickname, setNickname] = useState('');
  const [quote, setQuote] = useState('');
  const [birthday, setBirthday] = useState('');
  const [mood, setMood] = useState('');
  const [themeId, setThemeId] = useState('indigo');
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isSendingPasswordReq, setIsSendingPasswordReq] = useState(false);
  const [processingAdminId, setProcessingAdminId] = useState('');

  useEffect(() => {
    if (isOpen && member) {
      setActiveSection(initialTab || 'profile');
      setNickname(member.nickname || '');
      setQuote(member.quote || '');
      setBirthday(member.birthday || '');
      setMood(member.mood || '');
      setThemeId(member.themeId || 'indigo');
      setNewPassword('');
      setConfirmPassword('');
    }
  }, [isOpen, member, initialTab]);

  if (!member) return null;

  const isAdmin = member.id === ADMIN_MEMBER_ID;
  const pendingRequests = allMembers.filter((m) => Boolean(m.pendingAction));
  const lockedMembers = allMembers.filter((m) => Boolean(m.passwordHash) && m.id !== ADMIN_MEMBER_ID);

  const handleAvatarChange = async (file) => {
    if (!file) return;
    setIsUploadingAvatar(true);
    try {
      const compressed = await compressImage(file, 360, 0.78, 150000);
      const avatarUrl = await uploadImageToCloudinary(
        compressed.dataUrl,
        'mam-mam-ky-niem/avatars'
      );
      await onSaveProfile(member.id, { avatar: avatarUrl });
      playSuccessSound();
    } catch (err) {
      playErrorSound();
      showToast(err.message || 'Không thể tải ảnh đại diện.', 'error');
    } finally {
      setIsUploadingAvatar(false);
    }
  };

  const handleSavePersonalization = async (e) => {
    e.preventDefault();
    setIsSavingProfile(true);
    try {
      await onSaveProfile(member.id, {
        nickname: nickname.trim(),
        quote: quote.trim(),
        birthday,
        mood: mood.trim(),
        themeId,
      });
      playSuccessSound();
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleRequestPassword = async (e) => {
    e.preventDefault();
    const cleaned = newPassword.trim();
    if (cleaned.length < 4) {
      playErrorSound();
      showToast('Mật khẩu cần ít nhất 4 ký tự nhé!', 'error');
      return;
    }
    if (cleaned !== confirmPassword.trim()) {
      playErrorSound();
      showToast('Mật khẩu nhập lại chưa khớp!', 'error');
      return;
    }

    setIsSendingPasswordReq(true);
    try {
      const hashed = await sha256Hex(cleaned);
      if (isAdmin) {
        await onSaveProfile(member.id, {
          passwordHash: hashed,
          pendingPasswordHash: '',
          pendingAction: '',
          passwordRequestedAt: 0,
        });
        playSuccessSound();
        showToast('Đã bật mật khẩu bảo vệ tài khoản Admin Bình Gold!');
      } else {
        await onSaveProfile(member.id, {
          pendingPasswordHash: hashed,
          pendingAction: 'set',
          passwordRequestedAt: Date.now(),
        });
        playSuccessSound();
        showToast('Đã gửi yêu cầu tới Bình Gold! Trong lúc chờ duyệt bạn vẫn vào bình thường nhé.');
      }
      setNewPassword('');
      setConfirmPassword('');
    } finally {
      setIsSendingPasswordReq(false);
    }
  };

  const handleRequestClearPassword = async () => {
    setIsSendingPasswordReq(true);
    try {
      if (isAdmin) {
        await onSaveProfile(member.id, {
          passwordHash: '',
          pendingPasswordHash: '',
          pendingAction: '',
          passwordRequestedAt: 0,
        });
        playPopSound();
        showToast('Đã tắt mật khẩu của Bình Gold.');
      } else {
        await onSaveProfile(member.id, {
          pendingPasswordHash: '',
          pendingAction: 'clear',
          passwordRequestedAt: Date.now(),
        });
        playPopSound();
        showToast('Đã gửi yêu cầu gỡ mật khẩu chờ Bình Gold duyệt!');
      }
    } finally {
      setIsSendingPasswordReq(false);
    }
  };

  const handleCancelPending = async () => {
    setIsSendingPasswordReq(true);
    try {
      await onSaveProfile(member.id, {
        pendingPasswordHash: '',
        pendingAction: '',
        passwordRequestedAt: 0,
      });
      playPopSound();
      showToast('Đã hủy yêu cầu mật khẩu đang chờ.');
    } finally {
      setIsSendingPasswordReq(false);
    }
  };

  const handleAdminApprove = async (targetMember) => {
    setProcessingAdminId(targetMember.id);
    try {
      if (targetMember.pendingAction === 'set' && targetMember.pendingPasswordHash) {
        await onSaveProfile(targetMember.id, {
          passwordHash: targetMember.pendingPasswordHash,
          pendingPasswordHash: '',
          pendingAction: '',
          passwordRequestedAt: 0,
        });
        playSuccessSound();
        showToast(`Đã duyệt mật khẩu cho ${targetMember.name}!`);
      } else if (targetMember.pendingAction === 'clear') {
        await onSaveProfile(targetMember.id, {
          passwordHash: '',
          pendingPasswordHash: '',
          pendingAction: '',
          passwordRequestedAt: 0,
        });
        playPopSound();
        showToast(`Đã duyệt gỡ mật khẩu cho ${targetMember.name}!`);
      }
    } finally {
      setProcessingAdminId('');
    }
  };

  const handleAdminReject = async (targetMember) => {
    setProcessingAdminId(targetMember.id);
    try {
      await onSaveProfile(targetMember.id, {
        pendingPasswordHash: '',
        pendingAction: '',
        passwordRequestedAt: 0,
      });
      playPopSound();
      showToast(`Đã từ chối yêu cầu của ${targetMember.name}.`);
    } finally {
      setProcessingAdminId('');
    }
  };

  const handleAdminResetPassword = async (targetMember) => {
    setProcessingAdminId(targetMember.id);
    try {
      await onSaveProfile(targetMember.id, {
        passwordHash: '',
        pendingPasswordHash: '',
        pendingAction: '',
        passwordRequestedAt: 0,
      });
      playPopSound();
      showToast(`Đã gỡ mật khẩu giúp ${targetMember.name}!`);
    } finally {
      setProcessingAdminId('');
    }
  };

  return (
    <ModalDialog
      isOpen={isOpen}
      onClose={onClose}
      labelledBy="personalize-modal-title"
      className="mt-auto mb-0 sm:my-auto mx-auto w-full sm:w-[calc(100%-2rem)] max-w-2xl max-h-[92dvh] rounded-t-3xl sm:rounded-3xl bg-slate-900 border border-slate-800 shadow-2xl overflow-hidden"
    >
      <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800/80 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <MemberAvatar member={member} size="md" showRing />
          <div className="min-w-0">
            <h1 id="personalize-modal-title" className="text-base sm:text-lg font-bold text-white truncate">
              Trang cá nhân của {member.name}
            </h1>
            <p className="text-xs text-slate-400">
              Đổi màu giao diện, tâm trạng hôm nay & đặt mật khẩu bảo vệ
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-2.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors shrink-0 flex items-center justify-center"
          aria-label="Đóng"
        >
          <X className="w-5 h-5" aria-hidden="true" />
        </button>
      </div>

      <div className="px-4 sm:px-6 pt-3 pb-2 border-b border-slate-800/80 flex items-center gap-2 overflow-x-auto no-scrollbar shrink-0 bg-slate-950/40">
        <button
          type="button"
          onClick={() => {
            playPopSound();
            setActiveSection('profile');
          }}
          className={`shrink-0 flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-colors ${
            activeSection === 'profile'
              ? 'bg-indigo-500/25 border border-indigo-400/50 text-white'
              : 'text-slate-400 hover:text-white bg-slate-900 border border-slate-800'
          }`}
        >
          <Palette className="w-3.5 h-3.5 text-pink-300" aria-hidden="true" />
          <span>Giao diện & Mood</span>
        </button>

        <button
          type="button"
          onClick={() => {
            playPopSound();
            setActiveSection('password');
          }}
          className={`shrink-0 flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-colors ${
            activeSection === 'password'
              ? 'bg-amber-500/25 border border-amber-400/50 text-amber-100'
              : 'text-slate-400 hover:text-white bg-slate-900 border border-slate-800'
          }`}
        >
          <Lock className="w-3.5 h-3.5 text-amber-300" aria-hidden="true" />
          <span>Đặt mật khẩu</span>
          {member.pendingAction && (
            <span className="px-1.5 py-0.5 rounded-full bg-sky-500/25 text-sky-200 text-[10px]">
              Chờ duyệt
            </span>
          )}
        </button>

        {isAdmin && (
          <button
            type="button"
            onClick={() => {
              playPopSound();
              setActiveSection('admin');
            }}
            className={`shrink-0 flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-colors ${
              activeSection === 'admin'
                ? 'bg-emerald-500/25 border border-emerald-400/50 text-emerald-100'
                : 'text-slate-400 hover:text-white bg-slate-900 border border-slate-800'
            }`}
          >
            <ShieldAlert className="w-3.5 h-3.5 text-emerald-300" aria-hidden="true" />
            <span>Duyệt MK</span>
            {pendingRequests.length > 0 && (
              <span className="px-1.5 py-0.5 rounded-full bg-rose-500 text-white text-[10px]">
                {pendingRequests.length}
              </span>
            )}
          </button>
        )}
      </div>

      <div className="overflow-y-auto p-4 sm:p-6 space-y-6 safe-pb">
        {/* 1. CÁ NHÂN HÓA GIAO DIỆN & TÂM TRẠNG */}
        {activeSection === 'profile' && (
        <form onSubmit={handleSavePersonalization} className="space-y-4">
          <div className="flex items-center gap-4 p-3.5 rounded-2xl bg-slate-950/70 border border-slate-800">
            <div className="relative shrink-0">
              <MemberAvatar member={member} size="lg" showRing />
              <label
                className="absolute -bottom-1 -right-1 w-8 h-8 rounded-full bg-indigo-600 hover:bg-indigo-500 border-2 border-slate-900 text-white flex items-center justify-center cursor-pointer shadow"
                title="Đổi ảnh đại diện"
              >
                {isUploadingAvatar ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <Camera className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  disabled={isUploadingAvatar}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleAvatarChange(file);
                    e.target.value = '';
                  }}
                />
              </label>
            </div>
            <div className="min-w-0 flex-1 space-y-1">
              <p className="text-sm font-bold text-white">{member.name}</p>
              <p className="text-xs text-slate-400">
                Chạm vào nút máy ảnh để thay avatar bất cứ lúc nào.
              </p>
            </div>
          </div>

          <div className="space-y-2">
            <span className="block text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <Palette className="w-3.5 h-3.5 text-pink-400" aria-hidden="true" />
              Màu chủ đề giao diện của bạn
            </span>
            <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
              {THEME_PRESETS.map((preset) => {
                const active = themeId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      playPopSound();
                      setThemeId(preset.id);
                    }}
                    title={preset.name}
                    aria-label={preset.name}
                    className={`h-11 rounded-xl border flex items-center justify-center transition-all ${
                      active
                        ? 'border-white scale-105 shadow-lg'
                        : 'border-slate-800 opacity-80 hover:opacity-100'
                    }`}
                    style={{ backgroundColor: preset.swatch }}
                  >
                    {active && <Check className="w-5 h-5 text-white drop-shadow" aria-hidden="true" />}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2">
            <label
              htmlFor="personal-mood"
              className="block text-xs font-semibold uppercase tracking-wider text-slate-400"
            >
              Trạng thái / Tâm trạng hôm nay
            </label>
            <input
              id="personal-mood"
              type="text"
              value={mood}
              onChange={(e) => setMood(e.target.value)}
              placeholder="VD: 🍜 Đang thèm lẩu Thái..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 focus:border-indigo-500 text-base sm:text-sm text-white placeholder-slate-500 outline-none"
            />
            <div className="flex flex-wrap gap-1.5">
              {MOOD_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => {
                    playPopSound();
                    setMood(preset);
                  }}
                  className={`no-min-target text-xs px-2.5 py-1.5 rounded-full border transition-all ${
                    mood === preset
                      ? 'bg-indigo-500/20 border-indigo-400 text-indigo-200'
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="personal-nickname"
                className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5"
              >
                Biệt danh
              </label>
              <input
                id="personal-nickname"
                type="text"
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 focus:border-indigo-500 text-base sm:text-sm text-white outline-none"
              />
            </div>
            <div>
              <label
                htmlFor="personal-birthday"
                className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5"
              >
                Ngày sinh nhật
              </label>
              <input
                id="personal-birthday"
                type="date"
                value={birthday}
                onChange={(e) => setBirthday(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 focus:border-indigo-500 text-base sm:text-sm text-white outline-none"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="personal-quote"
              className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5"
            >
              Câu nói thương hiệu
            </label>
            <textarea
              id="personal-quote"
              rows={2}
              value={quote}
              onChange={(e) => setQuote(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 focus:border-indigo-500 text-base sm:text-sm text-white outline-none resize-none"
            />
          </div>

          <button
            type="submit"
            disabled={isSavingProfile}
            className="w-full py-3 rounded-2xl bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 hover:from-indigo-400 hover:via-purple-400 hover:to-pink-400 text-white text-sm font-bold shadow-lg flex items-center justify-center gap-2 transition-all"
          >
            <Sparkles className="w-4 h-4" aria-hidden="true" />
            <span>{isSavingProfile ? 'Đang lưu...' : 'Lưu cá nhân hóa trang của tôi'}</span>
          </button>
        </form>
        )}

        {/* 2. ĐẶT MẬT KHẨU CÁ NHÂN (BẢO BÌNH DUYỆT) */}
        {activeSection === 'password' && (
        <section className="rounded-2xl bg-slate-950/70 border border-slate-800 p-4 space-y-3.5">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <h2 className="text-xs font-bold uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
              <Lock className="w-4 h-4" aria-hidden="true" />
              Mật khẩu bảo vệ trang cá nhân
            </h2>
            {member.passwordHash ? (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-[11px] font-semibold text-emerald-300">
                <ShieldCheck className="w-3 h-3" aria-hidden="true" />
                Đã khóa mật khẩu
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-800 border border-slate-700 text-[11px] font-semibold text-slate-300">
                <Unlock className="w-3 h-3" aria-hidden="true" />
                Chưa khóa
              </span>
            )}
          </div>

          {member.pendingAction && (
            <div className="rounded-xl bg-sky-500/10 border border-sky-500/30 p-3 flex items-center justify-between gap-3 flex-wrap">
              <div className="flex items-center gap-2 text-xs text-sky-200">
                <Clock className="w-4 h-4 text-sky-400 shrink-0" aria-hidden="true" />
                <span>
                  {member.pendingAction === 'set'
                    ? 'Đang chờ Bình Gold duyệt mật khẩu mới (trong lúc chờ bạn vẫn vào bình thường).'
                    : 'Đang chờ Bình Gold duyệt gỡ mật khẩu.'}
                </span>
              </div>
              <button
                type="button"
                onClick={handleCancelPending}
                disabled={isSendingPasswordReq}
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 shrink-0"
              >
                Hủy yêu cầu
              </button>
            </div>
          )}

          <form onSubmit={handleRequestPassword} className="space-y-2.5">
            <p className="text-xs text-slate-400 leading-relaxed">
              {isAdmin
                ? 'Bạn là Bình Gold (Admin) — có thể bật/đổi mật khẩu cho riêng mình ngay lập tức.'
                : 'Nếu muốn người khác không bấm nhầm vào tên bạn, hãy đặt mật khẩu và bấm "Bảo Bình duyệt". Sau khi Bình duyệt, lần sau vào trang của bạn sẽ hỏi mật khẩu này.'}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder={member.passwordHash ? 'Mật khẩu mới...' : 'Đặt mật khẩu (từ 4 ký tự)...'}
                className="px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 focus:border-amber-400 text-base sm:text-xs text-white placeholder-slate-500 outline-none"
              />
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Nhập lại mật khẩu..."
                className="px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 focus:border-amber-400 text-base sm:text-xs text-white placeholder-slate-500 outline-none"
              />
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="submit"
                disabled={isSendingPasswordReq}
                className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold transition-colors"
              >
                {isAdmin ? 'Áp dụng mật khẩu ngay' : 'Xác nhận — Bảo Bình duyệt'}
              </button>
              {member.passwordHash && !member.pendingAction && (
                <button
                  type="button"
                  onClick={handleRequestClearPassword}
                  disabled={isSendingPasswordReq}
                  className="px-4 py-2.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-300 text-xs font-semibold transition-colors"
                >
                  {isAdmin ? 'Tắt mật khẩu' : 'Xin gỡ mật khẩu (Bảo Bình duyệt)'}
                </button>
              )}
            </div>
          </form>
        </section>
        )}

        {/* 3. BẢNG DUYỆT CỦA BÌNH GOLD (ADMIN) */}
        {isAdmin && activeSection === 'admin' && (
          <section className="rounded-2xl bg-emerald-950/25 border border-emerald-500/35 p-4 space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-xs font-bold uppercase tracking-wider text-emerald-300 flex items-center gap-1.5">
                <ShieldAlert className="w-4 h-4" aria-hidden="true" />
                Bảng Duyệt Mật Khẩu (Admin: Bình Gold)
              </h2>
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-200 text-[11px] font-bold">
                {pendingRequests.length} chờ duyệt
              </span>
            </div>

            {pendingRequests.length === 0 ? (
              <p className="text-xs text-slate-400">
                Hiện không có thành viên nào gửi yêu cầu đặt/gỡ mật khẩu.
              </p>
            ) : (
              <div className="space-y-2">
                {pendingRequests.map((reqMember) => (
                  <div
                    key={reqMember.id}
                    className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 flex items-center justify-between gap-3 flex-wrap"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <MemberAvatar member={reqMember} size="sm" />
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-white truncate">{reqMember.name}</p>
                        <p className="text-[11px] text-amber-300">
                          {reqMember.pendingAction === 'set'
                            ? 'Xin đặt / đổi mật khẩu'
                            : 'Xin gỡ mật khẩu'}
                          {reqMember.passwordRequestedAt
                            ? ` • ${formatTimeAgo(reqMember.passwordRequestedAt)}`
                            : ''}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        disabled={processingAdminId === reqMember.id}
                        onClick={() => handleAdminReject(reqMember)}
                        className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-300"
                      >
                        Từ chối
                      </button>
                      <button
                        type="button"
                        disabled={processingAdminId === reqMember.id}
                        onClick={() => handleAdminApprove(reqMember)}
                        className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white"
                      >
                        Duyệt ngay
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {lockedMembers.length > 0 && (
              <div className="pt-2 border-t border-emerald-500/20 space-y-2">
                <p className="text-[11px] font-semibold text-slate-400">
                  Thành viên đang bật mật khẩu (gỡ hộ nếu bạn quên MK):
                </p>
                <div className="flex flex-wrap gap-2">
                  {lockedMembers.map((m) => (
                    <div
                      key={m.id}
                      className="inline-flex items-center gap-2 pl-2 pr-1.5 py-1 rounded-full bg-slate-950 border border-slate-800 text-xs text-slate-200"
                    >
                      <MemberAvatar member={m} size="xs" />
                      <span>{m.name}</span>
                      <button
                        type="button"
                        disabled={processingAdminId === m.id}
                        onClick={() => handleAdminResetPassword(m)}
                        className="no-min-target p-1 rounded-full text-slate-400 hover:text-rose-400"
                        title={`Gỡ mật khẩu cho ${m.name}`}
                        aria-label={`Gỡ mật khẩu cho ${m.name}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>
        )}
      </div>
    </ModalDialog>
  );
}
