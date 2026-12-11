import { useState } from 'react';
import { useApp } from '../state/AppContext.jsx';
import { PRODUCTS } from '../lib/utils.js';
import { KPI_ICONS, BadgeCheckIcon, CameraIcon, CheckIcon } from '../components/Icons.jsx';
import { AnimatedNumber, Empty, Modal, Progress } from '../components/ui.jsx';
import { LineChart } from '../components/LineChart.jsx';
import { RankRow, StaffBreakdownModalBody, useNormalizedRanking } from '../components/shared.jsx';
import { periodLabel, roleStatus } from '../components/Shell.jsx';
import { barWidth, closingName, kpiSummary, percent } from '../lib/kpi.js';

function ClosingSummaryModal({ records, label, onClose }) {
  return (
    <Modal onClose={onClose} labelledBy="detailTitle">
      <p className="eyebrow">{label}</p><h2 id="detailTitle">Pembukaan baru per produk</h2><p className="modal-subtitle">Total unit produk khusus pembukaan baru</p>
      <div className="closing-bars">
        {PRODUCTS.map(product => {
          const total = records.filter(row => row.product === product.name).reduce((sum, row) => product.id !== 'cicil' ? sum + Number(row.qty || 0) : sum + (Number(String(row.detail || '').match(/[0-9]+(?:[.][0-9]+)?/)?.[0]) || 0), 0);
          return <div key={product.id} className="closing-bar-row"><span>{product.name}</span><div><i style={{ width: `${Math.min(100, total * 5)}%`, background: 'var(--accent)' }} /></div><b>{total}{product.id === 'cicil' ? ' gram' : ''}</b></div>;
        })}
      </div>
    </Modal>
  );
}

function KpiProductModal({ definition, records, userId, onClose, label }) {
  const names = [...new Set(records.filter(record => record.userId === userId && definition.matches(record)).map(record => closingName(record, definition.key)).filter(Boolean))];
  return (
    <Modal onClose={onClose} labelledBy="kpiDetailTitle">
      <p className="eyebrow">{label}</p><h2 id="kpiDetailTitle">Detail {definition.name}</h2><p className="modal-subtitle">{names.length} closing dengan nama yang tercatat</p>
      <div className="kpi-detail-rows">
        {names.map(name => <article key={name} className="kpi-detail-row kpi-name-detail"><strong>{name}</strong></article>)}
        {!names.length && <p className="empty">Belum ada nama merchant atau nama nasabah yang tercatat.</p>}
      </div>
    </Modal>
  );
}

