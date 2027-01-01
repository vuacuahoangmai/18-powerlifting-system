import type { ClassType } from '@/lib/types/domain';

export type GymEquipmentProfile = 'commercial_gym' | 'strength_gym' | 'home_gym';
export type SessionDurationOption = '45m' | '60m' | '75_90m' | '90m_plus';
export type RecoveryBaselineOption = 'high' | 'moderate' | 'low';
export type FitnessGoalType = 'cut' | 'recomp' | 'bulk';
export type VolumeHistoryOption = 'low' | 'moderate' | 'high';
export type HybridSplitBias = 'strength_60' | 'balanced_50' | 'physique_60';

export interface ProgrammingIntakeData {
  session_duration: SessionDurationOption;
  gym_equipment: GymEquipmentProfile;
  recovery_baseline: RecoveryBaselineOption;
  // FITNESS (RP MEV -> MAV -> MRV)
  fitness_goal?: FitnessGoalType;
  priority_muscles?: string[];
  current_volume_tier?: VolumeHistoryOption;
  familiar_with_rir?: boolean;
  // STRENGTH_POWER (Westside x RTS)
  squat_weakpoint?: string;
  bench_weakpoint?: string;
  deadlift_weakpoint?: string;
  strength_gear?: string[];
  target_meet_or_pr_note?: string;
  // HYBRID (Concurrent Powerbuilding: RTS Big 3 x RP Capped MRV)
  hybrid_bias?: HybridSplitBias;
  hybrid_focus_lift?: string;
}

export const EQUIPMENT_LABELS: Record<GymEquipmentProfile, string> = {
  commercial_gym: 'Phòng gym thương mại (đủ máy, cáp, tạ đơn)',
  strength_gym: 'Phòng Powerlifting / Strength (rack, thanh chuẩn, tạ đĩa)',
  home_gym: 'Home Gym cơ bản (tạ đơn, ghế, xà)',
};

export const DURATION_LABELS: Record<SessionDurationOption, string> = {
  '45m': '45 phút/buổi',
  '60m': '60 phút/buổi',
  '75_90m': '75–90 phút/buổi',
  '90m_plus': '> 90 phút/buổi',
};

export const RECOVERY_LABELS: Record<RecoveryBaselineOption, string> = {
  high: 'Tốt (ngủ ≥ 7h, ít stress)',
  moderate: 'Trung bình (ngủ 6–7h, stress vừa)',
  low: 'Thấp (ngủ < 6h hoặc stress cao)',
};

export const FITNESS_MUSCLE_OPTIONS = [
  'Ngực',
  'Lưng xô',
  'Vai',
  'Tay trước/sau',
  'Mông',
  'Đùi trước',
  'Đùi sau',
  'Bụng / Eo',
] as const;

export const SQUAT_WEAKPOINTS = [
  'Yếu ở đáy (thoát hole)',
  'Đổ người / gù lưng giữa nhịp',
  'Khó khóa hông (lockout)',
  'Chưa rõ / cần xây nền',
] as const;

export const BENCH_WEAKPOINTS = [
  'Yếu lúc chạm ngực (off the chest)',
  'Kẹt giữa hành trình',
  'Yếu tay sau (lockout)',
  'Chưa rõ / cần xây nền',
] as const;

export const DEADLIFT_WEAKPOINTS = [
  'Khó nhấc tạ khỏi sàn (off the floor)',
  'Kẹt ngang gối',
  'Khó khóa lưng/hông (lockout)',
  'Chưa rõ / cần xây nền',
] as const;

export const STRENGTH_GEAR_OPTIONS = [
  'Đai lưng (Belt)',
  'Bọc gối (Knee Sleeves)',
  'Băng cổ tay (Wrist Wraps)',
  'Box / Pin Rack / Safety Bar',
  'Băng kháng lực / Xích',
] as const;

export const INJURY_QUICK_TAGS = [
  'Không có',
  'Lưng dưới',
  'Gối',
  'Vai',
  'Cổ tay / Khuỷu tay',
  'Hông / Cổ chân',
] as const;

const INTAKE_MARKER = '---[THE18_INTAKE]---';

/**
 * Formats structured programming intake into a human-readable summary appended to goals_note
 * so Coach sees every programming parameter immediately even before schema migrations run.
 */
