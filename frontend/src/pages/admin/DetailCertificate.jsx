import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { useApp, SEPOLIA_CONTRACT_ADDRESS } from '../../context/AppContext';
import { getCertificateContract } from '../../utils/contract';
import { FileText, Download, Trash2, ArrowLeft, ShieldCheck, AlertTriangle, Link as LinkIcon, Calendar, CheckCircle2, Clock } from 'lucide-react';

export default function DetailCertificate() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { token, signer, isConnected, networkOk, connectWallet } = useApp();
  const [cert, setCert] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [revoking, setRevoking] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');

  const fetchCertDetail = async () => {
    try {
      const res = await axios.get(`/api/certificates/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.data.success) {
        setCert(res.data.data);
      }
    } catch (err) {
      console.error(err);
      setError('Gagal memuat detail sertifikat dari server.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCertDetail();
  }, [id, token]);

  const handleDownload = async () => {
    try {
      // Pemicu download langsung yang otomatis mendekripsi berkas di backend
      const response = await axios({
        url: `/api/certificates/${id}/download`,
        method: 'GET',
        responseType: 'blob', // Penting untuk file binary
        headers: { Authorization: `Bearer ${token}` }
      });

      // Buat anchor element dinamis untuk pemicu download di browser
      const blob = new Blob([response.data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `${cert.certificate_number}_${cert.owner_name.replace(/\s+/g, '_')}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.parentNode.removeChild(link);
    } catch (err) {
      console.error(err);
      alert('Gagal mengunduh atau mendekripsi berkas sertifikat.');
    }
  };

  const handleRevoke = async () => {
    if (!window.confirm("Apakah Anda yakin ingin mencabut keabsahan sertifikat ini? Tindakan ini akan dicatat secara permanen di blockchain Ethereum.")) {
      return;
    }

    if (!isConnected) {
      alert("Silakan hubungkan dompet MetaMask Anda terlebih dahulu!");
      connectWallet();
      return;
    }

    if (!networkOk) {
      alert("Harap ganti jaringan MetaMask Anda ke Ethereum Sepolia Testnet!");
      return;
    }

    setRevoking(true);
    setError('');
    setSuccessMsg('');

    try {
      // 1. Panggil Smart Contract on-chain
      const contract = getCertificateContract(SEPOLIA_CONTRACT_ADDRESS, signer);
      const hashBytes32 = '0x' + cert.hash;

      console.log("Mengirim transaksi pencabutan ke blockchain:", hashBytes32);
      const tx = await contract.revokeCertificate(hashBytes32);
      
      setSuccessMsg('Transaksi pencabutan dikirim. Menunggu konfirmasi Sepolia network...');
      
      // 2. Tunggu konfirmasi block mining
      const receipt = await tx.wait();
      console.log("Transaksi sukses ditambang:", receipt.hash);

      // 3. Update database lokal SQLite
      const res = await axios.delete(`/api/certificates/${id}/revoke`, {
        headers: { Authorization: `Bearer ${token}` },
        data: { blockchain_tx: receipt.hash }
      });

      if (res.data.success) {
        setSuccessMsg('Sertifikat BERHASIL DICABUT di database lokal & blockchain Sepolia!');
        fetchCertDetail(); // Muat ulang data terupdate
      } else {
        setError(res.data.message || 'Gagal sinkronisasi data pencabutan ke server lokal.');
      }
    } catch (err) {
      console.error("Gagal pencabutan:", err);
      // Tampilkan error MetaMask spesifik jika dibatalkan user
      if (err.code === 'ACTION_REJECTED' || (err.message && err.message.includes('rejected'))) {
        setError('Transaksi dibatalkan oleh pengguna di MetaMask.');
      } else {
        setError(err.reason || err.message || 'Terjadi kesalahan saat memproses transaksi smart contract.');
      }
    } finally {
      setRevoking(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-40 gap-3">
        <div className="w-8 h-8 border-4 border-primary-500 border-t-transparent rounded-full animate-spin"></div>
        <span className="text-xs text-slate-500 font-medium">Memuat rincian sertifikat...</span>
      </div>
    );
  }

  if (error && !cert) {
    return (
      <div className="space-y-6">
        <Link to="/admin/list" className="text-xs text-slate-500 hover:text-slate-350 flex items-center gap-1">
          <ArrowLeft className="w-3.5 h-3.5" /> Kembali ke Daftar
        </Link>
        <div className="p-4 bg-red-950/40 border border-red-500/30 text-red-300 rounded-2xl text-xs flex items-center gap-2">
          <AlertTriangle className="w-5 h-5 text-red-400" /> {error}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Back Button */}
      <Link to="/admin/list" className="text-xs text-slate-500 hover:text-slate-350 flex items-center gap-1 transition">
        <ArrowLeft className="w-3.5 h-3.5" /> Kembali ke Daftar
      </Link>

      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-white tracking-tight flex items-center gap-2">
            <FileText className="w-8 h-8 text-primary-500" /> Detail Sertifikat
          </h1>
          <p className="text-slate-400 text-xs mt-1">Detail informasi off-chain (SQLite) dan status on-chain (Ethereum Sepolia).</p>
        </div>

        {/* Status Badge */}
        <div>
          {cert.status === 'Active' && (
            <span className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
              <span className="w-2 h-2 rounded-full bg-emerald-400"></span> Active On-Chain
            </span>
          )}
          {cert.status === 'Revoked' && (
            <span className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-amber-500/10 border border-amber-500/20 text-amber-400">
              <span className="w-2 h-2 rounded-full bg-amber-400"></span> Revoked / Dicabut
            </span>
          )}
          {cert.status === 'Pending' && (
            <span className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-sky-500/10 border border-sky-500/20 text-sky-400">
              <span className="w-2 h-2 rounded-full bg-sky-400 animate-pulse"></span> Pending Transaction
            </span>
          )}
        </div>
      </div>

      {successMsg && (
        <div className="p-4 bg-emerald-950/40 border border-emerald-500/30 text-emerald-300 rounded-2xl text-xs flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
          {successMsg}
        </div>
      )}

      {error && (
        <div className="p-4 bg-red-950/40 border border-red-500/30 text-red-300 rounded-2xl text-xs flex items-center gap-2">
          <AlertTriangle className="w-5 h-5 text-red-400 shrink-0" />
          {error}
        </div>
      )}

      {/* Grid Rincian */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Kolom Kiri: Metadata lokal */}
        <div className="lg:col-span-2 glass-panel rounded-2xl p-6 border border-slate-900/60 space-y-6">
          <h3 className="text-lg font-bold text-white border-b border-slate-800 pb-3">Informasi Sertifikat</h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-sm">
            <div className="space-y-1">
              <span className="text-xs text-slate-500 block">Nomor Sertifikat</span>
              <span className="font-bold text-slate-200">{cert.certificate_number}</span>
            </div>
            <div className="space-y-1">
              <span className="text-xs text-slate-500 block">Nama Pemilik</span>
              <span className="font-bold text-slate-200">{cert.owner_name}</span>
            </div>
            <div className="space-y-1">
              <span className="text-xs text-slate-500 block">Instansi Penerbit</span>
              <span className="font-bold text-slate-200">{cert.issuer_name}</span>
            </div>
            <div className="space-y-1">
              <span className="text-xs text-slate-500 block flex items-center gap-1"><Calendar className="w-3.5 h-3.5" /> Tanggal Terbit</span>
              <span className="font-bold text-slate-200">{new Date(cert.issue_date).toLocaleDateString('id-ID', { dateStyle: 'long' })}</span>
            </div>
          </div>

          <div className="border-t border-slate-800/80 pt-5 space-y-4">
            <div className="space-y-1.5">
              <span className="text-xs text-slate-500 block">SHA-256 Hash Berkas Asli (On-Chain Key)</span>
              <span className="font-mono text-xs break-all bg-slate-950 p-3 rounded-xl border border-slate-800 text-slate-350 block select-all">{cert.hash}</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <span className="text-xs text-slate-500 block">Kunci Enkripsi AES-256 (Base64)</span>
                <span className="font-mono text-[10px] break-all bg-slate-950 p-2 rounded-xl border border-slate-800 text-slate-500 block truncate" title={cert.aes_key}>{cert.aes_key}</span>
              </div>
              <div className="space-y-1.5">
                <span className="text-xs text-slate-500 block">Nama File Terenkripsi di Server</span>
                <span className="font-mono text-[10px] break-all bg-slate-950 p-2 rounded-xl border border-slate-800 text-slate-500 block">{cert.encrypted_file}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Kolom Kanan: Detail Blockchain & Aksi */}
        <div className="space-y-6">
          
          {/* Card Aksi Unduh */}
          <div className="glass-panel rounded-2xl p-6 border border-slate-900/60 space-y-4">
            <h3 className="text-sm font-bold text-white">Unduh & Dekripsi</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Unduh berkas PDF asli. Backend akan mengambil berkas terenkripsi dari server, mendekripsinya secara real-time dengan kunci AES di SQLite, lalu memulangkan PDF plaintext.
            </p>
            <button
              onClick={handleDownload}
              className="w-full bg-slate-800 border border-slate-700/80 text-slate-200 hover:text-white hover:bg-slate-700/80 transition py-2.5 rounded-xl font-bold text-xs flex items-center justify-center gap-2"
            >
              <Download className="w-4 h-4 text-slate-400" /> Unduh PDF Asli
            </button>
          </div>

          {/* Card Blockchain */}
          <div className="glass-panel rounded-2xl p-6 border border-slate-900/60 space-y-4">
            <h3 className="text-sm font-bold text-white">Informasi Blockchain</h3>
            
            <div className="space-y-3.5 text-xs">
              <div className="space-y-1">
                <span className="text-[10px] text-slate-500 block">Alamat Wallet Issuer</span>
                <span className="font-mono text-slate-350 block break-all" title={cert.issuer_wallet}>{cert.issuer_wallet}</span>
              </div>
              {cert.blockchain_tx && (
                <div className="space-y-1">
                  <span className="text-[10px] text-slate-500 block">Hash Transaksi (Sepolia)</span>
                  <a
                    href={`https://sepolia.etherscan.io/tx/${cert.blockchain_tx}`}
                    target="_blank"
                    rel="noreferrer"
                    className="font-mono text-primary-400 hover:underline flex items-center gap-1"
                  >
                    {cert.blockchain_tx.slice(0, 12)}...{cert.blockchain_tx.slice(-8)} <LinkIcon className="w-3 h-3 shrink-0" />
                  </a>
                </div>
              )}
            </div>

            {/* Tombol Revoke */}
            {cert.status === 'Active' && (
              <div className="pt-2">
                <button
                  onClick={handleRevoke}
                  disabled={revoking}
                  className="w-full bg-amber-600/10 border border-amber-500/20 text-amber-400 hover:bg-amber-600/20 hover:text-amber-300 transition py-2.5 rounded-xl font-bold text-xs flex items-center justify-center gap-2"
                >
                  <Trash2 className="w-4 h-4 shrink-0" /> {revoking ? 'Memproses Revoke...' : 'Cabut Sertifikat (Revoke)'}
                </button>
              </div>
            )}
          </div>

        </div>
      </div>
    </div>
  );
}
