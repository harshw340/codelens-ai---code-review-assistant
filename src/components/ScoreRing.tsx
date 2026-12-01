import { getScoreCategory } from '../types';

interface ScoreRingProps {
  score: number;
  size?: number;
}

export function ScoreRing({ score, size = 148 }: ScoreRingProps) {
  const clamped = Math.max(0, Math.min(100, Math.round(score)));
  const category = getScoreCategory(clamped);
  const strokeWidth = 10;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (clamped / 100) * circumference;

  return (
    <div className="flex flex-col items-center">
      <div
        className="relative flex items-center justify-center"
        style={{ width: size, height: size }}
        aria-label={`Code quality score ${clamped} out of 100, rated ${category.label}`}
      >
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          className="-rotate-90"
          aria-hidden="true"
        >
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={category.trackHex}
            strokeWidth={strokeWidth}
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={category.strokeHex}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            className="transition-[stroke-dashoffset] duration-500 ease-out"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-mono text-3xl font-semibold text-slate-900 tabular-nums">
            {clamped}
          </span>
          <span className="text-xs text-slate-500">out of 100</span>
        </div>
      </div>
      <p className={`mt-3 text-sm font-semibold ${category.textClass}`}>{category.label}</p>
    </div>
  );
}
