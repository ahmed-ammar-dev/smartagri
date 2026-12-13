import { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  LuLayoutDashboard,
  LuMap,
  LuWallet,
  LuUser,
  LuShieldCheck,
  LuLogOut,
  LuMenu,
  LuX,
  LuPlus,
  LuSprout,
  LuWifi,
  LuWifiOff,
} from 'react-icons/lu';
import { useAuth } from '../../context/AuthContext';

const baseMenuItems = [
  { path: '/dashboard', label: 'Tableau de bord', icon: LuLayoutDashboard },
  { path: '/parcelles', label: 'Mes Parcelles', icon: LuMap },
  { path: '/finances', label: 'Finances', icon: LuWallet },
  { path: '/profile', label: 'Mon Profil', icon: LuUser },
];

export default function Layout({ children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isOnline, setIsOnline] = useState(typeof navigator !== 'undefined' ? navigator.onLine : true);
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const menuItems = user?.role === 'admin'
    ? [...baseMenuItems, { path: '/admin', label: 'Administration', icon: LuShieldCheck }]
    : baseMenuItems;

  const firstName = user?.nom?.split(' ')[0] || 'Agriculteur';
  const todayFormatted = new Date().toLocaleDateString('fr-FR', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  return (
    <div className="flex h-screen bg-[#F7F8F5] text-[#0F172A]">
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/40 backdrop-blur-[2px] lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-[260px] bg-white border-r border-slate-200/80 flex flex-col justify-between transform transition-transform duration-300 lg:relative lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex flex-col min-h-0 flex-1">
          {/* Brand Header */}
          <div className="px-5 py-5 flex items-center justify-between border-b border-slate-100">
            <Link to="/dashboard" className="flex items-center gap-3 group">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#166534] to-[#059669] flex items-center justify-center text-white shadow-sm">
                <LuSprout className="w-5 h-5" />
              </div>
              <div className="flex flex-col">
                <span className="font-display text-base font-bold text-[#166534] tracking-tight leading-none">
                  SmartAgri
                </span>
                <span className="text-[11px] font-medium text-slate-500 mt-1">
                  Carnet Numérique
                </span>
              </div>
            </Link>
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 bg-slate-100 text-slate-600 text-[11px] font-semibold rounded-md border border-slate-200/70">
                v2.4
              </span>
              <button
                onClick={() => setSidebarOpen(false)}
                className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
                aria-label="Fermer le menu"
              >
                <LuX className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Navigation */}
          <nav className="flex-1 px-3 py-5 space-y-1 overflow-y-auto">
            {menuItems.map((item) => {
              const Icon = item.icon;
              const isActive =
                location.pathname === item.path ||
                location.pathname.startsWith(item.path + '/');
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={() => setSidebarOpen(false)}
                  className={`flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm transition-all duration-150 ${
                    isActive
                      ? 'bg-[#DCFCE7] text-[#15803D] font-semibold border-l-4 border-[#15803D] shadow-xs'
                      : 'text-slate-600 font-medium hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  <Icon className={`w-[18px] h-[18px] shrink-0 ${isActive ? 'text-[#15803D]' : 'text-slate-400'}`} />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        {/* User Footer */}
        <div className="p-4 border-t border-slate-200/80 bg-[#FAFAF8]">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-9 h-9 rounded-full bg-[#DCFCE7] text-[#166534] ring-2 ring-[#166534]/15 flex items-center justify-center font-display font-bold text-sm shrink-0">
              {user?.nom?.charAt(0)?.toUpperCase() || 'U'}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-1.5">
                <p className="text-sm font-semibold text-slate-900 truncate">
                  {user?.nom || 'Utilisateur'}
                </p>
                {user?.role === 'admin' && (
                  <span className="px-1.5 py-0.5 bg-purple-100 text-purple-700 text-[10px] font-semibold rounded-full">
                    Admin
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 truncate">{user?.email}</p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold text-red-600 bg-white hover:bg-red-50 border border-red-200/80 transition-colors"
          >
            <LuLogOut className="w-4 h-4" />
            <span>Déconnexion</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <header className="h-16 bg-white/90 backdrop-blur-md border-b border-slate-200/80 px-4 lg:px-8 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
              aria-label="Ouvrir le menu"
            >
              <LuMenu className="w-5 h-5" />
            </button>
            <div className="flex flex-col min-w-0">
              <span className="font-display text-sm sm:text-base font-bold text-slate-900 truncate">
                Bonjour, {firstName}
              </span>
              <span className="text-xs text-slate-500 capitalize truncate">
                {todayFormatted}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {/* Offline / Online PWA Pill */}
            <div
              className={`hidden md:flex items-center gap-2 px-3 py-1.5 rounded-full border text-xs font-medium ${
                isOnline
                  ? 'bg-[#ECFDF5] border-[#A7F3D0] text-[#065F46]'
                  : 'bg-amber-50 border-amber-200 text-amber-800'
              }`}
            >
              {isOnline ? (
                <>
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#10B981] opacity-75" />
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-[#10B981]" />
                  </span>
                  <LuWifi className="w-3.5 h-3.5" />
                  <span>Mode hors-ligne prêt</span>
                </>
              ) : (
                <>
                  <LuWifiOff className="w-3.5 h-3.5" />
                  <span>Hors ligne (Sync en attente)</span>
                </>
              )}
            </div>

            <Link
              to="/parcelles"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#166534] hover:bg-[#15803D] text-white text-xs sm:text-sm font-semibold shadow-xs transition-all active:scale-[0.99]"
            >
              <LuPlus className="w-4 h-4" />
              <span className="hidden sm:inline">Nouvelle Parcelle</span>
              <span className="sm:hidden">Parcelle</span>
            </Link>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
          <div className="max-w-7xl mx-auto">{children}</div>
        </main>
      </div>
    </div>
  );
}