export default function Dashboard() {
  const { profile, user, records, ranking, visits, periodScope, month, chartStaff, navigate, fetchStaffBreakdown, loading } = useApp();
  const rows = useNormalizedRanking();
  const [modal, setModal] = useState(null);
  const [breakdown, setBreakdown] = useState(null);
  const label = periodLabel(periodScope, month);
  const mine = records.filter(row => row.userId === user?.id);
  const myTotal = mine.reduce((sum, row) => sum + row.qty, 0);
  const rank = Math.max(1, rows.findIndex(row => row.isMe) + 1);
  const max = rows[0]?.total || 1;
  const summary = kpiSummary(mine, periodScope, records);
  const best = Math.max(...summary.items.map(item => percent(item.actual, item.target)));
  const order = ['qris', 'agen', 'edc', 'cif'].map(key => summary.items.find(item => item.key === key)).filter(Boolean);

  const openStaff = async staffId => {
    setBreakdown({ staffId, rows: null });
    try { setBreakdown({ staffId, rows: await fetchStaffBreakdown(staffId) }); } catch { setBreakdown({ staffId, rows: [], failed: true }); }
  };

  return (
    <>
      <div className="hero hero-clickable" role="button" tabIndex={0} aria-label="Lihat rincian closing bulanan" onClick={() => setModal('summary')} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') setModal('summary'); }}>
        <div>
          <span className="hero-label">Performa {roleStatus(profile).label}</span>
          <h3 className="hero-name">{profile?.full_name || user?.email || 'Staff'}</h3>
          <h2><AnimatedNumber value={myTotal} /> <small>closing</small></h2>
          <p>{label} &middot; performa pribadi</p>
        </div>
        <div className="rank-card"><span>Ranking area</span><strong>#<AnimatedNumber value={rank} /></strong><small>dari {ranking.length} staff</small></div>
      </div>
      <div className="section-heading"><div><h2>Catat hari ini</h2></div></div>
      <div className="quick-actions">
        <button onClick={() => navigate('closing')}><span className="quick-action-icon closing-icon" aria-hidden="true"><BadgeCheckIcon /></span><div><strong>Input closing</strong><small>Catat pencapaian baru</small></div><b>&rarr;</b></button>
        <button onClick={() => navigate('visits')}><span className="quick-action-icon visit-icon" aria-hidden="true"><CameraIcon /></span><div><strong>Tambahkan foto kunjungan</strong><small>Dokumentasikan aktivitas lapangan</small></div><b>&rarr;</b></button>
      </div>
      <section id="staffKpiSection" className="staff-kpi section-gap" aria-labelledby="staffKpiTitle">
        <div className="section-heading split kpi-section-heading"><div><h2 id="staffKpiTitle">Pencapaian saya</h2><p>Realisasi akuisisi periode terpilih dibanding target</p></div>
          <div className="staff-kpi-total" aria-label="Persentase pencapaian KPI"><Progress className="staff-kpi-total-bar" value={summary.percentage} /><strong><AnimatedNumber value={summary.percentage} suffix="%" /></strong></div>
        </div>
        <div className="staff-kpi-grid" aria-label="Pencapaian KPI pribadi">
          {order.map(item => {
            const achieved = item.actual >= item.target;
            const status = !item.actual ? { key: 'not-started', label: 'Belum mulai' } : achieved ? { key: 'achieved', label: 'Target tercapai' } : { key: 'attention', label: `${item.target - item.actual} NOA lagi` };
            const isBest = item.actual > 0 && percent(item.actual, item.target) === best;
            const Icon = KPI_ICONS[item.key];
            return (
              <article key={item.key} className={`staff-kpi-card staff-kpi-${item.key}${isBest ? ' is-best' : ''}`} role="button" tabIndex={0} aria-label={`Lihat detail closing ${item.name}`} onClick={() => setModal(item)} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') setModal(item); }}>
                <span className="staff-kpi-icon"><Icon /></span>
                <div className="staff-kpi-content">
                  <div className="staff-kpi-card-head"><small className="staff-kpi-name">{item.name}</small>{isBest && <span className="staff-kpi-best">Tertinggi</span>}</div>
                  <div className="staff-kpi-result"><strong className="staff-kpi-percent"><AnimatedNumber value={percent(item.actual, item.target)} suffix="%" /></strong><span className={`kpi-status ${status.key}`}>{status.label}</span></div>
                  <Progress value={barWidth(item.actual, item.target)} />
                  <div className="staff-kpi-footer"><small>Target: {item.target} NOA</small><small>Tercapai: {item.actual} NOA</small></div>
                </div>
              </article>
            );
          })}
        </div>
      </section>
      <article className="card performance-card section-gap">
        <div className="card-head"><div><h2>Closing harian</h2></div></div>
        <div className="chart-legend"><span><i></i>Closing</span></div>
        <LineChart records={records} staffId={chartStaff} />
      </article>
      <div className="content-grid section-gap">
        <article className="card">
          <div className="card-head"><h2>Aktivitas Terbaru</h2><button className="text-button" onClick={() => navigate('history')}>Lihat riwayat &rarr;</button></div>
          <div>
            {records.slice(0, 4).map((row, index) => <div key={row.id} className="list-row stagger" style={{ '--i': index }}><span className="list-icon"><CheckIcon /></span><div className="list-body"><strong>{row.product}</strong><small>{row.detail} · {row.date}</small></div><span className="list-qty">+{row.qty}</span></div>)}
            {!records.length && <Empty>Belum ada aktivitas.</Empty>}
          </div>
        </article>
        <article className="card">
          <div className="card-head"><h2>Top 3 Staff</h2><button className="text-button" onClick={() => navigate('ranking')}>Ranking &rarr;</button></div>
          <div>{rows.slice(0, 3).map((row, index) => <RankRow key={row.userId || index} row={row} index={index} max={max} onOpen={openStaff} />)}</div>
        </article>
      </div>
      {modal === 'summary' && <ClosingSummaryModal records={records} label={label} onClose={() => setModal(null)} />}
      {modal && modal !== 'summary' && <KpiProductModal definition={modal} records={records} userId={user?.id} label={label} onClose={() => setModal(null)} />}
      {breakdown && (
        <Modal onClose={() => setBreakdown(null)} labelledBy="staffClosingTitle">
          {breakdown.rows ? <StaffBreakdownModalBody staff={ranking.find(r => r.userId === breakdown.staffId)} rows={breakdown.rows} month={label} /> : <p className="empty">Memuat detail closing…</p>}
        </Modal>
      )}
    </>
  );
}
