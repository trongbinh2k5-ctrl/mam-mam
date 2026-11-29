import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Clock,
  Eye,
  EyeOff,
  Lock,
  ShieldCheck,
  Sparkles,
  Unlock,
  UserCheck,
  X,
} from 'lucide-react';
import { ADMIN_MEMBER_ID } from '../data/members';
import { sha256Hex } from '../utils/image';
import { playErrorSound, playPopSound, playSuccessSound } from '../utils/sound';
import { MemberAvatar } from './MemberAvatar';
import ModalDialog from './ModalDialog';

export default function IdentityModal({
  isOpen,
  onClose,
  members,
  currentMemberName,
  rememberOnDevice,
  onToggleRemember,
  onSelectMember,
  onSaveProfile,
  showToast,
  isStartupPrompt = false,
  pendingMemberToUnlock = null,
}) {
  const [lockedTarget, setLockedTarget] = useState(null);
  const [setupTarget, setSetupTarget] = useState(null);
  const [showPassForm, setShowPassForm] = useState(false);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState('');
  const [shake, setShake] = useState(false);
  const [isChecking, setIsChecking] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setLockedTarget(null);
      setSetupTarget(null);
      setShowPassForm(false);
      setPassword('');
      setConfirmPassword('');
      setShowPass(false);
      setError('');
      setShake(false);
    } else if (pendingMemberToUnlock) {
      setLockedTarget(pendingMemberToUnlock);
      setSetupTarget(null);
    }
  }, [isOpen, pendingMemberToUnlock]);

  const handleCardClick = (member) => {
    if (member.passwordHash && member.name !== currentMemberName) {
      playPopSound();
      setLockedTarget(member);
      setSetupTarget(null);
      setPassword('');
      setError('');
      return;
    }

    if (!member.passwordHash && !member.pendingAction && member.name !== currentMemberName) {
      playPopSound();
      setSetupTarget(member);
      setShowPassForm(false);
      setPassword('');
      setConfirmPassword('');
      setError('');
      return;
    }

    playSuccessSound();
    onSelectMember(member.name);
    onClose();
  };

  const handleSkipPasswordSetup = () => {
    if (!setupTarget) return;
    playSuccessSound();
    onSelectMember(setupTarget.name);
    onClose();
  };

  const handleSubmitPasswordSetup = async (e) => {
    e.preventDefault();
    if (!setupTarget) return;
    const cleaned = password.trim();
    if (cleaned.length < 4) {
      playErrorSound();
      setError('Mật khẩu cần ít nhất 4 ký tự nhé!');
      return;
    }
    if (cleaned !== confirmPassword.trim()) {
      playErrorSound();
      setError('Mật khẩu nhập lại chưa khớp!');
      return;
    }

    setIsChecking(true);
    setError('');
    try {
      const hashed = await sha256Hex(cleaned);
      const isAdmin = setupTarget.id === ADMIN_MEMBER_ID;
      if (isAdmin) {
        await onSaveProfile(setupTarget.id, {
          passwordHash: hashed,
          pendingPasswordHash: '',
          pendingAction: '',
          passwordRequestedAt: 0,
        });
        playSuccessSound();
        onSelectMember(setupTarget.name);
        showToast?.('Đã bật mật khẩu cho Admin Bình Gold!');
      } else {
        await onSaveProfile(setupTarget.id, {
          pendingPasswordHash: hashed,
          pendingAction: 'set',
          passwordRequestedAt: Date.now(),
        });
        playSuccessSound();
        onSelectMember(setupTarget.name);
        showToast?.('Đã gửi yêu cầu đặt mật khẩu chờ Bình Gold duyệt! Hiện bạn vẫn vào bình thường.');
      }
      onClose();
    } finally {
      setIsChecking(false);
    }
  };

  const handleVerifyPassword = async (e) => {
    e.preventDefault();
    if (!lockedTarget) return;
    const cleaned = password.trim();
    if (!cleaned) {
      setError('Vui lòng nhập mật khẩu cá nhân.');
      return;
    }

    setIsChecking(true);
    setError('');
    try {
      const hashed = await sha256Hex(cleaned);
      if (hashed === lockedTarget.passwordHash) {
        playSuccessSound();
        onSelectMember(lockedTarget.name);
        onClose();
      } else {
        playErrorSound();
        setError('Mật khẩu chưa đúng. Nếu quên, nhờ Bình Gold gỡ giúp nhé!');
        setShake(true);
        setTimeout(() => setShake(false), 360);
      }
    } finally {
      setIsChecking(false);
    }
  };

  return (
    <ModalDialog
      isOpen={isOpen}
      onClose={onClose}
      labelledBy="identity-modal-title"
      className="mt-auto mb-0 sm:my-auto mx-auto w-full sm:w-[calc(100%-2rem)] max-w-xl max-h-[90dvh] rounded-t-3xl sm:rounded-3xl bg-slate-900 border border-slate-800 shadow-2xl overflow-hidden"
    >
      <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800/80 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          {lockedTarget || setupTarget ? (
            <button
              type="button"
              onClick={() => {
                setLockedTarget(null);
                setSetupTarget(null);
                setShowPassForm(false);
                setPassword('');
                setConfirmPassword('');
                setError('');
              }}
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 transition-colors shrink-0 flex items-center justify-center"
              aria-label="Quay lại chọn thành viên"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            </button>
          ) : (
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-indigo-500 to-pink-500 flex items-center justify-center shrink-0">
              <UserCheck className="w-5 h-5 text-white" aria-hidden="true" />
            </div>
          )}
          <div className="min-w-0">
            <h1 id="identity-modal-title" className="text-base sm:text-lg font-bold text-white">
              {lockedTarget
                ? `Mở khóa trang của ${lockedTarget.name}`
                : setupTarget
                ? `Chào ${setupTarget.name}!`
                : 'Chào bạn! Bạn là ai trong Măm Măm?'}
            </h1>
            <p className="text-xs text-slate-400">
              {lockedTarget
                ? lockedTarget.id === ADMIN_MEMBER_ID
                  ? 'Tài khoản Admin — chỉ Bình Gold mới có quyền vào'
                  : 'Tài khoản này đã được Bình duyệt bảo vệ bằng mật khẩu cá nhân'
                : setupTarget
                ? setupTarget.id === ADMIN_MEMBER_ID
                  ? 'Tài khoản Admin bắt buộc có mật khẩu để bảo vệ quyền duyệt'
                  : 'Bạn có muốn đặt mật khẩu bảo vệ trang cá nhân không?'
                : 'Chọn tên mình để cá nhân hóa giao diện, thả tim & chốt kèo'}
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

      {lockedTarget ? (
        <form onSubmit={handleVerifyPassword} className="p-5 sm:p-6 space-y-4 overflow-y-auto safe-pb">
          <div className="flex items-center gap-3.5 p-3.5 rounded-2xl bg-slate-950/70 border border-slate-800">
            <MemberAvatar member={lockedTarget} size="lg" showRing />
            <div className="min-w-0">
              <p className="text-base font-bold text-white flex items-center gap-2">
                {lockedTarget.name}
                <Lock className="w-4 h-4 text-amber-400" aria-hidden="true" />
              </p>
              <p className="text-xs text-slate-400 truncate">{lockedTarget.nickname}</p>
              {lockedTarget.mood && (
                <p className="text-xs text-indigo-300 mt-1">{lockedTarget.mood}</p>
              )}
            </div>
          </div>

          <div className={`space-y-2 ${shake ? 'animate-shake' : ''}`}>
            <label
              htmlFor="member-unlock-password"
              className="block text-xs font-semibold uppercase tracking-wider text-slate-400"
            >
              Nhập mật khẩu cá nhân
            </label>
            <div className="relative">
              <input
                id="member-unlock-password"
                type={showPass ? 'text' : 'password'}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (error) setError('');
                }}
                placeholder="Nhập mật khẩu của bạn..."
                autoFocus
                className="w-full pl-4 pr-12 py-3 rounded-2xl bg-slate-950 border border-slate-700 focus:border-indigo-500 text-base text-white placeholder-slate-500 outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPass((v) => !v)}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-2 rounded-xl text-slate-400 hover:text-white"
                aria-label={showPass ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
              >
                {showPass ? (
                  <EyeOff className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <Eye className="w-4 h-4" aria-hidden="true" />
                )}
              </button>
            </div>
            {error && <p className="text-xs text-rose-400 font-medium">{error}</p>}
          </div>

          <div className="flex items-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => {
                setLockedTarget(null);
                setPassword('');
                setError('');
              }}
              className="px-4 py-3 rounded-2xl bg-slate-800 hover:bg-slate-700 text-xs sm:text-sm font-semibold text-slate-200"
            >
              Chọn người khác
            </button>
            <button
              type="submit"
              disabled={isChecking}
              className="flex-1 py-3 px-4 rounded-2xl bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 hover:from-indigo-400 hover:via-purple-400 hover:to-pink-400 text-white text-sm font-bold shadow-lg flex items-center justify-center gap-2"
            >
              <Unlock className="w-4 h-4" aria-hidden="true" />
              <span>{isChecking ? 'Đang kiểm tra...' : `Vào trang của ${lockedTarget.name}`}</span>
            </button>
          </div>
        </form>
      ) : setupTarget ? (
        <div className="p-5 sm:p-6 space-y-4 overflow-y-auto safe-pb">
          <div className="flex items-center gap-3.5 p-3.5 rounded-2xl bg-slate-950/70 border border-slate-800">
            <MemberAvatar member={setupTarget} size="lg" showRing />
            <div className="min-w-0">
              <p className="text-base font-bold text-white">{setupTarget.name}</p>
              <p className="text-xs text-slate-400 truncate">{setupTarget.nickname}</p>
            </div>
          </div>

          {!showPassForm && setupTarget.id !== ADMIN_MEMBER_ID ? (
            <div className="space-y-3">
              <p className="text-sm text-slate-200 leading-relaxed">
                Bạn hiện chưa đặt mật khẩu cá nhân. Bạn có muốn đặt mật khẩu để không ai bấm nhầm vào trang của bạn không?
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    playPopSound();
                    setShowPassForm(true);
                  }}
                  className="py-3 px-4 rounded-2xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-sm font-extrabold flex items-center justify-center gap-2 transition-colors"
                >
                  <Lock className="w-4 h-4" aria-hidden="true" />
                  <span>Có, đặt mật khẩu</span>
                </button>
                <button
                  type="button"
                  onClick={handleSkipPasswordSetup}
                  className="py-3 px-4 rounded-2xl bg-slate-800 hover:bg-slate-700 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
                >
                  <ShieldCheck className="w-4 h-4 text-emerald-400" aria-hidden="true" />
                  <span>Không, vào web luôn</span>
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmitPasswordSetup} className="space-y-3">
              <p className="text-xs text-slate-400 leading-relaxed">
                {setupTarget.id === ADMIN_MEMBER_ID
                  ? 'Tài khoản Bình Gold (Admin) bắt buộc phải có mật khẩu để không ai vào duyệt hộ.'
                  : 'Sau khi bấm xác nhận, yêu cầu sẽ gửi tới Bình Gold duyệt. Trong lúc chờ duyệt bạn vẫn vào web bình thường nhé!'}
              </p>

              <div className="space-y-2.5">
                <input
                  type="password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (error) setError('');
                  }}
                  placeholder="Nhập mật khẩu (từ 4 ký tự)..."
                  autoFocus
                  className="w-full px-4 py-3 rounded-2xl bg-slate-950 border border-slate-700 focus:border-amber-400 text-base text-white placeholder-slate-500 outline-none"
                />
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    if (error) setError('');
                  }}
                  placeholder="Nhập lại mật khẩu..."
                  className="w-full px-4 py-3 rounded-2xl bg-slate-950 border border-slate-700 focus:border-amber-400 text-base text-white placeholder-slate-500 outline-none"
                />
                {error && <p className="text-xs text-rose-400 font-medium">{error}</p>}
              </div>

              <div className="flex flex-col sm:flex-row gap-2 pt-1">
                {setupTarget.id !== ADMIN_MEMBER_ID && (
                  <button
                    type="button"
                    onClick={handleSkipPasswordSetup}
                    className="px-4 py-3 rounded-2xl bg-slate-800 hover:bg-slate-700 text-xs sm:text-sm font-semibold text-slate-200"
                  >
                    Bỏ qua, vào luôn
                  </button>
                )}
                <button
                  type="submit"
                  disabled={isChecking}
                  className="flex-1 py-3 px-4 rounded-2xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-sm font-extrabold flex items-center justify-center gap-2"
                >
                  <Lock className="w-4 h-4" aria-hidden="true" />
                  <span>
                    {isChecking
                      ? 'Đang gửi...'
                      : setupTarget.id === ADMIN_MEMBER_ID
                      ? 'Áp dụng & Vào web'
                      : 'Xác nhận — Bảo Bình duyệt'}
                  </span>
                </button>
              </div>
            </form>
          )}
        </div>
      ) : (
        <div className="p-4 sm:p-5 overflow-y-auto space-y-4 safe-pb">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {members.map((m) => {
              const isSelected = currentMemberName === m.name;
              const isLockedMember = Boolean(m.passwordHash);
              const isPendingApproval = Boolean(m.pendingAction);

              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => handleCardClick(m)}
                  className={`relative flex flex-col items-center gap-2 p-3 rounded-2xl border text-center transition-all ${
                    isSelected
                      ? 'bg-indigo-500/20 border-indigo-400 text-white shadow-lg shadow-indigo-500/15'
                      : 'bg-slate-950/70 border-slate-800 text-slate-300 hover:border-slate-700 hover:bg-slate-800/60'
                  }`}
                >
                  {m.id === ADMIN_MEMBER_ID && (
                    <span className="absolute top-2 left-2 px-1.5 py-0.5 rounded-md bg-emerald-500/25 border border-emerald-400/40 text-[9px] font-extrabold text-emerald-200 uppercase tracking-wider">
                      Admin
                    </span>
                  )}
                  {isSelected && (
                    <span
                      className="absolute top-2 right-2 w-5 h-5 rounded-full bg-indigo-500 flex items-center justify-center"
                      title="Đang chọn"
                    >
                      <Check className="w-3 h-3 text-white" aria-hidden="true" />
                    </span>
                  )}
                  {!isSelected && isLockedMember && (
                    <span
                      className="absolute top-2 right-2 w-5 h-5 rounded-full bg-amber-500/20 border border-amber-400/40 flex items-center justify-center"
                      title="Có mật khẩu cá nhân"
                    >
                      <Lock className="w-3 h-3 text-amber-300" aria-hidden="true" />
                    </span>
                  )}
                  {!isSelected && !isLockedMember && isPendingApproval && (
                    <span
                      className="absolute top-2 right-2 w-5 h-5 rounded-full bg-sky-500/20 border border-sky-400/40 flex items-center justify-center"
                      title="Đang chờ Bình duyệt MK"
                    >
                      <Clock className="w-3 h-3 text-sky-300" aria-hidden="true" />
                    </span>
                  )}

                  <MemberAvatar member={m} size="md" showRing={isSelected} />
                  <div className="min-w-0 w-full space-y-0.5">
                    <p className="text-sm font-bold truncate">{m.name}</p>
                    <p className="text-[11px] text-slate-400 truncate">
                      {m.mood || m.nickname}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-slate-800/80">
            <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={rememberOnDevice}
                onChange={(e) => onToggleRemember(e.target.checked)}
                className="w-4 h-4 rounded border-slate-600 bg-slate-950"
              />
              <span>Ghi nhớ tôi trên máy này (lần sau không hỏi lại)</span>
            </label>

            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 shrink-0 flex items-center justify-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
              {isStartupPrompt ? 'Xem với tư cách khách' : 'Đóng'}
            </button>
          </div>
        </div>
      )}
    </ModalDialog>
  );
}
