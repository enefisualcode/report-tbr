import { useApp } from '../state/AppContext.jsx';
import { AnimatedNumber } from '../components/ui.jsx';

const roleLabel = role => ({ admin: 'Admin', supervisor: 'TBR Supervisor', staff: 'TBR Staff' })[role] || role;

export default function Admin() {
  const { adminUsers, profile } = useApp();
  return (
    <>
      <div className="hero"><div><span className="hero-label">Pusat administrasi &middot; {profile?.full_name || 'Admin'}</span><h2>Manajemen User TBR</h2><p>Akun TBR Staff dan TBR Supervisor dalam satu dashboard</p></div><div className="rank-card"><span>User aktif</span><strong><AnimatedNumber value={adminUsers.length} /></strong><small>akun terdaftar</small></div></div>
      <div className="metrics">
        <article className="card metric simple"><div><p>Total user</p><strong><AnimatedNumber value={adminUsers.length} /></strong><small>akun terdaftar</small></div></article>
        <article className="card metric simple"><div><p>TBR Staff</p><strong><AnimatedNumber value={adminUsers.filter(u => u.role === 'staff').length} /></strong><small>akun aktif</small></div></article>
        <article className="card metric simple"><div><p>TBR Supervisor</p><strong><AnimatedNumber value={adminUsers.filter(u => u.role === 'supervisor').length} /></strong><small>akses monitoring</small></div></article>
      </div>
      <div className="section-heading"><div><h2>Daftar akun TBR</h2><p>TBR Supervisor aktif otomatis saat pendaftaran, tanpa approval</p></div></div>
      <article className="card table-card"><div className="table-wrap"><table><thead><tr><th>Nama</th><th>NIP</th><th>Role aktif</th><th>Status</th></tr></thead>
        <tbody>
          {adminUsers.map(user => <tr key={user.id}><td><strong>{user.full_name}</strong><small>{user.area || ''}</small></td><td>{user.nip || '-'}</td><td>{roleLabel(user.role)}</td><td><span className="status-pill">Aktif</span></td></tr>)}
          {!adminUsers.length && <tr><td colSpan={4}>Belum ada user terdaftar.</td></tr>}
        </tbody></table></div></article>
    </>
  );
}
