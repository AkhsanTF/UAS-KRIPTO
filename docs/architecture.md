# Arsitektur Sistem (System Architecture)

Dokumen ini menjelaskan rancangan arsitektur sistem, interaksi komponen, alur kriptografi, serta aspek keamanan yang diimplementasikan pada **Sistem Verifikasi Keaslian Sertifikat Digital**.

---

## 1. Diagram Arsitektur Sistem (System Architecture Diagram)

Sistem ini menggunakan arsitektur 3-tier hybrid yang memisahkan lapisan presentasi (Frontend), lapisan logika bisnis (Backend), dan lapisan penyimpanan kekal (Blockchain & Database lokal).

```mermaid
flowchart TB
    subgraph Client [Presentation Tier - Frontend]
        Browser[Web Browser]
        React[React 19 Frontend]
        MetaMask[MetaMask Extension]
        
        Browser <--> React
        React <--> MetaMask
    end

    subgraph Server [Application & Storage Tier - Backend]
        Gin[Gin Web Framework Go]
        GORM[GORM ORM]
        SQLite[(SQLite DB)]
        Storage[(Local File Storage\n/uploads)]

        React <-->|REST API + JWT| Gin
        Gin <--> GORM
        GORM <--> SQLite
        Gin <-->|Simpan Encrypted PDF| Storage
    end

    subgraph BlockchainTier [Blockchain Tier]
        Sepolia[Ethereum Sepolia Testnet]
        SC[Certificate Smart Contract]
        RPC[Public RPC Node\nInfura/Alchemy/Public]

        MetaMask <-->|Kirim Transaksi / Gas| Sepolia
        Sepolia <--> SC
        Gin -->|Query Status via RPC| RPC
        RPC --> SC
    end
```

---

## 2. Alur Kriptografi (Cryptography Flow Diagram)

Desain Hybrid Cryptography ini menggabungkan kecepatan **Symmetric Encryption (AES-256)** untuk kerahasiaan dokumen besar dan keandalan **Cryptographic Hashing (SHA-256)** untuk pembuktian integritas dokumen di blockchain.

```mermaid
flowchart TD
    subgraph Issuance [Proses Penerbitan oleh Admin]
        PDF[File PDF Asli]
        
        PDF -->|Proses 1: Hashing| SHA[SHA-256 Algorithm]
        SHA -->|Hasil| DocHash[SHA-256 Hash\n32 bytes / 64 hex]
        DocHash -->|Dicatat via MetaMask| Blockchain[(Ethereum Blockchain)]

        PDF -->|Proses 2: Enkripsi| AES[AES-256-GCM / CBC]
        GenKey[Pembangkit Kunci Kripto] -->|AES Key Unik| AES
        AES -->|Hasil| EncPDF[File PDF Terenkripsi]
        EncPDF -->|Simpan| LocalServer[(Storage Server)]
        GenKey -->|Simpan Terenkripsi| LocalDB[(SQLite Database)]
    end

    subgraph Verification [Proses Verifikasi oleh Publik]
        UploadPDF[Upload PDF Sertifikat oleh Verifikator]
        UploadPDF -->|Hashing Lokal di Frontend| ClientSHA[SHA-256 Algorithm]
        ClientSHA -->|Hasil Hash| ClientHash[SHA-256 Hash]
        
        ClientHash -->|Request Verify| BackendAPI[Backend Go /verify]
        BackendAPI -->|Call getCertificate| ReadChain[Read Blockchain State]
        ReadChain -->|Return| ChainHash[Hash & Status On-chain]
        
        ClientHash <-->|Bandingkan Hash| ChainHash
        ChainHash -->|Sama & Aktif| Valid([VALID])
        ChainHash -->|Sama & Dicabut| Revoked([REVOKED])
        ChainHash -->|Tidak Cocok / Tidak Ada| Invalid([INVALID])
    end
```

---

## 3. Komponen Internal Tiga Tier (Detailed Components)

### A. Frontend (React 19)
- **Routing & Guard**: `React Router DOM` untuk navigasi halaman admin (dilindungi token JWT) dan halaman verifikasi publik.
- **Provider State**: Context API untuk manajemen state login admin dan koneksi wallet MetaMask.
- **Ethers.js Client**: Digunakan untuk berinteraksi langsung dengan Smart Contract (menghubungkan dompet, memicu transaksi `issueCertificate` dan `revokeCertificate`).
- **Web Crypto API**: Library bawaan browser untuk menghitung hash SHA-256 berkas PDF secara lokal di browser verifikator sebelum dikirim ke backend, mengurangi beban server.

### B. Backend (Go 1.24+ Gin)
- **REST Controller**: Menangani rute HTTP API `/login`, `/certificates`, `/verify`, dan `/dashboard/statistics`.
- **Crypto Package**:
  - `AES-256-GCM`: Digunakan untuk mengenkripsi file PDF sebelum ditulis ke piringan (disk) dan mendekripsi kembali jika admin mengunduhnya.
  - `SHA-256`: Menghitung hash berkas untuk verifikasi redundansi data di sisi server.
- **Blockchain Connector**: `go-ethereum` (atau query HTTP JSON-RPC) digunakan oleh backend secara read-only untuk memverifikasi status hash di smart contract tanpa membutuhkan MetaMask dari sisi backend.

### C. Blockchain (Solidity Smart Contract)
- **Hardhat Framework**: Lingkungan pengembangan untuk menyusun (compile), menguji (test), dan menerapkan (deploy) smart contract ke Sepolia.
- **Data Immunicability**: Setelah transaksi sukses, SHA-256 hash dokumen terkunci selamanya di blockchain, membuat manipulasi tanggal terbit atau nomor sertifikat secara ilegal menjadi mustahil.

---

## 4. Arsitektur Keamanan (Security Architecture)

Aplikasi ini menerapkan pertahanan berlapis (defense-in-depth) untuk melindungi kerahasiaan, integritas, dan ketersediaan data:

1. **Authentication & Authorization**:
   - Rute Admin API dilindungi oleh **JWT (JSON Web Token)**. Token disimpan di `localStorage` frontend dan dikirim melalui header `Authorization: Bearer <token>`.
   - Kata sandi admin disimpan menggunakan **Bcrypt** dengan work factor tinggi.
2. **Confidentiality (AES-256-GCM)**:
   - File PDF di folder `uploads/` sepenuhnya terenkripsi. Seseorang yang berhasil menyusup ke server file tidak akan bisa membaca isi sertifikat tanpa kunci AES yang tersimpan terpisah di database SQLite.
3. **Data Integrity & Non-Repudiation**:
   - Hash SHA-256 asli bertindak sebagai sidik jari digital yang memastikan dokumen tidak diubah satu bit pun.
   - MetaMask memastikan tanda tangan kriptografis dari wallet Admin terdaftar di blockchain, membuktikan bahwa hanya wallet admin sah yang berhak menerbitkan sertifikat tersebut.
4. **Input & File Validation**:
   - Backend memvalidasi tipe file (`application/pdf`) dan membatasi ukuran unggahan maksimum (5 MB) untuk mencegah serangan Denial of Service (DoS) berbasis pengisian ruang disk.
