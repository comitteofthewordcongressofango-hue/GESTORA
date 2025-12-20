import React, { useState, useRef, useEffect } from 'react';
import { NavLink, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Toast } from './ui/Toast';
import { 
  LayoutDashboard, 
  PieChart, 
  Target, 
  LogOut, 
  Menu, 
  Bell,
  Check,
  Info,
  ChevronRight,
  Settings,
  Calculator
} from 'lucide-react';
import { getAlerts, markAlertRead } from '../services/db';
import { Alert } from '../types';

const SidebarItem: React.FC<{ to: string; icon: React.ReactNode; label: string }> = ({ to, icon, label }) => (
  <NavLink
    to={to}
    className={({ isActive }) =>
      `flex items-center gap-3 px-5 py-3.5 rounded-2xl transition-all duration-300 font-medium group ${
        isActive
          ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-200 translate-x-1'
          : 'text-slate-500 hover:bg-white hover:text-indigo-600 hover:shadow-sm'
      }`
    }
  >
    {icon}
    <span className="tracking-wide">{label}</span>
  </NavLink>
);

export const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, logout, dataVersion, refreshData } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);
  
  // Notification State
  const [unreadAlerts, setUnreadAlerts] = React.useState<Alert[]>([]);
  const [isNotificationsOpen, setIsNotificationsOpen] = React.useState(false);
  const notificationRef = useRef<HTMLDivElement>(null);

  // Toast/Alarm State
  const [currentToast, setCurrentToast] = useState<Alert | null>(null);
  const previousAlertCount = useRef(0);

  React.useEffect(() => {
    if (user) {
        const alerts = getAlerts(user.id);
        const unread = alerts.filter(a => !a.read);
        
        // Alarm Logic (Toast)
        if (unread.length > previousAlertCount.current && unread.length > 0) {
            // Find the absolute newest one by date
            const newestAlert = unread[0]; 
            const alertTime = new Date(newestAlert.date).getTime();
            const now = new Date().getTime();
            
            // Only show toast if alert is recent (< 10 seconds)
            if (now - alertTime < 10000) {
                setCurrentToast(newestAlert);
            }
        }
        
        setUnreadAlerts(unread);
        previousAlertCount.current = unread.length;
    }
  }, [user, dataVersion, location.pathname]);

  // Close notifications when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (notificationRef.current && !notificationRef.current.contains(event.target as Node)) {
        setIsNotificationsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const handleMarkAsRead = (id: string, e: React.MouseEvent) => {
    e.stopPropagation(); 
    markAlertRead(id);
    refreshData(); // Critical: Force re-fetch of alerts to update UI
  };

  const handleMarkAllRead = () => {
      unreadAlerts.forEach(a => markAlertRead(a.id));
      refreshData();
  };
  
  const handleViewAllNotifications = () => {
      setIsNotificationsOpen(false);
      navigate('/notifications');
  };

  const handleNotificationClick = () => {
      navigate('/notifications');
      setIsNotificationsOpen(false);
  }

  if (!user) return <>{children}</>;

  return (
    <div className="min-h-screen flex font-sans text-slate-800">
      {/* Real-time Alarm (Toast) */}
      {currentToast && (
        <Toast 
            message={currentToast.message} 
            type={currentToast.type} 
            onClose={() => setCurrentToast(null)} 
        />
      )}

      {/* Sidebar - Desktop */}
      <aside className={`fixed inset-y-0 left-0 z-50 w-72 bg-[#f8fafc]/95 backdrop-blur-sm lg:bg-transparent lg:static transform transition-transform duration-300 ease-in-out lg:translate-x-0 ${mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="h-full flex flex-col p-6">
          {/* Logo */}
          <div className="h-20 flex items-center px-2 mb-6">
            <div className="flex items-center gap-3 text-indigo-700">
              <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white font-extrabold text-2xl shadow-lg shadow-indigo-300 transform -rotate-6">G</div>
              <span className="text-2xl font-bold tracking-tight text-slate-900">Gestora</span>
            </div>
          </div>

          {/* Nav */}
          <nav className="flex-1 space-y-2 overflow-y-auto">
            <p className="px-5 text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Menu Principal</p>
            <SidebarItem to="/dashboard" icon={<LayoutDashboard size={22} />} label="Visão Geral" />
            <SidebarItem to="/budgets" icon={<Calculator size={22} />} label="Orçamentos" />
            <SidebarItem to="/reports" icon={<PieChart size={22} />} label="Relatórios" />
            <SidebarItem to="/goals" icon={<Target size={22} />} label="Metas & Sonhos" />
            <SidebarItem to="/notifications" icon={<Bell size={22} />} label="Notificações" />
          </nav>

          {/* User Profile Footer */}
          <div className="mt-6 pt-6 border-t border-slate-200/60">
            <div className="flex items-center gap-4 p-4 rounded-2xl bg-white shadow-sm border border-slate-100 mb-4 transition-transform hover:-translate-y-1">
                {user.photoUrl ? (
                    <img 
                        src={user.photoUrl} 
                        alt="Profile" 
                        className="w-12 h-12 rounded-full object-cover shadow-md border-2 border-white"
                    />
                ) : (
                    <div className="w-12 h-12 rounded-full bg-gradient-to-tr from-indigo-500 to-purple-500 text-white flex items-center justify-center font-bold text-lg shadow-md">
                        {user.fullName.charAt(0)}
                    </div>
                )}
                <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold text-slate-900 truncate">{user.fullName}</p>
                    <p className="text-xs text-slate-500 truncate capitalize">Plano Gratuito</p>
                </div>
            </div>
            <button
              onClick={handleLogout}
              className="flex items-center justify-center gap-2 w-full px-4 py-3 text-sm font-semibold text-slate-600 hover:text-red-600 hover:bg-red-50 rounded-2xl transition-all"
            >
              <LogOut size={20} />
              Encerrar Sessão
            </button>
          </div>
        </div>
      </aside>

      {/* Overlay for mobile */}
      {mobileMenuOpen && (
        <div 
          className="fixed inset-0 bg-slate-900/20 z-40 lg:hidden backdrop-blur-sm"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Main Content */}
      <main className="flex-1 min-w-0 flex flex-col">
        {/* Topbar - Glassmorphism */}
        <header className="h-20 sticky top-0 z-30 flex items-center justify-between px-6 lg:px-10 bg-white/70 backdrop-blur-xl border-b border-white/20">
          <button 
            className="lg:hidden p-2 text-slate-500 hover:bg-slate-100 rounded-xl"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          >
            <Menu size={24} />
          </button>

          <div className="hidden lg:block">
            <h2 className="text-lg font-semibold text-slate-700">
               {location.pathname === '/dashboard' ? 'Painel de Controle' : 
                location.pathname === '/budgets' ? 'Controle de Orçamentos' :
                location.pathname === '/reports' ? 'Análise Financeira' :
                location.pathname === '/goals' ? 'Meus Objetivos' : 
                location.pathname === '/settings' ? 'Minha Conta' : 'Notificações'}
            </h2>
          </div>

          <div className="flex items-center gap-4">
             {/* Notifications */}
            <div className="relative" ref={notificationRef}>
                <button 
                    onClick={() => setIsNotificationsOpen(!isNotificationsOpen)}
                    className={`p-3 rounded-full transition-all duration-300 relative ${isNotificationsOpen ? 'bg-indigo-50 text-indigo-600 shadow-inner' : 'text-slate-400 hover:text-indigo-600 hover:bg-white hover:shadow-sm'}`}
                >
                    <Bell size={22} />
                    {unreadAlerts.length > 0 && (
                        <span className="absolute top-2 right-2 w-2.5 h-2.5 bg-red-500 rounded-full border-2 border-white shadow-sm animate-pulse"></span>
                    )}
                </button>

                {/* Dropdown */}
                {isNotificationsOpen && (
                    <div className="absolute right-0 mt-4 w-96 bg-white rounded-3xl shadow-[0_20px_60px_-15px_rgba(0,0,0,0.1)] border border-slate-100 overflow-hidden z-50 animate-fade-in origin-top-right ring-1 ring-black/5">
                        <div className="px-6 py-4 border-b border-slate-50 flex justify-between items-center bg-slate-50/50">
                            <h3 className="font-bold text-slate-800">Notificações</h3>
                            {unreadAlerts.length > 0 && (
                                <button 
                                    onClick={handleMarkAllRead}
                                    className="text-xs text-indigo-600 hover:text-indigo-800 font-bold px-2 py-1 rounded hover:bg-indigo-50 transition-colors"
                                >
                                    Marcar lidas
                                </button>
                            )}
                        </div>
                        <div className="max-h-[400px] overflow-y-auto">
                            {unreadAlerts.length === 0 ? (
                                <div className="p-10 text-center text-slate-400">
                                    <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-3">
                                        <Bell size={24} className="opacity-30" />
                                    </div>
                                    <p className="text-sm font-medium">Tudo limpo por aqui!</p>
                                </div>
                            ) : (
                                <ul>
                                    {unreadAlerts.map(alert => (
                                        <li key={alert.id} className="border-b border-slate-50 last:border-0 hover:bg-slate-50/80 transition-colors relative group">
                                            {/* Changed onClick to navigate instead of mark read */}
                                            <div className="px-6 py-4 cursor-pointer" onClick={handleNotificationClick}>
                                                <div className="flex gap-4">
                                                    <div className={`mt-1 shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${
                                                        alert.type === 'success' ? 'bg-emerald-100 text-emerald-600' :
                                                        alert.type === 'warning' ? 'bg-amber-100 text-amber-600' :
                                                        alert.type === 'error' ? 'bg-rose-100 text-rose-600' : 'bg-blue-100 text-blue-600'
                                                    }`}>
                                                        {alert.type === 'success' ? <Check size={14} strokeWidth={3} /> : <Info size={14} strokeWidth={3} />}
                                                    </div>
                                                    <div className="flex-1">
                                                        <p className="text-sm text-slate-700 font-medium leading-relaxed">{alert.message}</p>
                                                        <p className="text-xs text-slate-400 mt-1 font-medium">{new Date(alert.date).toLocaleDateString()} • {new Date(alert.date).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</p>
                                                    </div>
                                                    <div className="self-center">
                                                       {/* Explicit button to mark as read */}
                                                       <button 
                                                            onClick={(e) => handleMarkAsRead(alert.id, e)}
                                                            className="p-1.5 rounded-full text-indigo-600 hover:bg-indigo-100 transition-colors opacity-0 group-hover:opacity-100"
                                                            title="Marcar como lida"
                                                       >
                                                            <div className="w-2 h-2 bg-indigo-500 rounded-full"></div>
                                                       </button>
                                                    </div>
                                                </div>
                                            </div>
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </div>
                        <div className="p-3 bg-slate-50/50 border-t border-slate-100">
                             <button 
                                onClick={handleViewAllNotifications}
                                className="w-full py-2.5 text-sm font-bold text-indigo-600 hover:bg-white hover:shadow-sm rounded-xl transition-all flex items-center justify-center gap-2"
                             >
                                Ver histórico completo <ChevronRight size={16} />
                             </button>
                        </div>
                    </div>
                )}
            </div>
            
            <button 
                onClick={() => navigate('/settings')}
                className="hidden lg:flex w-10 h-10 items-center justify-center rounded-full text-slate-400 hover:text-slate-600 hover:bg-white hover:shadow-sm transition-all"
            >
                <Settings size={22} />
            </button>
          </div>
        </header>

        {/* Page Content */}
        <div className="p-6 lg:p-10 flex-1 overflow-x-hidden max-w-7xl mx-auto w-full">
          {children}
        </div>
      </main>
    </div>
  );
};