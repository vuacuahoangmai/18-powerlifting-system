-- The 18 System (18 Training System)
-- Migration 0009: Track-specific Daily Quests (FITNESS / STRENGTH_POWER / HYBRID)

alter table public.daily_quests
  add column if not exists class_type text
    check (class_type is null or class_type in ('FITNESS', 'STRENGTH_POWER', 'HYBRID'));

create index if not exists idx_daily_quests_class_active
  on public.daily_quests (class_type, is_active, sort_order);

-- Seed track-specific daily quests (idempotent by title + class_type)
insert into public.daily_quests (hunter_id, class_type, title, description, target_label, sort_order, is_active)
select null, v.class_type, v.title, v.description, v.target_label, v.sort_order, true
from (
  values
    ('FITNESS', 'Đạt mục tiêu bước chân hằng ngày', 'Tối ưu tiêu hao NEAT hỗ trợ giảm mỡ & phục hồi chủ động theo triết lý RP.', '8.000+ bước', 1),
    ('FITNESS', 'Nạp đủ lượng đạm (Protein) mục tiêu', 'Giữ 1.6–2.2g protein/kg cân nặng để tối ưu tổng hợp cơ ở giai đoạn MAV/MRV.', 'Đủ Protein', 2),
    ('FITNESS', 'Ngủ sâu đủ giấc phục hồi', 'Giấc ngủ quyết định ngưỡng MRV và chất lượng buổi tập hôm sau.', '≥ 7 giờ', 3),
    ('FITNESS', 'Uống đủ nước & kiểm soát cân sáng', 'Ghi nhận cân nặng buổi sáng để tính đường xu hướng trung bình tuần chuẩn xác.', '2.5–3L nước', 4),

    ('STRENGTH_POWER', 'Khởi động & Mobility khớp (Hông / Vai / Cổ chân)', '10 phút chuẩn bị khớp trước hoặc ngoài buổi tập để bảo vệ kỹ thuật Big 3.', '10 phút', 1),
    ('STRENGTH_POWER', 'Ngủ đủ giấc hồi phục hệ thần kinh (CNS)', 'Bắt buộc cho các buổi Max Effort (Westside) & Top-Set nặng (RTS).', '≥ 7.5 giờ', 2),
    ('STRENGTH_POWER', 'Nạp đủ nước, điện giải & đạm phục hồi', 'Hỗ trợ sức mạnh co cơ và giảm mệt mỏi tích tụ giữa các buổi nặng.', '3L + Đạm', 3),
    ('STRENGTH_POWER', 'Ghi chú cảm giác RPE & quay clip kỹ thuật bài chính', 'Chuẩn bị clip gửi Coach qua Zalo khi có Top-Set quan trọng.', 'Log RPE/Form', 4),

    ('HYBRID', 'Đạt mục tiêu vận động nền (Bước chân / Mobility)', 'Giữ thể lực nền & độ linh hoạt mà không ăn vào quỹ hồi phục Big 3.', '7.000+ bước', 1),
    ('HYBRID', 'Nạp đủ đạm & tinh bột quanh buổi tập', 'Đảm bảo năng lượng cho cả lõi sức mạnh RTS lẫn phần phì đại RP.', 'Đủ Macro', 2),
    ('HYBRID', 'Ngủ đủ giấc bảo vệ CNS & phì đại cơ', 'Cân bằng hồi phục giữa tải nặng Big 3 và volume hình thể.', '≥ 7 giờ', 3),
    ('HYBRID', 'Uống đủ nước & kiểm tra điểm đau mỏi', 'Phát hiện sớm dấu hiệu quá tải để hệ thống tự điều chỉnh tuần sau.', '2.5–3L nước', 4)
) as v(class_type, title, description, target_label, sort_order)
where not exists (
  select 1 from public.daily_quests dq
  where dq.hunter_id is null
    and dq.class_type = v.class_type
    and dq.title = v.title
);
