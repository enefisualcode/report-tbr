import { useApp } from '../state/AppContext.jsx';
import { Avatar, Progress } from './ui.jsx';

export function RankRow({ row, index, max, onOpen }) {
  const { user } = useApp();
  const staffId = row.userId || user?.id || '';
  const open = () => onOpen?.(staffId);
  return (
    <div className="list-row staff-detail-trigger stagger" style={{ '--i': index }} role="button" tabIndex={0} aria-label={`Lihat detail closing ${row.name}`} onClick={open} onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); open(); } }}>
      <span className={`rank-pos${index < 3 ? ` medal-${index + 1}` : ''}`}>{index + 1}</span>
      <div className="rank-avatar"><Avatar url={row.avatarUrl} name={row.name} /></div>
      <div className="list-body"><strong>{row.name}</strong><Progress value={max ? row.total / max * 100 : 0} /></div>
      <span className="rank-total">{row.total}</span><small className="rank-unit">closing</small>
    </div>
  );
}

export function useNormalizedRanking() {
  const { role, ranking, profile, records } = useApp();
  if (['admin', 'supervisor'].includes(role)) return ranking;
  return ranking.length ? ranking : [{ name: profile?.full_name || 'Saya', total: records.reduce((sum, row) => sum + row.qty, 0), isMe: true }];
}

export function ProductDistribution({ records, chartStaff }) {
  const { productTotals } = useApp();
  const selected = chartStaff === 'all' ? records : records.filter(row => row.userId === chartStaff);
  const totals = productTotals(selected);
  const max = Math.max(1, ...totals.map(row => row.total));
  return (
    <div className="bar-chart product-distribution">
      {totals.map(row => (
        <div key={row.name} className="product-distribution-row"><span>{row.name}</span><div className="product-distribution-track"><i className={row.total === max && row.total > 0 ? 'lead' : ''} style={{ width: `${row.total / max * 100}%` }} /></div><b>{row.total}</b></div>
      ))}
    </div>
  );
}

export function StaffBreakdownModalBody({ staff, rows, month }) {
  const summary = rows.filter(row => Number(row.total) > 0).map(row => ({ name: row.product, total: Number(row.total) }));
  const max = Math.max(1, ...summary.map(row => row.total));
  return (
    <>
      <p className="eyebrow">{month}</p>
      <h2 id="staffClosingTitle">Closing {staff?.name || 'Staff'}</h2>
      <p className="modal-subtitle">Rincian closing per produk · {month}</p>
      <div className="closing-bars">
        {summary.map(row => <div key={row.name} className="closing-bar-row"><span>{row.name}</span><div><i style={{ width: `${row.total / max * 100}%`, background: 'var(--accent)' }} /></div><b>{row.total}{row.name === 'Cicil Emas' ? ' gram' : ''}</b></div>)}
        {!summary.length && <p className="empty">Belum ada closing pada bulan ini.</p>}
      </div>
    </>
  );
}
