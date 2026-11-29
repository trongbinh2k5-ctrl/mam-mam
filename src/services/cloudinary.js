const cloudName = (import.meta.env.VITE_CLOUDINARY_CLOUD_NAME || '').trim();
const uploadPreset = (import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET || '').trim();

export const isCloudinaryEnabled = Boolean(cloudName && uploadPreset);

/**
 * Tải trực tiếp file/dataUrl ảnh đã nén lên Cloudinary qua Unsigned Upload Preset.
 */
export async function uploadImageToCloudinary(dataUrl, folder = 'mam-mam-ky-niem') {
  if (!isCloudinaryEnabled) {
    return dataUrl;
  }

  const formData = new FormData();
  formData.append('file', dataUrl);
  formData.append('upload_preset', uploadPreset);
  if (folder) {
    formData.append('folder', folder);
  }

  const endpoint = `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/upload`;
  const response = await fetch(endpoint, {
    method: 'POST',
    body: formData,
  });

  if (!response.ok) {
    let detail = '';
    try {
      const errBody = await response.json();
      detail = errBody?.error?.message || '';
    } catch {
      // ignore parse failure
    }
    throw new Error(detail || 'Không thể tải ảnh lên Cloudinary.');
  }

  const data = await response.json();
  if (!data.secure_url) {
    throw new Error('Cloudinary không trả về đường dẫn ảnh hợp lệ.');
  }
  return data.secure_url;
}

/**
 * Tự động thêm tham số tối ưu ảnh (f_auto, q_auto, resize) cho thẻ lưới nếu là link Cloudinary.
 */
export function getOptimizedImageUrl(url, width = 720) {
  if (!url || typeof url !== 'string') return url;
  if (!url.includes('res.cloudinary.com') || !url.includes('/image/upload/')) {
    return url;
  }
  const marker = '/image/upload/';
  const idx = url.indexOf(marker);
  const after = url.slice(idx + marker.length);
  if (after.startsWith('f_auto') || after.startsWith('q_auto')) {
    return url;
  }
  return `${url.slice(0, idx + marker.length)}f_auto,q_auto,w_${width},c_limit/${after}`;
}
