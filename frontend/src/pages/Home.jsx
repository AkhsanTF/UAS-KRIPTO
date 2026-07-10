import React, { useState } from 'react';
import axios from 'axios';
import { useApp, SEPOLIA_CONTRACT_ADDRESS } from '../context/AppContext';
import { ShieldCheck, FileUp, AlertTriangle, XCircle, Clock, Link as LinkIcon, Search, Lock, HelpCircle } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function Home() {
  const { connectWallet, walletAddress, isConnected, networkOk } = useApp();
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  const [calculatedHash, setCalculatedHash] = useState('');

  // Hitung SHA-256 berkas PDF secara lokal di frontend
  const calculateSHA256 = (file) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = async (e) => {
        try {
          const arrayBuffer = e.target.result;
          const hashBuffer = await crypto.subtle.digest('SHA-256', arrayBuffer);
          const hashArray = Array.from(new Uint8Array(hashBuffer));
          const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
          resolve(hashHex);
        } catch (err) {
          reject(err);
        }
      };
      reader.onerror = (err) => reject(err);
      reader.readAsArrayBuffer(file);
    });
  };

  const handleFileChange = async (e) => {
    const selectedFile = e.target.files[0];
    if (!selectedFile) return;

    if (selectedFile.type !== 'application/pdf') {
      setError('Hanya berkas berformat PDF yang didukung!');
      setFile(null);
      setResult(null);
      return;
    }

    if (selectedFile.size > 5 * 1024 * 1024) {
      setError('Ukuran berkas melebihi batas maksimal 5 MB!');
      setFile(null);
      setResult(null);
      return;
    }

    setError('');
    setFile(selectedFile);
    setResult(null);
    setLoading(true);

    try {
      // 1. Hitung hash dokumen asli secara lokal
      const hash = await calculateSHA256(selectedFile);
      setCalculatedHash(hash);

      // 2. Kirim hash ke API verify backend (yang mencocokkannya ke smart contract Sepolia)
      const res = await axios.post('/api/verify', { hash });
      if (res.data.success) {
        setResult(res.data.data);
      } else {
        setError(res.data.message || 'Gagal memverifikasi sertifikat');
      }
    } catch (err) {
      console.error(err);
      setError('Terjadi kesalahan koneksi saat memproses verifikasi');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-slate-900 via-slate-950 to-black text-slate-100 flex flex-col justify-between">
      {/* Header */}
      <header className="max-w-7xl mx-auto w-full px-6 py-6 flex items-center justify-between z-10">
        <div className="flex items-center gap-3">
          <div className="bg-primary-600/20 p-2.5 rounded-xl border border-primary-500/30 shadow-lg shadow-primary-500/5">
            <ShieldCheck className="w-8 h-8 text-primary-500 animate-pulse" />
          </div>
          <div>
            <span className="font-extrabold text-xl tracking-tight bg-gradient-to-r from-white via-slate-200 to-primary-400 bg-clip-text text-transparent">CertiTrust</span>
            <span className="block text-xs text-slate-400 font-medium">Blockchain Verification</span>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <Link to="/login" className="text-sm font-semibold text-slate-300 hover:text-white px-4 py-2 rounded-lg transition">
            Admin Area
          </Link>
          <button
            onClick={connectWallet}
            className={`text-sm font-semibold px-5 py-2.5 rounded-xl transition shadow-md border ${
              isConnected
                ? 'bg-slate-900 border-emerald-500/30 text-emerald-400 hover:bg-slate-800'
                : 'bg-primary-600 border-primary-500 text-white hover:bg-primary-500 hover:shadow-primary-500/10'
            }`}
          >
            {isConnected ? (
              <span className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping"></span>
                {walletAddress.slice(0, 6)}...{walletAddress.slice(-4)}
              </span>
            ) : (
              'Connect Wallet'
            )}
          </button>
        </div>
      </header>

      {/* Hero & Uploader Halaman Utama */}
      <main className="max-w-7xl mx-auto w-full px-6 py-12 flex-grow flex flex-col lg:flex-row items-center justify-center gap-16">
        
        {/* Kolom Kiri: Penjelasan Aplikasi */}
        <div className="flex-1 text-center lg:text-left">
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-primary-500/10 border border-primary-500/20 text-primary-400 mb-6">
            <Lock className="w-3.5 h-3.5" /> Ethereum Sepolia & Hybrid Cryptography
          </span>
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.1] mb-6 text-white">
            Verifikasi Keaslian <br/>
            <span className="bg-gradient-to-r from-primary-400 via-primary-500 to-indigo-400 bg-clip-text text-transparent">Sertifikat Digital</span><br/>
            Tanpa Ragu.
          </h1>
          <p className="text-slate-400 text-lg mb-8 max-w-xl mx-auto lg:mx-0">
            Sistem validasi mandiri bebas dari titik kegagalan tunggal (SPOF). Kami menjaga kerahasiaan dokumen dengan AES-256 lokal dan mencatat sidik jari digital (SHA-256) ke Ethereum Sepolia.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 max-w-lg mx-auto lg:mx-0">
            <div className="flex gap-4 text-left p-4 rounded-xl bg-slate-900/50 border border-slate-800/60">
              <ShieldCheck className="w-8 h-8 text-primary-400 shrink-0" />
              <div>
                <h4 className="font-bold text-slate-200">100% Aman & Rahasia</h4>
                <p className="text-xs text-slate-400">Berkas PDF dienkripsi AES-256 pada server sebelum disimpan.</p>
              </div>
            </div>
            <div className="flex gap-4 text-left p-4 rounded-xl bg-slate-900/50 border border-slate-800/60">
              <LinkIcon className="w-8 h-8 text-indigo-400 shrink-0" />
              <div>
                <h4 className="font-bold text-slate-200">Transparan (Sepolia)</h4>
                <p className="text-xs text-slate-400">Hash dokumen dikunci secara abadi di blockchain Ethereum.</p>
              </div>
            </div>
          </div>
        </div>

        {/* Kolom Kanan: Uploader & Live Result */}
        <div className="w-full max-w-lg shrink-0 z-10">
          <div className="glass-panel rounded-3xl p-8 shadow-2xl relative overflow-hidden border border-slate-800">
            {/* Hiasan background */}
            <div className="absolute top-0 right-0 w-48 h-48 bg-primary-600/10 rounded-full blur-3xl -z-10"></div>
            
            <h3 className="text-xl font-bold mb-4 text-white flex items-center gap-2">
              <Search className="w-5 h-5 text-primary-400" /> Verifikator Sertifikat
            </h3>
            <p className="text-xs text-slate-400 mb-6">
              Seret dan taruh (drag & drop) file sertifikat asli berformat PDF Anda. Proses verifikasi langsung berjalan otomatis.
            </p>

            {/* Dropzone */}
            <label className="group flex flex-col items-center justify-center w-full h-44 border-2 border-dashed border-slate-700/60 rounded-2xl cursor-pointer hover:border-primary-500/50 hover:bg-slate-900/40 transition-all">
              <div className="flex flex-col items-center justify-center pt-5 pb-6 text-center px-4">
                <FileUp className="w-12 h-12 text-slate-500 group-hover:text-primary-400 transition-colors mb-3" />
                <p className="text-sm font-semibold text-slate-300 group-hover:text-white transition-colors">Pilih file PDF sertifikat</p>
                <p className="text-xs text-slate-500 mt-1">atau seret file ke sini (Maks. 5 MB)</p>
              </div>
              <input type="file" className="hidden" accept="application/pdf" onChange={handleFileChange} disabled={loading} />
            </label>

            {/* Error Message */}
            {error && (
              <div className="mt-4 p-3 bg-red-950/40 border border-red-500/30 text-red-300 rounded-xl text-xs flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
                {error}
              </div>
            )}

            {/* Loading Spinner */}
            {loading && (
              <div className="mt-6 flex flex-col items-center justify-center gap-3 py-6">
                <div className="w-10 h-10 border-4 border-primary-500 border-t-transparent rounded-full animate-spin"></div>
                <span className="text-xs text-slate-400 font-medium">Menghitung hash SHA-256 dokumen & mencocokkan ke blockchain...</span>
              </div>
            )}

            {/* Verification Result Card */}
            {result && !loading && (
              <div className="mt-6 border-t border-slate-800 pt-6">
                
                {result.status === 'VALID' && (
                  <div className="bg-emerald-950/40 border border-emerald-500/30 rounded-2xl p-5">
                    <div className="flex items-center gap-3 mb-4">
                      <div className="bg-emerald-500/20 p-2 rounded-full border border-emerald-400/30">
                        <ShieldCheck className="w-6 h-6 text-emerald-400" />
                      </div>
                      <div>
                        <span className="text-xs text-emerald-400 font-bold uppercase tracking-wider block">Status Sertifikat</span>
                        <h4 className="text-lg font-bold text-emerald-300">VALID / ASLI</h4>
                      </div>
                    </div>
                    
                    <div className="space-y-3.5 text-xs">
                      <div className="flex justify-between pb-2 border-b border-slate-800">
                        <span className="text-slate-400">Nomor Sertifikat</span>
                        <span className="font-semibold text-slate-200">{result.blockchain_info.certificate_id}</span>
                      </div>
                      <div className="flex justify-between pb-2 border-b border-slate-800">
                        <span className="text-slate-400">Nama Pemilik</span>
                        <span className="font-semibold text-slate-200">{result.blockchain_info.owner_name}</span>
                      </div>
                      <div className="flex justify-between pb-2 border-b border-slate-800">
                        <span className="text-slate-400">Alamat Penerbit (Wallet)</span>
                        <span className="font-mono text-slate-300">{result.blockchain_info.issuer.slice(0,6)}...{result.blockchain_info.issuer.slice(-4)}</span>
                      </div>
                      <div className="flex justify-between pb-2 border-b border-slate-800">
                        <span className="text-slate-400">Tanggal Terbit</span>
                        <span className="font-semibold text-slate-200">{new Date(result.blockchain_info.issued_at * 1000).toLocaleDateString('id-ID', { dateStyle: 'long' })}</span>
                      </div>
                      <div className="pt-1.5 flex flex-col gap-1.5">
                        <span className="text-slate-400 block">SHA-256 Hash Dokumen</span>
                        <span className="font-mono text-[10px] break-all bg-slate-950 p-2 rounded border border-slate-800 text-slate-400 select-all">{calculatedHash}</span>
                      </div>
                    </div>
                  </div>
                )}

                {result.status === 'REVOKED' && (
                  <div className="bg-amber-950/40 border border-amber-500/30 rounded-2xl p-5">
                    <div className="flex items-center gap-3 mb-4">
                      <div className="bg-amber-500/20 p-2 rounded-full border border-amber-400/30">
                        <AlertTriangle className="w-6 h-6 text-amber-400" />
                      </div>
                      <div>
                        <span className="text-xs text-amber-400 font-bold uppercase tracking-wider block">Status Sertifikat</span>
                        <h4 className="text-lg font-bold text-amber-300">REVOKED / DICABUT</h4>
                      </div>
                    </div>

                    <p className="text-xs text-amber-300/80 mb-4 leading-relaxed">
                      Sertifikat ini terdaftar di blockchain, namun status keabsahannya telah dicabut oleh penerbit resmi karena alasan administrasi, pembatalan, atau perubahan dokumen.
                    </p>

                    <div className="space-y-3.5 text-xs">
                      <div className="flex justify-between pb-2 border-b border-slate-800">
                        <span className="text-slate-400">Nomor Sertifikat</span>
                        <span className="font-semibold text-slate-200">{result.blockchain_info.certificate_id}</span>
                      </div>
                      <div className="flex justify-between pb-2 border-b border-slate-800">
                        <span className="text-slate-400">Nama Pemilik</span>
                        <span className="font-semibold text-slate-200">{result.blockchain_info.owner_name}</span>
                      </div>
                      <div className="pt-1.5 flex flex-col gap-1.5">
                        <span className="text-slate-400 block">SHA-256 Hash Dokumen</span>
                        <span className="font-mono text-[10px] break-all bg-slate-950 p-2 rounded border border-slate-800 text-slate-400 select-all">{calculatedHash}</span>
                      </div>
                    </div>
                  </div>
                )}

                {result.status === 'PENDING' && (
                  <div className="bg-sky-950/40 border border-sky-500/30 rounded-2xl p-5">
                    <div className="flex items-center gap-3 mb-4">
                      <div className="bg-sky-500/20 p-2 rounded-full border border-sky-400/30">
                        <Clock className="w-6 h-6 text-sky-400" />
                      </div>
                      <div>
                        <span className="text-xs text-sky-400 font-bold uppercase tracking-wider block">Status Sertifikat</span>
                        <h4 className="text-lg font-bold text-sky-300">PENDING / MENUNGGU</h4>
                      </div>
                    </div>

                    <p className="text-xs text-sky-300/80 leading-relaxed">
                      Dokumen ini telah diunggah dan dienkripsi oleh Admin, namun proses penulisan hash ke blockchain Sepolia via MetaMask belum diselesaikan. Statusnya belum aktif sepenuhnya.
                    </p>
                  </div>
                )}

                {result.status === 'INVALID' && (
                  <div className="bg-red-950/40 border border-red-500/30 rounded-2xl p-5">
                    <div className="flex items-center gap-3 mb-4">
                      <div className="bg-red-500/20 p-2 rounded-full border border-red-400/30">
                        <XCircle className="w-6 h-6 text-red-400" />
                      </div>
                      <div>
                        <span className="text-xs text-red-400 font-bold uppercase tracking-wider block">Status Sertifikat</span>
                        <h4 className="text-lg font-bold text-red-300">INVALID / TIDAK VALID</h4>
                      </div>
                    </div>

                    <p className="text-xs text-red-300/80 mb-4 leading-relaxed">
                      Hash SHA-256 dari file PDF ini tidak ditemukan di Smart Contract blockchain Sepolia. Dokumen ini palsu, dibuat secara ilegal, atau konten di dalamnya (angka, nama, dll.) telah dimanipulasi setelah penerbitan.
                    </p>

                    <div className="pt-1.5 flex flex-col gap-1.5 text-xs">
                      <span className="text-slate-400 block">SHA-256 Hash Dokumen Anda</span>
                      <span className="font-mono text-[10px] break-all bg-slate-950 p-2 rounded border border-slate-800 text-slate-400 select-all">{calculatedHash}</span>
                    </div>
                  </div>
                )}

              </div>
            )}
          </div>
        </div>

      </main>

      {/* Footer */}
      <footer className="border-t border-slate-900 bg-slate-950/60 py-6 text-center text-xs text-slate-500 z-10">
        <div className="max-w-7xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p>© {new Date().getFullYear()} CertiTrust. UAS Kriptografi Semester 6 — Sistem Verifikasi Sertifikat Digital Berbasis Blockchain.</p>
          <div className="flex gap-4 font-medium text-slate-400">
            <span className="flex items-center gap-1"><Lock className="w-3.5 h-3.5" /> AES-256</span>
            <span className="flex items-center gap-1"><HelpCircle className="w-3.5 h-3.5" /> SHA-256</span>
            <a href={`https://sepolia.etherscan.io/address/${SEPOLIA_CONTRACT_ADDRESS}`} target="_blank" rel="noreferrer" className="hover:text-primary-400 flex items-center gap-1 transition">
              <LinkIcon className="w-3.5 h-3.5" /> Smart Contract
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
