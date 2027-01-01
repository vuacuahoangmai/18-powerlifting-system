export type AvatarGender = 'male' | 'female';
export type BodyTier = 1 | 2 | 3 | 4 | 5;

export interface BodyTierAsset {
  tier: BodyTier;
  label: string;
  file: string;
  neckXRatio: number;
  neckYRatio: number;
}

export interface HeadAsset {
  id: number;
  label: string;
  file: string;
  width: number;
  height: number;
  neckXRatio: number;
  neckYRatio: number;
}

export interface AvatarGearItem {
  id: string;
  name: string;
  costGold: number;
  description: string;
  auraCss: string;
  badgeText: string;
}

export const BODY_TIER_LABELS: Record<BodyTier, string> = {
  1: 'Bậc 1 · Tân thủ',
  2: 'Bậc 2 · Cân đối',
  3: 'Bậc 3 · Thể thao săn chắc',
  4: 'Bậc 4 · Hybrid khô nét',
  5: 'Bậc 5 · Powerhouse',
};

export const AVATAR_BODIES: Record<AvatarGender, BodyTierAsset[]> = {
  male: [
    { tier: 1, label: BODY_TIER_LABELS[1], file: '/avatars/male_body_tier1.png', neckXRatio: 0.513, neckYRatio: 0.189 },
    { tier: 2, label: BODY_TIER_LABELS[2], file: '/avatars/male_body_tier2.png', neckXRatio: 0.510, neckYRatio: 0.188 },
    { tier: 3, label: BODY_TIER_LABELS[3], file: '/avatars/male_body_tier3.png', neckXRatio: 0.515, neckYRatio: 0.184 },
    { tier: 4, label: BODY_TIER_LABELS[4], file: '/avatars/male_body_tier4.png', neckXRatio: 0.518, neckYRatio: 0.184 },
    { tier: 5, label: BODY_TIER_LABELS[5], file: '/avatars/male_body_tier5.png', neckXRatio: 0.504, neckYRatio: 0.181 },
  ],
  female: [
    { tier: 1, label: BODY_TIER_LABELS[1], file: '/avatars/female_body_tier1.png', neckXRatio: 0.538, neckYRatio: 0.201 },
    { tier: 2, label: BODY_TIER_LABELS[2], file: '/avatars/female_body_tier2.png', neckXRatio: 0.526, neckYRatio: 0.194 },
    { tier: 3, label: BODY_TIER_LABELS[3], file: '/avatars/female_body_tier3.png', neckXRatio: 0.513, neckYRatio: 0.193 },
    { tier: 4, label: BODY_TIER_LABELS[4], file: '/avatars/female_body_tier4.png', neckXRatio: 0.495, neckYRatio: 0.192 },
    { tier: 5, label: BODY_TIER_LABELS[5], file: '/avatars/female_body_tier5.png', neckXRatio: 0.476, neckYRatio: 0.188 },
  ],
};

export const AVATAR_HEADS: Record<AvatarGender, HeadAsset[]> = {
  male: [
    { id: 1, label: 'Vuốt dựng 18', file: '/avatars/male_head_1.png', width: 224, height: 298, neckXRatio: 0.626, neckYRatio: 0.936 },
    { id: 2, label: 'Kính tri thức', file: '/avatars/male_head_2.png', width: 191, height: 281, neckXRatio: 0.607, neckYRatio: 0.932 },
    { id: 3, label: 'Húi cua gọn', file: '/avatars/male_head_3.png', width: 176, height: 274, neckXRatio: 0.586, neckYRatio: 0.931 },
    { id: 4, label: 'Man-bun', file: '/avatars/male_head_4.png', width: 208, height: 298, neckXRatio: 0.561, neckYRatio: 0.936 },
    { id: 5, label: 'Tóc Layer', file: '/avatars/male_head_5.png', width: 212, height: 284, neckXRatio: 0.580, neckYRatio: 0.933 },
    { id: 6, label: 'Chiến binh', file: '/avatars/male_head_6.png', width: 201, height: 287, neckXRatio: 0.623, neckYRatio: 0.934 },
    { id: 7, label: 'Tóc xoăn', file: '/avatars/male_head_7.png', width: 184, height: 286, neckXRatio: 0.590, neckYRatio: 0.934 },
    { id: 8, label: 'Tự tin', file: '/avatars/male_head_8.png', width: 184, height: 281, neckXRatio: 0.600, neckYRatio: 0.932 },
    { id: 9, label: 'Undercut', file: '/avatars/male_head_9.png', width: 238, height: 285, neckXRatio: 0.442, neckYRatio: 0.933 },
    { id: 10, label: 'Mắt thép S', file: '/avatars/male_head_10.png', width: 220, height: 295, neckXRatio: 0.583, neckYRatio: 0.936 },
  ],
  female: [
    { id: 1, label: 'Đuôi ngựa', file: '/avatars/female_head_1.png', width: 244, height: 303, neckXRatio: 0.435, neckYRatio: 0.917 },
    { id: 2, label: 'Bob cá tính', file: '/avatars/female_head_2.png', width: 216, height: 274, neckXRatio: 0.543, neckYRatio: 0.931 },
    { id: 3, label: 'Tóc thẳng', file: '/avatars/female_head_3.png', width: 203, height: 275, neckXRatio: 0.485, neckYRatio: 0.916 },
    { id: 4, label: 'Kính thanh lịch', file: '/avatars/female_head_4.png', width: 185, height: 272, neckXRatio: 0.553, neckYRatio: 0.930 },
    { id: 5, label: 'Búi cao', file: '/avatars/female_head_5.png', width: 205, height: 308, neckXRatio: 0.523, neckYRatio: 0.938 },
    { id: 6, label: 'Xoăn sóng', file: '/avatars/female_head_6.png', width: 245, height: 281, neckXRatio: 0.481, neckYRatio: 0.918 },
    { id: 7, label: 'Tết thể thao', file: '/avatars/female_head_7.png', width: 242, height: 336, neckXRatio: 0.434, neckYRatio: 0.756 },
    { id: 8, label: 'Mái bay', file: '/avatars/female_head_8.png', width: 205, height: 273, neckXRatio: 0.538, neckYRatio: 0.930 },
    { id: 9, label: 'Buộc nửa', file: '/avatars/female_head_9.png', width: 216, height: 343, neckXRatio: 0.461, neckYRatio: 0.796 },
    { id: 10, label: 'Ánh mắt S', file: '/avatars/female_head_10.png', width: 239, height: 287, neckXRatio: 0.567, neckYRatio: 0.934 },
  ],
};

