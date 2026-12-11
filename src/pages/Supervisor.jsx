import { useMemo, useState } from 'react';
import { useApp } from '../state/AppContext.jsx';
import { isoToday, monthStart } from '../lib/utils.js';
import { AnimatedNumber, Modal, Progress } from '../components/ui.jsx';
import { LineChart } from '../components/LineChart.jsx';
import { ProductDistribution, RankRow, StaffBreakdownModalBody, useNormalizedRanking } from '../components/shared.jsx';
import { periodLabel } from '../components/Shell.jsx';
import { barWidth, kpiRows, kpiStatus, percent } from '../lib/kpi.js';

function KpiCell({ actual, target }) {
  return <div className="kpi-cell"><strong>{actual} / {target}</strong><small>{percent(actual, target)}%</small><Progress value={barWidth(actual, target)} /></div>;
}

export default function Supervisor() {
  const { records, ranking, chartStaff, setChartStaff, periodScope, month, exportExcel, notify, fetchStaffBreakdown } = useApp();
  const rows = useNormalizedRanking();
  const label = periodLabel(periodScope, month);
  const [search, setSearch] = useState('');
  const [staffFilter, setStaffFilter] = useState('all');
  const [teamOpen, setTeamOpen] = useState(false);
  const [kpiDetail, setKpiDetail] = useState(null);
  const [breakdown, setBreakdown] = useState(null);
  const [exportRange, setExportRange] = useState({ start: monthStart(month), end: isoToday() });
  const [exporting, setExporting] = useState(false);

  const allKpi = useMemo(() => kpiRows(ranking, records, periodScope), [ranking, records, periodScope]);
  const query = search.trim().toLocaleLowerCase('id');
  const visible = allKpi.filter(row => (!query || row.name.toLocaleLowerCase('id').includes(query)) && (staffFilter === 'all' || row.id === staffFilter));
  const total = rows.reduce((sum, row) => sum + row.total, 0);
  const today = isoToday();
  const reporters = [...new Set(records.filter(row => row.rawDate === today).map(row => row.userId))].map(id => ranking.find(row => row.userId === id)?.name).filter(Boolean);
  const max = rows[0]?.total || 1;
  const detailRow = kpiDetail && allKpi.find(row => row.id === kpiDetail);

  const openStaff = async staffId => {
    setBreakdown({ staffId, rows: null });
    try { setBreakdown({ staffId, rows: await fetchStaffBreakdown(staffId) }); } catch { setBreakdown({ staffId, rows: [] }); }
  };
  const doExport = async () => {
    const { start, end } = exportRange;
    if (!start || !end || start > end) return notify('Periksa tanggal awal dan akhir ekspor.', 'error');
    setExporting(true);
    try { const count = await exportExcel(start, end); notify(`${count} data berhasil dibuat dalam file Excel.`); }
    catch (error) { notify(`Gagal membuat Excel: ${error.message}`, 'error'); }
    finally { setExporting(false); }
  };
  const staffOptions = ranking.map(row => <option key={row.userId} value={row.userId}>{row.name}</option>);

  return (
    <>
      <div className="hero hero-clickable" role="button" tabIndex={0} aria-label="Lihat rincian closing masing-masing TBR" onClick={() => setTeamOpen(true)} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') setTeamOpen(true); }}>
        <div><span className="hero-label">Performa seluruh tim</span><h2><AnimatedNumber value={total} /> <small>closing</small></h2><p>{label} &middot; {rows.length} staff aktif</p><span className="hero-detail-button">Rincian per staff</span></div>
      </div>
      <div className="metrics"><article className="card metric simple"><div><p>Staf yang sudah melapor hari ini</p><small className="reporting-names">{reporters.join(' · ') || 'Belum ada staff melapor hari ini'}</small></div></article></div>
      <section className="kpi-supervisor section-gap" aria-labelledby="supervisorKpiTitle">
        <div className="section-heading split kpi-section-heading"><div><h2 id="supervisorKpiTitle">Pencapaian KPI per TBR Staff</h2><p>Realisasi akuisisi dibanding target bulanan setiap staf</p></div></div>
        <article className="card kpi-table-card">
          <div className="kpi-table-toolbar"><div><strong>Daftar pencapaian staf</strong><small>Pilih Detail untuk melihat KPI per produk</small></div>
            <div className="kpi-table-filters"><input className="search" type="search" placeholder="Cari nama staf" aria-label="Cari nama staf" value={search} onChange={e => setSearch(e.target.value)} />
              <select aria-label="Filter nama staf" value={staffFilter} onChange={e => setStaffFilter(e.target.value)}><option value="all">Semua staf</option>{allKpi.map(row => <option key={row.id} value={row.id}>{row.name}</option>)}</select></div></div>
          <div className="table-wrap"><table className="kpi-table"><thead><tr><th>Nama TBR Staff</th><th>BSI Agen</th><th>QRIS</th><th>EDC</th><th>New CIF</th><th>Total capaian</th><th></th></tr></thead>
            <tbody>
              {visible.map(row => { const status = kpiStatus(row); return (
                <tr key={row.id}><td className="kpi-name"><strong>{row.name}</strong><small>{row.actual} dari {row.target} NOA</small></td>
                  {row.items.map(item => <td key={item.key}><KpiCell actual={item.actual} target={item.target} /></td>)}
                  <td><KpiCell actual={row.actual} target={row.target} /><span className={`kpi-status ${status.key}`}>{status.label}</span></td>
                  <td><button type="button" className="kpi-detail-button" onClick={() => setKpiDetail(row.id)}>Detail</button></td></tr>
              ); })}
              {!visible.length && <tr><td className="kpi-empty" colSpan={7}>Tidak ada staf yang sesuai dengan filter.</td></tr>}
            </tbody></table></div>
        </article>
      </section>
      <article className="card export-card section-gap"><div><h2>Download data seluruh staff</h2><p>Pilih rentang tanggal untuk membuat file Excel</p></div>
        <div className="export-form"><label>Dari tanggal<input type="date" value={exportRange.start} onChange={e => setExportRange({ ...exportRange, start: e.target.value })} /></label><label>Sampai tanggal<input type="date" value={exportRange.end} onChange={e => setExportRange({ ...exportRange, end: e.target.value })} /></label>
          <button className="button primary" type="button" disabled={exporting} onClick={doExport}>{exporting ? 'Membuat file…' : 'Download Excel'}</button></div></article>
      <article className="card performance-card section-gap"><div className="card-head"><div><h2>Performa per staff</h2></div>
        <select className="chart-select" aria-label="Pilih staff" value={chartStaff} onChange={e => setChartStaff(e.target.value)}><option value="all">Semua staff</option>{staffOptions}</select></div>
        {chartStaff === 'all'
          ? <div className="staff-chart all-staff-charts">{ranking.map(row => <article key={row.userId} className="all-staff-chart-card"><div><strong>{row.name}</strong><small>{row.total} closing</small></div><LineChart records={records} staffId={row.userId} mini /></article>)}{!ranking.length && <p className="empty">Belum ada staff untuk ditampilkan.</p>}</div>
          : <LineChart records={records} staffId={chartStaff} />}
      </article>
      <div className="content-grid section-gap">
        <article className="card"><div className="card-head"><div><h2>Closing per produk</h2></div></div><ProductDistribution records={records} chartStaff={chartStaff} /></article>
        <article className="card"><div className="card-head"><div><h2>Top staff</h2></div></div><div>{rows.slice(0, 4).map((row, index) => <RankRow key={row.userId || index} row={row} index={index} max={max} onOpen={openStaff} />)}</div></article>
      </div>

      {teamOpen && (
        <Modal onClose={() => setTeamOpen(false)} labelledBy="teamClosingTitle">
          <p className="eyebrow">{label}</p><h2 id="teamClosingTitle">Closing masing-masing TBR</h2><p className="modal-subtitle">Closing setiap staff pada bulan ini</p>
          <div className="team-closing-rows">
            {ranking.map(staff => {
              const totals = ranking && records.filter(row => row.userId === staff.userId);
              const byProduct = Object.entries(totals.reduce((acc, row) => ({ ...acc, [row.product]: (acc[row.product] || 0) + row.qty }), {})).filter(([, value]) => value > 0).map(([name, value]) => `${name}: ${value}`).join(' · ');
              return <div key={staff.userId} className="team-closing-row"><div><strong>{staff.name}</strong><small>{byProduct || 'Belum ada closing pada bulan ini.'}</small></div><b>{staff.total} closing</b></div>;
            })}
            {!ranking.length && <p className="empty">Belum ada data staff pada bulan ini.</p>}
          </div>
        </Modal>
      )}
      {detailRow && (
        <Modal onClose={() => setKpiDetail(null)} labelledBy="kpiTitle">
          <p className="eyebrow">{label}</p><h2 id="kpiTitle">KPI {detailRow.name}</h2><p className="modal-subtitle">{detailRow.actual} dari {detailRow.target} NOA · {detailRow.percentage}% · {kpiStatus(detailRow).label}</p>
          <div className="kpi-detail-rows">{detailRow.items.map(item => <article key={item.key} className="kpi-detail-row"><div><div><strong>{item.name}</strong><small>{item.actual >= item.target ? 'Target tercapai' : `${item.target - item.actual} NOA lagi`}</small></div><b>{item.actual} / {item.target} NOA</b></div><Progress value={barWidth(item.actual, item.target)} /></article>)}</div>
        </Modal>
      )}
      {breakdown && (
        <Modal onClose={() => setBreakdown(null)} labelledBy="staffClosingTitle">
          {breakdown.rows ? <StaffBreakdownModalBody staff={ranking.find(r => r.userId === breakdown.staffId)} rows={breakdown.rows} month={label} /> : <p className="empty">Memuat detail closing…</p>}
        </Modal>
      )}
    </>
  );
}
