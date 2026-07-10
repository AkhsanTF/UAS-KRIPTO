# Use Case Analysis

Dokumen ini mendefinisikan hubungan antara aktor dan aktivitas di dalam **Sistem Verifikasi Keaslian Sertifikat Digital**.

---

## 1. Use Case Diagram

Berikut adalah Use Case Diagram menggunakan Mermaid syntax:

```mermaid
left-to-right-direction
actor "Admin (Issuer)" as Admin
actor "Verifier (Public)" as Verifier

rectangle "Sistem Verifikasi Sertifikat" {
  usecase "UC-01: Login Admin" as UC01
  usecase "UC-02: Connect MetaMask Wallet" as UC02
  usecase "UC-03: Upload & Issue Certificate" as UC03
  usecase "UC-04: View Certificate List" as UC04
  usecase "UC-05: View Certificate Detail" as UC05
  usecase "UC-06: Revoke Certificate" as UC06
  usecase "UC-07: View Dashboard Statistics" as UC07
  usecase "UC-08: Verify Certificate (Public)" as UC08
}

Admin --> UC01
Admin --> UC02
Admin --> UC03
Admin --> UC04
Admin --> UC05
Admin --> UC06
Admin --> UC07

Verifier --> UC08
```

---

## 2. Deskripsi Use Case (Use Case Descriptions)

### UC-01: Login Admin
- **Aktor Utama**: Admin (Issuer)
- **Deskripsi**: Admin melakukan autentikasi ke sistem menggunakan username dan password untuk mengakses dashboard admin.
- **Prekondisi**: Akun admin sudah terdaftar/ter-seed di database.
- **Alur Utama**:
  1. Admin membuka halaman login admin.
  2. Admin memasukkan username dan password.
  3. Admin menekan tombol "Login".
  4. Sistem memverifikasi kredensial di database SQLite.
  5. Sistem menghasilkan JWT token dan mengarahkan Admin ke dashboard.
- **Alur Alternatif**:
  - 3a. Jika kredensial salah, sistem menampilkan pesan error dan tetap di halaman login.
- **Postkondisi**: Admin berhasil masuk ke sesi dashboard admin.

---

### UC-02: Connect MetaMask Wallet
- **Aktor Utama**: Admin (Issuer)
- **Deskripsi**: Admin menghubungkan dompet MetaMask miliknya ke aplikasi web untuk persiapan pengiriman transaksi smart contract.
- **Prekondisi**: Ekstensi MetaMask terpasang di browser dan aktif pada jaringan Sepolia.
- **Alur Utama**:
  1. Admin menekan tombol "Connect Wallet".
  2. MetaMask memicu pop-up otorisasi koneksi.
  3. Admin menyetujui koneksi dompet di MetaMask.
  4. Sistem membaca alamat wallet admin dan menampilkan status "Connected".
- **Alur Alternatif**:
  - 3a. Jika admin membatalkan pop-up MetaMask, sistem menampilkan status wallet terputus dan pesan peringatan.
- **Postkondisi**: Alamat wallet Admin terhubung ke frontend DApp.

---

### UC-03: Upload & Issue Certificate
- **Aktor Utama**: Admin (Issuer)
- **Deskripsi**: Admin mengunggah file PDF dan mendaftarkan sertifikat ke blockchain dan database lokal.
- **Prekondisi**: Admin telah login (UC-01) dan MetaMask terhubung (UC-02) ke akun penerbit yang valid.
- **Alur Utama**:
  1. Admin masuk ke halaman "Upload Sertifikat".
  2. Admin mengisi form (nama pemilik, nomor sertifikat secara otomatis/manual) dan mengunggah berkas PDF asli.
  3. Admin menekan tombol "Issue Certificate".
  4. Frontend mengirimkan data ke REST API backend.
  5. Backend menghitung SHA-256 dari PDF asli, membangkitkan kunci AES unik, mengenkripsi PDF, menyimpan file terenkripsi di server, dan menyimpan metadata di SQLite dengan status `Pending`.
  6. Backend mengirimkan SHA-256 hash dan metadata kembali ke frontend.
  7. Frontend memicu MetaMask untuk memanggil fungsi `issueCertificate` pada Smart Contract dengan parameter hash SHA-256 dan nomor sertifikat.
  8. Admin mengonfirmasi transaksi di MetaMask dan membayar gas fee.
  9. Transaksi berhasil diproses di jaringan Sepolia.
  10. Frontend menangkap transaksi hash (`tx_hash`) dan mengirimkannya ke API backend.
  11. Backend memperbarui status sertifikat menjadi `Active` dan menyimpan `tx_hash` di SQLite.
- **Alur Alternatif**:
  - 8a. Admin membatalkan transaksi di MetaMask: status di SQLite tetap `Pending`, sistem menampilkan pesan bahwa transaksi dibatalkan.
- **Postkondisi**: Hash sertifikat terdaftar di blockchain, file terenkripsi tersimpan di server, dan status aktif di database.

---

