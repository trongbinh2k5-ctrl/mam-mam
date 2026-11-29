const IMAGE_EXT_RE = /\.(jpe?g|png|webp|gif|bmp|avif|heic|heif)$/i;

const isSupportedImageFile = (file) =>
  Boolean(file && (file.type.startsWith('image/') || IMAGE_EXT_RE.test(file.name || '')));

/**
 * Nén ảnh bằng HTML Canvas để lưu mượt trong Firestore (< 1MB/doc) hoặc localStorage
 */
export const compressImage = (file, maxWidth = 900, quality = 0.72, maxBytes = 650000) => {
  return new Promise((resolve, reject) => {
    if (!isSupportedImageFile(file)) {
      reject(new Error('Vui lòng chọn tệp hình ảnh hợp lệ (JPG, PNG, WEBP...).'));
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    const img = new Image();

    const cleanup = () => {
      URL.revokeObjectURL(objectUrl);
    };

    img.onerror = () => {
      cleanup();
      const isHeic = /\.heic|\.heif/i.test(file.name || '') || /heic|heif/i.test(file.type || '');
      if (isHeic) {
        reject(new Error('Trình duyệt này chưa đọc trực tiếp file HEIC. Hãy chọn ảnh JPG/PNG hoặc bật định dạng Tương thích nhất trên máy.'));
      } else {
        reject(new Error('Tệp ảnh bị lỗi hoặc trình duyệt không hỗ trợ.'));
      }
    };

    img.onload = () => {
      const tryCompress = (targetWidth, targetQuality) => {
        const canvas = document.createElement('canvas');
        let width = img.naturalWidth || img.width;
        let height = img.naturalHeight || img.height;

        if (width > targetWidth) {
          height = Math.round((height * targetWidth) / width);
          width = targetWidth;
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);

        const dataUrl = canvas.toDataURL('image/jpeg', targetQuality);

        if (dataUrl.length > maxBytes && targetWidth > 420 && targetQuality > 0.42) {
          return tryCompress(
            Math.round(targetWidth * 0.8),
            Number((targetQuality - 0.1).toFixed(2))
          );
        }

        return {
          dataUrl,
          width,
          height,
          sizeKB: Math.round((dataUrl.length * 3) / 4 / 1024),
        };
      };

      try {
        const result = tryCompress(maxWidth, quality);
        cleanup();
        resolve(result);
      } catch {
        cleanup();
        reject(new Error('Lỗi khi nén ảnh. Vui lòng thử lại với ảnh khác.'));
      }
    };

    img.src = objectUrl;
  });
};

export const dataUrlToBlob = async (dataUrl) => {
  const res = await fetch(dataUrl);
  return res.blob();
};

export const downloadMemoryImage = async (imageUrl, date) => {
  const safeDate = date || 'mam-mam';
  const filename = `MamMam-KyNiem-${safeDate}.jpg`;
  let objectUrl = null;
  try {
    const blob = await dataUrlToBlob(imageUrl);
    objectUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = objectUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  } catch {
    const link = document.createElement('a');
    link.href = imageUrl;
    link.download = filename;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  } finally {
    if (objectUrl) {
      setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);
    }
  }
};

export const shareMemoryImage = async (imageUrl, date, caption) => {
  const safeDate = date || 'mam-mam';
  const filename = `MamMam-KyNiem-${safeDate}.jpg`;
  if (!navigator.share) return false;

  const blob = await dataUrlToBlob(imageUrl);
  const file = new File([blob], filename, { type: blob.type || 'image/jpeg' });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    await navigator.share({
      files: [file],
      title: 'Măm Măm - Kỷ Niệm',
      text: caption || 'Khoảnh khắc đáng nhớ của Măm Măm ✨',
    });
    return true;
  }

  await navigator.share({
    title: 'Măm Măm - Kỷ Niệm',
    text: caption || 'Khoảnh khắc đáng nhớ của Măm Măm ✨',
    url: window.location.href,
  });
  return true;
};

export const sha256Hex = async (value) => {
  const text = String(value || '');
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const encoded = new TextEncoder().encode(text);
    const buffer = await crypto.subtle.digest('SHA-256', encoded);
    return Array.from(new Uint8Array(buffer))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  // Fallback cho HTTP LAN không có Secure Context
  let hash = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash += (hash << 1) + (hash << 4) + (hash << 7) + (hash << 8) + (hash << 24);
  }
  return `fnv-${(hash >>> 0).toString(16)}`;
};
