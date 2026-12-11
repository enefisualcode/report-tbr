export const KPI_DEFINITIONS = [
  { key: 'agen', name: 'BSI Agen', target: 4, matches: row => row.product === 'BSI Agen' && /akuisisi baru/i.test(row.activity || row.detail || '') },
  { key: 'qris', name: 'QRIS', target: 10, matches: row => row.product === 'QRIS' && /registrasi baru/i.test(row.activity || row.detail || '') },
  { key: 'edc', name: 'EDC', target: 3, matches: row => row.product === 'EDC' && /pemasangan baru/i.test(row.activity || row.detail || '') },
  { key: 'cif', name: 'New CIF', target: 50, matches: row => row.product === 'Tabungan' && /new cif/i.test(row.activity || row.detail || '') }
];

export const percent = (actual, target) => Math.round(actual / target * 100);
export const barWidth = (actual, target) => Math.min(100, percent(actual, target));

export function targetMultiplier(periodScope, records) {
  if (periodScope !== 'all') return 1;
  const years = new Set(records.map(record => String(record.rawDate || record.date || '').slice(0, 4)).filter(year => /^\d{4}$/.test(year)));
  return Math.max(1, years.size) * 12;
}

export function kpiStatus(row) {
  if (!row.actual) return { key: 'not-started', label: 'Belum ada capaian' };
  if (row.items.every(item => item.actual >= item.target)) return { key: 'achieved', label: 'Target tercapai' };
  return { key: 'attention', label: 'Perlu perhatian' };
}

export function kpiSummary(records, periodScope, allRecords = records) {
  const multiplier = targetMultiplier(periodScope, allRecords);
  const items = KPI_DEFINITIONS.map(definition => ({
    ...definition,
    target: definition.target * multiplier,
    actual: records.filter(definition.matches).reduce((sum, record) => sum + Number(record.qty || 0), 0)
  }));
  const actual = items.reduce((sum, item) => sum + item.actual, 0);
  const target = items.reduce((sum, item) => sum + item.target, 0);
  return { items, actual, target, percentage: percent(actual, target) };
}

export function kpiRows(ranking, records, periodScope) {
  return ranking.map(staff => {
    const summary = kpiSummary(records.filter(record => record.userId === staff.userId), periodScope, records);
    return { id: staff.userId, name: staff.name, ...summary };
  }).sort((left, right) => left.percentage - right.percentage || left.name.localeCompare(right.name, 'id'));
}

export function closingName(record, key) {
  const values = String(record.activity || '').split(' · ');
  if (key === 'cif') return String(values[3] || '').trim();
  const name = String(values[0] || '').trim();
  return /^(registrasi baru|aktivasi|akuisisi baru|pemasangan baru)$/i.test(name) ? '' : name;
}
