(function initializeSupervisorKpi(global) {
  'use strict';

  const app = global.TBR;
  const { store, utils, views } = app;
  const definitions = [
    { key: 'agen', name: 'BSI Agen', target: 4, matches: row => row.product === 'BSI Agen' && /akuisisi baru/i.test(row.activity || row.detail || '') },
    { key: 'qris', name: 'QRIS', target: 10, matches: row => row.product === 'QRIS' && /registrasi baru/i.test(row.activity || row.detail || '') },
    { key: 'edc', name: 'EDC', target: 3, matches: row => row.product === 'EDC' && /pemasangan baru/i.test(row.activity || row.detail || '') },
    { key: 'cif', name: 'New CIF', target: 50, matches: row => row.product === 'Tabungan' && /new cif/i.test(row.activity || row.detail || '') }
  ];
  const filters = { search: '', status: 'all' };
  const percent = (actual, target) => Math.round(actual / target * 100);
  const width = (actual, target) => Math.min(100, percent(actual, target));
  function targetMultiplier() {
    if (store.state.periodScope !== 'all') return 1;
    const years = new Set(store.records.map(record => String(record.rawDate || record.date || '').slice(0, 4)).filter(year => /^\d{4}$/.test(year)));
    return Math.max(1, years.size) * 12;
  }
  function targetFor(definition) { return definition.target * targetMultiplier(); }

  function statusFor(row) {
    if (!row.actual) return { key: 'not-started', label: 'Belum ada capaian' };
    if (row.items.every(item => item.actual >= item.target)) return { key: 'achieved', label: 'Target tercapai' };
    return { key: 'attention', label: 'Perlu perhatian' };
  }
  function rows() {
    return store.ranking.map(staff => {
      const records = store.records.filter(record => record.userId === staff.userId);
      const items = definitions.map(definition => ({ ...definition, target: targetFor(definition), actual: records.filter(definition.matches).reduce((sum, record) => sum + Number(record.qty || 0), 0) }));
      const actual = items.reduce((sum, item) => sum + item.actual, 0);
      const target = items.reduce((sum, item) => sum + item.target, 0);
      return { id: staff.userId, name: staff.name, items, actual, target, percentage: percent(actual, target) };
    }).sort((left, right) => left.percentage - right.percentage || left.name.localeCompare(right.name, 'id'));
  }
  function cell(item) {
    return `<div class="kpi-cell"><strong>${item.actual} / ${item.target}</strong><small>${percent(item.actual, item.target)}%</small><div class="progress"><span style="width:${width(item.actual, item.target)}%"></span></div></div>`;
  }
  function staffRow() {
    const records = store.records.filter(record => record.userId === store.currentUser?.id);
    const items = definitions.map(definition => ({ ...definition, target: targetFor(definition), actual: records.filter(definition.matches).reduce((sum, record) => sum + Number(record.qty || 0), 0) }));
    const actual = items.reduce((sum, item) => sum + item.actual, 0);
    const target = items.reduce((sum, item) => sum + item.target, 0);
    return { items, actual, target, percentage: percent(actual, target) };
  }
  function renderStaff() {
    const section = views.byId('staffKpiSection');
    if (!section) return;
    const visible = store.state.role === 'staff';
    section.hidden = !visible;
    if (!visible) return;
    const row = staffRow();
    views.byId('staffKpiTotal').innerHTML = `<span class="total-pill">Total <strong>${row.percentage}%</strong> dari target</span>`;
    const ring = views.byId('heroRing');
    if (ring) { ring.style.setProperty('--value', Math.min(100, row.percentage)); ring.classList.toggle('is-zero', row.percentage <= 0); }
    const ringLabel = views.byId('heroPercent');
    if (ringLabel) ringLabel.textContent = `${row.percentage}%`;
    const visualItems = [row.items.find(item => item.key === 'qris'), row.items.find(item => item.key === 'agen'), row.items.find(item => item.key === 'edc'), row.items.find(item => item.key === 'cif')].filter(Boolean);
    const highestPercentage = Math.max(...visualItems.map(item => percent(item.actual, item.target)));
    views.byId('staffKpiCards').innerHTML = visualItems.map(item => {
      const value = percent(item.actual, item.target);
      const achieved = item.actual >= item.target;
      const isBest = item.actual > 0 && value === highestPercentage;
      const chip = isBest ? { key: 'best', label: 'Tertinggi' } : !item.actual ? { key: 'not-started', label: 'Belum mulai' } : achieved ? { key: 'achieved', label: 'Tercapai' } : { key: 'on-track', label: 'Berjalan' };
      const remaining = achieved ? '<b>Target tercapai</b>' : `<b>${item.target - item.actual} NOA lagi</b>`;
      return `<article class="staff-kpi-card staff-kpi-${item.key}${isBest ? ' is-best' : ''}${!item.actual ? ' is-empty' : ''}" data-kpi-product="${item.key}" role="button" tabindex="0" aria-label="Lihat detail closing ${item.name}: ${value}% dari target"><div class="staff-kpi-card-head"><strong class="staff-kpi-name">${item.name}</strong><span class="kpi-chip ${chip.key}">${chip.label}</span></div><p class="staff-kpi-percent">${value}<small>%</small></p><div class="progress kpi-progress" aria-hidden="true"><span style="width:${width(item.actual, item.target)}%"></span></div><div class="staff-kpi-footer"><small>${item.actual} dari ${item.target} NOA</small><small>${remaining}</small></div></article>`;
    }).join('');
  }
  function render() {
    if (store.state.role !== 'supervisor') return;
    const allRows = rows();
    const select = views.byId('kpiStatusFilter');
    if (select) {
      const names = allRows.map(row => `<option value="${utils.escapeHtml(row.id)}">${utils.escapeHtml(row.name)}</option>`).join('');
      const html = `<option value="all">Semua staf</option>${names}`;
      if (select.dataset.options !== html) {
        select.innerHTML = html;
        select.dataset.options = html;
        if (!allRows.some(row => row.id === filters.status)) filters.status = 'all';
        select.value = filters.status;
      }
    }
    const query = filters.search.trim().toLocaleLowerCase('id');
    const visible = allRows.filter(row => (!query || row.name.toLocaleLowerCase('id').includes(query)) && (filters.status === 'all' || row.id === filters.status));
    views.byId('supervisorKpiTable').innerHTML = visible.map(row => {
      const status = statusFor(row);
      return `<tr><td class="kpi-name"><strong>${utils.escapeHtml(row.name)}</strong><small>${row.actual} dari ${row.target} NOA</small></td>${row.items.map(item => `<td>${cell(item)}</td>`).join('')}<td>${cell({ actual: row.actual, target: row.target })}<span class="kpi-status ${status.key}">${status.label}</span></td><td><button type="button" class="kpi-detail-button" data-kpi-staff="${utils.escapeHtml(row.id)}">Detail</button></td></tr>`;
    }).join('') || '<tr><td class="kpi-empty" colspan="7">Tidak ada staf yang sesuai dengan filter.</td></tr>';
  }
  function setSearch(value) { filters.search = value; render(); }
  function setStatus(value) { filters.status = value; render(); }
  function open(staffId) {
    const row = rows().find(item => item.id === staffId);
    if (!row) return;
    const status = statusFor(row);
    views.byId('supervisorKpiDetailTitle').textContent = `KPI ${row.name}`;
    views.byId('supervisorKpiDetailSubtitle').textContent = `${row.actual} dari ${row.target} NOA · ${row.percentage}% · ${status.label}`;
    views.byId('supervisorKpiDetailRows').innerHTML = row.items.map(item => `<article class="kpi-detail-row"><div><div><strong>${item.name}</strong><small>${item.actual >= item.target ? 'Target tercapai' : `${item.target - item.actual} NOA lagi`}</small></div><b>${item.actual} / ${item.target} NOA</b></div><div class="progress"><span style="width:${width(item.actual, item.target)}%"></span></div></article>`).join('');
    views.byId('supervisorKpiDetail').hidden = false;
  }

  function closingName(record, key) {
    const values = String(record.activity || '').split(' · ');
    if (key === 'cif') return String(values[3] || '').trim();
    const name = String(values[0] || '').trim();
    return /^(registrasi baru|aktivasi|akuisisi baru|pemasangan baru)$/i.test(name) ? '' : name;
  }

  function openProduct(key) {
    const definition = definitions.find(item => item.key === key);
    if (!definition || !store.currentUser) return;
    const names = [...new Set(store.records
      .filter(record => record.userId === store.currentUser.id && definition.matches(record))
      .map(record => closingName(record, key))
      .filter(Boolean))];
    views.byId('supervisorKpiDetailTitle').textContent = `Detail ${definition.name}`;
    views.byId('supervisorKpiDetailSubtitle').textContent = `${names.length} closing dengan nama yang tercatat`;
    views.byId('supervisorKpiDetailRows').innerHTML = names.map(name => `<article class="kpi-detail-row kpi-name-detail"><strong>${utils.escapeHtml(name)}</strong></article>`).join('') || '<p class="empty">Belum ada nama merchant atau nama nasabah yang tercatat.</p>';
    views.byId('supervisorKpiDetail').hidden = false;
  }

  app.kpi = { render, renderStaff, setSearch, setStatus, open, openProduct };
})(window);
