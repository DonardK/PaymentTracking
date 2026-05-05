import { formatEur } from "@/lib/money";

export interface PieSlice {
  label: string;
  value: number;
  color: string;
}

function polarToXY(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = (angleDeg - 90) * (Math.PI / 180);
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

export function PieChart({
  data,
  size = 200,
  innerRadius = 60,
  showEur = false,
}: {
  data: PieSlice[];
  size?: number;
  innerRadius?: number;
  showEur?: boolean;
}) {
  const cx = size / 2;
  const cy = size / 2;
  const r = size / 2 - 6;
  const total = data.reduce((s, d) => s + d.value, 0);

  if (total === 0) {
    return (
      <svg viewBox={`0 0 ${size} ${size}`} className="w-full max-w-[200px]" aria-hidden>
        <circle cx={cx} cy={cy} r={r} fill="#e5e7eb" />
        {innerRadius > 0 && <circle cx={cx} cy={cy} r={innerRadius} fill="white" />}
      </svg>
    );
  }

  let startAngle = 0;
  const slices = data.map((d) => {
    const angle = (d.value / total) * 360;
    const endAngle = startAngle + angle;
    const startPt = polarToXY(cx, cy, r, startAngle);
    const endPt = polarToXY(cx, cy, r, endAngle);
    const largeArc = angle > 180 ? 1 : 0;

    let path: string;
    if (innerRadius > 0) {
      const iStart = polarToXY(cx, cy, innerRadius, startAngle);
      const iEnd = polarToXY(cx, cy, innerRadius, endAngle);
      path = [
        `M ${startPt.x.toFixed(2)} ${startPt.y.toFixed(2)}`,
        `A ${r} ${r} 0 ${largeArc} 1 ${endPt.x.toFixed(2)} ${endPt.y.toFixed(2)}`,
        `L ${iEnd.x.toFixed(2)} ${iEnd.y.toFixed(2)}`,
        `A ${innerRadius} ${innerRadius} 0 ${largeArc} 0 ${iStart.x.toFixed(2)} ${iStart.y.toFixed(2)}`,
        "Z",
      ].join(" ");
    } else {
      path = [
        `M ${cx} ${cy}`,
        `L ${startPt.x.toFixed(2)} ${startPt.y.toFixed(2)}`,
        `A ${r} ${r} 0 ${largeArc} 1 ${endPt.x.toFixed(2)} ${endPt.y.toFixed(2)}`,
        "Z",
      ].join(" ");
    }

    const result = { ...d, path, pct: Math.round((d.value / total) * 100) };
    startAngle = endAngle;
    return result;
  });

  return (
    <svg viewBox={`0 0 ${size} ${size}`} className="w-full max-w-[200px]" aria-hidden>
      {slices.map((s, i) => (
        <path key={i} d={s.path} fill={s.color} stroke="white" strokeWidth="2" />
      ))}
      {innerRadius > 0 && <circle cx={cx} cy={cy} r={innerRadius - 1} fill="white" />}
    </svg>
  );
}

export function PieChartLegend({
  data,
  showEur = true,
}: {
  data: PieSlice[];
  showEur?: boolean;
}) {
  const total = data.reduce((s, d) => s + d.value, 0);
  return (
    <ul className="flex flex-col gap-2 text-sm">
      {data.map((d, i) => {
        const pct = total > 0 ? Math.round((d.value / total) * 100) : 0;
        return (
          <li key={i} className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span
                className="inline-block size-3 shrink-0 rounded-full"
                style={{ backgroundColor: d.color }}
              />
              <span className="truncate text-foreground">{d.label}</span>
            </div>
            <div className="flex items-center gap-1.5 shrink-0 tabular-nums text-muted-foreground">
              <span>{pct}%</span>
              {showEur && <span className="text-xs">· {formatEur(d.value)}</span>}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
