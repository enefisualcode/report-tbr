export const PRODUCTS = [
  { id: 'qris', name: 'QRIS', fields: [['Nama merchant', 'text', 'Contoh: Toko Berkah'], ['Jenis aktivitas', 'select', ['Registrasi baru', 'Aktivasi']]] },
  { id: 'emas', name: 'Tabungan Emas', fields: [['Gramasi emas', 'number', 'Contoh: 5 gram'], ['Nominal rupiah', 'number', 'Contoh: 500000']] },
  { id: 'agen', name: 'BSI Agen', fields: [['Nama usaha / agen', 'text', 'Contoh: Warung Makmur'], ['Jenis aktivitas', 'select', ['Akuisisi baru', 'Aktivasi']]] },
  { id: 'edc', name: 'EDC', fields: [['Nama merchant', 'text', 'Contoh: Resto Sejahtera'], ['Jenis aktivitas', 'select', ['Pemasangan baru', 'Aktivasi']]] },
  { id: 'tabungan', name: 'Tabungan', fields: [['Jenis tabungan', 'select', ['Wadiah', 'Mudharabah', 'Haji', 'Umroh']], ['Status CIF', 'select', ['New CIF', 'Existing CIF']], ['Nomor rekening', 'text', 'Masukkan nomor rekening'], ['Nama nasabah', 'text', 'Masukkan nama nasabah']] },
  { id: 'cicil', name: 'Cicil Emas', fields: [['Jenis aktivitas', 'select', ['Realisasi', 'Pengajuan']], ['Gramasi emas', 'number', 'Contoh: 5 gram'], ['Total outstanding', 'number', 'Contoh: 25000000']] }
];

export const PAGE_META = {
  dashboard: ['Dashboard saya', 'Aktivitas dan pencapaian Anda'],
  closing: ['Input closing', 'Catat closing baru'],
  ranking: ['Ranking tim', 'Posisi closing seluruh anggota tim'],
  visits: ['Dokumentasi kunjungan', 'Catatan aktivitas lapangan'],
  history: ['Riwayat laporan', 'Data closing Anda'],
  supervisor: ['Dashboard supervisor', 'Performa dan aktivitas seluruh tim'],
  admin: ['Admin overview', 'User terdaftar dan role akses tim']
};

export function isoToday(date = new Date()) { return date.toLocaleDateString('en-CA'); }
export function currentMonth(date = new Date()) { return isoToday(date).slice(0, 7); }
export function monthStart(month) { return `${month || currentMonth()}-01`; }
export function monthEnd(month) {
  const [year, monthNumber] = String(month || currentMonth()).split('-').map(Number);
  return new Date(Date.UTC(year, monthNumber, 0)).toISOString().slice(0, 10);
}
export function formatMonth(month) {
  return new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric' }).format(new Date(`${month || currentMonth()}-01T12:00:00`));
}
export function formatDate(value) {
  return new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(`${value}T12:00:00`));
}
export function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);
}
export function normalizeNip(value) { return String(value || '').trim().toUpperCase(); }
export function nipToEmail(nip) { return `${normalizeNip(nip).toLowerCase()}@nip.tbr.local`; }
export function normalizeClosing(row, staffName = '', includeStaff = false) {
  return {
    id: row.id,
    userId: row.user_id,
    rawDate: row.closing_date,
    date: formatDate(row.closing_date),
    staffName,
    product: row.product,
    activity: row.activity || '',
    notes: row.notes || '',
    detail: [includeStaff ? staffName : '', row.activity, row.notes].filter(Boolean).join(' Â· '),
    qty: Number(row.quantity) || 0
  };
}
export function rankingPeriodBounds(month, period, today = isoToday()) {
  const startOfMonth = monthStart(month);
  const endOfMonth = monthEnd(month);
  const anchor = today >= startOfMonth && today <= endOfMonth ? today : endOfMonth;
  if (period === 'daily') return [anchor, anchor];
  if (period === 'weekly') {
    const date = new Date(`${anchor}T12:00:00`);
    const day = date.getDay() || 7;
    date.setDate(date.getDate() - day + 1);
    const start = isoToday(date);
    const end = isoToday(new Date(date.getTime() + 6 * 86400000));
    return [start < startOfMonth ? startOfMonth : start, end > endOfMonth ? endOfMonth : end];
  }
  return [startOfMonth, endOfMonth];
}
export function filterHistoryRecords(records, filters, query, isSupervisor) {
  const search = String(query || '').toLowerCase();
  return records.filter(row => {
    if (isSupervisor && !row.staffName) return false;
    const searchable = `${row.staffName || ''} ${row.product || ''} ${row.detail || ''}`.toLowerCase();
    return searchable.includes(search)
      && (!filters.date || row.rawDate === filters.date)
      && (!filters.staff || row.staffName === filters.staff)
      && (!filters.product || row.product === filters.product)
      && (!filters.activity || String(row.detail).toLowerCase().includes(filters.activity.toLowerCase()))
      && (!filters.qty || String(row.qty) === filters.qty)
      && (!filters.status || filters.status === 'Tersimpan');
  });
}
export function productTotals(records, products = PRODUCTS) {
  return products.map(product => ({
    name: product.name,
    total: records.filter(row => row.product === product.name).reduce((sum, row) => sum + Number(row.qty || 0), 0)
  }));
}