export const AVATAR_GEAR_SHOP: AvatarGearItem[] = [
  {
    id: 'steel_base',
    name: 'Bệ Thép 18 (Mặc định)',
    costGold: 0,
    description: 'Ánh thép tối giản chuẩn The 18 System.',
    auraCss: 'radial-gradient(circle at 50% 60%, rgba(148,163,184,0.16), transparent 68%)',
    badgeText: 'THÉP 18',
  },
  {
    id: 'cyber_cyan',
    name: 'Hào Quang Cyan System',
    costGold: 250,
    description: 'Vòng năng lượng Cyan đậm chất The System.',
    auraCss: 'radial-gradient(circle at 50% 52%, rgba(0,229,255,0.34), rgba(59,130,246,0.14) 48%, transparent 72%)',
    badgeText: 'CYAN HUD',
  },
  {
    id: 'miami_pulse',
    name: 'Hào Quang Miami Vice',
    costGold: 450,
    description: 'Ánh sáng Cyan × Magenta đặc trưng chế độ Tối hiệu suất.',
    auraCss: 'radial-gradient(circle at 50% 52%, rgba(255,42,133,0.35), rgba(0,240,255,0.20) 50%, transparent 74%)',
    badgeText: 'MIAMI VICE',
  },
  {
    id: 'iron_flame',
    name: 'Hào Quang Lửa Power',
    costGold: 650,
    description: 'Dành cho chiến binh chinh phục các mốc PR nặng.',
    auraCss: 'radial-gradient(circle at 50% 55%, rgba(245,158,11,0.38), rgba(239,68,68,0.20) 52%, transparent 74%)',
    badgeText: 'POWER FLAME',
  },
  {
    id: 'shadow_monarch',
    name: 'Hào Quang S-Rank Monarch',
    costGold: 950,
    description: 'Hiệu ứng bóng tối tím-lam dành cho bậc kỷ luật cao nhất.',
    auraCss: 'radial-gradient(circle at 50% 50%, rgba(139,92,246,0.44), rgba(0,229,255,0.22) 52%, transparent 75%)',
    badgeText: 'S-RANK',
  },
];

export function calculateAvatarBodyTier(input: {
  level: number;
  bodyweightKg?: number | null;
  heightCm?: number | null;
  totalSbdKg?: number | null;
}): BodyTier {
  const bw = input.bodyweightKg ?? 0;
  const sbd = input.totalSbdKg ?? 0;
  const relStrength = bw > 0 && sbd > 0 ? sbd / bw : 0;

  if (relStrength >= 5.2 || input.level >= 23) return 5;
  if (relStrength >= 4.2 || input.level >= 15) return 4;
  if (relStrength >= 3.0 || input.level >= 8) return 3;
  if (relStrength >= 1.8 || input.level >= 3) return 2;
  return 1;
}

export function calculateGoldBalance(input: {
  totalXp: number;
  streakDays: number;
  spentGold?: number;
}): number {
  const earned = 300 + Math.floor(Math.max(0, input.totalXp) * 0.4) + Math.max(0, input.streakDays) * 20;
  return Math.max(0, earned - Math.max(0, input.spentGold ?? 0));
}
