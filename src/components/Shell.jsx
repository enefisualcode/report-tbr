import { useApp } from '../state/AppContext.jsx';
import { PAGE_META, formatMonth } from '../lib/utils.js';
import { NAV_ICONS, PinIcon } from './Icons.jsx';
import { Avatar } from './ui.jsx';

export function roleStatus(profile) {
  const pending = profile?.requested_role === 'supervisor' && profile?.role !== 'supervisor';
  const labels = { admin: 'Admin', supervisor: 'TBR Supervisor', staff: pending ? 'Supervisor · menunggu persetujuan' : 'TBR Staff' };
  return { pending, label: labels[profile?.role] || labels.staff };
}

function navItems(role) {
  if (role === 'admin') return [['admin', 'home', 'Overview']];
  const common = [['ranking', 'ranking', 'Ranking'], ['visits', 'visits', 'Kunjungan'], ['history', 'history', 'Riwayat']];
  if (role === 'supervisor') return [['supervisor', 'home', 'Overview'], ...common];
  return [['dashboard', 'home', 'Beranda'], ['closing', 'closing', 'Closing'], ...common];
}

function NavButtons({ className }) {
  const { role, page, navigate } = useApp();
  return (
    <nav className={className} aria-label="Navigasi">
      {navItems(role).map(([id, icon, label]) => {
        const Icon = NAV_ICONS[icon];
        return <button key={id} className={page === id ? 'active' : ''} onClick={() => navigate(id)}><span className="nav-icon"><Icon /></span><span className="nav-label">{label}</span></button>;
      })}
    </nav>
  );
}

export function Sidebar() {
  const { profile, navigate } = useApp();
  return (
    <aside className="sidebar">
      <a className="brand" href="#dashboard" aria-label="TBR Performance" onClick={() => navigate('dashboard')}>
        <span className="brand-mark brand-logo"><img src="assets/bsi-mark.png" alt="BSI" width="320" height="142" decoding="async" /></span>
        <span>TBR Performance<small>Activity tracker</small></span>
      </a>
      <NavButtons className="nav" />
      <div className="sidebar-footer">
        <label>Jabatan</label>
        <span className="role-badge">{roleStatus(profile).label}</span>
        <small>Data tersimpan di akun Anda</small>
      </div>
    </aside>
  );
}

export function MobileNav() {
  const { role } = useApp();
  return <NavButtons className={`mobile-nav${role === 'supervisor' ? ' supervisor-nav' : ''}`} />;
}

export function Topbar({ editing }) {
  const { page, role, profile, user, month, periodScope, changeMonth, changeScope, signOut, loading } = useApp();
  const meta = PAGE_META[page] || PAGE_META.dashboard;
  const title = editing ? 'Edit Closing' : meta[0];
  const subtitle = editing ? 'Perbarui data closing yang sudah tersimpan.' : role === 'supervisor' && page === 'visits' ? 'Dokumentasi kunjungan seluruh staff' : meta[1];
  const name = profile?.full_name || user?.email || 'Staff';
  return (
    <header className="topbar">
      <div>
        <p className="eyebrow"><span className="area-location-icon" aria-hidden="true"><PinIcon /></span>TBR area Jakarta Saharjo</p>
        <h1 key={title} className="title-enter">{title}</h1>
        <p key={subtitle} className="title-enter">{subtitle}</p>
      </div>
      <div className="topbar-actions">
        <label className="month-filter"><span className="month-filter-icon" aria-hidden="true"><img src="assets/calendar-check.png" alt="" /></span><span className="month-filter-label">Periode</span>
          <select aria-label="Cakupan waktu laporan" value={periodScope} disabled={loading} onChange={event => changeScope(event.target.value)}><option value="month">Bulanan</option><option value="all">All time</option></select>
          {periodScope !== 'all' && <input type="month" aria-label="Filter bulan laporan" value={month} disabled={loading} onChange={event => changeMonth(event.target.value)} />}
        </label>
        <div className="profile">
          <Avatar className="avatar" url={profile?.avatarUrl} name={name} />
          <div><strong>{name}</strong><small>{roleStatus(profile).label}</small></div>
          <button className="logout-button" type="button" onClick={signOut}>Keluar</button>
        </div>
      </div>
    </header>
  );
}

export const periodLabel = (periodScope, month) => (periodScope === 'all' ? 'All time' : formatMonth(month));
