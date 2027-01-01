'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Coins, Sparkles, UserCheck } from 'lucide-react';
import {
  AVATAR_BODIES,
  AVATAR_GEAR_SHOP,
  AVATAR_HEADS,
  BODY_TIER_LABELS,
  calculateAvatarBodyTier,
  calculateGoldBalance,
  type AvatarGender,
  type BodyTier,
} from '@/lib/engine/avatar-engine';
import { SystemPanel, SystemHeaderTag } from '@/components/system-ui/SystemPrimitives';

interface StoredAvatarState {
  gender: AvatarGender;
  headId: number;
  equippedGearId: string;
  ownedGearIds: string[];
  spentGold: number;
}

export function AvatarRpgStage({
  hunterId,
  initialGender,
  level,
  totalXp,
  streakDays,
  bodyweightKg,
  heightCm,
  totalSbdKg,
}: {
  hunterId: string;
  initialGender: string | null;
  level: number;
  totalXp: number;
  streakDays: number;
  bodyweightKg: number | null;
  heightCm: number | null;
  totalSbdKg: number | null;
}) {
  const storageKey = `the18-avatar-${hunterId}`;
  const defaultGender: AvatarGender = initialGender === 'female' ? 'female' : 'male';

  const autoTier = useMemo(
    () => calculateAvatarBodyTier({ level, bodyweightKg, heightCm, totalSbdKg }),
    [level, bodyweightKg, heightCm, totalSbdKg]
  );

  const [state, setState] = useState<StoredAvatarState>({
    gender: defaultGender,
    headId: 1,
    equippedGearId: 'steel_base',
    ownedGearIds: ['steel_base'],
    spentGold: 0,
  });
  const [previewTier, setPreviewTier] = useState<BodyTier | null>(null);
  const [activeTab, setActiveTab] = useState<'face' | 'shop'>('face');

  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<StoredAvatarState>;
        setState((prev) => ({
          gender: parsed.gender === 'female' ? 'female' : parsed.gender === 'male' ? 'male' : prev.gender,
          headId: typeof parsed.headId === 'number' && parsed.headId >= 1 && parsed.headId <= 10 ? parsed.headId : 1,
          equippedGearId: parsed.equippedGearId || 'steel_base',
          ownedGearIds: Array.isArray(parsed.ownedGearIds) && parsed.ownedGearIds.length > 0 ? parsed.ownedGearIds : ['steel_base'],
          spentGold: typeof parsed.spentGold === 'number' ? parsed.spentGold : 0,
        }));
      }
    } catch {
      // Ignore storage errors
    }
  }, [storageKey]);

  function persist(next: StoredAvatarState) {
    setState(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
  }

  const activeTier = previewTier ?? autoTier;
  const bodyAsset = AVATAR_BODIES[state.gender][activeTier - 1];
  const heads = AVATAR_HEADS[state.gender];
  const headAsset = heads.find((h) => h.id === state.headId) ?? heads[0];
  const equippedGear =
    AVATAR_GEAR_SHOP.find((g) => g.id === state.equippedGearId) ?? AVATAR_GEAR_SHOP[0];
  const goldBalance = calculateGoldBalance({
    totalXp,
    streakDays,
    spentGold: state.spentGold,
  });

  // Uniform pixel-to-stage face scale so long hair / high buns never shrink the face
  const refHeadPx = state.gender === 'male' ? 300 : 290;
  const baseHeadHeightPct = state.gender === 'male' ? 15.2 : 15.5;
  const headHeightPct = baseHeadHeightPct * (headAsset.height / refHeadPx);
  const headWidthPct = headHeightPct * (headAsset.width / headAsset.height) * (756 / 268);
  // Snap true skin-neck anchor (neckXRatio, neckYRatio) directly onto the body's neck top
  const neckOverlapPct = state.gender === 'male' ? 4.2 : 4.2;
  const xNudgePct = state.gender === 'male' ? -1.6 : -1.3;
  const headLeftPct = bodyAsset.neckXRatio * 100 - headAsset.neckXRatio * headWidthPct + xNudgePct;
  const headTopPct = bodyAsset.neckYRatio * 100 - headAsset.neckYRatio * headHeightPct + neckOverlapPct;

  function handleSelectGear(gearId: string, cost: number) {
    if (state.ownedGearIds.includes(gearId)) {
      persist({ ...state, equippedGearId: gearId });
      return;
    }
    if (goldBalance < cost) return;
    persist({
      ...state,
      ownedGearIds: [...state.ownedGearIds, gearId],
      equippedGearId: gearId,
      spentGold: state.spentGold + cost,
    });
  }

  return (
    <SystemPanel>
      <SystemHeaderTag
        label="NHÂN VẬT THE 18 SYSTEM"
        rightText={`${goldBalance.toLocaleString('vi-VN')} Vàng`}
        helpText="Ngoại hình tự động tiến hóa theo 5 bậc từ Cấp độ, Cân nặng & Tổng SBD. Bạn có thể chọn 1 trong 10 khuôn mặt và dùng Vàng từ EXP/Chuỗi ngày để mở khóa hào quang."
      />

      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Live Composed Avatar Stage */}
        <div className="flex flex-col items-center justify-between rounded-xl border border-[var(--sys-border)] bg-[var(--sys-surface-muted)] p-4 lg:col-span-5">
          <div className="flex w-full items-center justify-between gap-2">
            <span className="rounded-md border border-[var(--sys-accent)]/40 bg-[var(--sys-accent-soft)] px-2 py-0.5 font-hud text-[11px] font-bold text-[var(--sys-accent)]">
              {BODY_TIER_LABELS[activeTier]}
            </span>
            <div className="flex gap-1">
              {(['male', 'female'] as AvatarGender[]).map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => persist({ ...state, gender: g })}
                  className={`rounded-md border px-2.5 py-1 font-hud text-[11px] font-bold transition ${
                    state.gender === g
                      ? 'border-[var(--sys-accent)] bg-[var(--sys-accent-soft)] text-[var(--sys-accent)]'
                      : 'border-[var(--sys-border)] bg-[var(--sys-surface)] text-[var(--sys-text-muted)]'
                  }`}
                >
                  {g === 'male' ? 'Nam' : 'Nữ'}
                </button>
              ))}
            </div>
          </div>

          <div
            className="relative my-3 flex w-full items-center justify-center overflow-visible py-1"
            style={{
              background: equippedGear.auraCss,
              borderRadius: '1rem',
            }}
          >
            <div
              className="relative w-full max-w-[215px] overflow-visible"
              style={{ aspectRatio: '268 / 756' }}
            >
              {/* Headless Body Layer */}
              <img
                src={`${bodyAsset.file}?v=skin9`}
                alt={`${state.gender === 'male' ? 'Nam' : 'Nữ'} ${bodyAsset.label}`}
                className="pointer-events-none h-full w-full select-none object-contain"
              />
              {/* Transparent PNG Head Snapped & Blended onto Neck */}
              <img
                src={`${headAsset.file}?v=skin9`}
                alt={headAsset.label}
                className="pointer-events-none absolute select-none object-contain"
                style={{
                  left: `${headLeftPct}%`,
                  top: `${headTopPct}%`,
                  width: `${headWidthPct}%`,
                  height: `${headHeightPct}%`,
                }}
              />
            </div>
          </div>

          {/* Body Tier Evolution Preview Bar */}
          <div className="w-full space-y-1.5">
            <div className="flex items-center justify-between text-[11px] text-[var(--sys-text-muted)]">
              <span>Bậc thực tế của bạn: <strong className="text-[var(--sys-text-strong)]">Bậc {autoTier}</strong></span>
              {previewTier && previewTier !== autoTier && (
                <button
                  type="button"
                  onClick={() => setPreviewTier(null)}
                  className="font-semibold text-[var(--sys-accent)] hover:underline"
                >
                  Về bậc thật
                </button>
              )}
            </div>
            <div className="grid grid-cols-5 gap-1">
              {([1, 2, 3, 4, 5] as BodyTier[]).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setPreviewTier(t)}
                  className={`rounded-md border py-1 font-hud text-[11px] font-bold transition ${
                    activeTier === t
                      ? 'border-[var(--sys-accent)] bg-[var(--sys-accent-soft)] text-[var(--sys-accent)]'
                      : 'border-[var(--sys-border)] bg-[var(--sys-surface)] text-[var(--sys-text-muted)]'
                  }`}
                >
                  B{t}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right Controls: 10 Faces & Gold Shop */}
        <div className="flex flex-col gap-3 lg:col-span-7">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('face')}
              className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border px-3 py-2 font-hud text-xs font-bold transition ${
                activeTab === 'face'
                  ? 'border-[var(--sys-accent)] bg-[var(--sys-accent-soft)] text-[var(--sys-accent)]'
                  : 'border-[var(--sys-border)] bg-[var(--sys-surface-muted)] text-[var(--sys-text-muted)]'
              }`}
            >
              <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
              10 Khuôn mặt ({state.gender === 'male' ? 'Nam' : 'Nữ'})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('shop')}
              className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border px-3 py-2 font-hud text-xs font-bold transition ${
                activeTab === 'shop'
                  ? 'border-[var(--sys-amber)] bg-amber-500/15 text-[var(--sys-amber)]'
                  : 'border-[var(--sys-border)] bg-[var(--sys-surface-muted)] text-[var(--sys-text-muted)]'
              }`}
            >
              <Coins className="h-3.5 w-3.5" aria-hidden="true" />
              Cửa Hàng Vàng ({goldBalance})
            </button>
          </div>

          {activeTab === 'face' ? (
            <div className="grid grid-cols-5 gap-2">
              {heads.map((h) => {
                const selected = h.id === state.headId;
                return (
                  <button
                    key={h.id}
                    type="button"
                    onClick={() => persist({ ...state, headId: h.id })}
                    className={`flex flex-col items-center rounded-xl border p-1.5 transition ${
                      selected
                        ? 'border-[var(--sys-accent)] bg-[var(--sys-accent-soft)]'
                        : 'border-[var(--sys-border)] bg-[var(--sys-surface-muted)] hover:border-[var(--sys-border-strong)]'
                    }`}
                  >
                    <img
                      src={`${h.file}?v=skin9`}
                      alt={h.label}
                      className="h-12 w-12 object-contain"
                    />
                    <span className="mt-1 w-full truncate text-center text-[10px] font-semibold text-[var(--sys-text)]">
                      {h.label}
                    </span>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="space-y-2">
              {AVATAR_GEAR_SHOP.map((item) => {
                const owned = state.ownedGearIds.includes(item.id);
                const equipped = state.equippedGearId === item.id;
                const canAfford = goldBalance >= item.costGold;
                return (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-[var(--sys-border)] bg-[var(--sys-surface-muted)] px-3 py-2.5"
                  >
                    <div className="min-w-0">
                      <p className="flex items-center gap-1.5 font-hud text-xs font-bold text-[var(--sys-text-strong)]">
                        <Sparkles className="h-3.5 w-3.5 text-[var(--sys-accent)]" aria-hidden="true" />
                        {item.name}
                      </p>
                      <p className="text-[11px] text-[var(--sys-text-muted)]">{item.description}</p>
                    </div>
                    <button
                      type="button"
                      disabled={!owned && !canAfford}
                      onClick={() => handleSelectGear(item.id, item.costGold)}
                      className={`shrink-0 rounded-lg border px-3 py-1.5 font-hud text-xs font-bold transition disabled:opacity-45 ${
                        equipped
                          ? 'border-[var(--sys-green)] bg-emerald-500/15 text-[var(--sys-green)]'
                          : owned
                            ? 'border-[var(--sys-accent)] bg-[var(--sys-accent-soft)] text-[var(--sys-accent)]'
                            : 'border-[var(--sys-amber)] bg-amber-500/15 text-[var(--sys-amber)]'
                      }`}
                    >
                      {equipped ? 'Đang dùng' : owned ? 'Trang bị' : `${item.costGold} Vàng`}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </SystemPanel>
  );
}
