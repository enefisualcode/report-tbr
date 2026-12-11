import { useMemo, useState } from 'react';
import { useElementWidth } from '../hooks/useCountUp.js';

const BASELINE = 150;
const EDGE = 4;

function dailyTotals(records, staffId) {
  const daily = new Map();
  records.filter(row => row.userId === staffId).forEach(row => daily.set(row.rawDate, (daily.get(row.rawDate) || 0) + Number(row.qty || 0)));
  return [...daily.entries()].sort(([left], [right]) => left.localeCompare(right));
}

export function LineChart({ records, staffId, mini = false }) {
  const [ref, measured] = useElementWidth();
  const [hover, setHover] = useState(null);
  const rows = useMemo(() => dailyTotals(records, staffId), [records, staffId]);
  const values = rows.length ? rows.map(([, value]) => value) : [0];
  const labels = rows.length ? rows.map(([date]) => { const [, month, day] = date.split('-'); return `${day}/${month}`; }) : ['—'];
  const max = Math.max(10, Math.ceil(Math.max(...values) / 10) * 10);
  const chartWidth = Math.max(320, measured - 32);
  const step = (chartWidth - EDGE * 2) / Math.max(1, values.length - 1);
  const points = values.map((value, index) => ({ x: EDGE + index * step, y: BASELINE - value / max * 125 }));
  const line = points.map((point, index) => `${index ? 'L' : 'M'} ${point.x} ${point.y}`).join(' ');
  const area = `${line} L ${points.at(-1).x} ${BASELINE} L ${points[0].x} ${BASELINE} Z`;

  const onMove = event => {
    if (!rows.length) return;
    const box = event.currentTarget.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (event.clientX - box.left) / box.width));
    setHover(Math.round(ratio * (values.length - 1)));
  };
  const active = hover !== null && rows.length ? Math.min(hover, points.length - 1) : null;

  return (
    <div ref={ref} className={`staff-chart${mini ? ' staff-chart-mini' : ''}`} aria-label="Grafik performa kinerja staf">
      <div className="chart-y"><span>{max}</span><span>{Math.round(max * .75)}</span><span>{Math.round(max * .5)}</span><span>{Math.round(max * .25)}</span><span>0</span></div>
      <div className="chart-plot" onMouseMove={onMove} onMouseLeave={() => setHover(null)} onTouchMove={event => onMove(event.touches[0] ? { currentTarget: event.currentTarget, clientX: event.touches[0].clientX } : event)} onTouchEnd={() => setHover(null)}>
        <svg key={`${rows.length}-${values.join(',')}`} viewBox={`0 0 ${chartWidth} 170`} preserveAspectRatio="none">
          <path className="chart-area" d={area} />
          <path className="chart-line" d={line} pathLength="1" />
        </svg>
        {active !== null && (
          <>
            <span className="chart-cursor" style={{ left: `${points[active].x / chartWidth * 100}%` }} />
            <span className="chart-dot" style={{ left: `${points[active].x / chartWidth * 100}%`, top: `${points[active].y / 170 * 100}%` }} />
            <span className="chart-tip" style={{ left: `${Math.min(88, Math.max(12, points[active].x / chartWidth * 100))}%` }}>
              <b>{values[active]}</b> closing · {rows[active][0].split('-').reverse().join('/')}
            </span>
          </>
        )}
      </div>
      <div className={labels.length > 7 ? 'chart-x chart-x-many' : 'chart-x'}>{labels.map((label, index) => <span key={`${label}-${index}`}>{label}</span>)}</div>
    </div>
  );
}
