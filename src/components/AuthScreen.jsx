import { useState } from 'react';
import { useApp } from '../state/AppContext.jsx';
import { PasswordField } from './ui.jsx';

export default function AuthScreen() {
  const { signIn, signUp, configured } = useApp();
  const [tab, setTab] = useState('signin');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null);
  const [login, setLogin] = useState({ nip: '', password: '' });
  const [signup, setSignup] = useState({ fullName: '', nip: '', password: '', requestedRole: 'staff' });

  const switchTab = next => { setTab(next); setMessage(null); };
  const submitLogin = async event => {
    event.preventDefault();
    setBusy(true);
    setMessage({ text: 'Memeriksa akun…' });
    try { await signIn(login.nip, login.password); }
    catch (error) { setMessage({ text: `Gagal masuk: ${error.message}`, error: true }); }
    finally { setBusy(false); }
  };
  const submitSignup = async event => {
    event.preventDefault();
    setBusy(true);
    setMessage(null);
    try {
      await signUp(signup);
      setSignup({ fullName: '', nip: '', password: '', requestedRole: 'staff' });
      setLogin({ nip: '', password: '' });
      setTab('signin');
      setMessage({ text: 'Pendaftaran berhasil. Silakan masuk dengan NIP dan password Anda.' });
    } catch (error) { setMessage({ text: error.message, error: true }); }
    finally { setBusy(false); }
  };
  const note = message && <p className={`message${message.error ? ' error' : ''}`}>{message.text}</p>;

  return (
    <section className="auth-screen">
      <div className="auth-card">
        <div className="auth-intro">
          <span className="brand-mark brand-logo"><img src="assets/bsi-mark.png" alt="BSI" width="320" height="142" decoding="async" /></span>
          <p className="eyebrow">BSI area Jakarta Saharjo</p>
          <h1>TBR Performance</h1>
          <p>Catat closing, dokumentasi kunjungan, dan pantau performa tim dalam satu aplikasi</p>
        </div>
        <div className="auth-form-panel">
          <div className="auth-tabs" role="tablist">
            <button className={tab === 'signin' ? 'active' : ''} type="button" role="tab" aria-selected={tab === 'signin'} onClick={() => switchTab('signin')}>Sign In</button>
            <button className={tab === 'signup' ? 'active' : ''} type="button" role="tab" aria-selected={tab === 'signup'} onClick={() => switchTab('signup')}>Sign Up</button>
          </div>
          {tab === 'signin' ? (
            <form key="signin" className="auth-form-enter" onSubmit={submitLogin} noValidate>
              <p>Masuk dengan NIP dan password</p>
              <label>NIP<input type="text" autoComplete="username" placeholder="Contoh: TAD25011113911" maxLength={50} value={login.nip} onChange={e => setLogin({ ...login, nip: e.target.value })} required /></label>
              <label>Password<PasswordField id="loginPassword" autoComplete="current-password" minLength={6} value={login.password} onChange={e => setLogin({ ...login, password: e.target.value })} /></label>
              <button className="button primary full" type="submit" disabled={busy || !configured}>{busy ? 'Memproses…' : 'Masuk'}</button>
              {note}
            </form>
          ) : (
            <form key="signup" className="auth-form-enter" onSubmit={submitSignup} noValidate>
              <p>Daftar akun baru dengan NIP</p>
              <label>Nama lengkap<input type="text" autoComplete="name" placeholder="Contoh: Budi Santoso" minLength={2} value={signup.fullName} onChange={e => setSignup({ ...signup, fullName: e.target.value })} required /></label>
              <label>NIP<input type="text" autoComplete="username" placeholder="Contoh: TAD25011113911" maxLength={50} value={signup.nip} onChange={e => setSignup({ ...signup, nip: e.target.value })} required /><small className="field-hint">Gunakan minimal 3 karakter tanpa spasi.</small></label>
              <label>Password<PasswordField id="signupPassword" autoComplete="new-password" value={signup.password} onChange={e => setSignup({ ...signup, password: e.target.value })} /></label>
              <label>Jabatan<select value={signup.requestedRole} onChange={e => setSignup({ ...signup, requestedRole: e.target.value })} required><option value="staff">TBR Staff</option><option value="supervisor">TBR Supervisor</option></select></label>
              <button className="button primary full" type="submit" disabled={busy || !configured}>{busy ? 'Memproses…' : 'Daftar'}</button>
              {note}
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
