import { useMemo, useState } from 'react';
import { useApp } from '../state/AppContext.jsx';
import { PRODUCTS, filterHistoryRecords } from '../lib/utils.js';
import { roleStatus } from '../components/Shell.jsx';

function ProfileCard() {
  const { profile, user, changeAvatar, notify, openLightbox } = useApp();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const name = profile?.full_name || profile?.nip || 'Staff';
  const letter = name.trim().charAt(0).toUpperCase() || 'S';
  const onChange = async event => {
    const file = event.target.files[0];
    const input = event.target;
    if (!file) return;
    setBusy(true);
    try { await changeAvatar(file); setFailed(false); notify('Foto profil berhasil diperbarui.'); }
    catch (error) { notify(error.message, 'error'); }
    finally { setBusy(false); input.value = ''; }
  };
  return (
    <article className="card history-profile-card">
      <div className="history-profile-photo">
        {profile?.avatarUrl && !failed ? <img className="zoomable-photo" src={profile.avatarUrl} alt="Foto profil" onError={() => setFailed(true)} onClick={() => openLightbox(profile.avatarUrl, `Foto profil ${name}`)} /> : <span>{letter}</span>}
      </div>
      <div className="history-profile-copy">
        <p className="eyebrow">Profil staff</p>
        <h2>{name}</h2>
        <p>{profile?.nip || 'NIP belum tersedia'} &middot; {roleStatus(profile).label}</p>
      </div>
      <label className="button secondary profile-upload-button">{busy ? 'Mengunggah…' : 'Ganti foto'}<input type="file" accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp" hidden disabled={busy || !user} onChange={onChange} /></label>
    </article>
  );
}

export default function History() {
  const { records, ranking, role, startEdit, removeClosing, notify } = useApp();
  const isSupervisor = role === 'supervisor';
  const [query, setQuery] = useState('');
  const [filters, setFilters] = useState({ date: '', staff: '', product: '', activity: '', qty: '', status: '' });
  const [removing, setRemoving] = useState(null);
  const rows = useMemo(() => filterHistoryRecords(records, filters, query, isSupervisor), [records, filters, query, isSupervisor]);
  const staffOptions = [...new Set(ranking.map(row => row.name))].sort((a, b) => a.localeCompare(b, 'id'));
  const productOptions = [...new Set([...PRODUCTS.map(product => product.name), ...records.map(row => row.product)])].sort((a, b) => a.localeCompare(b, 'id'));
  const set = key => event => setFilters(current => ({ ...current, [key]: event.target.value }));
  const text = (key, type = 'text', placeholder = 'Filter') => <input className="history-filter" type={type} placeholder={placeholder} value={filters[key]} onChange={set(key)} />;
  const select = (key, placeholder, values) => <select className="history-filter" value={filters[key]} onChange={set(key)}><option value="">{placeholder}</option>{values.map(value => <option key={value} value={value}>{value}</option>)}</select>;
  const status = <select className="history-filter" value={filters.status} onChange={set('status')}><option value="">Semua</option><option value="Tersimpan">Tersimpan</option></select>;

  const remove = async row => {
    if (!window.confirm(`Hapus input closing ${row.product} tanggal ${row.date}? Data yang dihapus tidak dapat dipulihkan.`)) return;
    setRemoving(row.id);
    try { await removeClosing(row.id); notify('Input closing berhasil dihapus.'); }
    catch (error) { notify(`Gagal menghapus: ${error.message}`, 'error'); }
    finally { setRemoving(null); }
  };

  return (
    <>
      <ProfileCard />
      <article className="card">
        <div className="card-head history-head"><div><h2>Riwayat closing</h2></div><input className="search" placeholder="Cari produk atau merchant" value={query} onChange={e => setQuery(e.target.value)} /></div>
        <div className="table-wrap">
          <table>
            <thead>
              {isSupervisor ? (
                <>
                  <tr><th>Tanggal</th><th>Nama TBR Staff</th><th>Produk</th><th>Aktivitas</th><th>Jumlah</th><th>Status</th></tr>
                  <tr className="history-filter-row"><th>{text('date', 'date', '')}</th><th>{select('staff', 'Semua staff', staffOptions)}</th><th>{select('product', 'Semua produk', productOptions)}</th><th>{text('activity', 'text', 'Aktivitas')}</th><th>{text('qty', 'number', 'Jumlah')}</th><th>{status}</th></tr>
                </>
              ) : (
                <>
                  <tr><th>Tanggal</th><th>Produk</th><th>Aktivitas</th><th>Jumlah</th><th>Status</th><th>Aksi</th></tr>
                  <tr className="history-filter-row"><th>{text('date', 'date', '')}</th><th>{select('product', 'Semua produk', productOptions)}</th><th>{text('activity', 'text', 'Aktivitas')}</th><th>{text('qty', 'number', 'Jumlah')}</th><th>{status}</th><th></th></tr>
                </>
              )}
            </thead>
            <tbody>
              {rows.map(row => isSupervisor ? (
                <tr key={row.id}><td>{row.date}</td><td><strong>{row.staffName}</strong></td><td><span className="pill">{row.product}</span></td><td>{row.detail}</td><td><strong>{row.qty}</strong></td><td><span className="status">Tersimpan</span></td></tr>
              ) : (
                <tr key={row.id} className={removing === row.id ? 'row-removing' : ''}><td>{row.date}</td><td><span className="pill">{row.product}</span></td><td>{row.detail}</td><td><strong>{row.qty}</strong></td><td><span className="status">Tersimpan</span></td>
                  <td><div className="history-actions"><button className="edit-button" type="button" onClick={() => startEdit(row.id)}>Edit</button><button className="delete-button" type="button" disabled={removing === row.id} onClick={() => remove(row)}>{removing === row.id ? 'Menghapus…' : 'Hapus'}</button></div></td></tr>
              ))}
              {!rows.length && <tr><td colSpan={6}>Data tidak ditemukan.</td></tr>}
            </tbody>
          </table>
        </div>
      </article>
    </>
  );
}
