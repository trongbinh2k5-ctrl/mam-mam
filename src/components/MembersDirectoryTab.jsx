import React, { useState } from 'react';
import {
  Cake,
  Camera,
  Clock,
  Edit3,
  Image as ImageIcon,
  Lock,
  Palette,
  Quote,
  RefreshCw,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { ADMIN_MEMBER_ID, formatDateVN, getDaysUntilBirthday } from '../data/members';
import { uploadImageToCloudinary } from '../services/cloudinary';
import { compressImage } from '../utils/image';
import { MemberAvatar } from './MemberAvatar';

export default function MembersDirectoryTab({
  members,
  memberStats,
  currentMemberName,
  onSaveProfile,
  onSelectIdentity,
  onOpenPersonalize,
  onViewMemberPhotos,
  showToast,
}) {
  const [editingId, setEditingId] = useState(null);
  const [editNickname, setEditNickname] = useState('');
  const [editQuote, setEditQuote] = useState('');
  const [editBirthday, setEditBirthday] = useState('');
  const [savingId, setSavingId] = useState(null);
  const [uploadingAvatarId, setUploadingAvatarId] = useState(null);

  const startEdit = (m) => {
    setEditingId(m.id);
    setEditNickname(m.nickname || '');
    setEditQuote(m.quote || '');
    setEditBirthday(m.birthday || '');
  };

  const handleSaveText = async (member) => {
    setSavingId(member.id);
    try {
      await onSaveProfile(member.id, {
        nickname: editNickname.trim(),
        quote: editQuote.trim(),
        birthday: editBirthday,
      });
      setEditingId(null);
    } finally {
      setSavingId(null);
    }
  };

  const handleAvatarUpload = async (member, file) => {
    if (!file) return;
    setUploadingAvatarId(member.id);
    try {
      const compressed = await compressImage(file, 360, 0.78, 150000);
      const avatarUrl = await uploadImageToCloudinary(compressed.dataUrl, 'mam-mam-ky-niem/avatars');
      await onSaveProfile(member.id, { avatar: avatarUrl });
    } catch (err) {
      showToast(err.message || 'Không thể tải ảnh đại diện.', 'error');
    } finally {
      setUploadingAvatarId(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-white flex items-center gap-2.5">
            <Users className="w-6 h-6 text-indigo-400" aria-hidden="true" />
            Biệt Đội Măm Măm ({members.length} Thành Viên)
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Chạm vào biểu tượng máy ảnh để đổi avatar, hoặc sửa biệt danh, câu nói & sinh nhật nhé!
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        {members.map((member) => {
          const stats = memberStats[member.name] || { photos: 0, likes: 0 };
          const isEditing = editingId === member.id;
          const isUploading = uploadingAvatarId === member.id;
          const isCurrentUser = currentMemberName === member.name;
          const isAdminCard = member.id === ADMIN_MEMBER_ID;
          const isCurrentUserAdmin = currentMemberName === 'Bình Gold';
          const canEditCard = isCurrentUser || isCurrentUserAdmin;
          const daysLeft = getDaysUntilBirthday(member.birthday);

          return (
            <div
              key={member.id}
              className={`group relative bg-slate-900/80 backdrop-blur-xl border rounded-3xl overflow-hidden shadow-xl transition-all duration-300 flex flex-col ${
                isCurrentUser ? 'border-indigo-500/60' : 'border-slate-800/90 hover:border-slate-700'
              }`}
            >
              <div className={`h-20 bg-gradient-to-r ${member.gradient} opacity-85 relative`}>
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(255,255,255,0.28),transparent_60%)]" />
                {isCurrentUser ? (
                  <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-slate-950/60 backdrop-blur-md text-[11px] font-bold text-white border border-white/20">
                    Đang là bạn
                  </span>
                ) : isAdminCard ? (
                  <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-slate-950/70 backdrop-blur-md text-[11px] font-bold text-emerald-300 border border-emerald-400/35">
                    Admin 🔒
                  </span>
                ) : null}
                {canEditCard && (
                  <button
                    type="button"
                    onClick={() => (isEditing ? setEditingId(null) : startEdit(member))}
                    className="absolute top-2.5 right-2.5 p-2.5 rounded-xl bg-black/35 hover:bg-black/55 backdrop-blur-md text-white transition-colors flex items-center justify-center"
                    title="Chỉnh sửa biệt danh, câu nói & sinh nhật"
                    aria-label={`Chỉnh sửa hồ sơ ${member.name}`}
                  >
                    {isEditing ? (
                      <X className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <Edit3 className="w-4 h-4" aria-hidden="true" />
                    )}
                  </button>
                )}
              </div>

              <div className="px-4 sm:px-5 pb-5 -mt-12 flex-1 flex flex-col">
                <div className="relative w-fit mx-auto">
                  <MemberAvatar
                    member={member}
                    size="xl"
                    className="ring-4 ring-slate-900 shadow-2xl"
                  />
                  {canEditCard && (
                    <label
                      className="absolute -bottom-1 -right-1 w-10 h-10 rounded-full bg-indigo-600 hover:bg-indigo-500 border-2 border-slate-900 text-white flex items-center justify-center cursor-pointer shadow-lg transition-transform hover:scale-105"
                      title="Đổi ảnh đại diện"
                      aria-label={`Đổi ảnh đại diện của ${member.name}`}
                    >
                      {isUploading ? (
                        <RefreshCw className="w-4 h-4 animate-spin" aria-hidden="true" />
                      ) : (
                        <Camera className="w-4 h-4" aria-hidden="true" />
                      )}
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        disabled={isUploading}
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) handleAvatarUpload(member, file);
                          e.target.value = '';
                        }}
                      />
                    </label>
                  )}
                </div>

                <div className="text-center mt-3 space-y-1">
                  <h3 className="text-lg font-bold text-white flex items-center justify-center gap-1.5">
                    <span>{member.name}</span>
                    {member.passwordHash && (
                      <Lock className="w-3.5 h-3.5 text-amber-400 shrink-0" title="Có mật khẩu cá nhân" aria-hidden="true" />
                    )}
                    {!member.passwordHash && member.pendingAction && (
                      <Clock className="w-3.5 h-3.5 text-sky-400 shrink-0" title="Đang chờ Bình duyệt mật khẩu" aria-hidden="true" />
                    )}
                  </h3>
                  {!isEditing && (
                    <div className="flex flex-wrap items-center justify-center gap-1.5">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${member.badgeBg}`}
                      >
                        {member.nickname || 'Thành viên Măm Măm'}
                      </span>
                      {member.mood && (
                        <span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-slate-800/90 text-slate-200 border border-slate-700">
                          {member.mood}
                        </span>
                      )}
                      {daysLeft !== null && daysLeft <= 30 && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-500/20 text-amber-300 border border-amber-500/30">
                          <Cake className="w-3 h-3" aria-hidden="true" />
                          {daysLeft === 0 ? 'Sinh nhật hôm nay!' : `Còn ${daysLeft} ngày`}
                        </span>
                      )}
                    </div>
                  )}
                </div>

                {isEditing ? (
                  <div className="mt-4 space-y-2.5 flex-1">
                    <div>
                      <label className="block text-[11px] text-slate-400 mb-1">
                        Biệt danh / Vai trò
                      </label>
                      <input
                        type="text"
                        value={editNickname}
                        onChange={(e) => setEditNickname(e.target.value)}
                        placeholder="VD: Cây hài của nhóm..."
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-base sm:text-xs text-white outline-none focus:border-indigo-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-slate-400 mb-1">
                        Câu nói đặc trưng
                      </label>
                      <textarea
                        rows={2}
                        value={editQuote}
                        onChange={(e) => setEditQuote(e.target.value)}
                        placeholder="Nhập câu nói cửa miệng..."
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-base sm:text-xs text-white outline-none focus:border-indigo-500 resize-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-slate-400 mb-1">
                        Ngày sinh nhật (tùy chọn)
                      </label>
                      <input
                        type="date"
                        value={editBirthday}
                        onChange={(e) => setEditBirthday(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-base sm:text-xs text-white outline-none focus:border-indigo-500"
                      />
                    </div>
                    {member.avatar && (
                      <button
                        type="button"
                        onClick={() => onSaveProfile(member.id, { avatar: '' })}
                        className="w-full py-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-xs font-semibold text-rose-300 flex items-center justify-center gap-1.5"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        Gỡ ảnh đại diện hiện tại
                      </button>
                    )}
                    <div className="flex gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="flex-1 py-2 rounded-xl bg-slate-800 text-xs font-semibold text-slate-300"
                      >
                        Hủy
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSaveText(member)}
                        disabled={savingId === member.id}
                        className="flex-1 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white"
                      >
                        {savingId === member.id ? 'Đang lưu...' : 'Lưu lại'}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="mt-4 flex-1 flex flex-col justify-between space-y-3.5">
                    <div className="space-y-2">
                      <div className="relative p-3 rounded-2xl bg-slate-950/60 border border-slate-800/80 text-center">
                        <Quote className="w-3.5 h-3.5 text-slate-600 mx-auto mb-1" aria-hidden="true" />
                        <p className="text-xs text-slate-300 italic leading-relaxed">
                          "{member.quote || 'Mãi keo cùng Măm Măm!'}"
                        </p>
                      </div>
                      {member.birthday && (
                        <p className="text-[11px] text-slate-400 text-center flex items-center justify-center gap-1">
                          <Cake className="w-3 h-3 text-pink-400" aria-hidden="true" />
                          Sinh nhật: {formatDateVN(member.birthday)}
                        </p>
                      )}
                    </div>

                    <div className="space-y-2.5">
                      <div className="grid grid-cols-2 gap-2 text-center">
                        <div className="p-2 rounded-xl bg-slate-950/60 border border-slate-800/60">
                          <p className="text-base font-extrabold text-white">{stats.photos}</p>
                          <p className="text-[10px] text-slate-400 uppercase tracking-wider">
                            Ảnh góp mặt
                          </p>
                        </div>
                        <div className="p-2 rounded-xl bg-slate-950/60 border border-slate-800/60">
                          <p className="text-base font-extrabold text-rose-400">{stats.likes}</p>
                          <p className="text-[10px] text-slate-400 uppercase tracking-wider">
                            Tương tác
                          </p>
                        </div>
                      </div>

                      <div className="flex gap-2 flex-wrap">
                        <button
                          type="button"
                          onClick={() => onViewMemberPhotos(member.name)}
                          className="flex-1 py-2.5 px-3 rounded-xl bg-slate-800/90 hover:bg-indigo-600 text-xs font-semibold text-slate-200 hover:text-white transition-all flex items-center justify-center gap-1.5"
                        >
                          <ImageIcon className="w-3.5 h-3.5" aria-hidden="true" />
                          Xem ảnh
                        </button>
                        {isCurrentUser ? (
                          <>
                            <button
                              type="button"
                              onClick={() => onOpenPersonalize('profile')}
                              className="py-2.5 px-3 rounded-xl bg-indigo-600/90 hover:bg-indigo-500 text-xs font-semibold text-white transition-colors flex items-center gap-1"
                              title="Cá nhân hóa giao diện & mood"
                            >
                              <Palette className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Tùy chỉnh</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => onOpenPersonalize('password')}
                              className="py-2.5 px-3 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 text-xs font-semibold text-amber-200 transition-colors flex items-center gap-1"
                              title="Đặt mật khẩu cá nhân"
                            >
                              <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Đặt MK</span>
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onSelectIdentity(member)}
                            className="py-2.5 px-3 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-800 text-xs font-semibold text-slate-300 transition-colors"
                            title="Chuyển sang tài khoản này"
                          >
                            Là tôi
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
