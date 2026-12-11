import { useRef, useState } from 'react';
import { useApp } from '../state/AppContext.jsx';
import { isoToday } from '../lib/utils.js';
import { Modal } from '../components/ui.jsx';

export default function Visits() {
  const { visits, role, user, addVisit, removeVisit, notify, openLightbox } = useApp();
  const [date, setDate] = useState(isoToday());
  const [notes, setNotes] = useState('');
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [pending, setPending] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const fileInput = useRef(null);

  const submit = async event => {
    event.preventDefault();
    if (!file) return notify('Foto dokumentasi wajib diunggah sebelum disimpan.', 'error');
    setBusy(true);
    try {
      await addVisit(date, notes, file);
      setNotes(''); setFile(null); setDate(isoToday());
      if (fileInput.current) fileInput.current.value = '';
      notify('Dokumentasi dan foto berhasil disimpan.');
    } catch (error) { notify(error.message, 'error'); }
    finally { setBusy(false); }
  };
  const confirmDelete = async () => {
    const visit = pending;
    setPending(null);
    setDeleting(visit.id);
    try {
      const storageError = await removeVisit(visit.id, visit.photoPath);
      notify(storageError ? 'Dokumentasi berhasil dihapus, tetapi foto tidak dapat dibersihkan dari penyimpanan.' : 'Dokumentasi dan foto berhasil dihapus.');
    } catch (error) { notify(`Gagal menghapus dokumentasi: ${error.message}`, 'error'); }
    finally { setDeleting(null); }
  };

  return (
    <>
      <div className="content-grid">
        {role !== 'supervisor' && (
          <form className="card form-card" onSubmit={submit}>
            <div className="card-head"><div><h2>Tambah dokumentasi</h2></div></div>
            <div className="visit-meta-fields">
              <label>Tanggal<input type="date" value={date} onChange={e => setDate(e.target.value)} required /></label>
              <label>Foto dokumentasi<input ref={fileInput} type="file" accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp" onChange={e => setFile(e.target.files[0] || null)} required /><small className="field-hint">Wajib. JPG, PNG, atau WebP; foto besar dikompres otomatis</small></label>
            </div>
            <label>Keterangan<textarea placeholder="Hasil kunjungan secara singkat" value={notes} onChange={e => setNotes(e.target.value)} /></label>
            <button className="button primary full" type="submit" disabled={busy}>{busy ? 'Mengunggah…' : 'Simpan dokumentasi'}</button>
          </form>
        )}
        <article className="card"><div className="card-head"><div><h2>Kunjungan terbaru</h2></div></div>
          <div className="visit-gallery">
            {visits.map((visit, index) => (
              <div key={visit.id} className="visit-card stagger" style={{ '--i': index }}>
                <div className="visit-image">{visit.photo ? <img className="zoomable-photo" src={visit.photo} alt="Dokumentasi kunjungan" loading="lazy" decoding="async" onClick={() => openLightbox(visit.photo, 'Dokumentasi kunjungan')} /> : 'Tanpa foto'}</div>
                <div className="visit-card-content"><strong>{role === 'supervisor' && visit.staffName ? visit.staffName : 'Dokumentasi kunjungan'}</strong><small>{visit.date}</small><p>{visit.note}</p></div>
                {visit.userId === user?.id && <button className="visit-delete-button" type="button" disabled={deleting === visit.id} onClick={() => setPending(visit)} aria-label={`Hapus dokumentasi tanggal ${visit.date}`} title="Hapus dokumentasi">{deleting === visit.id ? '…' : <>&times;</>}</button>}
              </div>
            ))}
            {!visits.length && <p className="empty">Belum ada dokumentasi.</p>}
          </div>
        </article>
      </div>
      {pending && (
        <Modal onClose={() => setPending(null)} labelledBy="visitDeleteTitle" variant="visit-delete-dialog">
          <p className="eyebrow">Konfirmasi</p><h2 id="visitDeleteTitle">Hapus dokumentasi?</h2><p className="modal-subtitle">Foto dan data yang dihapus tidak dapat dipulihkan</p>
          <div className="visit-delete-actions"><button className="button secondary" type="button" onClick={() => setPending(null)}>Batal</button><button className="button danger" type="button" onClick={confirmDelete}>Hapus</button></div>
        </Modal>
      )}
    </>
  );
}
