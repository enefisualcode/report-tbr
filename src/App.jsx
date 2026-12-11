import { AppProvider, useApp } from './state/AppContext.jsx';
import AuthScreen from './components/AuthScreen.jsx';
import { MobileNav, Sidebar, Topbar } from './components/Shell.jsx';
import { Lightbox, Skeleton, ToastHost } from './components/ui.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Closing from './pages/Closing.jsx';
import Ranking from './pages/Ranking.jsx';
import Visits from './pages/Visits.jsx';
import History from './pages/History.jsx';
import Supervisor from './pages/Supervisor.jsx';
import Admin from './pages/Admin.jsx';

const PAGES = { dashboard: Dashboard, closing: Closing, ranking: Ranking, visits: Visits, history: History, supervisor: Supervisor, admin: Admin };

function Main() {
  const { page, editingClosing, dataReady } = useApp();
  const Page = PAGES[page] || Dashboard;
  return (
    <div className="app-shell">
      <Sidebar />
      <main className="main">
        <Topbar editing={Boolean(editingClosing) && page === 'closing'} />
        <section key={page} className="page active page-enter">
          {dataReady ? <Page /> : <><Skeleton lines={1} height={140} /><Skeleton lines={3} height={84} /></>}
        </section>
      </main>
    </div>
  );
}

function Root() {
  const { authReady, user, toasts, dismissToast, lightbox, closeLightbox, loading } = useApp();
  return (
    <>
      <div className={`top-loader${loading ? ' active' : ''}`} aria-hidden="true" />
      {!authReady ? <div className="boot-screen"><img src="assets/bsi-mark.png" alt="BSI" /><span className="boot-spinner" /></div>
        : !user ? <AuthScreen /> : <><Main /><MobileNav /></>}
      {lightbox && <Lightbox image={lightbox} onClose={closeLightbox} />}
      <ToastHost toasts={toasts} onDismiss={dismissToast} />
    </>
  );
}

export default function App() {
  return <AppProvider><Root /></AppProvider>;
}
