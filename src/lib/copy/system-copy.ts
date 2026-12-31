export const BRAND_NAME = '18 Training System';
export const PLATFORM_NAME = 'The 18 System';

export const PRICING_INFO = {
  subscriptionMonthly: '600.000đ/tháng',
  subscriptionYearly: '5.500.000đ/năm',
  coaching16Weeks: '6.500.000đ',
} as const;

export const METRIC_TOOLTIPS = {
  RIR: {
    label: 'RIR (Số rep dự trữ)',
    content:
      'Số lần lặp bạn còn có thể cố đẩy thêm được nữa trước khi hết sức (VD: RIR 2 là dừng khi còn dư sức làm thêm 2 cái). Giúp tự canh độ nặng vừa sức, tránh tập quá đuối.',
  },
  RPE: {
    label: 'RPE (Độ nặng cảm nhận)',
    content:
      'Thang điểm độ nặng cảm nhận từ 1 đến 10 của hiệp tập vừa rồi (VD: RPE 8 là khá nặng nhưng vẫn chuẩn kỹ thuật và còn dư khoảng 2 cái). Giúp bạn và Coach chỉnh tạ sát thể lực thực tế.',
  },
  AVG_BW: {
    label: 'Cân nặng trung bình tuần',
    content:
      'Mức cân trung bình đo buổi sáng sau khi thức dậy qua các ngày trong tuần. Cách này phản ánh đúng xu hướng tăng/giảm mỡ thật, không bị nhiễu bởi nước hay đồ ăn từng ngày.',
  },
  MEASUREMENT: {
    label: 'Số đo vòng',
    content:
      'Chu vi tại vùng trọng tâm (eo, mông hoặc đùi...) đo bằng thước dây vào buổi sáng. Đây là thước đo thay đổi vóc dáng chính xác nhất, kể cả khi cân nặng chưa biến động.',
  },
  SET_COMPLETION: {
    label: '% Hoàn thành set',
    content:
      'Tỷ lệ phần trăm số hiệp bạn đã hoàn thành so với tổng số hiệp được giao trong tuần. Chỉ cần giữ đều từ 85% trở lên là cơ thể đủ tín hiệu để phát triển bền vững.',
  },
  WEEKLY_VOLUME: {
    label: 'Tổng Volume tuần',
    content:
      'Tổng khối lượng tạ bạn đã nâng trong cả tuần (Mức tạ × Số lần nâng × Tổng số hiệp). Đảm bảo lượng tập đang tiến bộ đều chứ không tập theo cảm tính.',
  },
  VITALITY: {
    label: 'Vitality Score',
    content:
      'Điểm phục hồi tổng hợp (0–100) chấm dựa trên giấc ngủ, căng thẳng, mệt mỏi và đau mỏi cơ. Giúp Coach phát hiện sớm dấu hiệu quá tải để giảm tạ kịp thời trước khi chấn thương.',
  },
} as const;

export interface SystemTerms {
  memberNoun: string;
  memberAnonPrefix: string;
  onboardingTitle: string;
  rankTierTitle: string;
  monarchLabel: string;
  mainWorkoutHeading: string;
  mainExerciseBadge: string;
  accessoryExerciseBadge: string;
  dailyQuestTitle: string;
  systemQuestTitle: string;
  overviewHeading: string;
  platformTag: string;
  questCompleteToast: string;
}

export function getSystemTerms(rpgMode: boolean): SystemTerms {
  if (rpgMode) {
    return {
      memberNoun: 'Hunter',
      memberAnonPrefix: 'Hunter #',
      onboardingTitle: 'Thức Tỉnh Lộ Trình',
      rankTierTitle: 'Rank Hệ Thống',
      monarchLabel: 'S-Rank Monarch',
      mainWorkoutHeading: 'Main Quest (Buổi tập)',
      mainExerciseBadge: 'Main Quest',
      accessoryExerciseBadge: 'Side Quest',
      dailyQuestTitle: 'Daily Quest (Hàng ngày)',
      systemQuestTitle: 'System Quest (Từ Coach)',
      overviewHeading: 'STATUS WINDOW',
      platformTag: 'THE 18 SYSTEM',
      questCompleteToast: '[NHIỆM VỤ HOÀN THÀNH]',
    };
  }

  return {
    memberNoun: 'Thành viên',
    memberAnonPrefix: 'Thành viên #',
    onboardingTitle: 'Thiết lập lộ trình',
    rankTierTitle: 'Cấp độ Kỷ luật',
    monarchLabel: 'Cấp độ Kỷ luật S',
    mainWorkoutHeading: 'Bài tập chính hôm nay',
    mainExerciseBadge: 'Bài tập chính',
    accessoryExerciseBadge: 'Bài bổ trợ',
    dailyQuestTitle: 'Thói quen hàng ngày',
    systemQuestTitle: 'Thử thách từ Coach',
    overviewHeading: 'Tổng quan lộ trình',
    platformTag: 'The 18 System',
    questCompleteToast: '[ĐÃ GHI NHẬN HOÀN THÀNH]',
  };
}
