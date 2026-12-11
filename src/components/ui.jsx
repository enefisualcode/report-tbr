import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useCountUp } from '../hooks/useCountUp.js';

export function AnimatedNumber({ value, suffix = '' }) {
  const display = useCountUp(value);
  return <>{display}{suffix}</>;
}

/** Progress bar whose fill grows from 0 after mount (and on every change). */
export function Progress({ value, className = '' }) {
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const frame = requestAnimationFrame(() => setWidth(Math.max(0, Math.min(100, value || 0))));
    return () => cancelAnimationFrame(frame);
  }, [value]);
  return <div className={`progress ${className}`}><span style={{ width: `${width}%` }} /></div>;
}

export function Modal({ onClose, labelledBy, children, variant = '' }) {
  useEffect(() => {
    const onKey = event => { if (event.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = previous; };
  }, [onClose]);
  return createPortal(
    <div className={`modal ${variant}`}>
      <div className="modal-backdrop" onClick={onClose} />
      <section className="modal-panel" role="dialog" aria-modal="true" aria-labelledby={labelledBy}>
        <button className="modal-close" onClick={onClose} aria-label="Tutup">&times;</button>
        {children}
      </section>
    </div>,
    document.body
  );
}

export function Lightbox({ image, onClose }) {
  useEffect(() => {
    const onKey = event => { if (event.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);
  return createPortal(
    <div className="photo-lightbox">
      <div className="photo-lightbox-backdrop" onClick={onClose} />
      <section className="photo-lightbox-panel" role="dialog" aria-modal="true" aria-label="Pratinjau foto">
        <button className="photo-lightbox-close" type="button" onClick={onClose} aria-label="Tutup">&times;</button>
        <img src={image.src} alt={image.alt || 'Pratinjau foto'} />
      </section>
    </div>,
    document.body
  );
}

export function ToastHost({ toasts, onDismiss }) {
  return createPortal(
    <div className="toast-host" role="status" aria-live="polite">
      {toasts.map(toast => (
        <div key={toast.id} className={`toast ${toast.type}`} onClick={() => onDismiss(toast.id)}>
          <span className="toast-dot" aria-hidden="true" />{toast.message}
        </div>
      ))}
    </div>,
    document.body
  );
}

export function Empty({ children }) { return <p className="empty">{children}</p>; }

export function Avatar({ url, name, className = '' }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [url]);
  const letter = (name || 'S').trim().charAt(0).toUpperCase() || 'S';
  return <span className={className}>{url && !failed ? <img src={url} alt={`Foto profil ${name}`} loading="lazy" decoding="async" onError={() => setFailed(true)} /> : letter}</span>;
}

export function PasswordField({ id, value, onChange, autoComplete, minLength = 8 }) {
  const [shown, setShown] = useState(false);
  return (
    <span className="password-field">
      <input id={id} type={shown ? 'text' : 'password'} autoComplete={autoComplete} minLength={minLength} value={value} onChange={onChange} required />
      <button type="button" onClick={() => setShown(v => !v)} aria-label="Tampilkan password">{shown ? 'Sembunyikan' : 'Lihat'}</button>
    </span>
  );
}

export function Skeleton({ lines = 3, height = 72 }) {
  return <div className="skeleton-stack" aria-hidden="true">{Array.from({ length: lines }, (_, index) => <div key={index} className="skeleton" style={{ height }} />)}</div>;
}
