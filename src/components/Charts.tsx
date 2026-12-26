import type { Bucket } from '../lib/utils';
import { formatPKR } from '../lib/utils';
import { categoryMeta } from '../lib/types';

const GREEN = '#1d6a4f';
const CLAY = '#b4663f';

/** Grouped income vs expense bars, drawn as plain SVG. */
export function IncomeExpenseChart({ buckets }: { buckets: Bucket[] }) {
  const max = Math.max(1, ...buckets.flatMap((b) => [b.income, b.expenses]));
  const width = 640;
  const height = 240;
  const padBottom = 28;
  const padTop = 12;
  const chartHeight = height - padBottom - padTop;
  const slot = width / Math.max(buckets.length, 1);
  const barWidth = Math.min(26, slot / 3);

  return (
    <div className="chart-wrap">
      <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Income versus expenses graph" className="chart">
        {[0.25, 0.5, 0.75, 1].map((fraction) => {
          const y = padTop + chartHeight * (1 - fraction);
          return <line key={fraction} x1={0} x2={width} y1={y} y2={y} className="chart-grid" />;
        })}
        {buckets.map((bucket, i) => {
          const cx = slot * i + slot / 2;
          const incomeH = (bucket.income / max) * chartHeight;
          const expenseH = (bucket.expenses / max) * chartHeight;
          const base = padTop + chartHeight;
          return (
            <g key={`${bucket.label}-${i}`}>
              <rect x={cx - barWidth - 2} y={base - incomeH} width={barWidth} height={incomeH} rx={3} fill={GREEN}>
                <title>{`${bucket.label} income: ${formatPKR(bucket.income)}`}</title>
              </rect>
              <rect x={cx + 2} y={base - expenseH} width={barWidth} height={expenseH} rx={3} fill={CLAY}>
                <title>{`${bucket.label} expenses: ${formatPKR(bucket.expenses)}`}</title>
              </rect>
              <text x={cx} y={height - 8} textAnchor="middle" className="chart-label">
                {bucket.label}
              </text>
            </g>
          );
        })}
      </svg>
      <div className="chart-legend">
        <span>
          <i className="dot" style={{ background: GREEN }} /> Income
        </span>
        <span>
          <i className="dot" style={{ background: CLAY }} /> Expenses
        </span>
      </div>
    </div>
  );
}

/** Daily spending trend line. */
export function SpendingTrendChart({ buckets }: { buckets: Bucket[] }) {
  const max = Math.max(1, ...buckets.map((b) => b.expenses));
  const width = 640;
  const height = 200;
  const pad = { top: 14, bottom: 28, left: 8, right: 8 };
  const chartHeight = height - pad.top - pad.bottom;
  const stepX = buckets.length > 1 ? (width - pad.left - pad.right) / (buckets.length - 1) : 0;

  const points = buckets.map((bucket, i) => ({
    x: pad.left + stepX * i,
    y: pad.top + chartHeight * (1 - bucket.expenses / max),
    bucket,
  }));
  const line = points.map((p) => `${p.x},${p.y}`).join(' ');
  const area = `${pad.left},${pad.top + chartHeight} ${line} ${width - pad.right},${pad.top + chartHeight}`;

  return (
    <div className="chart-wrap">
      <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Daily spending trend graph" className="chart">
        {[0.5, 1].map((fraction) => {
          const y = pad.top + chartHeight * (1 - fraction);
          return <line key={fraction} x1={0} x2={width} y1={y} y2={y} className="chart-grid" />;
        })}
        <polygon points={area} fill={CLAY} opacity={0.14} />
        <polyline points={line} fill="none" stroke={CLAY} strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" />
        {points.map((p, i) => (
          <g key={i}>
            <circle cx={p.x} cy={p.y} r={3.5} fill="#fffdf6" stroke={CLAY} strokeWidth={2}>
              <title>{`${p.bucket.label}: ${formatPKR(p.bucket.expenses)}`}</title>
            </circle>
            <text x={p.x} y={height - 8} textAnchor="middle" className="chart-label">
              {p.bucket.label}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}

/** Category breakdown as labelled horizontal bars. */
export function CategoryBreakdown({ items }: { items: { category: string; amount: number }[] }) {
  if (items.length === 0) {
    return <p className="muted">No expenses in this period yet.</p>;
  }
  const total = items.reduce((sum, item) => sum + item.amount, 0);
  const max = Math.max(...items.map((item) => item.amount));

  return (
    <ul className="category-list">
      {items.map((item) => (
        <li key={item.category}>
          <div className="category-row">
            <span><span className="cat-icon" style={{ background: `${categoryMeta(item.category).color}22` }} aria-hidden="true">{categoryMeta(item.category).icon}</span> {item.category}</span>
            <span className="category-amount">
              {formatPKR(item.amount)} · {total > 0 ? Math.round((item.amount / total) * 100) : 0}%
            </span>
          </div>
          <div className="category-track">
            <div
              className="category-fill"
              style={{ width: `${(item.amount / max) * 100}%`, background: categoryMeta(item.category).color }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}
