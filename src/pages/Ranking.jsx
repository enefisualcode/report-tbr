import { useMemo, useState } from 'react';
import { useApp } from '../state/AppContext.jsx';
import { rankingPeriodBounds } from '../lib/utils.js';
import { Modal } from '../components/ui.jsx';
import { RankRow, StaffBreakdownModalBody, useNormalizedRanking } from '../components/shared.jsx';
import { periodLabel } from '../components/Shell.jsx';

export function useRankingRows() {
  const { rankingPeriod, periodRankingRows, month, records } = useApp();
  const base = useNormalizedRanking();
  return useMemo(() => {
    if (rankingPeriod === 'monthly') return base;
    if (periodRankingRows) return periodRankingRows;
    const [start, end] = rankingPeriodBounds(month, rankingPeriod);
    return base.map(row => ({ ...row, total: records.filter(record => record.userId === row.userId && record.rawDate >= start && record.rawDate <= end).reduce((sum, record) => sum + Number(record.qty || 0), 0) })).sort((a, b) => b.total - a.total || String(a.name).localeCompare(String(b.name)));
  }, [base, rankingPeriod, periodRankingRows, month, records]);
}

export default function Ranking() {
  const { rankingPeriod, changeRankingPeriod, fetchStaffBreakdown, ranking, periodScope, month } = useApp();
  const rows = useRankingRows();
  const [breakdown, setBreakdown] = useState(null);
  const max = rows[0]?.total || 1;
  const open = async staffId => {
    setBreakdown({ staffId, rows: null });
    try { setBreakdown({ staffId, rows: await fetchStaffBreakdown(staffId) }); } catch { setBreakdown({ staffId, rows: [] }); }
  };
  return (
    <>
      <div className="section-heading split"><div><h2>Leaderboard TBR</h2></div>
        <div className="segments">{[['daily', 'Harian'], ['weekly', 'Mingguan'], ['monthly', 'Bulanan']].map(([id, label]) => <button key={id} type="button" className={rankingPeriod === id ? 'active' : ''} onClick={() => changeRankingPeriod(id)}>{label}</button>)}</div>
      </div>
      <article className="card leaderboard-card"><div key={rankingPeriod}>
        {rows.map((row, index) => <RankRow key={row.userId || index} row={row} index={index} max={max} onOpen={open} />)}
        {!rows.length && <p className="empty">Belum ada data ranking pada periode ini.</p>}
      </div></article>
      {breakdown && (
        <Modal onClose={() => setBreakdown(null)} labelledBy="staffClosingTitle">
          {breakdown.rows ? <StaffBreakdownModalBody staff={ranking.find(r => r.userId === breakdown.staffId)} rows={breakdown.rows} month={periodLabel(periodScope, month)} /> : <p className="empty">Memuat detail closing…</p>}
        </Modal>
      )}
    </>
  );
}
