# 🔐 CertiTrust: Sistem Verifikasi Keaslian Sertifikat Digital
> Proyek UAS Kriptografi Semester 6 — Sistem verifikasi sertifikat digital anti-pemalsuan menggunakan **Hybrid Cryptography (AES-256 & SHA-256)** dan **Blockchain Ethereum (Sepolia Testnet)**.

README ini dibuat khusus untuk membantu teman-teman tim proyek memahami **cara kerja sistem**, alur kriptografi, serta integrasi blockchain secara mudah dan visual.

---

## 🗺️ Gambaran Umum Sistem
Aplikasi ini memisahkan penyimpanan berkas sertifikat dan pembuktian keabsahan berkas:
1. **Off-Chain (Server Lokal & DB)**: Menyimpan berkas PDF yang sudah **dienkripsi AES-256** dan menyimpan database lokal (SQLite) berisi metadata pendukung dan kunci AES.
2. **On-Chain (Blockchain Sepolia)**: Menyimpan **hash SHA-256** (sidik jari digital) dari berkas PDF asli. Bersifat permanen (*immutable*) dan tidak dapat dimanipulasi oleh siapa pun.

---

## ⚙️ Cara Kerja & Alur Data (Step-by-Step)

Secara garis besar, ada 3 alur utama dalam sistem ini:
1. **Alur Penerbitan (Issuance)**
2. **Alur Verifikasi (Verification)**
3. **Alur Pencabutan (Revocation)**

### 1. Alur Penerbitan (Admin Upload & Issue)
Saat admin mengunggah sertifikat baru, sistem melakukan dua proses kriptografi sekaligus:

```mermaid
flowchart TD
    PDF[File PDF Asli] -->|Proses 1: Hashing| SHA[SHA-256 Algorithm]
    SHA -->|Hasil| DocHash[SHA-256 Hash\n64 Karakter Hex]
    DocHash -->|Kirim via MetaMask| Blockchain[(Ethereum Sepolia)]

    PDF -->|Proses 2: Enkripsi| AES[AES-256-GCM]
    GenKey[Pembangkit Kunci Kripto] -->|AES Key Unik| AES
    AES -->|Hasil Enkripsi| EncPDF[File .enc Terenkripsi]
    EncPDF -->|Simpan di Disk| LocalServer[(uploads/ folder)]
    GenKey -->|Simpan Terenkripsi| LocalDB[(SQLite Database)]
```

* **Langkah-langkah Teknis:**
  1. **Upload**: Admin memasukkan data pemilik dan mengunggah berkas PDF asli ke Backend.
  2. **Hashing**: Backend menghitung hash **SHA-256** dari PDF asli. Nilai hash ini unik; jika isi PDF diubah sedikit saja (bahkan 1 spasi), nilai hash-nya akan berubah total.
  3. **Enkripsi**: Backend menghasilkan kunci **AES 256-bit** acak. File PDF asli dienkripsi menggunakan **AES-256-GCM** menjadi berkas terenkripsi (`.enc`) dan disimpan di folder `uploads/`. Kunci AES disimpan di database SQLite.
  4. **Pencatatan Blockchain**: Backend mengembalikan nilai hash ke Frontend. Frontend meminta Admin membuka **MetaMask** untuk memicu transaksi ke Smart Contract di Sepolia Testnet. Transaksi ini menulis data `(hash, ID, ownerName, issuerAddress)` ke dalam blockchain.
  5. **Konfirmasi**: Setelah transaksi dikonfirmasi di blockchain, Frontend mengirim hash transaksi ke Backend untuk mengubah status sertifikat dari `Pending` menjadi `Active` di database SQLite.

---

### 2. Alur Verifikasi (Public Verification)
Siapa pun (tanpa perlu login) dapat memverifikasi keaslian file sertifikat PDF yang mereka pegang.

