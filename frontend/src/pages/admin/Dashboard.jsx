import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useApp } from '../../context/AppContext';
import { LayoutDashboard, ShieldCheck, HelpCircle, FilePlus, AlertTriangle, FileText, CheckCircle2, XCircle } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function Dashboard() {
  const { token } = useApp();
  const [stats, setStats] = useState({
    total_certificates: 0,
    active_certificates: 0,
    revoked_certificates: 0,
    pending_certificates: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const res = await axios.get('/api/dashboard/statistics', {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (res.data.success) {
          setStats(res.data.data);
        }
      } catch (err) {
        console.error(err);
        setError('Gagal mengambil data statistik dashboard.');
      } finally {
        setLoading(false);
      }
    };
    fetchStats();
  }, [token]);

  const cards = [
    { label: 'Total Rekaman', value: stats.total_certificates, icon: FileText, color: 'text-primary-400 bg-primary-500/10 border-primary-500/20' },
    { label: 'Aktif On-Chain', value: stats.active_certificates, icon: CheckCircle2, color: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20' },
    { label: 'Dicabut (Revoked)', value: stats.revoked_certificates, icon: XCircle, color: 'text-amber-400 bg-amber-500/10 border-amber-500/20' },
    { label: 'Proses Pending', value: stats.pending_certificates, icon: AlertTriangle, color: 'text-sky-400 bg-sky-500/10 border-sky-500/20' },
  ];

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-extrabold text-white tracking-tight flex items-center gap-2">
          <LayoutDashboard className="w-8 h-8 text-primary-500" /> Ringkasan Aktivitas
        </h1>
        <p className="text-slate-400 text-xs mt-1">Status penerbitan sertifikat digital terenkripsi AES-256 dan hash SHA-256 di blockchain Ethereum Sepolia.</p>
      </div>

      {error && (
        <div className="p-4 bg-red-950/40 border border-red-500/30 text-red-300 rounded-2xl text-xs flex items-center gap-2">
          <AlertTriangle className="w-5 h-5 text-red-400 shrink-0" />
          {error}
        </div>
      )}

      {/* Grid Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {cards.map((card, idx) => {
          const Icon = card.icon;
          return (
            <div key={idx} className="glass-panel rounded-2xl p-6 border border-slate-900/60 relative overflow-hidden flex items-center justify-between">
              <div className="space-y-1">
                <span className="text-xs text-slate-500 font-semibold">{card.label}</span>
                <h2 className="text-3xl font-extrabold text-white">
                  {loading ? <span className="inline-block w-8 h-8 bg-slate-800 rounded animate-pulse"></span> : card.value}
                </h2>
              </div>
              <div className={`p-3.5 rounded-xl border ${card.color} shrink-0`}>
                <Icon className="w-6 h-6" />
              </div>
            </div>
          );
        })}
      </div>

      {/* Grid Konten Informasi */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Panduan Alur */}
        <div className="lg:col-span-2 glass-panel rounded-2xl p-6 border border-slate-900/60 space-y-4">
          <h3 className="text-lg font-bold text-white flex items-center gap-2">
            <HelpCircle className="w-5 h-5 text-primary-400" /> Panduan Penerbitan Sertifikat Digital
          </h3>
          <div className="space-y-4 text-sm text-slate-400">
            <div className="flex gap-4">
              <div className="w-6 h-6 rounded-full bg-slate-800 border border-slate-700 text-slate-300 flex items-center justify-center text-xs font-bold shrink-0">1</div>
              <div>
                <h4 className="font-bold text-slate-200 text-xs">Unggah Dokumen PDF Asli</h4>
                <p className="text-xs mt-0.5">Unggah berkas PDF sertifikat di menu "Terbitkan Baru". Tuliskan nama pemilik secara akurat.</p>
              </div>
            </div>

            <div className="flex gap-4">
              <div className="w-6 h-6 rounded-full bg-slate-800 border border-slate-700 text-slate-300 flex items-center justify-center text-xs font-bold shrink-0">2</div>
              <div>
                <h4 className="font-bold text-slate-200 text-xs">Proses Kriptografi Lokal & Penyimpanan Server</h4>
                <p className="text-xs mt-0.5">Sistem backend Go akan menghitung SHA-256 PDF asli, membangkitkan kunci AES-256 unik, mengenkripsi PDF asli, lalu menyimpan file terenkripsi dan kunci AES di database lokal.</p>
              </div>
            </div>

            <div className="flex gap-4">
              <div className="w-6 h-6 rounded-full bg-slate-800 border border-slate-700 text-slate-300 flex items-center justify-center text-xs font-bold shrink-0">3</div>
              <div>
                <h4 className="font-bold text-slate-200 text-xs">Tanda Tangan Transaksi via MetaMask (Sepolia)</h4>
                <p className="text-xs mt-0.5">Aplikasi frontend akan memicu pop-up dompet MetaMask Anda. Tanda tangani transaksi dan bayar Sepolia gas fee untuk mencatatkan hash SHA-256 sertifikat tersebut ke smart contract.</p>
              </div>
            </div>

            <div className="flex gap-4">
              <div className="w-6 h-6 rounded-full bg-slate-800 border border-slate-700 text-slate-300 flex items-center justify-center text-xs font-bold shrink-0">4</div>
              <div>
                <h4 className="font-bold text-slate-200 text-xs">Konfirmasi & Publikasi</h4>
                <p className="text-xs mt-0.5">Setelah transaksi berhasil ditambang (mined), status berubah menjadi "Active". Verifikator publik kini dapat mengunggah PDF asli di halaman beranda untuk memvalidasi keabsahannya.</p>
              </div>
            </div>
          </div>
        </div>

        {/* CTA Terbitkan */}
        <div className="glass-panel rounded-2xl p-6 border border-slate-900/60 flex flex-col justify-between space-y-6 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-primary-600/5 rounded-full blur-3xl -z-10"></div>
          
          <div className="space-y-2">
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-indigo-400" /> Penerbitan Mandiri
            </h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Mulai menerbitkan sertifikat digital baru sekarang. Dokumen akan terlindungi enkripsi AES-256 dan terverifikasi immutable di blockchain.
            </p>
          </div>

          <Link
            to="/admin/upload"
            className="w-full bg-primary-600 border border-primary-500 text-white hover:bg-primary-500 transition py-3 rounded-xl font-bold text-xs flex items-center justify-center gap-2 shadow-md hover:shadow-primary-500/10"
          >
            <FilePlus className="w-4 h-4" /> Terbitkan Sertifikat Baru
          </Link>
        </div>
      </div>
    </div>
  );
}
