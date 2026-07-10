import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useApp } from '../../context/AppContext';
import { FileSpreadsheet, Eye, Search, AlertTriangle, ExternalLink } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function ListCertificates() {
  const { token } = useApp();
  const [certs, setCerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');

  useEffect(() => {
    const fetchCerts = async () => {
      try {
        const res = await axios.get('/api/certificates', {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (res.data.success) {
          setCerts(res.data.data);
        }
      } catch (err) {
        console.error(err);
        setError('Gagal memuat daftar sertifikat dari database.');
      } finally {
        setLoading(false);
      }
    };
    fetchCerts();
  }, [token]);

  // Filter pencarian
  const filteredCerts = certs.filter(cert => 
    cert.owner_name.toLowerCase().includes(search.toLowerCase()) ||
    cert.certificate_number.toLowerCase().includes(search.toLowerCase()) ||
    cert.hash.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-white tracking-tight flex items-center gap-2">
            <FileSpreadsheet className="w-8 h-8 text-primary-500" /> Daftar Sertifikat
          </h1>
          <p className="text-slate-400 text-xs mt-1">Seluruh arsip penerbitan sertifikat digital beserta status blockchain terkonfirmasi.</p>
        </div>

        {/* Search Bar */}
        <div className="relative w-full sm:w-72">
          <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-500">
            <Search className="w-4 h-4" />
          </span>
          <input
            type="text"
            placeholder="Cari pemilik / nomor..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="block w-full pl-9 pr-4 py-2 bg-slate-900 border border-slate-800 rounded-xl text-xs placeholder-slate-500 text-white focus:outline-none focus:border-primary-500 transition-colors"
          />
        </div>
      </div>

      {error && (
        <div className="p-4 bg-red-950/40 border border-red-500/30 text-red-300 rounded-2xl text-xs flex items-center gap-2">
          <AlertTriangle className="w-5 h-5 text-red-400" />
          {error}
        </div>
      )}

      {/* Table Card */}
      <div className="glass-panel rounded-2xl border border-slate-900/60 overflow-hidden">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3">
            <div className="w-8 h-8 border-4 border-primary-500 border-t-transparent rounded-full animate-spin"></div>
            <span className="text-xs text-slate-500 font-medium">Memuat data dari database SQLite...</span>
          </div>
        ) : filteredCerts.length === 0 ? (
          <div className="text-center py-20 text-slate-500">
            <FileSpreadsheet className="w-12 h-12 text-slate-700 mx-auto mb-3" />
            <p className="font-semibold text-sm">Tidak ada sertifikat ditemukan</p>
            <p className="text-xs mt-1">Coba sesuaikan kata kunci pencarian Anda atau terbitkan sertifikat baru.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-900/40 border-b border-slate-800/80 text-xs text-slate-400 font-bold">
                  <th className="px-6 py-4">Nomor</th>
                  <th className="px-6 py-4">Nama Pemilik</th>
                  <th className="px-6 py-4">Tanggal Rilis</th>
                  <th className="px-6 py-4">SHA-256 Hash</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4 text-center">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/50 text-xs">
                {filteredCerts.map((cert) => (
                  <tr key={cert.id} className="hover:bg-slate-900/20 transition-colors">
                    <td className="px-6 py-4 font-bold text-slate-200">{cert.certificate_number}</td>
                    <td className="px-6 py-4 font-semibold text-slate-300">{cert.owner_name}</td>
                    <td className="px-6 py-4 text-slate-400">
                      {new Date(cert.issue_date).toLocaleDateString('id-ID', { dateStyle: 'medium' })}
                    </td>
                    <td className="px-6 py-4 font-mono text-[10px] text-slate-500" title={cert.hash}>
                      {cert.hash.slice(0, 16)}...{cert.hash.slice(-8)}
                    </td>
                    <td className="px-6 py-4">
                      {cert.status === 'Active' && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
                          <span className="w-1 h-1 rounded-full bg-emerald-400"></span> Active
                        </span>
                      )}
                      {cert.status === 'Revoked' && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-amber-500/10 border border-amber-500/20 text-amber-400">
                          <span className="w-1 h-1 rounded-full bg-amber-400"></span> Revoked
                        </span>
                      )}
                      {cert.status === 'Pending' && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-sky-500/10 border border-sky-500/20 text-sky-400">
                          <span className="w-1.5 h-1.5 rounded-full bg-sky-400 animate-pulse"></span> Pending
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center justify-center gap-2">
                        <Link
                          to={`/admin/detail/${cert.id}`}
                          className="p-1.5 rounded-lg bg-slate-800 border border-slate-700/60 text-slate-350 hover:text-white hover:bg-slate-700 transition"
                          title="Lihat Detail"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </Link>
                        {cert.blockchain_tx && (
                          <a
                            href={`https://sepolia.etherscan.io/tx/${cert.blockchain_tx}`}
                            target="_blank"
                            rel="noreferrer"
                            className="p-1.5 rounded-lg bg-slate-800 border border-slate-700/60 text-slate-350 hover:text-primary-400 hover:bg-slate-700 transition"
                            title="Lihat di Etherscan"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
