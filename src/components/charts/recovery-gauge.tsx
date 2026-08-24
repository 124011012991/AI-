'use client';

import { useCountUp } from '@/hooks/use-count-up';
import type { Tier } from '@/types';
import { TIER_COLORS } from '@/types';

interface RecoveryGaugeProps {
  score: number;
  tier?: Tier;
  size?: number;
  label?: string;
}

export function RecoveryGauge({ score, tier, size = 120, label }: RecoveryGaugeProps) {
  const animatedScore = useCountUp(score, 900);
  const t = tier ?? tierFromScore(score);
  const colors = TIER_COLORS[t];
  const stroke = 10;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const offset = c - (Math.min(100, Math.max(0, score)) / 100) * c;

  return (
    <div className="flex flex-col items-center">
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke="currentColor"
            strokeWidth={stroke}
            className="text-slate-100"
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke="currentColor"
            strokeWidth={stroke}
            strokeDasharray={c}
            strokeDashoffset={offset}
            strokeLinecap="round"
            className={`${colors.text} transition-all duration-700 ease-out`}
            style={{ transform: 'rotate(0deg)' }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className={`text-3xl font-bold ${colors.text}`}>
            {Math.round(animatedScore)}
          </span>
          <span className="text-[10px] font-medium uppercase tracking-wider text-slate-400">
            /100
          </span>
        </div>
      </div>
      {label && (
        <span
          className={`mt-2 rounded-full px-3 py-0.5 text-xs font-semibold uppercase tracking-wider ${colors.bg} ${colors.text}`}
        >
          {label}
        </span>
      )}
    </div>
  );
}

function tierFromScore(score: number): Tier {
  if (score >= 85) return 'CRITICAL';
  if (score >= 70) return 'HIGH';
  if (score >= 50) return 'MEDIUM';
  return 'LOW';
}
