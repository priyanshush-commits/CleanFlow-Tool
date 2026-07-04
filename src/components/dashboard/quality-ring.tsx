import { motion } from "framer-motion";

interface Props {
  score: number;
}

export function QualityRing({ score }: Props) {
  const clamped = Math.max(0, Math.min(100, score));
  const size = 160;
  const stroke = 12;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const offset = c * (1 - clamped / 100);

  const label =
    clamped >= 85 ? "Excellent" : clamped >= 70 ? "Good" : clamped >= 50 ? "Fair" : "Needs work";

  return (
    <div className="flex items-center gap-6">
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90">
          <defs>
            <linearGradient id="q-grad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="oklch(0.68 0.22 305)" />
              <stop offset="100%" stopColor="oklch(0.56 0.22 265)" />
            </linearGradient>
          </defs>
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            stroke="var(--color-muted)"
            strokeWidth={stroke}
            fill="none"
          />
          <motion.circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            stroke="url(#q-grad)"
            strokeWidth={stroke}
            strokeLinecap="round"
            fill="none"
            strokeDasharray={c}
            initial={{ strokeDashoffset: c }}
            animate={{ strokeDashoffset: offset }}
            transition={{ duration: 1.1, ease: [0.2, 0.7, 0.2, 1] }}
          />
        </svg>
        <div className="absolute inset-0 grid place-items-center">
          <div className="text-center">
            <div className="font-display text-4xl font-semibold tracking-tight">{clamped}</div>
            <div className="text-[10.5px] uppercase tracking-widest text-muted-foreground">
              / 100
            </div>
          </div>
        </div>
      </div>
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">
          Quality score
        </p>
        <p className="mt-1 font-display text-2xl font-semibold">{label}</p>
        <p className="mt-1 text-sm text-muted-foreground max-w-xs">
          Blended from completeness, uniqueness, validity and consistency across all columns.
        </p>
      </div>
    </div>
  );
}
