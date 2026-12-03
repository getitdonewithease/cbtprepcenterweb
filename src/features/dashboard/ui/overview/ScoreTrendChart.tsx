import { useEffect, useRef, useState } from "react";
import { formatShortDate } from "@/core/utils/formatDate";
import type { TrendPoint } from "../../service/performanceAnalysisService";

/**
 * The score out of 400 across full practices, against the target as a dashed line.
 * Drawn at its real width, so its 12px labels stay 12px on a phone. The chart is one image
 * with a sentence for screen readers; the same numbers are in the findings beside it.
 */

const H = 220;
const PAD = { top: 22, right: 44, bottom: 28, left: 8 };
const MIN = 100;
const MAX = 400;
const GRID = [100, 200, 300, 400];

const y = (v: number) => PAD.top + (1 - (Math.max(MIN, Math.min(MAX, v)) - MIN) / (MAX - MIN)) * (H - PAD.top - PAD.bottom);

const useWidth = () => {
  const ref = useRef<HTMLElement>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => setWidth(Math.round(entry.contentRect.width)));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return { ref, width };
};

const ScoreTrendChart = ({ points, target }: { points: TrendPoint[]; target: number }) => {
  const { ref, width } = useWidth();
  const first = points[0];
  const last = points[points.length - 1];
  const summary = `${points.length} full practices from ${formatShortDate(first.date)} to ${formatShortDate(last.date)}: ${first.total} to ${last.total} out of 400. Target ${target}.`;
  const x = (i: number) => PAD.left + (i / (points.length - 1)) * (width - PAD.left - PAD.right);
  const line = points.map((p, i) => `${i === 0 ? "M" : "L"}${x(i)},${y(p.total)}`).join(" ");

  return (
    <figure ref={ref} className="m-0 min-h-[220px]">
      {width > 0 && (
        <svg width={width} height={H} viewBox={`0 0 ${width} ${H}`} className="block overflow-visible" role="img" aria-label={summary}>
          {GRID.map((v) => (
            <g key={v}>
              <line x1={PAD.left} x2={width - PAD.right} y1={y(v)} y2={y(v)} className="stroke-border" strokeWidth={1} />
              <text x={width - PAD.right + 8} y={y(v) + 4} className="fill-muted-foreground text-xs tabular-nums">
                {v}
              </text>
            </g>
          ))}
          <line
            x1={PAD.left}
            x2={width - PAD.right}
            y1={y(target)}
            y2={y(target)}
            className="stroke-foreground"
            strokeWidth={1.5}
            strokeDasharray="5 5"
          />
          <text x={PAD.left} y={y(target) - 8} className="fill-foreground text-xs font-semibold">
            Target {target}
          </text>
          <path d={line} fill="none" className="stroke-brand-orange" strokeWidth={2.5} strokeLinejoin="round" />
          {points.map((p, i) => (
            <circle
              key={`${p.date}-${i}`}
              cx={x(i)}
              cy={y(p.total)}
              r={i === points.length - 1 ? 5.5 : 4}
              className="fill-brand-orange stroke-background"
              strokeWidth={2}
            />
          ))}
          <text x={x(points.length - 1)} y={y(last.total) - 12} textAnchor="end" className="fill-foreground text-sm font-extrabold tabular-nums">
            {last.total}
          </text>
          <text x={PAD.left} y={H - 6} className="fill-muted-foreground text-xs">
            {formatShortDate(first.date)}
          </text>
          <text x={width - PAD.right} y={H - 6} textAnchor="end" className="fill-muted-foreground text-xs">
            {formatShortDate(last.date)}
          </text>
        </svg>
      )}
    </figure>
  );
};

export default ScoreTrendChart;
