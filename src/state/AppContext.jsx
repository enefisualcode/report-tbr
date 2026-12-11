import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { client, configured } from '../lib/supabase.js';
import * as services from '../lib/services.js';
import { PAGE_META, PRODUCTS, currentMonth, isoToday, monthEnd, monthStart, nipToEmail, normalizeNip, rankingPeriodBounds, productTotals } from '../lib/utils.js';

const AppContext = createContext(null);
export const useApp = () => useContext(AppContext);

export function allowedPage(page, role) {
  if (role === 'admin') return 'admin';
  if (role === 'supervisor' && ['dashboard', 'closing'].includes(page)) return 'supervisor';
  if (role !== 'supervisor' && role !== 'admin' && page === 'supervisor') return 'dashboard';
  if (role !== 'admin' && page === 'admin') return 'dashboard';
  return PAGE_META[page] ? page : 'dashboard';
}

function pageFromHash() {
  const target = window.location.hash.slice(1);
  return PAGE_META[target] ? target : 'dashboard';
}

export function AppProvider({ children }) {
  const [authReady, setAuthReady] = useState(!configured);
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [records, setRecords] = useState([]);
  const [visits, setVisits] = useState([]);
  const [ranking, setRanking] = useState([]);
  const [adminUsers, setAdminUsers] = useState([]);
  const [month, setMonthState] = useState(currentMonth());
  const [periodScope, setPeriodScope] = useState('month');
  const [rawPage, setRawPage] = useState(pageFromHash);
  const [chartStaffRaw, setChartStaff] = useState('');
  const [rankingPeriod, setRankingPeriod] = useState('monthly');
  const [periodRankingRows, setPeriodRankingRows] = useState(null);
  const [editingClosing, setEditingClosing] = useState(null);
  const [loading, setLoading] = useState(false);
  const [dataReady, setDataReady] = useState(false);
  const [toasts, setToasts] = useState([]);
  const [lightbox, setLightbox] = useState(null);

  const role = profile?.role || 'staff';
  const page = allowedPage(rawPage, role);
  const live = useRef({});
  live.current = { user, profile, role, month, rankingPeriod };
  const registering = useRef(false);
  const loadedUser = useRef('');
  const loadingUser = useRef(null);
  const toastId = useRef(0);
  const editingClosingRef = useRef(null);

  const dismissToast = useCallback(id => setToasts(items => items.filter(item => item.id !== id)), []);
  const notify = useCallback((message, type = 'success') => {
    const id = ++toastId.current;
    setToasts(items => [...items.slice(-3), { id, message, type }]);
    setTimeout(() => dismissToast(id), type === 'error' ? 6000 : 3800);
  }, [dismissToast]);

  const navigate = useCallback(next => {
    const target = allowedPage(next, live.current.role);
    setRawPage(target);
    if (window.location.hash.slice(1) !== target) window.location.hash = target;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    const onHash = () => setRawPage(pageFromHash());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  useEffect(() => { document.body.classList.toggle('loading', loading); }, [loading]);
  useEffect(() => { document.body.classList.toggle('supervisor-mode', role === 'supervisor'); }, [role]);
  useEffect(() => { document.body.classList.toggle('editing-closing', Boolean(editingClosing)); }, [editingClosing]);

  const applyData = useCallback(data => {
    setRecords(data.records);
    setVisits(data.visits);
    setRanking(data.ranking);
    setPeriodRankingRows(null);
  }, []);

  const loadMonth = useCallback(async (nextMonth, initialLoad = false, ctx = live.current) => {
    setMonthState(nextMonth);
    setPeriodScope('month');
    setLoading(true);
    try {
      applyData(await services.fetchMonthData(nextMonth, ctx.user.id, ctx.profile, ctx.role, initialLoad));
    } finally { setLoading(false); }
  }, [applyData]);

  const loadAllTime = useCallback(async () => {
    const ctx = live.current;
    setPeriodScope('all');
    setLoading(true);
    try {
      applyData(await services.fetchAllTimeData(ctx.user.id, ctx.profile, ctx.role));
    } finally { setLoading(false); }
  }, [applyData]);

  const loadApplicationData = useCallback(async sessionUser => {
    setLoading(true);
    try {
      const nextProfile = await services.fetchOwnProfile(sessionUser.id);
      nextProfile.avatarUrl = await services.signedAvatar(nextProfile.avatar_path);
      setProfile(nextProfile);
      live.current = { ...live.current, user: sessionUser, profile: nextProfile, role: nextProfile.role };
      if (nextProfile.role === 'admin') setAdminUsers(await services.fetchAdminUsers());
      await loadMonth(live.current.month, true, live.current);
      setDataReady(true);
    } finally { setLoading(false); }
  }, [loadMonth]);

  const handleSession = useCallback(async session => {
    const sessionUser = session?.user || null;
    setUser(sessionUser);
    setAuthReady(true);
    if (!sessionUser) {
      loadedUser.current = '';
      loadingUser.current = null;
      setProfile(null); setRecords([]); setVisits([]); setRanking([]); setDataReady(false);
      return;
    }
    if (sessionUser.id === loadedUser.current) return;
    if (loadingUser.current) return loadingUser.current;
    loadingUser.current = loadApplicationData(sessionUser);
    try {
      await loadingUser.current;
      loadedUser.current = sessionUser.id;
    } catch (error) {
      notify(`Gagal memuat data: ${error.message}`, 'error');
      await client.auth.signOut();
    } finally { loadingUser.current = null; setLoading(false); }
  }, [loadApplicationData, notify]);

  useEffect(() => {
    if (!configured) return undefined;
    const { data } = client.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_IN' && registering.current) return;
      setTimeout(() => handleSession(session), 0);
    });
    client.auth.getSession().then(({ data: result }) => handleSession(result.session));
    return () => data.subscription.unsubscribe();
  }, [handleSession]);

  const actions = useMemo(() => ({
    async signIn(nipInput, password) {
      const nip = normalizeNip(nipInput);
      if (!client) throw new Error('Supabase belum terhubung. Periksa config.js.');
      if (nip.length < 3) throw new Error('Masukkan NIP yang valid.');
      if (password.length < 8) throw new Error('Password minimal 8 karakter.');
      const lookup = await client.rpc('login_email_by_nip', { input_nip: nip });
      if (lookup.error || !lookup.data) throw new Error('NIP atau password tidak valid.');
      const result = await client.auth.signInWithPassword({ email: lookup.data, password });
      if (result.error) throw result.error;
    },
    async signUp({ fullName, nip: nipInput, password, requestedRole }) {
      const nip = normalizeNip(nipInput);
      if (!client) throw new Error('Supabase belum terhubung. Periksa config.js.');
      if (fullName.trim().length < 2 || nip.length < 3 || /\s/.test(nip) || password.length < 8) throw new Error('Periksa nama, NIP tanpa spasi, dan password minimal 8 karakter.');
      registering.current = true;
      try {
        const result = await client.auth.signUp({ email: nipToEmail(nip), password, options: { data: { nip, full_name: fullName.trim(), requested_role: requestedRole } } });
        if (result.error) throw new Error(result.error.message.toLowerCase().includes('already') ? 'NIP sudah terdaftar.' : `Pendaftaran gagal: ${result.error.message}`);
        if (result.data.session) await client.auth.signOut();
      } finally { registering.current = false; }
    },
    signOut: () => client?.auth.signOut(),
    setChartStaff,
    async changeMonth(next) {
      if (!next) return;
      try { await loadMonth(next); } catch (error) { notify(`Gagal memuat periode: ${error.message}`, 'error'); }
    },
    async changeScope(scope) {
      try { if (scope === 'all') await loadAllTime(); else await loadMonth(live.current.month); }
      catch (error) { notify(`Gagal memuat periode: ${error.message}`, 'error'); }
    },
    async changeRankingPeriod(period) {
      setRankingPeriod(period);
      setPeriodRankingRows(null);
      if (period === 'monthly') return;
      const [start, end] = rankingPeriodBounds(live.current.month, period);
      try {
        const rows = await services.fetchRankingPeriod(start, end, live.current.user?.id, live.current.profile);
        if (live.current.rankingPeriod === period) setPeriodRankingRows(rows);
      } catch (error) { console.error('Gagal memuat ranking periode:', error); }
    },
    async saveClosing(values, product) {
      const { user: me, month: activeMonth } = live.current;
      if (live.current.role === 'supervisor') throw new Error('Akun supervisor hanya dapat memonitor data staff.');
      const payload = services.closingPayload(new Map(Object.entries(values)), product);
      const editing = editingClosingRef.current;
      if (editing) await services.updateClosing(editing.id, me.id, payload);
      else await services.createClosing(me.id, payload);
      setEditingClosing(null);
      await loadMonth(activeMonth);
      return Boolean(editing);
    },
    async startEdit(id) {
      if (live.current.role === 'supervisor' || !live.current.user) return;
      try {
        const data = await services.getClosing(id, live.current.user.id);
        if (!PRODUCTS.find(item => item.name === data.product)) throw new Error('Produk closing tidak dikenali.');
        setEditingClosing(data);
        navigate('closing');
      } catch (error) { notify(error.message || 'Data closing tidak ditemukan atau tidak dapat diedit.', 'error'); }
    },
    cancelEdit: () => setEditingClosing(null),
    async removeClosing(id) {
      await services.deleteClosing(id, live.current.user.id);
      await loadMonth(live.current.month);
    },
    async addVisit(date, notes, file) {
      if (live.current.role === 'supervisor') throw new Error('Akun supervisor hanya dapat memonitor data staff.');
      const visit = await services.createVisit(live.current.user.id, date, notes, file);
      setVisits(items => [{ ...visit, staffName: live.current.profile?.full_name || '' }, ...items]);
      loadMonth(live.current.month).catch(error => console.warn('Penyegaran galeri gagal:', error));
    },
    async removeVisit(id, photoPath) {
      const storageError = await services.deleteVisit(id, photoPath);
      setVisits(items => items.filter(item => item.id !== id));
      return storageError;
    },
    async changeAvatar(file) {
      const { user: me, profile: current } = live.current;
      await services.updateAvatar(me.id, current.avatar_path, file);
      await loadApplicationData(me);
    },
    async approveUser(userId) {
      await services.approveSupervisor(userId);
      setAdminUsers(await services.fetchAdminUsers());
    },
    exportExcel: (start, end) => services.exportSupervisorData(start, end),
    fetchStaffBreakdown: staffId => services.fetchStaffBreakdown(staffId, monthStart(live.current.month), monthEnd(live.current.month)),
    openLightbox: (src, alt) => setLightbox({ src, alt }),
    closeLightbox: () => setLightbox(null)
  }), [loadMonth, loadAllTime, loadApplicationData, navigate, notify]);
  editingClosingRef.current = editingClosing;

  const chartStaff = useMemo(() => {
    const options = role === 'supervisor' ? ranking : [{ userId: user?.id }];
    if (role === 'supervisor' && chartStaffRaw === 'all') return 'all';
    return options.some(row => row.userId === chartStaffRaw) ? chartStaffRaw : (options[0]?.userId || user?.id || '');
  }, [role, ranking, user, chartStaffRaw]);

  const value = {
    configured, authReady, user, profile, role, records, visits, ranking, adminUsers, month, periodScope, page, chartStaff,
    rankingPeriod, periodRankingRows, editingClosing, loading, dataReady, toasts, lightbox,
    today: isoToday(), navigate, notify, dismissToast, productTotals, ...actions
  };
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}
