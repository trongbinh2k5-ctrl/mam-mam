import React, { useEffect, useRef, useState } from 'react';
import { Calendar, Camera, Check, MapPin, Plus, RefreshCw, Sparkles, Upload, Users, X } from 'lucide-react';
import { QUICK_EVENTS } from '../data/members';
import { uploadImageToCloudinary } from '../services/cloudinary';
import { compressImage } from '../utils/image';
import { MemberAvatar } from './MemberAvatar';
import ModalDialog from './ModalDialog';

export default function UploadMemoryModal({
  isOpen,
  onClose,
  members,
  currentMemberName,
  onRequireIdentity,
  onUploadBatch,
  showToast,
}) {
  const [images, setImages] = useState([]);
  const [caption, setCaption] = useState('');
  const [date, setDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [location, setLocation] = useState('');
  const [taggedIds, setTaggedIds] = useState([]);
  const [isDragging, setIsDragging] = useState(false);
  const [isCompressing, setIsCompressing] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const fileInputRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      setDate(new Date().toISOString().split('T')[0]);
    } else {
      setImages([]);
      setCaption('');
      setLocation('');
      setTaggedIds([]);
      setIsDragging(false);
      setIsCompressing(false);
    }
  }, [isOpen]);

  const processFiles = async (fileList) => {
    const picked = Array.from(fileList || []);
    if (picked.length === 0) return;

    const remainingSlots = Math.max(0, 12 - images.length);
    if (remainingSlots === 0) {
      showToast('Mỗi lần đăng tối đa 12 ảnh để lưu thật mượt nhé!', 'error');
      return;
    }

    const batch = picked.slice(0, remainingSlots);
    if (picked.length > remainingSlots) {
      showToast(`Chỉ chọn thêm tối đa ${remainingSlots} ảnh trong lượt này.`, 'error');
    }

    setIsCompressing(true);
    const nextImages = [];
    let firstError = '';

    for (const file of batch) {
      try {
        const compressed = await compressImage(file, 900, 0.72);
        nextImages.push({
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          ...compressed,
        });
      } catch (err) {
        if (!firstError) firstError = err.message || 'Không thể xử lý một số ảnh.';
      }
    }

    if (nextImages.length > 0) {
      setImages((prev) => [...prev, ...nextImages]);
    }
    if (firstError) {
      showToast(firstError, 'error');
    }
    setIsCompressing(false);
  };

  const handleFileChange = (e) => {
    processFiles(e.target.files);
    e.target.value = '';
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    processFiles(e.dataTransfer.files);
  };

  const toggleMember = (memberName) => {
    setTaggedIds((prev) =>
      prev.includes(memberName)
        ? prev.filter((name) => name !== memberName)
        : [...prev, memberName]
    );
  };

  const selectAllMembers = () => {
    if (taggedIds.length === members.length) {
      setTaggedIds([]);
    } else {
      setTaggedIds(members.map((m) => m.name));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!currentMemberName) {
      showToast('Hãy chọn bạn là ai trước khi đăng ảnh nhé!', 'error');
      onClose();
      onRequireIdentity?.();
      return;
    }
    if (images.length === 0) {
      showToast('Bạn hãy chọn ít nhất một bức ảnh kỷ niệm nhé!', 'error');
      return;
    }

    setIsSubmitting(true);
    try {
      const uploadedUrls = await Promise.all(
        images.map((img) => uploadImageToCloudinary(img.dataUrl, 'mam-mam-ky-niem/memories'))
      );
      const payloads = uploadedUrls.map((imageUrl) => ({
        imageUrl,
        caption: caption.trim(),
        date,
        location: location.trim(),
        members: taggedIds,
        uploadedBy: currentMemberName,
      }));
      await onUploadBatch(payloads);
      onClose();
    } catch (err) {
      showToast(err?.message || 'Có lỗi khi lưu ảnh. Vui lòng thử lại!', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const allSelected = members.length > 0 && taggedIds.length === members.length;
  const totalKB = images.reduce((sum, img) => sum + (img.sizeKB || 0), 0);

  return (
    <ModalDialog
      isOpen={isOpen}
      onClose={onClose}
      labelledBy="upload-modal-title"
      className="mt-auto mb-0 sm:my-auto mx-auto w-full sm:w-[calc(100%-2rem)] max-w-2xl max-h-[92dvh] rounded-t-3xl sm:rounded-3xl bg-slate-900 border border-slate-800 shadow-2xl overflow-hidden"
    >
      <div className="flex items-center justify-between px-4 sm:px-6 py-3.5 sm:py-4 border-b border-slate-800/80 bg-slate-900/95 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500 flex items-center justify-center shadow-lg shadow-indigo-500/20 shrink-0">
            <Camera className="w-5 h-5 text-white" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h1 id="upload-modal-title" className="text-base sm:text-lg font-bold text-white">
              Thêm ảnh kỷ niệm Măm Măm
            </h1>
            <p className="text-xs text-slate-400">
              Chọn 1 hoặc nhiều ảnh cùng lúc • Tự động tối ưu dung lượng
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

      <form onSubmit={handleSubmit} className="overflow-y-auto p-4 sm:p-6 space-y-5 safe-pb">
        <div>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            onChange={handleFileChange}
            className="hidden"
          />

          {images.length === 0 ? (
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  fileInputRef.current?.click();
                }
              }}
              className={`group cursor-pointer rounded-2xl border-2 border-dashed p-6 sm:p-8 text-center transition-all duration-200 ${
                isDragging
                  ? 'border-indigo-400 bg-indigo-500/10 scale-[1.01]'
                  : 'border-slate-700 hover:border-indigo-500/60 bg-slate-950/60 hover:bg-slate-950'
              }`}
            >
              {isCompressing ? (
                <div className="flex flex-col items-center gap-3 py-4">
                  <RefreshCw className="w-8 h-8 text-indigo-400 animate-spin" aria-hidden="true" />
                  <p className="text-sm font-medium text-indigo-300">
                    Đang xử lý & tối ưu ảnh...
                  </p>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-3">
                  <div className="w-14 h-14 rounded-2xl bg-slate-800/80 group-hover:bg-indigo-500/20 flex items-center justify-center transition-colors">
                    <Upload className="w-7 h-7 text-indigo-400" aria-hidden="true" />
                  </div>
                  <div>
                    <p className="text-sm sm:text-base font-semibold text-slate-200">
                      Chạm để chọn ảnh từ điện thoại / máy tính
                    </p>
                    <p className="text-xs text-slate-500 mt-1">
                      Hỗ trợ chọn tối đa 12 ảnh cùng lúc (JPG, PNG, WEBP)
                    </p>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-3 rounded-2xl border border-slate-700/80 bg-slate-950 p-3">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-[11px] font-semibold text-emerald-300">
                  <Check className="w-3.5 h-3.5" aria-hidden="true" />
                  {images.length} ảnh đã tối ưu ({totalKB} KB)
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isCompressing}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-indigo-600 text-xs font-semibold text-white transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    Thêm ảnh
                  </button>
                  <button
                    type="button"
                    onClick={() => setImages([])}
                    className="px-3 py-1.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/30 text-xs font-semibold text-rose-300 transition-colors"
                  >
                    Xóa hết
                  </button>
                </div>
              </div>

              {images.length === 1 ? (
                <div className="relative rounded-xl overflow-hidden bg-slate-900">
                  <img
                    src={images[0].dataUrl}
                    alt="Xem trước ảnh kỷ niệm"
                    className="w-full max-h-60 object-contain mx-auto"
                  />
                </div>
              ) : (
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                  {images.map((img, idx) => (
                    <div
                      key={img.id}
                      className="relative aspect-square rounded-xl overflow-hidden border border-slate-800 bg-slate-900"
                    >
                      <img
                        src={img.dataUrl}
                        alt={`Ảnh đã chọn ${idx + 1}`}
                        className="w-full h-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => setImages((prev) => prev.filter((item) => item.id !== img.id))}
                        className="no-min-target absolute top-1.5 right-1.5 w-7 h-7 rounded-full bg-slate-950/85 hover:bg-rose-600 text-white flex items-center justify-center border border-white/15"
                        aria-label={`Bỏ ảnh ${idx + 1}`}
                      >
                        <X className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {isCompressing && (
                <p className="text-xs text-indigo-300 flex items-center gap-1.5">
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                  Đang nén thêm ảnh...
                </p>
              )}
            </div>
          )}
        </div>

        <div>
          <label
            htmlFor="upload-caption"
            className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2"
          >
            Câu chuyện / Mô tả kỷ niệm
          </label>
          <textarea
            id="upload-caption"
            rows={3}
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            placeholder="Ví dụ: Hôm nay cả nhà Măm Măm rủ nhau đi ăn lẩu xong cười đau cả bụng..."
            className="w-full px-4 py-3 rounded-2xl bg-slate-950 border border-slate-800 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 text-base sm:text-sm text-white placeholder-slate-500 outline-none transition-all resize-none"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="upload-date"
              className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2"
            >
              <Calendar className="w-3.5 h-3.5 inline mr-1.5 -mt-0.5 text-indigo-400" aria-hidden="true" />
              Ngày chụp
            </label>
            <input
              id="upload-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
              className="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-800 focus:border-indigo-500 text-base sm:text-sm text-white outline-none transition-all"
            />
          </div>
          <div>
            <label
              htmlFor="upload-location"
              className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2"
            >
              <MapPin className="w-3.5 h-3.5 inline mr-1.5 -mt-0.5 text-pink-400" aria-hidden="true" />
              Địa điểm / Sự kiện (tùy chọn)
            </label>
            <input
              id="upload-location"
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="VD: Quán lẩu Thái, Trà chanh..."
              className="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-800 focus:border-indigo-500 text-base sm:text-sm text-white placeholder-slate-500 outline-none transition-all"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5 -mt-2">
          {QUICK_EVENTS.map((ev) => (
            <button
              key={ev}
              type="button"
              onClick={() => setLocation(ev)}
              className={`no-min-target text-xs px-3 py-1.5 rounded-full border transition-all ${
                location === ev
                  ? 'bg-pink-500/20 border-pink-500/50 text-pink-200'
                  : 'bg-slate-800/60 border-slate-700/60 text-slate-400 hover:text-slate-200 hover:border-slate-600'
              }`}
            >
              + {ev}
            </button>
          ))}
        </div>

        <div>
          <div className="flex items-center justify-between gap-2 mb-2.5">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              <Users className="w-3.5 h-3.5 inline mr-1.5 -mt-0.5 text-amber-400" aria-hidden="true" />
              Gắn thẻ thành viên ({taggedIds.length}/{members.length})
            </span>
            <button
              type="button"
              onClick={selectAllMembers}
              className={`no-min-target text-xs font-semibold px-3 py-1.5 rounded-full border transition-all ${
                allSelected
                  ? 'bg-indigo-500/20 border-indigo-400/50 text-indigo-300'
                  : 'bg-slate-800 border-slate-700 text-slate-300 hover:border-indigo-500/50 hover:text-white'
              }`}
            >
              {allSelected ? 'Bỏ chọn tất cả' : '✨ Cả Măm Măm'}
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {members.map((m) => {
              const isSelected = taggedIds.includes(m.name);
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => toggleMember(m.name)}
                  className={`flex items-center gap-2 p-2.5 rounded-xl border text-left transition-all min-w-0 ${
                    isSelected
                      ? 'bg-indigo-500/20 border-indigo-400 text-white shadow-md shadow-indigo-500/10'
                      : 'bg-slate-950/70 border-slate-800 text-slate-400 hover:border-slate-700 hover:text-slate-200'
                  }`}
                >
                  <MemberAvatar member={m} size="xs" />
                  <span className="text-xs font-medium truncate flex-1">{m.name}</span>
                  {isSelected && <Check className="w-3.5 h-3.5 text-indigo-400 shrink-0" aria-hidden="true" />}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-3 border-t border-slate-800/80">
          <span className="text-xs font-semibold text-slate-400">
            Người đăng ảnh này:
          </span>
          {currentMemberName ? (
            <div className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs font-bold text-indigo-200">
              <MemberAvatar
                member={members.find((m) => m.name === currentMemberName)}
                size="xs"
              />
              <span>{currentMemberName}</span>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => {
                onClose();
                onRequireIdentity?.();
              }}
              className="px-3.5 py-2 rounded-xl bg-amber-500/20 border border-amber-400/40 text-xs font-bold text-amber-200 hover:bg-amber-500/30 transition-colors"
            >
              Chọn tên bạn để đăng ảnh
            </button>
          )}
        </div>

        <div className="flex items-center justify-end gap-3 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-sm font-semibold transition-colors"
          >
            Hủy
          </button>
          <button
            type="submit"
            disabled={isSubmitting || isCompressing || images.length === 0}
            className="flex-1 sm:flex-initial flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 hover:from-indigo-400 hover:via-purple-400 hover:to-pink-400 disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm font-bold shadow-lg shadow-indigo-500/25 transition-all"
          >
            {isSubmitting ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" aria-hidden="true" />
                Đang lưu kỷ niệm...
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" aria-hidden="true" />
                {images.length > 1 ? `Đăng ${images.length} kỷ niệm` : 'Đăng kỷ niệm ngay'}
              </>
            )}
          </button>
        </div>
      </form>
    </ModalDialog>
  );
}
