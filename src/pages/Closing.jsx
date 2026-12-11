import { useEffect, useMemo, useState } from 'react';
import { useApp } from '../state/AppContext.jsx';
import { PRODUCTS, isoToday } from '../lib/utils.js';

function buildInitial(product, editing) {
  const values = { date: isoToday(), qty: '1', notes: '' };
  product.fields.forEach((_, index) => { values[`f${index}`] = ''; });
  if (editing) {
    values.date = editing.closing_date || '';
    values.qty = String(editing.quantity || '');
    values.notes = editing.notes || '';
    const activity = String(editing.activity || '').split(' · ');
    product.fields.forEach((_, index) => {
      const activityIndex = product.id === 'cicil' ? index - 1 : index;
      values[`f${index}`] = activity[activityIndex] || '';
    });
  }
  return values;
}

export default function Closing() {
  const { editingClosing, saveClosing, cancelEdit, notify, navigate } = useApp();
  const editing = Boolean(editingClosing);
  const [productId, setProductId] = useState('qris');
  const product = PRODUCTS.find(item => (editing ? item.name === editingClosing.product : item.id === productId)) || PRODUCTS[0];
  const [values, setValues] = useState(() => buildInitial(product, editingClosing));
  const [busy, setBusy] = useState(false);
  const editKey = editingClosing?.id || '';

  useEffect(() => { setValues(buildInitial(product, editingClosing)); }, [product.id, editKey]); // eslint-disable-line react-hooks/exhaustive-deps
  const set = (name, value) => setValues(current => ({ ...current, [name]: value }));
  const reset = () => setValues(buildInitial(product, null));

  const fields = useMemo(() => product.fields.map((field, index) => {
    const [label, type, options] = field;
    const optional = (product.id === 'tabungan' && ['Nomor rekening', 'Nama nasabah'].includes(label)) || ((product.id === 'qris' || product.id === 'agen') && index === 0);
    const className = product.id === 'tabungan' ? 'tabungan-field' : label.startsWith('Nama') ? 'wide' : '';
    return { label, type, options, optional, className, index, hidden: product.id === 'cicil' && index === 0 };
  }), [product]);

  const submit = async event => {
    event.preventDefault();
    setBusy(true);
    try {
      const wasEditing = await saveClosing(values, product);
      notify(wasEditing ? 'Closing berhasil diperbarui.' : 'Closing berhasil disimpan.');
      if (wasEditing) navigate('history'); else reset();
    } catch (error) { notify(`Gagal menyimpan: ${error.message}`, 'error'); }
    finally { setBusy(false); }
  };
  const cancel = () => {
    if (editing) { cancelEdit(); navigate('history'); } else reset();
  };
  const baseClass = product.id === 'cicil' ? 'wide' : '';

  return (
    <>
      <div className="section-heading closing-heading"><div><h2>Produk closing</h2><p>Pilih produk yang akan dicatat</p></div></div>
      {editing && <div className="closing-edit-summary"><span>Data sebelumnya</span><strong>{product.name}</strong><small>Produk dikunci saat mengedit. Batalkan edit untuk membuat input closing baru.</small></div>}
      {!editing && (
        <label className="product-select-label"><span>Pilih produk</span>
          <select className="product-select" value={productId} onChange={event => setProductId(event.target.value)}>{PRODUCTS.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select>
        </label>
      )}
      <form id="closingForm" className="card form-card" onSubmit={submit}>
        <div className="card-head closing-card-head"><div><h2>{editing ? `Edit data ${product.name}` : `Detail ${product.name}`}</h2><p>{editing ? 'Perbarui data yang sebelumnya sudah disimpan.' : 'Lengkapi informasi closing di bawah ini.'}</p></div><span id="closingModePill" className="pill">{editing ? 'Mode edit' : 'Input manual'}</span></div>
        <div key={product.id} className="form-grid field-enter">
          <label className={baseClass}>Tanggal closing<input type="date" value={values.date} onChange={e => set('date', e.target.value)} required /></label>
          <label className={baseClass}>Jumlah closing<input type="number" min="1" max="100" value={values.qty} onChange={e => set('qty', e.target.value)} required /></label>
          {fields.filter(field => !field.hidden).map(field => (
            <label key={field.index} className={field.className}>{field.optional ? `${field.label} (opsional)` : field.label}
              {field.type === 'select'
                ? <select value={values[`f${field.index}`]} onChange={e => set(`f${field.index}`, e.target.value)} required><option value="">Pilih opsi</option>{field.options.map(option => <option key={option}>{option}</option>)}</select>
                : <input type={field.type} min={field.type === 'number' ? 0 : undefined} step={field.type === 'number' ? 'any' : undefined} placeholder={field.options} value={values[`f${field.index}`]} onChange={e => set(`f${field.index}`, e.target.value)} required={!field.optional} />}
            </label>
          ))}
          <label className="wide">Keterangan tambahan<textarea placeholder="Catatan opsional" value={values.notes} onChange={e => set('notes', e.target.value)} /></label>
        </div>
        <div className="form-actions"><button type="button" className="button secondary" onClick={cancel}>{editing ? 'Batal edit' : 'Reset'}</button><button className="button primary" type="submit" disabled={busy}>{busy ? 'Menyimpan…' : editing ? 'Simpan perubahan' : 'Simpan closing'}</button></div>
      </form>
    </>
  );
}
