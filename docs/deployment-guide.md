# Deployment Guide (Panduan Penyebaran)

Dokumen ini menjelaskan langkah-langkah untuk menyebarkan (deploy) aplikasi **CertiTrust** ke production menggunakan **Vercel** (Frontend) dan **Render** (Backend).

---

## 1. Penyebaran Smart Contract (Ethereum Sepolia)

Sebelum melakukan deployment frontend dan backend, Smart Contract harus disebarkan ke jaringan Sepolia.

1. Masuk ke folder `blockchain`.
2. Edit file `hardhat.config.js` atau gunakan environment variables pada system/server.
3. Jalankan command deployment:
   ```bash
   npx hardhat run scripts/deploy.js --network sepolia
   ```
4. Catat **Alamat Smart Contract** hasil keluaran terminal (e.g. `0x82e20b33b0005C8348b64e03d4E6b2C021eD1a9E`).

---

## 2. Penyebaran Backend Go (Render)

Render sangat cocok untuk hosting Go API. Karena SQLite dan berkas unggahan di simpan secara lokal, kita wajib menambahkan **Persistent Disk** di Render agar data tidak hilang ketika web service melakukan restart/redeploy.

### Langkah-langkah di Render Dashboard:
1. Klik **New +** -> **Web Service**.
2. Hubungkan repository GitHub Anda.
3. Konfigurasikan Web Service:
   - **Name**: `certitrust-backend`
   - **Language**: `Go`
   - **Build Command**: `cd backend && go build -o main cmd/main.go`
   - **Start Command**: `cd backend && ./main`
   - **Instance Type**: `Free` (atau sesuai keinginan)
4. Masuk ke tab **Advanced** dan tambahkan **Environment Variables**:
   - `PORT`: `8080` (Render mendeteksinya secara otomatis)
   - `DB_PATH`: `/data/database/certs.db` *(Mengarahkan ke folder disk persisten)*
   - `UPLOAD_DIR`: `/data/uploads` *(Mengarahkan ke folder disk persisten)*
   - `JWT_SECRET`: `pilih-kunci-jwt-rahasia-anda-disini`
   - `SEPOLIA_RPC_URL`: `https://ethereum-sepolia-rpc.publicnode.com` (atau RPC Alchemy/Infura Anda)
   - `CONTRACT_ADDRESS`: `ALAMAT_SMART_CONTRACT_SEPOLIA_ANDA`
5. Masuk ke tab **Disks** (Penting!):
   - Klik **Add Disk**.
   - **Name**: `certitrust-data`
   - **Mount Path**: `/data`
   - **Size**: `1 GB` (cukup untuk ribuan sertifikat SQLite)
6. Klik **Create Web Service**. Tunggu proses deployment hingga selesai dan catat URL backend Render Anda (misal: `https://certitrust-backend.onrender.com`).

---

## 3. Penyebaran Frontend React (Vercel)

Vercel adalah platform terbaik untuk deploy SPA React.

### Langkah-langkah di Vercel Dashboard:
1. Pastikan alamat kontrak pintar di `frontend/src/context/AppContext.jsx` sudah diperbarui pada variabel `SEPOLIA_CONTRACT_ADDRESS` dengan alamat kontrak Anda.
2. Pastikan file `frontend/vercel.json` sudah disesuaikan pada rewrite rule untuk mengarah ke url backend Render Anda:
   ```json
   {
     "rewrites": [
       {
         "source": "/api/:path*",
         "destination": "https://certitrust-backend.onrender.com/api/:path*"
       },
       {
         "source": "/(.*)",
         "destination": "/index.html"
       }
     ]
   }
   ```
3. Klik **New Project** di dashboard Vercel.
4. Hubungkan repository GitHub Anda.
5. Konfigurasikan proyek:
   - **Framework Preset**: `Vite`
   - **Root Directory**: `frontend`
6. Klik **Deploy**. Vercel akan otomatis melakukan build dan memberikan alamat URL public untuk DApp Anda.

---

## 4. Pengujian Akhir Production
- Buka URL Frontend Vercel Anda di browser.
- Coba lakukan verifikasi dokumen PDF acak (harus menampilkan status **INVALID**).
- Masuk ke area admin (`/login`), masukkan kredensial `admin` / `admin123`.
- Hubungkan wallet MetaMask Anda dan pastikan jaringan aktif adalah Sepolia.
- Unggah file PDF sertifikat baru, isi nama pemilik, klik **Terbitkan**.
- Setujui transaksi di MetaMask.
- Tunggu hingga proses selesai dan status berubah menjadi **Active** di detail sertifikat.
- Buka halaman verifikasi publik, unggah PDF yang sama, dan pastikan status verifikasi menampilkan **VALID** dengan detail blockchain yang akurat!
