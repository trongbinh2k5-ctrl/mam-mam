import React, { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import {
  Check,
  Copy,
  Download,
  Lock,
  QrCode,
  Settings,
  Share2,
  ShieldCheck,
  Smartphone,
  Upload,
  X,
} from 'lucide-react';
import { sha256Hex } from '../utils/image';
import ModalDialog from './ModalDialog';

export default function SettingsModal({
  isOpen,
  onClose,
  isEnvPinActive,
  hasCustomPin,
  onSavePinHash,
  onExportBackup,
  onImportBackup,
  showToast,
}) {
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [copied, setCopied] = useState(false);
  const [newPin, setNewPin] = useState('');
  const [isSavingPin, setIsSavingPin] = useState(false);
  const importInputRef = useRef(null);

  const shareUrl = typeof window !== 'undefined' ? window.location.href : '';

  useEffect(() => {
    if (!isOpen || !shareUrl) return;
    QRCode.toDataURL(shareUrl, {
      width: 240,
      margin: 2,
      color: { dark: '#0f172a', light: '#ffffff' },
    })
      .then(setQrDataUrl)
      .catch(() => setQrDataUrl(''));
  }, [isOpen, shareUrl]);

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      showToast('Đã sao chép đường link nhóm Măm Măm!');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      showToast('Không thể tự động sao chép, bạn hãy copy từ thanh địa chỉ nhé.', 'error');
    }
  };

  const handleNativeShare = async () => {
    if (!navigator.share) {
      handleCopyLink();
      return;
    }
    try {
      await navigator.share({
        title: 'Măm Măm - Kỷ Niệm',
        text: 'Vào xem kho ảnh kỷ niệm & lịch tụ tập của Măm Măm nhé!',
        url: shareUrl,
      });
    } catch {
      // ignore cancel
    }
  };

  const handleSetPin = async (e) => {
    e.preventDefault();
    const cleaned = newPin.trim();
    if (cleaned.length < 4) {
      showToast('Mã PIN nên có ít nhất 4 ký tự hoặc chữ số.', 'error');
      return;
    }
    setIsSavingPin(true);
    try {
      const hashed = await sha256Hex(cleaned);
      await onSavePinHash(hashed);
      setNewPin('');
      showToast('Đã bật khóa mã PIN cho nhóm Măm Măm!');
    } finally {
      setIsSavingPin(false);
    }
  };

  const handleDisablePin = async () => {
    setIsSavingPin(true);
    try {
      await onSavePinHash('');
      showToast('Đã tắt khóa mã PIN.');
    } finally {
      setIsSavingPin(false);
    }
  };

  const handleImportFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      await onImportBackup(parsed);
    } catch {
      showToast('File sao lưu không hợp lệ hoặc bị lỗi.', 'error');
    }
  };

  return (
    <ModalDialog
      isOpen={isOpen}
      onClose={onClose}
      labelledBy="settings-modal-title"
      className="mt-auto mb-0 sm:my-auto mx-auto w-full sm:w-[calc(100%-2rem)] max-w-xl max-h-[90dvh] rounded-t-3xl sm:rounded-3xl bg-slate-900 border border-slate-800 shadow-2xl overflow-hidden"
    >
      <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800/80 shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-slate-800 border border-slate-700 flex items-center justify-center">
            <Settings className="w-5 h-5 text-indigo-400" aria-hidden="true" />
          </div>
          <div>
            <h1 id="settings-modal-title" className="text-base sm:text-lg font-bold text-white">
              Chia sẻ, Bảo mật & Sao lưu
            </h1>
            <p className="text-xs text-slate-400">
              Gửi link cho bạn bè, đặt mã PIN hoặc sao lưu album
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-2.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors flex items-center justify-center"
          aria-label="Đóng"
        >
          <X className="w-5 h-5" aria-hidden="true" />
        </button>
      </div>

      <div className="overflow-y-auto p-4 sm:p-5 space-y-5 safe-pb">
        {/* 1. Chia sẻ & QR */}
        <section className="rounded-2xl bg-slate-950/70 border border-slate-800 p-4 space-y-3">
          <h2 className="text-xs font-bold uppercase tracking-wider text-indigo-300 flex items-center gap-1.5">
            <QrCode className="w-4 h-4" aria-hidden="true" />
            Mời bạn bè vào xem nhanh
          </h2>

          <div className="flex flex-col sm:flex-row items-center gap-4">
            {qrDataUrl && (
              <div className="p-2 bg-white rounded-2xl shrink-0 shadow-md">
                <img
                  src={qrDataUrl}
                  alt="Mã QR truy cập Măm Măm"
                  className="w-28 h-28 object-contain"
                />
              </div>
            )}
            <div className="flex-1 min-w-0 w-full space-y-2.5 text-center sm:text-left">
              <p className="text-xs text-slate-300 leading-relaxed">
                Gửi link hoặc đưa mã QR cho hội bạn quét bằng camera điện thoại để vào thẳng album.
              </p>
              <div className="flex flex-wrap gap-2 justify-center sm:justify-start">
                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-white transition-colors"
                >
                  {copied ? (
                    <Check className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  {copied ? 'Đã copy' : 'Copy link'}
                </button>
                <button
                  type="button"
                  onClick={handleNativeShare}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white transition-colors"
                >
                  <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
                  Chia sẻ
                </button>
              </div>
            </div>
          </div>

          <div className="rounded-xl bg-slate-900/90 border border-slate-800 px-3 py-2.5 text-[11px] text-slate-400 flex items-start gap-2">
            <Smartphone className="w-4 h-4 text-pink-400 shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              Mẹo dùng như app trên điện thoại: Mở link bằng trình duyệt (Chrome / Safari) rồi chọn{' '}
              <strong className="text-slate-200">Thêm vào màn hình chính</strong> để có icon riêng.
            </span>
          </div>
        </section>

        {/* 2. Khóa mã PIN nhóm */}
        <section className="rounded-2xl bg-slate-950/70 border border-slate-800 p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-xs font-bold uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
              <Lock className="w-4 h-4" aria-hidden="true" />
              Khóa mã PIN nhóm
            </h2>
            {(isEnvPinActive || hasCustomPin) && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-[11px] font-semibold text-emerald-300">
                <ShieldCheck className="w-3 h-3" aria-hidden="true" />
                Đang bật
              </span>
            )}
          </div>

          {isEnvPinActive ? (
            <p className="text-xs text-slate-400">
              Mã PIN đang được cấu hình cố định qua biến môi trường <code className="text-slate-200">VITE_GROUP_PIN</code>.
            </p>
          ) : (
            <form onSubmit={handleSetPin} className="space-y-2.5">
              <p className="text-xs text-slate-400">
                Đặt mật mã để người ngoài có link cũng không xem được ảnh của nhóm.
              </p>
              <div className="flex gap-2 flex-wrap sm:flex-nowrap">
                <input
                  type="password"
                  inputMode="numeric"
                  value={newPin}
                  onChange={(e) => setNewPin(e.target.value)}
                  placeholder={hasCustomPin ? 'Nhập mã PIN mới...' : 'Đặt mã PIN (VD: 1234)...'}
                  className="flex-1 min-w-0 px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-700 focus:border-amber-400 text-base sm:text-xs text-white placeholder-slate-500 outline-none"
                />
                <button
                  type="submit"
                  disabled={isSavingPin}
                  className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold transition-colors shrink-0"
                >
                  {hasCustomPin ? 'Đổi PIN' : 'Bật PIN'}
                </button>
                {hasCustomPin && (
                  <button
                    type="button"
                    onClick={handleDisablePin}
                    disabled={isSavingPin}
                    className="px-3.5 py-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 text-xs font-semibold transition-colors shrink-0"
                  >
                    Tắt PIN
                  </button>
                )}
              </div>
            </form>
          )}
        </section>

        {/* 3. Sao lưu & Khôi phục */}
        <section className="rounded-2xl bg-slate-950/70 border border-slate-800 p-4 space-y-3">
          <h2 className="text-xs font-bold uppercase tracking-wider text-emerald-300">
            Sao lưu & Khôi phục dữ liệu
          </h2>
          <p className="text-xs text-slate-400">
            Tải về file JSON chứa toàn bộ ảnh, bình luận, hồ sơ & kèo để giữ bản dự phòng hoặc chuyển sang máy khác.
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={onExportBackup}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600/90 hover:bg-emerald-500 text-xs font-bold text-white transition-colors"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              Xuất file sao lưu (.json)
            </button>
            <button
              type="button"
              onClick={() => importInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 transition-colors"
            >
              <Upload className="w-4 h-4" aria-hidden="true" />
              Khôi phục từ file
            </button>
            <input
              ref={importInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleImportFile}
              className="hidden"
            />
          </div>
        </section>
      </div>
    </ModalDialog>
  );
}