```mermaid
flowchart TD
    UploadPDF[Upload PDF Sertifikat oleh Verifikator] -->|Hashing Lokal di Frontend| ClientSHA[SHA-256 Algorithm]
    ClientSHA -->|Hasil Hash| ClientHash[SHA-256 Hash]
    
    ClientHash -->|Request Verify| BackendAPI[Backend Go /api/verify]
    BackendAPI -->|Panggil getCertificate| ReadChain[Membaca Blockchain Sepolia]
    
    ReadChain -->|Jika Hash Terdaftar & Revoked=false| Valid([VALID / ASLI - Hijau])
    ReadChain -->|Jika Hash Terdaftar & Revoked=true| Revoked([REVOKED / DICABUT - Oranye])
    ReadChain -->|Jika Hash Tidak Ada di Blockchain| SQLiteCheck{Cek SQLite Lokal}
    
    SQLiteCheck -->|Jika Status = Pending| Pending([PENDING MetaMask - Biru])
    SQLiteCheck -->|Jika Tidak Ada Sama Sekali| Invalid([INVALID / PALSU - Merah])
```

* **Langkah-langkah Teknis:**
  1. **Hashing Lokal**: Verifikator mengunggah PDF ke halaman verifikasi. Frontend menghitung hash SHA-256 file tersebut **langsung di browser pengguna** (menggunakan Web Crypto API). File PDF asli tidak dikirim ke internet demi privasi dan menghemat bandwidth.
  2. **Kirim Hash**: Hash yang didapat dikirim ke backend via endpoint `/api/verify`.
  3. **Cek Blockchain**: Backend memanggil fungsi `getCertificate(bytes32)` di Smart Contract Sepolia menggunakan RPC node.
  4. **Penentuan Status**:
     * **VALID (Hijau)**: Hash ditemukan di blockchain dan status `revoked == false`. Data yang tampil (nama pemilik, nomor, dll.) adalah data resmi yang ditarik dari blockchain, bukan dari database lokal!
     * **REVOKED (Oranye)**: Hash ditemukan di blockchain tetapi status `revoked == true`. Artinya sertifikat asli namun telah dicabut oleh penerbit.
     * **PENDING (Biru)**: Hash tidak ada di blockchain tetapi ada di database lokal dengan status `Pending` (artinya admin baru upload ke server tapi belum menyelesaikan transaksi MetaMask).
     * **INVALID (Merah)**: Hash tidak terdaftar sama sekali di blockchain maupun database lokal. Ini menandakan dokumen tersebut palsu atau isinya telah dimanipulasi setelah diterbitkan.

---

### 3. Alur Pencabutan (Revocation)
Jika admin ingin membatalkan/mencabut sertifikat (misal karena salah input atau pembatalan status kelulusan):
1. Admin menekan tombol **Revoke** di Dashboard.
2. Frontend memicu MetaMask untuk memanggil fungsi `revokeCertificate(bytes32)` di blockchain Sepolia.
3. Setelah transaksi sukses on-chain, status sertifikat di database SQLite lokal diubah menjadi `Revoked`.

---

## 🔒 Konsep Kriptografi yang Digunakan

### A. SHA-256 (Secure Hash Algorithm)
* **Mengapa dipakai?** Untuk menjamin *Integrity* (keutuhan dokumen).
* **Karakteristik**: SHA-256 bersifat satu arah (one-way). Kita tidak bisa mengembalikan file PDF dari sebuah hash, tetapi kita bisa dengan mudah membuktikan bahwa file PDF tersebut menghasilkan hash yang sama.
* **Efek Avalanche**: Mengubah satu titik kecil pada PDF akan mengubah seluruh string hash secara drastis, sehingga manipulasi sekecil apa pun pasti terdeteksi.

