# Sequence Diagrams

Dokumen ini mendeskripsikan interaksi antar-komponen sistem dalam urutan waktu (Sequence Diagram) untuk setiap skenario utama.

---

## 1. Menerbitkan Sertifikat (Upload & Issue Certificate)

Menjelaskan interaksi antara Admin, React Frontend, MetaMask, Go Backend, SQLite, dan Ethereum Sepolia Smart Contract saat mendaftarkan sertifikat baru.

```mermaid
sequenceDiagram
    autonumber
    actor Admin
    participant FE as Frontend (React)
    participant MM as MetaMask Wallet
    participant BE as Backend (Go/Gin)
    participant DB as SQLite Database
    participant BC as Smart Contract (Sepolia)

    Admin->>FE: Isi Metadata & Unggah File PDF Asli
    Admin->>FE: Klik "Issue Certificate"
    FE->>BE: POST /api/certificates (Form Data: metadata & file)
    Note over BE: 1. Generate SHA-256 Hash dari PDF Asli<br/>2. Pembangkitan AES-256 Key Unik<br/>3. Enkripsi PDF menggunakan AES-256
    BE->>BE: Simpan Encrypted PDF ke uploads/
    BE->>DB: INSERT INTO certificates (status = Pending, aes_key, hash, dll.)
    DB-->>BE: Return ID & Metadata
    BE-->>FE: HTTP 201 Created (hash SHA-256, ID)
    
    FE->>MM: Picu transaksi (issueCertificate(id, ownerName, hash))
    MM->>Admin: Tampilkan Pop-up Konfirmasi & Estimasi Gas Fee
    Admin->>MM: Setujui Transaksi (Sign)
    MM->>BC: Eksekusi Fungsi issueCertificate() on-chain
    Note over BC: Simpan struct Certificate di State<br/>Emit Event CertificateIssued
    BC-->>MM: Konfirmasi Transaksi Sukses & Tx Hash
    MM-->>FE: Return Tx Hash
    
    FE->>BE: PUT /api/certificates/:id/confirm-tx (payload: blockchain_tx_hash)
    BE->>DB: UPDATE certificates SET blockchain_tx = tx_hash, status = Active
    DB-->>BE: Success
    BE-->>FE: HTTP 200 OK (Status Updated)
    FE-->>Admin: Tampilkan notifikasi "Sertifikat Berhasil Diterbitkan"
```

---

## 2. Memverifikasi Sertifikat (Verify Certificate)

Menjelaskan interaksi yang terjadi saat verifikator (publik) mengunggah sertifikat untuk diuji keabsahannya.

```mermaid
sequenceDiagram
    autonumber
    actor Verifier as Verifikator (Public)
    participant FE as Frontend (React)
    participant BE as Backend (Go/Gin)
    participant BC as Smart Contract (Sepolia)

    Verifier->>FE: Buka Verification Page & Unggah PDF Sertifikat
    Note over FE: Hitung SHA-256 dari PDF Asli secara lokal<br/>menggunakan Web Crypto API (Client-side)
    FE->>BE: POST /api/verify (payload: file_hash)
    
    BE->>BC: Query Smart Contract (getCertificate(file_hash))
    Note over BC: Mengambil struct data berdasarkan hash
    BC-->>BE: Return (ownerName, issuer, issuedAt, revoked)
    
    alt Hash Tidak Terdaftar
        BE-->>FE: HTTP 200 OK (status: INVALID)
        FE-->>Verifier: Tampilkan Hasil: "Sertifikat Palsu atau Telah Dimodifikasi" (Warna Merah)
    else Hash Terdaftar & Revoked == False
        BE-->>FE: HTTP 200 OK (status: VALID, metadata blockchain)
        FE-->>Verifier: Tampilkan Hasil: "Sertifikat Valid & Asli" (Warna Hijau)
    else Hash Terdaftar & Revoked == True
        BE-->>FE: HTTP 200 OK (status: REVOKED, metadata blockchain)
        FE-->>Verifier: Tampilkan Hasil: "Sertifikat Telah Dicabut oleh Penerbit" (Warna Kuning)
    end
```

---

## 3. Mencabut Sertifikat (Revoke Certificate)

Menunjukkan proses pembatalan/pencabutan sertifikat digital oleh Admin.

```mermaid
sequenceDiagram
    autonumber
    actor Admin
    participant FE as Frontend (React)
    participant MM as MetaMask Wallet
    participant BE as Backend (Go/Gin)
    participant DB as SQLite Database
    participant BC as Smart Contract (Sepolia)

    Admin->>FE: Buka Detail Sertifikat, Klik "Revoke Certificate"
    FE->>MM: Picu transaksi (revokeCertificate(file_hash))
    MM->>Admin: Tampilkan Pop-up Konfirmasi & Estimasi Gas Fee
    Admin->>MM: Setujui Transaksi (Sign)
    MM->>BC: Eksekusi Fungsi revokeCertificate()
    Note over BC: Update struct: revoked = true<br/>Emit Event CertificateRevoked
    BC-->>MM: Konfirmasi Transaksi Sukses
    MM-->>FE: Return Tx Hash Pencabutan
    
    FE->>BE: DELETE /api/certificates/:id/revoke (payload: revoke_tx_hash)
    BE->>DB: UPDATE certificates SET status = Revoked, revoke_tx = tx_hash
    DB-->>BE: Success
    BE-->>FE: HTTP 200 OK (Status SQLite Updated)
    FE-->>Admin: Tampilkan notifikasi "Sertifikat Berhasil Dicabut"
```

---

## 4. Autentikasi Admin (Admin Login)

Skenario masuknya Admin ke sistem manajemen backend.

```mermaid
sequenceDiagram
    autonumber
    actor Admin
    participant FE as Frontend (React)
    participant BE as Backend (Go/Gin)
    participant DB as SQLite Database

    Admin->>FE: Masukkan Username & Password
    FE->>BE: POST /api/login (JSON: username, password)
    BE->>DB: Query Admin by Username
    DB-->>BE: Return data user & password hash
    Note over BE: Bandingkan password plaintext<br/>dengan bcrypt password hash
    
    alt Kredensial Valid
        Note over BE: Generate JWT Token (payload: user_id, role)
        BE-->>FE: HTTP 200 OK (token, username)
        FE->>FE: Simpan JWT Token di LocalStorage
        FE-->>Admin: Pengalihan ke Dashboard Admin
    else Kredensial Tidak Valid
        BE-->>FE: HTTP 401 Unauthorized (error message)
        FE-->>Admin: Tampilkan pesan "Username atau Password Salah"
    end
```
