-- Phase 4.1: Subscription Plan Tier & Track-Switching Metadata
-- Idempotent migration: safe to run on existing databases.

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS plan_tier TEXT NOT NULL DEFAULT 'system_monthly'
    CHECK (plan_tier IN ('system_monthly', 'system_yearly', 'coaching_1on1')),
  ADD COLUMN IF NOT EXISTS plan_expires_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS track_switched_at TIMESTAMPTZ;

COMMENT ON COLUMN public.profiles.plan_tier IS
  'Gói thành viên: system_monthly (600k/tháng), system_yearly (5.5tr/năm), coaching_1on1 (6.5tr/16 tuần)';
COMMENT ON COLUMN public.profiles.plan_expires_at IS
  'Ngày hết hạn gói thành viên hiện tại (NULL = chưa giới hạn / đang dùng thử Beta)';
COMMENT ON COLUMN public.profiles.track_switched_at IS
  'Thời điểm gần nhất học viên chuyển nhánh (FITNESS / HYBRID / STRENGTH_POWER) giữ nguyên lịch sử';