### B. AES-256-GCM (Advanced Encryption Standard)
* **Mengapa dipakai?** Untuk menjamin *Confidentiality* (kerahasiaan dokumen).
* **Karakteristik**: AES-256 adalah enkripsi simetris berskala militer yang sangat cepat. Mode GCM (Galois/Counter Mode) menjamin bahwa file terenkripsi di folder `uploads/` tidak dapat disunting secara ilegal di disk server.
* **Keamanan**: Kunci enkripsi dibangkitkan secara acak dan berbeda-beda untuk tiap sertifikat. Jika file `.enc` bocor atau server diretas, penyusup tidak akan bisa membuka isi file tersebut tanpa memiliki kunci AES yang disimpan terpisah di database SQLite.

---

## 📂 Struktur Data Database (SQLite & Blockchain)

Untuk menjaga performa dan menghemat biaya gas (*gas fee*), data dibagi menjadi dua bagian:

| Data Lokal (SQLite) | Data Blockchain (Sepolia) |
| :--- | :--- |
| Nomor Sertifikat (`CERT-YYYY-XXXXX`) | Nomor Sertifikat |
| Nama Pemilik | Nama Pemilik |
| Instansi Penerbit | - |
| Berkas PDF Terenkripsi (`uploads/*.enc`) | - |
| **Kunci AES-256 (Base64)** | - |
| **SHA-256 Hash PDF Asli** | **SHA-256 Hash PDF Asli** (Sebagai KEY) |
| Wallet Penerbit & Hash Transaksi | Alamat Wallet Penerbit |
| Tanggal Terbit | Timestamp Blok (`issuedAt`) |
| Status (`Pending`/`Active`/`Revoked`) | Status Pencabutan (`revoked`) |

---

## 📁 Struktur Folder Proyek
```
UAS/
├── blockchain/         # Hardhat Project (Solidity smart contract & unit tests)
│   ├── contracts/      # Smart Contract (.sol)
│   ├── scripts/        # Script deployment ke Sepolia
│   └── test/           # Pengujian unit smart contract
├── backend/            # Go Gin API Server
│   ├── cmd/            # Entrypoint (main.go)
│   ├── configs/        # Konfigurasi aplikasi (.env reader)
│   ├── database/       # Tempat certs.db (SQLite)
│   ├── uploads/        # Tempat file PDF terenkripsi (.enc)
│   └── internal/       # Modul inti (blockchain client, crypto, handlers, models)
├── frontend/           # React 19 + Vite + Tailwind CSS
│   └── src/
│       ├── context/    # AppContext (manajemen wallet & auth admin)
│       ├── pages/      # Halaman utama, verifikasi, dashboard admin
│       └── utils/      # ABI Smart contract untuk interaksi MetaMask
└── docs/               # Laporan Lengkap UAS & Sequence/Activity Diagram
```

---

## 🚀 Cara Menjalankan untuk Pengujian Lokal

### 1. Prasyarat
* Pasang [Node.js](https://nodejs.org/) & [Go](https://go.dev/).
* Pasang ekstensi [MetaMask](https://metamask.io/) di browser Anda dan pastikan terhubung ke jaringan **Ethereum Sepolia Testnet** (Anda bisa meminta faucet gratis Sepolia ETH jika saldo kosong).

### 2. Jalankan Backend
1. Masuk ke folder `backend/` dan pasang dependensi:
   ```bash
   cd backend
   go mod tidy
   ```
2. Jalankan server backend:
   ```bash
   go run cmd/main.go
   ```
   *(Server berjalan di port `8080` dan otomatis membuat file database SQLite `database/certs.db`)*.

### 3. Jalankan Frontend
1. Buka terminal baru, masuk ke folder `frontend/` dan pasang modul:
   ```bash
   cd frontend
   npm install
   ```
2. Jalankan frontend:
   ```bash
   npm run dev
   ```
   *(Aplikasi web dapat diakses di `http://localhost:3000`)*.
3. Login ke Dashboard Admin menggunakan akun bawaan:
   * **Username**: `admin`
   * **Password**: `admin123`
