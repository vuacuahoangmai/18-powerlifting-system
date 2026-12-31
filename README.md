# THE 18 SYSTEM — 18 TRAINING SYSTEM COACHING PLATFORM

Nền tảng huấn luyện trực tuyến chính thức **The 18 System** thuộc thương hiệu **18 Training System** — tối ưu mobile 1 tay cho thành viên (mặc định giao diện `System Light` gọn gàng, hỗ trợ `Tối hiệu suất` và nút bật/tắt `Chế độ RPG`) cùng trung tâm điều hành desktop cho Coach.

## Gói sản phẩm & Cấu trúc giá chính thức
- **The 18 System (Subscription):** `600.000đ/tháng` hoặc `5.500.000đ/năm`
- **Coaching 1:1 (16 tuần):** `6.500.000đ`
- **3 Nhánh tập luyện (Tracks) & 3 Chỉ số trọng tâm:**
  1. `FITNESS`: Số đo vòng (cm), Cân nặng trung bình tuần (kg), % Hoàn thành set
  2. `STRENGTH_POWER`: PRs (kg), Bài test thể lực (Fitness Test), Tổng Volume tuần (kg)
  3. `HYBRID`: Số đo vòng (cm), Cân nặng trung bình tuần (kg), PRs bài chính (kg)

## Tech Stack
- **Frontend:** Next.js 16 (App Router), TypeScript, Tailwind CSS v4, Lucide Icons, Recharts, `html-to-image`, Zod
- **Backend / Database:** Supabase (Auth, PostgreSQL + RLS trên toàn bộ bảng, Private Storage bucket `progress-photos`)
- **Internal Rule Engines:** `src/lib/engine/` (không sử dụng AI/Gemini ngoài)

## Cấu trúc thư mục

```text
.
├── public/                       # Static assets
├── src/
│   ├── app/
│   │   ├── (auth)/login/         # Trang đăng nhập Thành viên / Coach
│   │   ├── (public)/awakening/   # Thiết lập lộ trình ban đầu
│   │   ├── (hunter)/             # Giao diện Thành viên (Tổng quan, Tập luyện, Check-in, Xếp hạng, Card, Cài đặt)
│   │   ├── (coach)/coach/        # Coach Command Center (Thành viên, Nhiệm vụ Hệ thống, Giáo án mẫu)
│   │   ├── api/                  # Route handlers (generate-week, save-week, signed-url)
│   │   ├── auth/callback/        # Supabase OAuth / Auth callback
│   │   ├── globals.css
│   │   ├── icon.svg              # Favicon thương hiệu 18 Training System
│   │   └── layout.tsx
│   ├── components/
│   │   ├── coach/                # Components dành cho Coach Command Center
│   │   ├── hunter/               # Components dành cho Thành viên
│   │   └── system-ui/            # UI primitives, ThemeProvider & HelpToggletip
│   ├── lib/
│   │   ├── auth/                 # Session & role helpers
│   │   ├── copy/                 # Micro-copy đại chúng & RPG toggle terms
│   │   ├── data/                 # Truy vấn dữ liệu phía server
│   │   ├── engine/               # Rule engines & unit tests (__tests__/)
│   │   ├── supabase/             # Supabase client, server & proxy helpers
│   │   └── types/                # Domain & Supabase TypeScript types
│   └── proxy.ts                  # Route protection / auth proxy
├── supabase/
│   ├── migrations/               # 0001 → 0007 SQL migrations
│   └── seed.sql                  # Script mẫu nâng quyền Coach & dữ liệu tham khảo
├── 18_Brand_Blueprint.md         # Tài liệu định vị thương hiệu & sản phẩm chuẩn
├── .env.example
├── eslint.config.mjs
├── next.config.ts
├── package.json
└── tsconfig.json
```

## Cài đặt & Khởi chạy

1. Cài dependencies:
   ```bash
   npm install
   ```
2. Tạo file biến môi trường và điền thông tin Supabase của bạn:
   ```bash
   cp .env.example .env.local
   ```
3. Áp dụng tuần tự các migration trong `supabase/migrations/` (`0001` → `0007`) trên Supabase project.
4. Chạy unit tests, kiểm tra kiểu & build:
   ```bash
   npm test && npx tsc --noEmit && npm run build
   ```
5. Chạy dev server:
   ```bash
   npm run dev
   ```

## Thiết lập tài khoản Head Coach đầu tiên
1. Vào **Supabase Dashboard → Authentication → Users → Add User** (tạo tài khoản email/mật khẩu cho Coach và tích chọn *Auto Confirm User*).
2. Trong **Supabase SQL Editor**, nâng quyền Coach từ `supabase/seed.sql`:
   ```sql
   update public.profiles
   set role = 'head_coach', onboarding_status = 'approved'
   where id = '<COACH_USER_UUID>';
   ```
3. Đăng nhập tại `/login` để vào `/coach`, copy link thiết lập lộ trình `/awakening` gửi học viên mới, duyệt hồ sơ và phát hành giáo án từng tuần.
