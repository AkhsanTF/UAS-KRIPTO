# Analisis Kebutuhan Sistem (Requirements Analysis)

Dokumen ini mendefinisikan kebutuhan fungsional (Functional Requirements) dan kebutuhan non-fungsional (Non-Functional Requirements) untuk **Sistem Verifikasi Keaslian Sertifikat Digital Berbasis Blockchain Menggunakan Smart Contract Ethereum dan Hybrid Cryptography (AES-256 & SHA-256)**.

---

## 1. Kebutuhan Fungsional (Functional Requirements)

Kebutuhan fungsional mendefinisikan fitur dan perilaku spesifik yang harus disediakan oleh sistem.

| ID | Nama Kebutuhan | Deskripsi | Aktor | Prioritas |
|---|---|---|---|---|
| **FR-01** | Autentikasi Admin | Sistem harus memungkinkan Admin untuk masuk (login) menggunakan username dan password yang valid untuk mengakses dashboard. | Admin | High |
| **FR-02** | Integrasi MetaMask (Connect Wallet) | Sistem harus dapat menghubungkan dompet kripto MetaMask milik Admin untuk melakukan tanda tangan transaksi blockchain. | Admin | High |
| **FR-03** | Unggah Sertifikat PDF | Admin dapat mengunggah file sertifikat asli berformat PDF serta memasukkan nama pemilik dan metadata sertifikat. | Admin | High |
| **FR-04** | Pembangkitan Kunci AES | Sistem harus membangkitkan kunci enkripsi AES-256 yang unik untuk setiap sertifikat yang berhasil diunggah. | Sistem | High |
| **FR-05** | Enkripsi File PDF (AES-256) | Sistem harus mengenkripsi file PDF asli menggunakan AES-256 dengan kunci unik sebelum disimpan di server. | Sistem | High |
| **FR-06** | Pembuatan Hash Dokumen (SHA-256) | Sistem harus menghitung hash SHA-256 dari file PDF asli (sebelum dienkripsi) sebagai representasi sidik jari digital dokumen. | Sistem | High |
| **FR-07** | Penyimpanan Data Lokal & SQLite | Sistem harus menyimpan file terenkripsi di folder `uploads/` dan metadata sertifikat (termasuk kunci AES terenkripsi/encoded) ke database SQLite. | Sistem | High |
| **FR-08** | Pencatatan On-Chain (Smart Contract) | Frontend (melalui MetaMask) harus mengirimkan hash SHA-256 dan metadata sertifikat ke Smart Contract Ethereum Sepolia. | Admin | High |
| **FR-09** | Pembaruan Transaksi Blockchain | Sistem harus menyimpan hash transaksi blockchain (`tx_hash`) ke dalam database setelah transaksi berhasil dikonfirmasi. | Sistem | High |
| **FR-10** | Pencabutan Sertifikat (Revoke) | Admin dapat mencabut status sertifikat melalui MetaMask, mengubah statusnya menjadi `revoked` di blockchain dan SQLite. | Admin | High |
| **FR-11** | Verifikasi Sertifikat (Tanpa Login) | Verifikator (publik) dapat mengunggah file PDF sertifikat untuk memverifikasi keasliannya tanpa perlu login. | Verifikator | High |
| **FR-12** | Pencocokan Hash dan Status | Sistem menghitung hash PDF yang diunggah verifikator, membandingkannya dengan blockchain, lalu menampilkan status: Valid, Invalid, atau Revoked beserta info transaksi. | Sistem | High |
| **FR-13** | Dashboard Statistik Admin | Admin dapat melihat statistik ringkas seperti total sertifikat aktif, total sertifikat dicabut, dan riwayat aktivitas terbaru. | Admin | Medium |
| **FR-14** | Daftar dan Detail Sertifikat | Admin dapat melihat daftar seluruh sertifikat yang telah diterbitkan beserta detail metadata dan tautan transaksi Etherscan. | Admin | Medium |

---

## 2. Kebutuhan Non-Fungsional (Non-Functional Requirements)

Kebutuhan non-fungsional mendefinisikan batasan, standar kualitas, dan kualitas sistem secara keseluruhan.

| ID | Kategori | Deskripsi | Prioritas |
|---|---|---|---|
| **NFR-01** | Keamanan (Security) | File PDF tidak boleh disimpan dalam bentuk plaintext di server. Semua file wajib terenkripsi menggunakan AES-256. | High |
| **NFR-02** | Integritas (Integrity) | Hash sertifikat yang disimpan pada Ethereum Sepolia bersifat *immutable* (tidak dapat diubah) guna mencegah pemalsuan data. | High |
| **NFR-03** | Kerahasiaan Kunci (Key Confidentiality) | Kunci enkripsi AES-256 untuk setiap sertifikat harus disimpan secara aman di SQLite (misalnya dalam bentuk base64 dengan enkripsi tambahan/env protection). | High |
| **NFR-04** | Validasi Input | Sistem harus menolak file sertifikat yang bukan berformat PDF atau yang ukurannya melebihi batasan maksimal (maksimal 5 MB). | High |
| **NFR-05** | Kompatibilitas Dompet | Aplikasi web harus terintegrasi dengan ekstensi browser MetaMask versi terbaru pada browser berbasis Chromium dan Firefox. | High |
| **NFR-06** | Kecepatan Verifikasi | Proses penghitungan hash SHA-256 di frontend dan pencocokan dengan blockchain Sepolia harus selesai dalam waktu kurang dari 5 detik (tergantung latensi jaringan RPC). | Medium |
| **NFR-07** | Keamanan Sesi (Session Security) | Akses ke API Admin harus dilindungi dengan JSON Web Token (JWT) dengan masa kedaluwarsa 24 jam. | High |
| **NFR-08** | UI/UX & Responsive Design | Antarmuka pengguna harus responsif (ramah perangkat seluler dan desktop) dengan desain modern berbasis Tailwind CSS. | Medium |
| **NFR-09** | Penanganan Kesalahan (Error Handling) | Sistem harus memberikan umpan balik (feedback) yang jelas jika koneksi MetaMask gagal, transaksi dibatalkan oleh pengguna, atau jaringan Sepolia mengalami gangguan. | High |
