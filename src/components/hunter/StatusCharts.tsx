'use client';

import React, { useState } from 'react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { TelemetryPoint } from '@/lib/types/domain';

type MetricFilterKey = 'progression' | 'discipline' | 'bodyweight' | 'vit';

const METRICS: Array<{
  key: MetricFilterKey;
  label: string;
  stroke: string;
  yAxisId: 'score' | 'bw';
  unit: string;
}> = [
  { key: 'progression', label: 'Tăng tiến (%)', stroke: 'var(--sys-accent)', yAxisId: 'score', unit: '%' },
  { key: 'discipline', label: 'Kỷ luật (%)', stroke: 'var(--sys-green)', yAxisId: 'score', unit: '%' },
  { key: 'vit', label: 'Vitality (/100)', stroke: 'var(--sys-amber)', yAxisId: 'score', unit: 'đ' },
  { key: 'bodyweight', label: 'Cân nặng (kg)', stroke: 'var(--sys-accent-2)', yAxisId: 'bw', unit: 'kg' },
];

export function StatusTrendChart({ data }: { data: TelemetryPoint[] }) {
  const [activeKeys, setActiveKeys] = useState<MetricFilterKey[]>([
    'progression',
    'discipline',
    'vit',
    'bodyweight',
  ]);

  function toggleMetric(key: MetricFilterKey) {
    setActiveKeys((prev) => {
      if (prev.includes(key)) {
        return prev.length > 1 ? prev.filter((k) => k !== key) : prev;
      }
      return [...prev, key];
    });
  }

  if (data.length === 0) {
    return (
      <p className="py-6 text-center text-sm text-[var(--sys-text-muted)]">
        Bắt đầu ghi nhật ký tập luyện hoặc Check-in tuần để Hệ Thống vẽ biểu đồ tiến độ 16 tuần.
      </p>
    );
  }

  const showScoreAxis = activeKeys.some((k) => k !== 'bodyweight');
  const showBwAxis = activeKeys.includes('bodyweight');

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Bộ lọc chỉ số biểu đồ">
        {METRICS.map((m) => {
          const active = activeKeys.includes(m.key);
          return (
            <button
              key={m.key}
              type="button"
              aria-pressed={active}
              onClick={() => toggleMetric(m.key)}
              className={`sys-compact-btn inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-hud text-xs font-semibold transition ${
                active
                  ? 'border-[var(--sys-border-strong)] bg-[var(--sys-surface-muted)] text-[var(--sys-text-strong)]'
                  : 'border-transparent bg-[var(--sys-surface-muted)]/50 text-[var(--sys-text-muted)] opacity-60'
              }`}
            >
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: m.stroke }}
                aria-hidden="true"
              />
              {m.label}
            </button>
          );
        })}
      </div>

      <div className="h-56 w-full" aria-label="Biểu đồ 4 chỉ số qua 16 tuần">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
            <CartesianGrid stroke="var(--sys-chart-grid)" strokeDasharray="3 3" />
            <XAxis
              dataKey="week"
              tick={{ fill: 'var(--sys-chart-axis)', fontSize: 11 }}
              axisLine={{ stroke: 'var(--sys-border)' }}
            />
            {showScoreAxis && (
              <YAxis
                yAxisId="score"
                domain={[0, 100]}
                tick={{ fill: 'var(--sys-chart-axis)', fontSize: 11 }}
                axisLine={false}
              />
            )}
            {showBwAxis && (
              <YAxis
                yAxisId="bw"
                orientation="right"
                domain={['dataMin - 2', 'dataMax + 2']}
                tick={{ fill: 'var(--sys-accent-2)', fontSize: 11 }}
                axisLine={false}
              />
            )}
            <Tooltip
              contentStyle={{
                backgroundColor: 'var(--sys-panel-solid)',
                borderColor: 'var(--sys-border-strong)',
                borderRadius: '10px',
                fontSize: '12px',
                color: 'var(--sys-text)',
              }}
            />
            {METRICS.filter((m) => activeKeys.includes(m.key)).map((m) => (
              <Line
                key={m.key}
                yAxisId={m.yAxisId}
                type="monotone"
                dataKey={m.key}
                name={m.label}
                stroke={m.stroke}
                strokeWidth={2.5}
                connectNulls
                dot={{ r: 3.5, fill: m.stroke }}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
