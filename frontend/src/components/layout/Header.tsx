import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Menu, Bell, Search, LogOut, User, ChevronDown, DollarSign } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { useCurrencyStore, CURRENCIES, CurrencyCode } from '../../store/currencyStore';
import { authApi } from '../../api/client';
import toast from 'react-hot-toast';
import { useQuery } from '@tanstack/react-query';
import { masterApi } from '../../api/client';
import ConfirmDialog from '../ui/ConfirmDialog';

interface HeaderProps {
  collapsed: boolean;
  onToggle: () => void;
}

export default function Header({ collapsed, onToggle }: HeaderProps) {
  const { user, logout } = useAuthStore();
  const { currency, setCurrency } = useCurrencyStore();
  const navigate = useNavigate();
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [showCurrencyMenu, setShowCurrencyMenu] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  const { data: notifsData } = useQuery({
    queryKey: ['notifications'],
    queryFn: () => masterApi.getNotifications(),
    refetchInterval: 60000,
  });

  const unreadCount = notifsData?.data?.data?.filter((n: { isRead: boolean }) => !n.isRead).length || 0;

  const handleLogout = () => {
    // Langsung bersihkan state lokal — jangan tunggu API
    logout();
    setShowLogoutConfirm(false);
    setShowUserMenu(false);
    toast.success('Sampai jumpa! 👋');
    navigate('/login');
    // Panggil API di background (best-effort)
    authApi.logout().catch(() => {});
  };

  return (
    <>
      <header
        className="fixed top-0 right-0 z-20 bg-white border-b border-gray-100 shadow-sm h-16 flex items-center px-4 gap-3 transition-all duration-300"
        style={{ left: collapsed ? '4rem' : '16rem' }}
      >
        {/* Toggle */}
        <button onClick={onToggle} className="p-2 rounded-lg text-gray-500 hover:bg-gray-100 transition-colors">
          <Menu size={20} />
        </button>

        {/* Search */}
        <div className="flex-1 max-w-md hidden md:flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-lg px-3 py-2">
          <Search size={16} className="text-gray-400" />
          <input
            type="text"
            placeholder="Cari produk, order, pelanggan..."
            className="bg-transparent text-sm text-gray-700 placeholder-gray-400 w-full outline-none"
          />
          <kbd className="hidden lg:inline text-xs bg-white border border-gray-200 rounded px-1.5 py-0.5 text-gray-400">⌘K</kbd>
        </div>

        <div className="flex-1" />

        {/* Company Badge */}
        <div className="hidden md:flex items-center gap-2 bg-primary-50 text-primary-700 text-xs font-medium px-3 py-1.5 rounded-full">
          <div className="w-1.5 h-1.5 bg-primary-500 rounded-full animate-pulse" />
          {user?.company?.code} — {user?.company?.name}
        </div>

        {/* Currency Selector */}
        <div className="relative">
          <button
            onClick={() => { setShowCurrencyMenu(!showCurrencyMenu); setShowUserMenu(false); }}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-sm font-medium text-gray-600 hover:bg-gray-100 transition-colors border border-gray-200"
            title="Ganti Mata Uang"
          >
            <DollarSign size={14} />
            <span>{currency}</span>
            <ChevronDown size={12} className={`text-gray-400 transition-transform ${showCurrencyMenu ? 'rotate-180' : ''}`} />
          </button>

          {showCurrencyMenu && (
            <div className="absolute right-0 top-full mt-1 w-52 bg-white rounded-xl shadow-xl border border-gray-100 py-1 z-50 overflow-hidden">
              <p className="px-3 py-1.5 text-xs font-semibold text-gray-400 uppercase tracking-wide">Mata Uang</p>
              {(Object.keys(CURRENCIES) as CurrencyCode[]).map(c => (
                <button
                  key={c}
                  onClick={() => { setCurrency(c); setShowCurrencyMenu(false); toast.success(`Mata uang diubah ke ${c}`); }}
                  className={`w-full flex items-center justify-between px-3 py-2 text-sm transition-colors ${
                    c === currency ? 'bg-primary-50 text-primary-700 font-medium' : 'text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <span className="w-8 text-center font-mono font-semibold text-xs">{CURRENCIES[c].symbol}</span>
                    <span>{CURRENCIES[c].name}</span>
                  </span>
                  {c === currency && <div className="w-2 h-2 rounded-full bg-primary-500" />}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Notifications */}
        <button
          className="relative p-2 rounded-lg text-gray-500 hover:bg-gray-100 transition-colors"
          onClick={() => navigate('/notifications')}
        >
          <Bell size={20} />
          {unreadCount > 0 && (
            <span className="absolute top-1 right-1 w-4 h-4 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </button>

        {/* User Menu */}
        <div className="relative">
          <button
            onClick={() => { setShowUserMenu(!showUserMenu); setShowCurrencyMenu(false); }}
            className="flex items-center gap-2 p-2 rounded-lg hover:bg-gray-100 transition-colors"
          >
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary-400 to-primary-700 flex items-center justify-center text-white font-semibold text-sm shadow-sm">
              {user?.fullName?.[0]?.toUpperCase()}
            </div>
            <div className="hidden md:block text-left">
              <div className="text-sm font-medium text-gray-900 leading-tight">{user?.fullName}</div>
              <div className="text-xs text-gray-400">{user?.role?.name}</div>
            </div>
            <ChevronDown size={14} className={`text-gray-400 hidden md:block transition-transform ${showUserMenu ? 'rotate-180' : ''}`} />
          </button>

          {showUserMenu && (
            <div className="absolute right-0 top-full mt-1 w-52 bg-white rounded-xl shadow-xl border border-gray-100 py-1 z-50">
              <div className="px-4 py-2.5 border-b border-gray-50">
                <p className="text-sm font-semibold text-gray-800">{user?.fullName}</p>
                <p className="text-xs text-gray-400">{user?.email || user?.username}</p>
              </div>
              <button
                className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
                onClick={() => { navigate('/profile'); setShowUserMenu(false); }}
              >
                <div className="w-6 h-6 bg-gray-100 rounded-lg flex items-center justify-center">
                  <User size={13} />
                </div>
                Profil Saya
              </button>
              <button
                className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
                onClick={() => { navigate('/settings'); setShowUserMenu(false); }}
              >
                <div className="w-6 h-6 bg-gray-100 rounded-lg flex items-center justify-center">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12.22 2h-.44a2 2 0 00-2 2v.18a2 2 0 01-1 1.73l-.43.25a2 2 0 01-2 0l-.15-.08a2 2 0 00-2.73.73l-.22.38a2 2 0 00.73 2.73l.15.1a2 2 0 011 1.72v.51a2 2 0 01-1 1.74l-.15.09a2 2 0 00-.73 2.73l.22.38a2 2 0 002.73.73l.15-.08a2 2 0 012 0l.43.25a2 2 0 011 1.73V20a2 2 0 002 2h.44a2 2 0 002-2v-.18a2 2 0 011-1.73l.43-.25a2 2 0 012 0l.15.08a2 2 0 002.73-.73l.22-.39a2 2 0 00-.73-2.73l-.15-.08a2 2 0 01-1-1.74v-.5a2 2 0 011-1.74l.15-.09a2 2 0 00.73-2.73l-.22-.38a2 2 0 00-2.73-.73l-.15.08a2 2 0 01-2 0l-.43-.25a2 2 0 01-1-1.73V4a2 2 0 00-2-2z"/><circle cx="12" cy="12" r="3"/></svg>
                </div>
                Pengaturan
              </button>
              <div className="border-t border-gray-100 mt-1 pt-1">
                <button
                  className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 transition-colors"
                  onClick={() => { setShowUserMenu(false); setShowLogoutConfirm(true); }}
                >
                  <div className="w-6 h-6 bg-red-50 rounded-lg flex items-center justify-center">
                    <LogOut size={13} className="text-red-500" />
                  </div>
                  Keluar
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Close menus on outside click */}
        {(showUserMenu || showCurrencyMenu) && (
          <div className="fixed inset-0 z-10" onClick={() => { setShowUserMenu(false); setShowCurrencyMenu(false); }} />
        )}
      </header>

      {/* Logout Confirm Dialog */}
      <ConfirmDialog
        open={showLogoutConfirm}
        title="Keluar dari Sistem?"
        message="Anda akan keluar dari sesi saat ini. Semua perubahan yang belum disimpan akan hilang."
        variant="warning"
        confirmText="Ya, Keluar"
        cancelText="Batal"
        loading={false}
        onConfirm={handleLogout}
        onCancel={() => setShowLogoutConfirm(false)}
      />
    </>
  );
}