export function buildGoalsNoteWithIntake(
  classType: ClassType,
  userGoalText: string,
  intake: ProgrammingIntakeData
): string {
  const lines: string[] = [];
  const cleanGoal = userGoalText.trim();
  if (cleanGoal) {
    lines.push(cleanGoal);
  }

  lines.push(INTAKE_MARKER);
  lines.push(`Thời lượng: ${DURATION_LABELS[intake.session_duration]}`);
  lines.push(`Thiết bị: ${EQUIPMENT_LABELS[intake.gym_equipment]}`);
  lines.push(`Hồi phục nền: ${RECOVERY_LABELS[intake.recovery_baseline]}`);

  if (classType === 'FITNESS') {
    const goalMap: Record<FitnessGoalType, string> = {
      cut: 'Giảm mỡ giữ cơ (Cut)',
      recomp: 'Tăng cơ giảm mỡ (Recomp)',
      bulk: 'Tăng cơ tối đa (Bulk)',
    };
    const volMap: Record<VolumeHistoryOption, string> = {
      low: 'Thấp (< 8 set/nhóm cơ/tuần → khởi điểm MEV thấp)',
      moderate: 'Trung bình (8–14 set → khởi điểm MEV chuẩn)',
      high: 'Cao (> 14 set → khởi điểm tiệm cận MAV)',
    };
    if (intake.fitness_goal) lines.push(`Hướng hình thể (RP): ${goalMap[intake.fitness_goal]}`);
    if (intake.priority_muscles && intake.priority_muscles.length > 0) {
      lines.push(`Nhóm cơ ưu tiên (MAV/MRV): ${intake.priority_muscles.join(', ')}`);
    }
    if (intake.current_volume_tier) {
      lines.push(`Volume hiện tại: ${volMap[intake.current_volume_tier]}`);
    }
    lines.push(`Quen thang RIR: ${intake.familiar_with_rir ? 'Đã quen' : 'Chưa quen (cần hướng dẫn)'}`);
  } else if (classType === 'STRENGTH_POWER') {
    if (intake.squat_weakpoint) lines.push(`Điểm yếu Squat (ME): ${intake.squat_weakpoint}`);
    if (intake.bench_weakpoint) lines.push(`Điểm yếu Bench (ME): ${intake.bench_weakpoint}`);
    if (intake.deadlift_weakpoint) lines.push(`Điểm yếu Deadlift (ME): ${intake.deadlift_weakpoint}`);
    if (intake.strength_gear && intake.strength_gear.length > 0) {
      lines.push(`Dụng cụ hỗ trợ: ${intake.strength_gear.join(', ')}`);
    }
    if (intake.target_meet_or_pr_note?.trim()) {
      lines.push(`Mốc thi đấu / Test PR: ${intake.target_meet_or_pr_note.trim()}`);
    }
  } else {
    const biasMap: Record<HybridSplitBias, string> = {
      strength_60: '60% Sức mạnh Big 3 / 40% Hình thể',
      balanced_50: '50% Sức mạnh Big 3 / 50% Hình thể',
      physique_60: '40% Sức mạnh Big 3 / 60% Hình thể',
    };
    if (intake.hybrid_bias) lines.push(`Tỷ lệ Hybrid (RTS × RP): ${biasMap[intake.hybrid_bias]}`);
    if (intake.hybrid_focus_lift) lines.push(`Bài chính ưu tiên cải thiện: ${intake.hybrid_focus_lift}`);
    if (intake.priority_muscles && intake.priority_muscles.length > 0) {
      lines.push(`Nhóm cơ thẩm mỹ ưu tiên (RP hạ trần MRV): ${intake.priority_muscles.join(', ')}`);
    }
  }

  return lines.join('\n');
}

export function parseGoalsNoteAndIntake(raw: string | null): {
  goalText: string | null;
  intakeLines: string[];
} {
  if (!raw) return { goalText: null, intakeLines: [] };
  const idx = raw.indexOf(INTAKE_MARKER);
  if (idx === -1) {
    return { goalText: raw.trim() || null, intakeLines: [] };
  }
  const goalText = raw.slice(0, idx).trim() || null;
  const intakeLines = raw
    .slice(idx + INTAKE_MARKER.length)
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
  return { goalText, intakeLines };
}
