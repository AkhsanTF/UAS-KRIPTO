import React, { useEffect } from 'react';
import { Outlet, Link, useNavigate, useLocation } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { ShieldCheck, LayoutDashboard, FileSpreadsheet, FilePlus, LogOut, Wallet, AlertTriangle } from 'lucide-react';

export default function AdminLayout() {
  const { token, adminUser, walletAddress, isConnected, networkOk, connectWallet, logoutAdmin } = useApp();
  const navigate = useNavigate();
  const location = useLocation();

  // Route guard: Redirect ke login jika tidak ada token JWT
  useEffect(() => {
    if (!token) {
      navigate('/login');
    }
  }, [token, navigate]);

  const handleLogout = () => {
    logoutAdmin();
    navigate('/');
  };

  const menuItems = [
    { path: '/admin', label: 'Ringkasan', icon: LayoutDashboard },
    { path: '/admin/upload', label: 'Terbitkan Baru', icon: FilePlus },
    { path: '/admin/list', label: 'Daftar Sertifikat', icon: FileSpreadsheet },
  ];

  if (!token) return null;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col md:flex-row">
      
      {/* Sidebar */}
      <aside className="w-full md:w-64 bg-slate-900/50 border-r border-slate-800/80 p-6 flex flex-col justify-between shrink-0">
        <div>
          {/* Logo */}
          <div className="flex items-center gap-3 mb-8">
            <div className="bg-primary-600/20 p-2 rounded-xl border border-primary-500/20">
              <ShieldCheck className="w-6 h-6 text-primary-500" />
            </div>
            <div>
              <span className="font-extrabold tracking-tight text-white block text-sm">CertiTrust</span>
              <span className="block text-[10px] text-slate-500 font-medium">Dashboard Penerbitan</span>
            </div>
          </div>

          {/* Navigasi menu */}
          <nav className="space-y-1.5">
            {menuItems.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.path;
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition ${
                    isActive
                      ? 'bg-primary-600 text-white shadow-lg shadow-primary-500/10'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/40'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Info Wallet & Logout */}
        <div className="mt-8 pt-6 border-t border-slate-800/60 space-y-4">
          <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-3.5">
            <span className="text-[10px] text-slate-500 uppercase tracking-wider font-bold block mb-1">Status Web3</span>
            {isConnected ? (
              <div className="space-y-1">
                <span className="text-xs font-semibold text-emerald-400 flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span> Connected
                </span>
                <span className="text-[10px] font-mono text-slate-400 block truncate" title={walletAddress}>
                  {walletAddress}
                </span>
                {!networkOk && (
                  <span className="text-[9px] font-semibold text-amber-400 flex items-center gap-1 mt-1 bg-amber-500/10 p-1 rounded border border-amber-500/20">
                    <AlertTriangle className="w-3 h-3 text-amber-500" /> Gunakan Sepolia!
                  </span>
                )}
              </div>
            ) : (
              <button
                onClick={connectWallet}
                className="w-full bg-slate-900 border border-slate-800 text-xs text-slate-300 font-semibold py-2 px-3 rounded-lg hover:bg-slate-800 hover:text-white flex items-center justify-center gap-1.5 transition"
              >
                <Wallet className="w-3.5 h-3.5 text-slate-400" /> Hubungkan Wallet
              </button>
            )}
          </div>

          <div className="flex items-center justify-between px-2">
            <div>
              <span className="text-[10px] text-slate-500 block">Akun Admin</span>
              <span className="text-xs font-bold text-slate-300">{adminUser}</span>
            </div>
            <button
              onClick={handleLogout}
              className="text-slate-500 hover:text-red-400 p-2 rounded-lg hover:bg-slate-800/40 transition-colors"
              title="Logout"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-grow p-6 md:p-10 overflow-y-auto max-w-7xl mx-auto w-full">
        <Outlet />
      </main>

    </div>
  );
}
