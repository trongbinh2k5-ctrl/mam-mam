import React, { useEffect, useRef, useState } from 'react';
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  Download,
  Edit3,
  MapPin,
  MessageCircle,
  Send,
  Share2,
  Trash2,
  X,
} from 'lucide-react';
import { REACTION_OPTIONS, formatDateVN, formatTimeAgo } from '../data/members';
import { downloadMemoryImage, shareMemoryImage } from '../utils/image';
import { MemberAvatar } from './MemberAvatar';
import ModalDialog from './ModalDialog';

export default function LightboxModal({
  memory,
  members,
  membersMap,
  currentMemberName,
  onRequireIdentity,
  onClose,
  onPrev,
  onNext,
  hasPrev,
  hasNext,
  onReact,
  onAddComment,
  onDeleteComment,
  onUpdateMemory,
  onDeleteMemory,
  onFilterByMember,
  showToast,
}) {
  const [commentText, setCommentText] = useState('');
  const [isSendingComment, setIsSendingComment] = useState(false);

  const [isEditing, setIsEditing] = useState(false);
  const [editCaption, setEditCaption] = useState('');
  const [editDate, setEditDate] = useState('');
  const [editLocation, setEditLocation] = useState('');
  const [editMembers, setEditMembers] = useState([]);
  const [isSavingEdit, setIsSavingEdit] = useState(false);

  const [confirmDelete, setConfirmDelete] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const touchStartX = useRef(0);

  useEffect(() => {
    if (memory) {
      setIsEditing(false);
      setConfirmDelete(false);
      setEditCaption(memory.caption || '');
      setEditDate(memory.date || '');
      setEditLocation(memory.location || '');
      setEditMembers(memory.members || []);
    }
  }, [memory?.id]);

  useEffect(() => {
    if (!memory) return undefined;
    const handleKeyDown = (e) => {
      if (isEditing) return;
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'ArrowLeft' && hasPrev) onPrev();
      if (e.key === 'ArrowRight' && hasNext) onNext();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [memory, isEditing, hasPrev, hasNext, onPrev, onNext]);

  const handleDownload = async () => {
    if (!memory) return;
    try {
      await downloadMemoryImage(memory.imageUrl, memory.date);
      showToast('Đang tải ảnh về máy của bạn!');
    } catch {
      showToast('Không thể tải ảnh xuống lúc này.', 'error');
    }
  };

  const handleShare = async () => {
    if (!memory) return;
    try {
      const shared = await shareMemoryImage(memory.imageUrl, memory.date, memory.caption);
      if (!shared) {
        await handleDownload();
      }
    } catch (err) {
      if (err?.name !== 'AbortError') {
        await handleDownload();
      }
    }
  };

  const handleCommentSubmit = async (e) => {
    e.preventDefault();
    if (!memory) return;
    if (!currentMemberName) {
      showToast('Hãy chọn bạn là ai trước khi bình luận nhé!', 'error');
      onClose();
      onRequireIdentity?.();
      return;
    }
    const trimmed = commentText.trim();
    if (!trimmed) return;

    setIsSendingComment(true);
    try {
      await onAddComment(memory.id, {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        author: currentMemberName,
        text: trimmed,
        createdAt: Date.now(),
      });
      setCommentText('');
    } finally {
      setIsSendingComment(false);
    }
  };

  const handleSaveEdit = async () => {
    if (!memory) return;
    setIsSavingEdit(true);
    try {
      await onUpdateMemory(memory.id, {
        caption: editCaption.trim(),
        date: editDate,
        location: editLocation.trim(),
        members: editMembers,
      });
      setIsEditing(false);
    } finally {
      setIsSavingEdit(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!memory) return;
    setIsDeleting(true);
    try {
      await onDeleteMemory(memory.id);
      onClose();
    } finally {
      setIsDeleting(false);
    }
  };

  const toggleEditMember = (name) => {
    setEditMembers((prev) =>
      prev.includes(name) ? prev.filter((m) => m !== name) : [...prev, name]
    );
  };

  const comments = Array.isArray(memory?.comments) ? memory.comments : [];
  const canShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  return (
    <ModalDialog
      isOpen={Boolean(memory)}
      onClose={onClose}
      ariaLabel={memory?.caption || 'Chi tiết ảnh kỷ niệm Măm Măm'}
      className="my-auto mx-auto w-[calc(100%-0.75rem)] sm:w-[calc(100%-2.5rem)] max-w-6xl max-h-[94dvh] rounded-3xl bg-slate-900 border border-slate-800 shadow-2xl overflow-hidden"
    >
      {memory && (
        <div className="flex flex-col lg:flex-row w-full max-h-[94dvh] overflow-hidden">
          <div
            className="relative flex-1 bg-black/95 flex items-center justify-center min-h-[220px] max-h-[42dvh] lg:max-h-[94dvh] select-none overflow-hidden"
            onTouchStart={(e) => {
              touchStartX.current = e.touches[0].clientX;
            }}
            onTouchEnd={(e) => {
              const diff = touchStartX.current - e.changedTouches[0].clientX;
              if (diff > 50 && hasNext) onNext();
              if (diff < -50 && hasPrev) onPrev();
            }}
          >
            <img
              src={memory.imageUrl}
              alt={memory.caption || 'Kỷ niệm Măm Măm'}
              className="w-full h-full max-h-[42dvh] lg:max-h-[92dvh] object-contain"
            />

            {hasPrev && (
              <button
                type="button"
                onClick={onPrev}
                className="absolute left-2.5 sm:left-4 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-black/65 hover:bg-indigo-600 text-white flex items-center justify-center border border-white/15 transition-colors"
                aria-label="Ảnh trước"
              >
                <ChevronLeft className="w-5 h-5" aria-hidden="true" />
              </button>
            )}
            {hasNext && (
              <button
                type="button"
                onClick={onNext}
                className="absolute right-2.5 sm:right-4 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-black/65 hover:bg-indigo-600 text-white flex items-center justify-center border border-white/15 transition-colors"
                aria-label="Ảnh tiếp theo"
              >
                <ChevronRight className="w-5 h-5" aria-hidden="true" />
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              className="lg:hidden absolute top-3 right-3 w-11 h-11 rounded-full bg-black/70 text-white flex items-center justify-center border border-white/15"
              aria-label="Đóng"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>

          <div className="w-full lg:w-[420px] xl:w-[450px] flex flex-col max-h-[52dvh] lg:max-h-[94dvh] border-t lg:border-t-0 lg:border-l border-slate-800 bg-slate-900 min-w-0">
            <div className="flex items-center justify-between gap-2 px-4 sm:px-5 py-3 border-b border-slate-800/80 shrink-0">
              <div className="flex items-center gap-2 text-xs text-slate-400 min-w-0">
                <Calendar className="w-3.5 h-3.5 text-indigo-400 shrink-0" aria-hidden="true" />
                <span className="font-medium text-slate-200 shrink-0">
                  {formatDateVN(memory.date)}
                </span>
                {memory.uploadedBy && (
                  <>
                    <span aria-hidden="true">•</span>
                    <span className="truncate">Đăng bởi {memory.uploadedBy}</span>
                  </>
                )}
              </div>

              <div className="flex items-center gap-0.5 shrink-0">
                {canShare && (
                  <button
                    type="button"
                    onClick={handleShare}
                    title="Chia sẻ / Lưu ảnh"
                    aria-label="Chia sẻ hoặc lưu ảnh"
                    className="p-2 rounded-xl text-slate-400 hover:text-indigo-300 hover:bg-slate-800 transition-colors flex items-center justify-center"
                  >
                    <Share2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleDownload}
                  title="Tải ảnh về máy"
                  aria-label="Tải ảnh về máy"
                  className="p-2 rounded-xl text-slate-400 hover:text-emerald-400 hover:bg-slate-800 transition-colors flex items-center justify-center"
                >
                  <Download className="w-4 h-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsEditing((prev) => !prev);
                    setConfirmDelete(false);
                  }}
                  title="Chỉnh sửa thông tin"
                  aria-label="Chỉnh sửa thông tin"
                  className={`p-2 rounded-xl transition-colors flex items-center justify-center ${
                    isEditing
                      ? 'bg-indigo-500/20 text-indigo-300'
                      : 'text-slate-400 hover:text-indigo-400 hover:bg-slate-800'
                  }`}
                >
                  <Edit3 className="w-4 h-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setConfirmDelete((prev) => !prev);
                    setIsEditing(false);
                  }}
                  title="Xóa ảnh này"
                  aria-label="Xóa ảnh này"
                  className={`p-2 rounded-xl transition-colors flex items-center justify-center ${
                    confirmDelete
                      ? 'bg-rose-500/20 text-rose-400'
                      : 'text-slate-400 hover:text-rose-400 hover:bg-slate-800'
                  }`}
                >
                  <Trash2 className="w-4 h-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="hidden lg:flex p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors items-center justify-center"
                  aria-label="Đóng"
                >
                  <X className="w-5 h-5" aria-hidden="true" />
                </button>
              </div>
            </div>

            {confirmDelete && (
              <div className="px-4 sm:px-5 py-3 bg-rose-950/60 border-b border-rose-500/30 flex items-center justify-between gap-3 shrink-0">
                <p className="text-xs font-medium text-rose-200">
                  Bạn chắc chắn muốn xóa kỷ niệm này?
                </p>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className="px-3 py-1.5 rounded-lg bg-slate-800 text-xs text-slate-300 hover:bg-slate-700"
                    autoFocus
                  >
                    Hủy
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmDelete}
                    disabled={isDeleting}
                    className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-xs font-semibold text-white"
                  >
                    {isDeleting ? 'Đang xóa...' : 'Xóa luôn'}
                  </button>
                </div>
              </div>
            )}

            <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
              {isEditing ? (
                <div className="space-y-3 bg-slate-950/70 p-4 rounded-2xl border border-indigo-500/30">
                  <p className="text-xs font-bold uppercase tracking-wider text-indigo-300">
                    Chỉnh sửa kỷ niệm
                  </p>
                  <textarea
                    rows={3}
                    value={editCaption}
                    onChange={(e) => setEditCaption(e.target.value)}
                    placeholder="Nhập mô tả kỷ niệm..."
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-base sm:text-sm text-white outline-none focus:border-indigo-500 resize-none"
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      type="date"
                      value={editDate}
                      onChange={(e) => setEditDate(e.target.value)}
                      className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-base sm:text-xs text-white outline-none"
                    />
                    <input
                      type="text"
                      value={editLocation}
                      onChange={(e) => setEditLocation(e.target.value)}
                      placeholder="Địa điểm / Sự kiện"
                      className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-base sm:text-xs text-white outline-none"
                    />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-slate-400 mb-1.5">
                      Thành viên góp mặt:
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {members.map((m) => {
                        const active = editMembers.includes(m.name);
                        return (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => toggleEditMember(m.name)}
                            className={`no-min-target text-xs px-2.5 py-1.5 rounded-full border transition-all ${
                              active
                                ? 'bg-indigo-500 border-indigo-400 text-white font-semibold'
                                : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-white'
                            }`}
                          >
                            {m.name}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  <div className="flex justify-end gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setIsEditing(false)}
                      className="px-3.5 py-2 rounded-xl bg-slate-800 text-xs text-slate-300"
                    >
                      Hủy
                    </button>
                    <button
                      type="button"
                      onClick={handleSaveEdit}
                      disabled={isSavingEdit}
                      className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white"
                    >
                      {isSavingEdit ? 'Đang lưu...' : 'Lưu thay đổi'}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  {memory.location && (
                    <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-pink-500/15 border border-pink-500/30 text-pink-300 text-xs font-medium">
                      <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                      {memory.location}
                    </div>
                  )}

                  <p className="text-sm sm:text-base text-slate-100 leading-relaxed whitespace-pre-wrap">
                    {memory.caption || (
                      <span className="text-slate-500 italic">Khoảnh khắc đáng nhớ của Măm Măm ✨</span>
                    )}
                  </p>

                  {memory.members && memory.members.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {memory.members.map((memberName) => {
                        const mInfo = membersMap[memberName];
                        return (
                          <button
                            key={memberName}
                            type="button"
                            onClick={() => {
                              onFilterByMember(memberName);
                              onClose();
                            }}
                            className={`no-min-target inline-flex items-center gap-1.5 pl-1.5 pr-2.5 py-1 rounded-full border text-xs font-medium transition-transform hover:scale-105 ${
                              mInfo?.badgeBg || 'bg-slate-800 text-slate-300 border-slate-700'
                            }`}
                          >
                            <MemberAvatar member={mInfo} size="xs" />
                            <span>{memberName}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  <div className="pt-3 border-t border-slate-800/80 space-y-2.5">
                    <div className="flex flex-wrap gap-1.5">
                      {REACTION_OPTIONS.map((opt) => {
                        const count =
                          opt.key === 'heart'
                            ? memory.likes || 0
                            : memory.reactions?.[opt.key] || 0;
                        const reactedUsers = memory.reactionsByUser?.[opt.key] || [];
                        const hasReacted = Boolean(
                          currentMemberName && reactedUsers.includes(currentMemberName)
                        );
                        return (
                          <button
                            key={opt.key}
                            type="button"
                            onClick={() => onReact(memory.id, opt.key)}
                            title={
                              reactedUsers.length > 0
                                ? `${opt.label}: ${reactedUsers.join(', ')}`
                                : opt.label
                            }
                            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold active:scale-95 transition-all ${
                              hasReacted
                                ? 'bg-pink-500/25 border-pink-400 text-white shadow-sm'
                                : count > 0
                                ? 'bg-indigo-500/15 border-indigo-400/40 text-white'
                                : 'bg-slate-950/60 border-slate-800 text-slate-300 hover:border-slate-700'
                            }`}
                          >
                            <span aria-hidden="true">{opt.emoji}</span>
                            <span>{count}</span>
                          </button>
                        );
                      })}
                    </div>

                    <div className="flex items-center gap-1.5 text-xs text-slate-400">
                      <MessageCircle className="w-4 h-4 text-indigo-400" aria-hidden="true" />
                      <span>{comments.length} bình luận</span>
                    </div>
                  </div>
                </div>
              )}

              <div className="space-y-3 pt-2 border-t border-slate-800/80">
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Bình luận của Măm Măm
                </h2>

                {comments.length === 0 ? (
                  <p className="text-xs text-slate-500 py-4 text-center bg-slate-950/40 rounded-2xl border border-slate-800/50">
                    Chưa có bình luận nào. Hãy mở bát bình luận đầu tiên đi nào! 💬
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {comments.map((c) => {
                      const authorInfo = membersMap[c.author];
                      return (
                        <div
                          key={c.id}
                          className="group flex items-start gap-2.5 p-3 rounded-2xl bg-slate-950/60 border border-slate-800/70"
                        >
                          <MemberAvatar member={authorInfo} size="sm" className="mt-0.5" />
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-bold text-slate-200 truncate">
                                {c.author}
                              </span>
                              <div className="flex items-center gap-1 shrink-0">
                                <span className="text-[11px] text-slate-500">
                                  {formatTimeAgo(c.createdAt)}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => onDeleteComment(memory.id, c.id)}
                                  title="Xóa bình luận"
                                  aria-label={`Xóa bình luận của ${c.author}`}
                                  className="no-min-target p-1.5 rounded-lg opacity-75 sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100 text-slate-400 hover:text-rose-400 transition-opacity"
                                >
                                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                                </button>
                              </div>
                            </div>
                            <p className="text-xs sm:text-sm text-slate-300 mt-1 break-words leading-relaxed">
                              {c.text}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            <form
              onSubmit={handleCommentSubmit}
              className="p-3 sm:p-4 border-t border-slate-800 bg-slate-950/80 space-y-2 shrink-0 safe-pb"
            >
              {currentMemberName ? (
                <>
                  <div className="flex items-center gap-2 text-xs text-slate-400">
                    <span>Bình luận với tên:</span>
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-800 font-bold text-indigo-300">
                      <MemberAvatar member={membersMap[currentMemberName]} size="xs" />
                      {currentMemberName}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={commentText}
                      onChange={(e) => setCommentText(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && (e.nativeEvent.isComposing || e.keyCode === 229)) {
                          e.preventDefault();
                        }
                      }}
                      placeholder="Viết bình luận vui vẻ vào đây..."
                      aria-label="Nội dung bình luận"
                      className="flex-1 min-w-0 px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-800 focus:border-indigo-500 text-base sm:text-sm text-white placeholder-slate-500 outline-none"
                    />
                    <button
                      type="submit"
                      disabled={!commentText.trim() || isSendingComment}
                      className="p-3 rounded-xl bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-400 hover:to-purple-500 disabled:opacity-40 text-white transition-all shadow-md shrink-0 flex items-center justify-center"
                      aria-label="Gửi bình luận"
                    >
                      <Send className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onRequireIdentity?.();
                  }}
                  className="w-full py-2.5 px-4 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 text-xs font-bold text-amber-200 transition-colors"
                >
                  Chọn bạn là ai để viết bình luận
                </button>
              )}
            </form>
          </div>
        </div>
      )}
    </ModalDialog>
  );
}
