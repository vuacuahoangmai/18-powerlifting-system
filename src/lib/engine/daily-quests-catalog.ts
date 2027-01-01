import type { ClassType } from '@/lib/types/domain';

export interface TrackDailyQuestTemplate {
  title: string;
  description: string;
  target_label: string;
  sort_order: number;
}

export const TRACK_DAILY_QUESTS: Record<ClassType, TrackDailyQuestTemplate[]> = {
  FITNESS: [
    {
      title: 'Đạt mục tiêu bước chân hằng ngày',
      description: 'Tối ưu tiêu hao NEAT hỗ trợ giảm mỡ & phục hồi chủ động theo triết lý RP.',
      target_label: '8.000+ bước',
      sort_order: 1,
    },
    {
      title: 'Nạp đủ lượng đạm (Protein) mục tiêu',
      description: 'Giữ 1.6–2.2g protein/kg cân nặng để tối ưu tổng hợp cơ ở giai đoạn MAV/MRV.',
      target_label: 'Đủ Protein',
      sort_order: 2,
    },
    {
      title: 'Ngủ sâu đủ giấc phục hồi',
      description: 'Giấc ngủ là yếu tố quyết định ngưỡng MRV và chất lượng buổi tập hôm sau.',
      target_label: '≥ 7 giờ',
      sort_order: 3,
    },
    {
      title: 'Uống đủ nước & kiểm soát cân sáng',
      description: 'Ghi nhận cân nặng buổi sáng để tính đường xu hướng trung bình tuần chuẩn xác.',
      target_label: '2.5–3L nước',
      sort_order: 4,
    },
  ],
  STRENGTH_POWER: [
    {
      title: 'Khởi động & Mobility khớp (Hông / Vai / Cổ chân)',
      description: '10 phút chuẩn bị khớp trước hoặc ngoài buổi tập để bảo vệ kỹ thuật Big 3.',
      target_label: '10 phút',
      sort_order: 1,
    },
    {
      title: 'Ngủ đủ giấc hồi phục hệ thần kinh (CNS)',
      description: 'Bắt buộc cho các buổi Max Effort (Westside) & Top-Set nặng (RTS).',
      target_label: '≥ 7.5 giờ',
      sort_order: 2,
    },
    {
      title: 'Nạp đủ nước, điện giải & đạm phục hồi',
      description: 'Hỗ trợ sức mạnh co cơ và giảm mệt mỏi tích tụ giữa các buổi nặng.',
      target_label: '3L + Đạm',
      sort_order: 3,
    },
    {
      title: 'Ghi chú cảm giác RPE & quay clip kỹ thuật bài chính',
      description: 'Chuẩn bị clip gửi Coach qua Zalo khi có Top-Set quan trọng.',
      target_label: 'Log RPE/Form',
      sort_order: 4,
    },
  ],
  HYBRID: [
    {
      title: 'Đạt mục tiêu vận động nền (Bước chân / Mobility)',
      description: 'Giữ thể lực nền & độ linh hoạt mà không ăn vào quỹ hồi phục Big 3.',
      target_label: '7.000+ bước',
      sort_order: 1,
    },
    {
      title: 'Nạp đủ đạm & tinh bột quanh buổi tập',
      description: 'Đảm bảo năng lượng cho cả lõi sức mạnh RTS lẫn phần phì đại RP.',
      target_label: 'Đủ Macro',
      sort_order: 2,
    },
    {
      title: 'Ngủ đủ giấc bảo vệ CNS & phì đại cơ',
      description: 'Cân bằng hồi phục giữa tải nặng Big 3 và volume hình thể.',
      target_label: '≥ 7 giờ',
      sort_order: 3,
    },
    {
      title: 'Uống đủ nước & kiểm tra điểm đau mỏi',
      description: 'Phát hiện sớm dấu hiệu quá tải để hệ thống tự điều chỉnh tuần sau.',
      target_label: '2.5–3L nước',
      sort_order: 4,
    },
  ],
};

export function getTrackDailyQuests(classType: ClassType): TrackDailyQuestTemplate[] {
  return TRACK_DAILY_QUESTS[classType];
}
