# Măm Măm - Kỷ Niệm

Ứng dụng lưu giữ ảnh kỷ niệm, lịch tụ tập, vòng quay chọn món và hồ sơ 8 thành viên Măm Măm (React + Vite + Tailwind CSS + Firebase Firestore + Cloudinary), tối ưu hiển thị trên điện thoại và hỗ trợ cài đặt như PWA.

## Chạy trên máy

```bash
npm install
npm run dev
```

Mặc định khi chưa cấu hình `.env`, ứng dụng tự động lưu dữ liệu vào `localStorage` của trình duyệt để bạn sử dụng ngay (có sẵn tính năng Xuất / Nhập file JSON sao lưu trong mục Cài đặt).

## Cấu hình lưu chung miễn phí (Firebase + Cloudinary)

1. Copy `.env.example` thành `.env`.
2. **Firebase (lưu dữ liệu bài viết, bình luận, thành viên, kèo — miễn phí gói Spark, không cần thẻ):**
   - Bật **Authentication → Sign-in method → Anonymous**.
   - Bật **Firestore Database**, sau đó copy nội dung file `firestore.rules` dán vào tab **Rules** trên Firebase Console.
   - Điền các biến `VITE_FIREBASE_*` vào `.env`.
3. **Cloudinary (khuyên dùng để lưu hàng nghìn ảnh siêu nhẹ & tải nhanh trên 4G — miễn phí 25 credits/tháng, không cần thẻ):**
   - Vào Cloudinary Dashboard → **Settings → Upload → Upload presets → Add upload preset**, chọn chế độ **Unsigned** (nên giới hạn định dạng `jpg,png,webp,gif` và max size `5 MB`).
   - Điền `VITE_CLOUDINARY_CLOUD_NAME` và `VITE_CLOUDINARY_UPLOAD_PRESET` vào `.env`.
   - *(Nếu bỏ trống 2 biến Cloudinary này, app tự động nén ảnh lưu trực tiếp vào Firestore.)*
4. Tùy chọn thêm `VITE_GROUP_PIN=1234` trong `.env` nếu muốn khóa màn hình mở đầu bằng mã PIN cố định.
5. Chạy lại `npm run dev` hoặc build triển khai:

```bash
npm run build
```
