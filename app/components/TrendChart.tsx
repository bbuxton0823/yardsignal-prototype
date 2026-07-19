import type { InventoryTrendPoint } from "../lib/ops-types";

type TrendChartProps = {
  trend: InventoryTrendPoint[];
};

const W = 720;
const H = 190;
const PAD_X = 34;
const PAD_TOP = 18;
const PAD_BOTTOM = 30;

export function TrendChart({ trend }: TrendChartProps) {
  if (!trend.length) return null;

  const max = Math.max(...trend.map((point) => point.count));
  const min = Math.min(...trend.map((point) => point.count));
  const span = Math.max(1, max - min);
  const plotW = W - PAD_X * 2;
  const plotH = H - PAD_TOP - PAD_BOTTOM;

  const points = trend.map((point, index) => ({
    ...point,
    x: PAD_X + (trend.length === 1 ? plotW / 2 : (index / (trend.length - 1)) * plotW),
    y: PAD_TOP + (1 - (point.count - min) / span) * plotH,
  }));

  const line = points.map((point, index) => `${index === 0 ? "M" : "L"}${point.x.toFixed(1)},${point.y.toFixed(1)}`).join(" ");
  const area = `${line} L${points.at(-1)!.x.toFixed(1)},${(H - PAD_BOTTOM).toFixed(1)} L${points[0].x.toFixed(1)},${(H - PAD_BOTTOM).toFixed(1)} Z`;
  const gridLines = [0.25, 0.5, 0.75].map((ratio) => PAD_TOP + plotH * ratio);

  return (
    <svg className="trend-chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Included candidate count trend across usable observations">
      {gridLines.map((y) => (
        <line key={y} className="trend-grid" x1={PAD_X} x2={W - PAD_X} y1={y} y2={y} />
      ))}
      <path className="trend-area" d={area} />
      <path className="trend-line" d={line} />
      {points.map((point) => (
        <g key={point.observedAt}>
          <circle className="trend-dot" cx={point.x} cy={point.y} r={3.4} />
          <text x={point.x} y={H - 10} textAnchor="middle">
            {point.label.replace(/^[A-Za-z]+ /, "")}
          </text>
        </g>
      ))}
      <text x={PAD_X} y={12} textAnchor="start">{max}</text>
      <text x={W - PAD_X} y={12} textAnchor="end">{min}</text>
    </svg>
  );
}
