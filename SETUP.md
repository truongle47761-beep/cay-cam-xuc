# Cây Cảm Xúc — thiết lập dữ liệu dùng chung

## 1. Tạo Supabase project
Tạo project tại https://supabase.com/dashboard. Chọn region gần Việt Nam nếu có.

## 2. Tạo bảng
Mở SQL Editor trong Supabase, dán toàn bộ nội dung file `supabase/schema.sql`, rồi bấm Run.

## 3. Thêm biến môi trường trên Vercel
Trong Vercel → Project → Settings → Environment Variables, thêm:
- `SUPABASE_URL`: Project URL trong Supabase → Project Settings → API.
- `SUPABASE_SERVICE_ROLE_KEY`: secret/service_role key trong Supabase → Project Settings → API. Chỉ đặt ở Vercel server environment, tuyệt đối không đưa vào mã frontend hoặc chia sẻ công khai.
- `CRON_SECRET`: một chuỗi bí mật dài, tự tạo.

Chọn Production (và Preview nếu cần), Save, sau đó Redeploy.

## 4. Tự xóa sau 30 ngày
Vercel Cron gọi `/api/cleanup` hằng ngày lúc 02:17 UTC. Hàm database xóa điều ước và đồ trang trí quá 30 ngày; phản ứng bị xóa theo điều ước.

## Lưu ý
Không bật quyền đọc/ghi công khai trực tiếp trên các bảng. Frontend gọi API Vercel; API mới dùng service role key ở phía máy chủ.