### UC-04: View Certificate List
- **Aktor Utama**: Admin (Issuer)
- **Deskripsi**: Admin melihat daftar seluruh sertifikat yang telah diterbitkan beserta statusnya.
- **Prekondisi**: Admin telah login (UC-01).
- **Alur Utama**:
  1. Admin membuka menu "Daftar Sertifikat" di dashboard.
  2. Frontend melakukan request `GET /api/certificates` ke backend.
  3. Backend mengambil seluruh data sertifikat dari SQLite.
  4. Frontend menampilkan tabel daftar sertifikat (Nama, Nomor, Status, Tanggal Rilis).
- **Postkondisi**: Admin melihat daftar sertifikat.

---

### UC-05: View Certificate Detail
- **Aktor Utama**: Admin (Issuer)
- **Deskripsi**: Admin melihat informasi detail suatu sertifikat, termasuk hash blockchain dan riwayat transaksinya.
- **Prekondisi**: Admin telah login (UC-01).
- **Alur Utama**:
  1. Admin memilih salah satu sertifikat dari daftar sertifikat.
  2. Frontend mengarahkan ke halaman detail dan meminta data via `GET /api/certificates/:id`.
  3. Backend mengambil detail data dari SQLite.
  4. Frontend menampilkan detail sertifikat, termasuk nama pemilik, kunci AES, SHA-256 hash asli, status, dan link transaksi ke Sepolia Etherscan.
- **Postkondisi**: Admin melihat detail sertifikat terpilih.

---

### UC-06: Revoke Certificate
- **Aktor Utama**: Admin (Issuer)
- **Deskripsi**: Admin mencabut keabsahan sertifikat yang telah diterbitkan (karena salah cetak, habis masa berlaku, dll.).
- **Prekondisi**: Admin telah login (UC-01), terhubung MetaMask (UC-02), dan sertifikat berstatus `Active`.
- **Alur Utama**:
  1. Admin membuka halaman detail sertifikat (UC-05).
  2. Admin menekan tombol "Revoke Certificate".
  3. Frontend memicu MetaMask untuk memanggil fungsi `revokeCertificate` pada Smart Contract dengan parameter hash SHA-256 sertifikat.
  4. Admin mengonfirmasi transaksi dan membayar gas fee di MetaMask.
  5. Setelah transaksi sukses terkonfirmasi di Sepolia, frontend mengirimkan request pencabutan ke backend `DELETE /api/certificates/:id/revoke` beserta transaksi hash pencabutan.
  6. Backend mengubah status sertifikat menjadi `Revoked` di SQLite.
  7. Sistem menampilkan notifikasi sukses pencabutan.
- **Alur Alternatif**:
  - 4a. Admin membatalkan transaksi di MetaMask: status sertifikat tetap `Active`.
- **Postkondisi**: Sertifikat dicabut baik di blockchain maupun di database SQLite lokal.

---

### UC-07: View Dashboard Statistics
- **Aktor Utama**: Admin (Issuer)
- **Deskripsi**: Admin melihat statistik ringkas performa penerbitan sertifikat pada halaman dashboard.
- **Prekondisi**: Admin telah login (UC-01).
- **Alur Utama**:
  1. Admin membuka halaman Dashboard utama.
  2. Frontend melakukan request `GET /api/dashboard/statistics`.
  3. Backend menghitung total sertifikat aktif, dicabut, pending, dan mengirimkan datanya.
  4. Frontend menampilkan data statistik dalam bentuk card ringkasan.
- **Postkondisi**: Dashboard statistik berhasil dimuat.

---

### UC-08: Verify Certificate (Public)
- **Aktor Utama**: Verifikator (Public)
- **Deskripsi**: Pihak eksternal (Verifikator) menguji keaslian sertifikat digital berformat PDF tanpa harus login ke sistem.
- **Prekondisi**: Verifikator memiliki file PDF asli sertifikat yang ingin diuji.
- **Alur Utama**:
  1. Verifikator membuka halaman "Verification Page".
  2. Verifikator mengunggah berkas PDF sertifikat.
  3. Frontend membaca file tersebut secara lokal dan menghitung hash SHA-256 file PDF asli secara langsung di sisi client (menggunakan Web Crypto API).
  4. Frontend mengirimkan hash SHA-256 ke backend via `POST /api/verify` ATAU frontend melakukan query langsung ke Smart Contract blockchain Sepolia melalui public RPC provider untuk memeriksa keberadaan hash tersebut.
  5. Smart contract mengembalikan informasi: status rilis (`issuedAt`), alamat penerbit (`issuer`), dan status pencabutan (`revoked`).
  6. Sistem membandingkan data dan menampilkan hasil verifikasi:
     - **VALID**: Jika hash terdaftar di smart contract dan `revoked == false`.
     - **REVOKED**: Jika hash terdaftar namun `revoked == true`.
     - **INVALID**: Jika hash sama sekali tidak terdaftar di smart contract.
- **Postkondisi**: Verifikator mengetahui status keaslian sertifikat digital.
