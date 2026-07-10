import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { useApp } from '../context/AppContext';
import { ShieldCheck, Lock, User, AlertTriangle } from 'lucide-react';

export default function Login() {
  const { loginAdmin, token } = useApp();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  // Redirect jika sudah login
  React.useEffect(() => {
    if (token) {
      navigate('/admin');
    }
  }, [token, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!username || !password) {
      setError('Username dan password harus diisi!');
      return;
    }

    setError('');
    setLoading(true);

    try {
      const res = await axios.post('/api/login', { username, password });
      if (res.data.success) {
        loginAdmin(res.data.data.token, res.data.data.username);
        navigate('/admin');
      } else {
        setError(res.data.message || 'Login gagal');
      }
    } catch (err) {
      console.error(err);
      if (err.response && err.response.data && err.response.data.message) {
        setError(err.response.data.message);
      } else {
        setError('Terjadi kesalahan koneksi ke server.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-slate-900 via-slate-950 to-black text-slate-100 flex flex-col justify-center items-center px-6">
      
      {/* Tombol kembali ke Beranda */}
      <Link to="/" className="absolute top-6 left-6 text-xs text-slate-500 hover:text-slate-300 flex items-center gap-1 transition">
        ← Kembali ke Beranda
      </Link>

      <div className="w-full max-w-md shrink-0">
        
        {/* Logo */}
        <div className="flex flex-col items-center mb-8">
          <div className="bg-primary-600/20 p-3 rounded-2xl border border-primary-500/30 shadow-lg shadow-primary-500/5 mb-3">
            <ShieldCheck className="w-10 h-10 text-primary-500" />
          </div>
          <h2 className="font-extrabold text-2xl tracking-tight bg-gradient-to-r from-white via-slate-200 to-primary-400 bg-clip-text text-transparent">CertiTrust</h2>
          <p className="text-xs text-slate-500 font-medium mt-1">Area Autentikasi Admin Issuer</p>
        </div>

        {/* Card */}
        <div className="glass-panel rounded-3xl p-8 shadow-2xl border border-slate-900 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-primary-600/5 rounded-full blur-3xl -z-10"></div>

          <h3 className="text-lg font-bold text-white mb-6">Masuk ke Dashboard</h3>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-2">Username</label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-500">
                  <User className="w-4 h-4" />
                </span>
                <input
                  type="text"
                  placeholder="admin"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="block w-full pl-10 pr-4 py-3 bg-slate-950 border border-slate-800 rounded-xl text-sm placeholder-slate-600 text-white focus:outline-none focus:border-primary-500 transition-colors"
                  disabled={loading}
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-2">Password</label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-500">
                  <Lock className="w-4 h-4" />
                </span>
                <input
                  type="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="block w-full pl-10 pr-4 py-3 bg-slate-950 border border-slate-800 rounded-xl text-sm placeholder-slate-600 text-white focus:outline-none focus:border-primary-500 transition-colors"
                  disabled={loading}
                />
              </div>
            </div>

            {error && (
              <div className="p-3 bg-red-950/40 border border-red-500/30 text-red-300 rounded-xl text-xs flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
                {error}
              </div>
            )}

            <button
              type="submit"
              className="w-full bg-primary-600 border border-primary-500 text-white hover:bg-primary-500 transition font-bold py-3 rounded-xl text-sm shadow-md hover:shadow-primary-500/10 disabled:opacity-50"
              disabled={loading}
            >
              {loading ? 'Memvalidasi...' : 'Masuk Admin'}
            </button>
          </form>
        </div>

        <p className="text-center text-xs text-slate-600 mt-6 leading-relaxed">
          Kredensial bawaan: <span className="font-mono text-slate-500">admin / admin123</span><br/>
          Gunakan MetaMask Anda untuk otorisasi smart contract setelah masuk.
        </p>

      </div>
    </div>
  );
}
