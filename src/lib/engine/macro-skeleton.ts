import type { ClassType, MacroWeek, MetricType } from '@/lib/types/domain';

export interface ClassMeta {
  id: ClassType;
  name: string;
  codename: string;
  rpgCodename: string;
  philosophy: string;
  metricLabel: string;
  defaultMetric: MetricType;
  tagline: string;
  description: string;
  phasesSummary: string[];
  accentHex: string;
}

export const CLASS_METADATA: Record<ClassType, ClassMeta> = {
  FITNESS: {
    id: 'FITNESS',
    name: 'FITNESS',
    codename: 'Body & Lifestyle',
    rpgCodename: 'Aesthetic Striker',
    philosophy: 'Renaissance Periodization (MEV → MAV → MRV)',
    metricLabel: 'RIR (Số rep dự trữ)',
    defaultMetric: 'RIR',
    tagline: 'Thuần ngoại hình & Tỷ lệ cơ bắp cân đối',
    description:
      'Giảm mỡ, săn chắc cơ thể và tối ưu phì đại cơ qua kiểm soát độ nặng vừa sức (RIR) và khối lượng tăng tiến.',
    phasesSummary: [
      'Tuần 1–5: Hypertrophy',
      'Tuần 6: Deload',
      'Tuần 7–11: Higher Volume Hypertrophy',
      'Tuần 12: Deload',
      'Tuần 13–16: Super Pump',
    ],
    accentHex: '#00E5FF',
  },
  STRENGTH_POWER: {
    id: 'STRENGTH_POWER',
    name: 'STRENGTH_POWER',
    codename: 'Power & Performance',
    rpgCodename: 'Iron Vanguard',
    philosophy: 'Westside Barbell (Conjugate) × RTS (Mike Tuchscherer)',
    metricLabel: 'RPE & %1RM (SBD) / RIR-RPE',
    defaultMetric: 'RPE_PCT',
    tagline: 'Cải thiện sức mạnh tổng quát Squat • Bench • Deadlift',
    description:
      'Phát triển sức mạnh tối đa dựa trên %1RM và RPE cho Big 3, phân kỳ khoa học từ nền tảng đến Peak & Taper.',
    phasesSummary: [
      'Tuần 1–5: Hypertrophy',
      'Tuần 6: Deload',
      'Tuần 7–10: Strength',
      'Tuần 11: Deload',
      'Tuần 12–15: Power',
      'Tuần 16: Taper',
    ],
    accentHex: '#3B82F6',
  },
  HYBRID: {
    id: 'HYBRID',
    name: 'HYBRID',
    codename: 'All-Round Athlete',
    rpgCodename: 'Shadow Monarch',
    philosophy: 'Concurrent Powerbuilding (RTS Big 3 × RP Capped MRV)',
    metricLabel: 'RIR (Big 3 Frame + Hypertrophy)',
    defaultMetric: 'RIR',
    tagline: 'Cân bằng Sức mạnh Big 3 & Hình thể thẩm mỹ',
    description:
      'Khởi đầu bằng Big 5 Barbell nền tảng, chuyển sang khung Big 3 + hypertrophy bổ trợ đúng nhóm cơ và Peak 9 set Big 3/tuần.',
    phasesSummary: [
      'Tuần 1–5: Base (Big 5)',
      'Tuần 6: Deload',
      'Tuần 7–11: Hybrid (Big 3 Frame)',
      'Tuần 12: Deload',
      'Tuần 13–16: Peak (9 sets Big 3/tuần)',
    ],
    accentHex: '#22C55E',
  },
};

export function buildMacroSkeleton(classType: ClassType): MacroWeek[] {
  if (classType === 'FITNESS') {
    return Array.from({ length: 16 }, (_, idx) => {
      const week = idx + 1;
      let phase = 'Hypertrophy';
      if (week === 6 || week === 12) phase = 'Deload';
      else if (week >= 7 && week <= 11) phase = 'Higher Volume Hypertrophy';
      else if (week >= 13) phase = 'Super Pump';
      return { week_number: week, phase_name: phase };
    });
  }

  if (classType === 'STRENGTH_POWER') {
    return Array.from({ length: 16 }, (_, idx) => {
      const week = idx + 1;
      let phase = 'Hypertrophy';
      if (week === 6 || week === 11) phase = 'Deload';
      else if (week >= 7 && week <= 10) phase = 'Strength';
      else if (week >= 12 && week <= 15) phase = 'Power';
      else if (week === 16) phase = 'Taper';
      return { week_number: week, phase_name: phase };
    });
  }

  // HYBRID
  return Array.from({ length: 16 }, (_, idx) => {
    const week = idx + 1;
    let phase = 'Base';
    if (week === 6 || week === 12) phase = 'Deload';
    else if (week >= 7 && week <= 11) phase = 'Hybrid';
    else if (week >= 13) phase = 'Peak';
    return { week_number: week, phase_name: phase };
  });
}

export function getPhasesForClass(classType: ClassType): string[] {
  if (classType === 'FITNESS') {
    return ['Hypertrophy', 'Deload', 'Higher Volume Hypertrophy', 'Super Pump'];
  }
  if (classType === 'STRENGTH_POWER') {
    return ['Hypertrophy', 'Deload', 'Strength', 'Power', 'Taper'];
  }
  return ['Base', 'Deload', 'Hybrid', 'Peak'];
}
