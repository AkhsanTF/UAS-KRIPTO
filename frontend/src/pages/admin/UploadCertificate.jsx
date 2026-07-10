import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { useApp, SEPOLIA_CONTRACT_ADDRESS } from '../../context/AppContext';
import { getCertificateContract } from '../../utils/contract';
import { FilePlus, FileUp, AlertTriangle, CheckCircle2, Wallet, ArrowRight, ShieldAlert } from 'lucide-react';

export default function UploadCertificate() {
  const navigate = useNavigate();
  const { token, signer, isConnected, networkOk, walletAddress, connectWallet } = useApp();
  
  const [ownerName, setOwnerName] = useState('');
  const [issuerName, setIssuerName] = useState('Universitas ABC'); // Default
  const [issueDate, setIssueDate] = useState(new Date().toISOString().split('T')[0]);
  const [file, setFile] = useState(null);
  
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState(1); // 1: Input form, 2: Cryptography & SQLite complete, 3: MetaMask transaction progress
  const [error, setError] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const [issuedCertId, setIssuedCertId] = useState(null);

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    if (!selectedFile) return;

    if (selectedFile.type !== 'application/pdf') {
      setError('Hanya file berformat PDF yang diizinkan!');
      setFile(null);
      return;
    }

    if (selectedFile.size > 5 * 1024 * 1024) {
      setError('Ukuran file melebihi batas maksimal 5 MB!');
      setFile(null);
      return;
    }

    setError('');
    setFile(selectedFile);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!ownerName || !issuerName || !issueDate || !file) {
      setError('Semua form input dan file PDF wajib diisi!');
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

    setError('');
    setLoading(true);
    setStep(2);
    setStatusMsg('1/3: Mengunggah berkas, menghitung hash SHA-256 asli & mengenkripsi PDF menggunakan AES-256...');

    try {
      // 1. Kirim berkas dan metadata ke API backend Go
      const formData = new FormData();
      formData.append('file', file);
      formData.append('owner_name', ownerName);
      formData.append('issuer_name', issuerName);
      formData.append('issue_date', new Date(issueDate).toISOString());
      formData.append('issuer_wallet', walletAddress);

      const res = await axios.post('/api/certificates', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
          Authorization: `Bearer ${token}`
        }
      });

      if (!res.data.success) {
        throw new Error(res.data.message || 'Gagal menyimpan berkas di server');
      }

      const certData = res.data.data;
      setIssuedCertId(certData.id);

      // 2. Transisi ke step MetaMask
      setStep(3);
      setStatusMsg('2/3: Memulai otorisasi MetaMask. Harap tanda tangani transaksi smart contract...');

      // Inisialisasi kontrak pintar
      const contract = getCertificateContract(SEPOLIA_CONTRACT_ADDRESS, signer);
      const hashBytes32 = '0x' + certData.hash;

      console.log("Mengirim transaksi pencatatan ke blockchain Sepolia...");
      // Panggil fungsi `issueCertificate(bytes32,string,string)`
      const tx = await contract.issueCertificate(
        hashBytes32,
        certData.certificate_number,
        certData.owner_name
      );

      setStatusMsg('3/3: Transaksi dikirim ke Ethereum Sepolia. Menunggu konfirmasi penambangan block...');
      
      // Tunggu konfirmasi mining (1 block)
      const receipt = await tx.wait();
      console.log("Transaksi berhasil ditambang. Hash:", receipt.hash);

      // 3. Konfirmasi ke backend bahwa transaksi sukses
      setStatusMsg('Finalisasi: Menyimpan hash transaksi di database lokal...');
      const confirmRes = await axios.put(`/api/certificates/${certData.id}/confirm-tx`, {
        blockchain_tx: receipt.hash
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (confirmRes.data.success) {
        setStatusMsg('Sertifikat berhasil diterbitkan secara penuh!');
        alert('Sertifikat Berhasil Diterbitkan dan Dicatat di Blockchain Sepolia!');
        navigate(`/admin/detail/${certData.id}`);
      } else {
        throw new Error(confirmRes.data.message || 'Gagal menyimpan transaksi hash di lokal.');
      }

    } catch (err) {
      console.error(err);
      setStep(1); // Balikkan ke form jika gagal
      
      // Penanganan error pembatalan transaksi MetaMask
      if (err.code === 'ACTION_REJECTED' || (err.message && err.message.includes('rejected'))) {
        setError('Penerbitan dibatalkan: Transaksi ditolak pengguna di MetaMask.');
      } else if (err.response && err.response.data && err.response.data.message) {
        setError(err.response.data.message);
      } else {
        setError(err.message || 'Terjadi kesalahan sistem saat memproses penerbitan.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-extrabold text-white tracking-tight flex items-center gap-2">
          <FilePlus className="w-8 h-8 text-primary-500" /> Terbitkan Baru
        </h1>
        <p className="text-slate-400 text-xs mt-1">Daftarkan sertifikat baru secara permanen di blockchain dengan enkripsi berkas digital.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Kolom Kiri: Form/Status */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* Card Form Utama */}
          <div className="glass-panel rounded-2xl p-8 border border-slate-900/60 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-primary-600/5 rounded-full blur-3xl -z-10"></div>
            
            {step === 1 ? (
              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-xs font-semibold text-slate-400 mb-2">Nama Lengkap Pemilik</label>
                    <input
                      type="text"
                      placeholder="Contoh: Alice Smith, S.Kom."
                      value={ownerName}
                      onChange={(e) => setOwnerName(e.target.value)}
                      className="block w-full px-4 py-3 bg-slate-950 border border-slate-800 rounded-xl text-sm placeholder-slate-600 text-white focus:outline-none focus:border-primary-500 transition-colors"
                      disabled={loading}
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-400 mb-2">Instansi Penerbit</label>
                    <input
                      type="text"
                      placeholder="Contoh: Universitas ABC"
                      value={issuerName}
                      onChange={(e) => setIssuerName(e.target.value)}
                      className="block w-full px-4 py-3 bg-slate-950 border border-slate-800 rounded-xl text-sm placeholder-slate-600 text-white focus:outline-none focus:border-primary-500 transition-colors"
                      disabled={loading}
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-400 mb-2">Tanggal Terbit</label>
                    <input
                      type="date"
                      value={issueDate}
                      onChange={(e) => setIssueDate(e.target.value)}
                      className="block w-full px-4 py-3 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white focus:outline-none focus:border-primary-500 transition-colors"
                      disabled={loading}
                    />
                  </div>
                </div>

                {/* PDF Dropzone */}
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-2">Pilih File PDF Sertifikat Asli</label>
                  <label className="group flex flex-col items-center justify-center w-full h-36 border-2 border-dashed border-slate-800 rounded-xl cursor-pointer hover:border-primary-500/50 hover:bg-slate-900/10 transition-all">
                    <div className="flex flex-col items-center justify-center pt-4 pb-4 text-center px-4">
                      <FileUp className="w-10 h-10 text-slate-600 group-hover:text-primary-400 transition-colors mb-2" />
                      {file ? (
                        <p className="text-sm font-semibold text-emerald-400">{file.name}</p>
                      ) : (
                        <>
                          <p className="text-sm font-semibold text-slate-355 group-hover:text-white transition-colors">Pilih berkas PDF sertifikat</p>
                          <p className="text-xs text-slate-500 mt-0.5">(Maksimal 5 MB)</p>
                        </>
                      )}
                    </div>
                    <input type="file" className="hidden" accept="application/pdf" onChange={handleFileChange} disabled={loading} />
                  </label>
                </div>

                {error && (
                  <div className="p-3.5 bg-red-950/40 border border-red-500/30 text-red-300 rounded-xl text-xs flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  className="w-full bg-primary-600 border border-primary-500 text-white hover:bg-primary-500 transition font-bold py-3 rounded-xl text-sm shadow-md hover:shadow-primary-500/10 flex items-center justify-center gap-2"
                  disabled={loading}
                >
                  Proses & Menerbitkan <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            ) : (
              // Status Loading Kriptografis / MetaMask
              <div className="flex flex-col items-center justify-center py-12 text-center space-y-6">
                <div className="relative">
                  {/* Circular Loader */}
                  <div className="w-16 h-16 border-4 border-primary-500 border-t-transparent rounded-full animate-spin"></div>
                  <div className="absolute inset-0 flex items-center justify-center text-xs font-bold text-slate-400">
                    {step === 2 ? '1/3' : '2/3'}
                  </div>
                </div>

                <div className="space-y-2 max-w-md">
                  <h4 className="font-extrabold text-white text-lg">Penerbitan Sertifikat Berjalan</h4>
                  <p className="text-sm text-primary-400 font-semibold animate-pulse">{statusMsg}</p>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    Jangan menutup halaman atau me-refresh browser. Harap perhatikan notifikasi popup dompet MetaMask Anda untuk menyetujui transaksi gas.
                  </p>
                </div>
              </div>
            )}

          </div>
        </div>

        {/* Kolom Kanan: Keamanan & Status Wallet */}
        <div className="space-y-6">
          {/* Wallet check */}
          <div className="glass-panel rounded-2xl p-6 border border-slate-900/60 space-y-4">
            <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
              <Wallet className="w-4 h-4 text-indigo-400" /> Kesiapan Wallet
            </h3>
            <div className="space-y-3.5 text-xs">
              <div className="flex justify-between pb-2 border-b border-slate-800">
                <span className="text-slate-500">MetaMask Terpasang</span>
                <span className="font-bold text-emerald-400">YA</span>
              </div>
              <div className="flex justify-between pb-2 border-b border-slate-800">
                <span className="text-slate-500">Koneksi Wallet</span>
                {isConnected ? (
                  <span className="font-bold text-emerald-400">Connected</span>
                ) : (
                  <span className="font-bold text-red-400">Disconnected</span>
                )}
              </div>
              <div className="flex justify-between pb-2 border-b border-slate-800">
                <span className="text-slate-500">Jaringan Sepolia Testnet</span>
                {networkOk ? (
                  <span className="font-bold text-emerald-400">OK (Sepolia)</span>
                ) : (
                  <span className="font-bold text-amber-400">Salah Jaringan</span>
                )}
              </div>
            </div>
          </div>

          {/* Syarat Keamanan */}
          <div className="glass-panel rounded-2xl p-6 border border-slate-900/60 space-y-3.5">
            <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
              <ShieldAlert className="w-4 h-4 text-primary-400" /> Informasi Teknis
            </h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Berkas sertifikat PDF asli akan diubah menjadi **SHA-256 hash** yang unik. Hash ini dikirim ke blockchain Sepolia, bertindak sebagai sidik jari permanen berkas tersebut.
            </p>
            <p className="text-xs text-slate-400 leading-relaxed">
              File PDF itu sendiri akan **dienkripsi secara simetris** di server menggunakan algoritma **AES-256** berkunci acak 256-bit unik. Tanpa kunci AES di database lokal, siapa pun (termasuk penyusup server) tidak dapat membaca isi dokumen sertifikat tersebut.
            </p>
          </div>
        </div>

      </div>
    </div>
  );
}
