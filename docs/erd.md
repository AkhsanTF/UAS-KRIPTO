# Entity Relationship Diagram (ERD)

Dokumen ini memaparkan rancangan basis data SQLite (off-chain) dan struktur data Smart Contract (on-chain) serta bagaimana keduanya saling terhubung.

---

## 1. Entity Relationship Diagram (SQLite)

Berikut adalah diagram relasi entitas untuk database SQLite menggunakan Mermaid syntax:

```mermaid
erDiagram
    ADMIN ||--o{ CERTIFICATE : "issues/revokes"
    
    ADMIN {
        integer id PK
        string username "unique"
        string password_hash
        string wallet_address
        datetime created_at
        datetime updated_at
    }

    CERTIFICATE {
        integer id PK
        string certificate_number "unique"
        string owner_name
        string issuer_name
        datetime issue_date
        string encrypted_file "uploads/ filename"
        string aes_key "Base64 encoded AES-256 key"
        string hash "unique SHA-256 (original PDF)"
        string blockchain_tx "transaction hash Sepolia"
        string issuer_wallet "issuer wallet address"
        string status "Pending / Active / Revoked"
        datetime created_at
        datetime updated_at
    }
```

---

## 2. Definisi Skema Tabel (SQLite)

### Tabel: `admins`
Menyimpan data akun administrator yang memiliki hak akses untuk menerbitkan dan mencabut sertifikat.

| Nama Kolom | Tipe Data | Atribut / Constraint | Deskripsi |
|---|---|---|---|
| `id` | INTEGER | PRIMARY KEY, AUTOINCREMENT | Identifier unik untuk setiap administrator. |
| `username` | VARCHAR(50) | UNIQUE, NOT NULL | Nama pengguna untuk login admin. |
| `password_hash` | VARCHAR(255) | NOT NULL | Hash kata sandi yang diproses menggunakan algoritma `bcrypt`. |
| `wallet_address` | VARCHAR(42) | NOT NULL | Alamat Ethereum Wallet Admin (diperoleh saat MetaMask terhubung). |
| `created_at` | DATETIME | NOT NULL | Waktu pembuatan akun admin. |
| `updated_at` | DATETIME | NOT NULL | Waktu pembaruan data akun admin. |

---

### Tabel: `certificates`
Menyimpan metadata lokal serta status sinkronisasi sertifikat dengan blockchain.

| Nama Kolom | Tipe Data | Atribut / Constraint | Deskripsi |
|---|---|---|---|
| `id` | INTEGER | PRIMARY KEY, AUTOINCREMENT | ID sertifikat internal database. |
| `certificate_number` | VARCHAR(50) | UNIQUE, NOT NULL | Nomor sertifikat unik (auto-generated, misal: `CERT-2026-00001`). |
| `owner_name` | VARCHAR(100) | NOT NULL | Nama lengkap pemilik sertifikat. |
| `issuer_name` | VARCHAR(100) | NOT NULL | Nama instansi/individu penerbit sertifikat. |
| `issue_date` | DATETIME | NOT NULL | Tanggal penerbitan sertifikat. |
| `encrypted_file` | VARCHAR(255) | NOT NULL | Path/nama file PDF terenkripsi AES-256 di folder `uploads/`. |
| `aes_key` | TEXT | NOT NULL | Kunci AES-256 unik berformat Base64 yang digunakan untuk mengenkripsi file ini. |
| `hash` | VARCHAR(64) | UNIQUE, NOT NULL | Hash SHA-256 dari file PDF asli (sidik jari dokumen). |
| `blockchain_tx` | VARCHAR(66) | NULLABLE | Hash transaksi dari blockchain Sepolia ketika sertifikat dicatatkan. |
| `issuer_wallet` | VARCHAR(42) | NOT NULL | Alamat wallet Ethereum yang digunakan saat memicu smart contract. |
| `status` | VARCHAR(20) | DEFAULT 'Pending' | Status sertifikat di lokal (`Pending`, `Active`, `Revoked`). |
| `created_at` | DATETIME | NOT NULL | Tanggal rekaman dibuat di SQLite. |
| `updated_at` | DATETIME | NOT NULL | Tanggal rekaman diperbarui di SQLite. |

---

## 3. Struktur Data Smart Contract (On-Chain)

Di blockchain Ethereum (Sepolia), data disimpan dalam bentuk State Variable dan didefinisikan menggunakan `struct` Solidity.

### Struct: `Certificate`
```solidity
struct Certificate {
    string certificateId;       // Nomor Sertifikat (misal: CERT-2026-00001)
    string ownerName;           // Nama Pemilik Sertifikat
    bytes32 certificateHash;    // Hash SHA-256 (32 bytes) dari file PDF asli
    address issuer;             // Alamat wallet Admin yang menerbitkan
    uint256 issuedAt;           // Timestamp UNIX penerbitan (block.timestamp)
    bool revoked;               // Status pencabutan (true jika dicabut)
}
```

### Pemetaan State (Mapping)
Hash SHA-256 dari dokumen PDF asli digunakan sebagai **Key** dalam pencarian data sertifikat di blockchain, sehingga pencarian memiliki kompleksitas waktu \(O(1)\).
```solidity
// Mapping dari SHA-256 Hash (bytes32) ke Struct Certificate
mapping(bytes32 => Certificate) public certificates;
```

---

## 4. Hubungan Data Off-Chain & On-Chain

Sistem ini menerapkan arsitektur hybrid database-blockchain untuk efisiensi penyimpanan (karena menyimpan file atau teks berukuran besar secara langsung di blockchain membutuhkan gas fee yang sangat mahal).

```
OFF-CHAIN (SQLite & Server)                ON-CHAIN (Ethereum Sepolia)
┌─────────────────────────────────┐        ┌────────────────────────────────────┐
│ Table: certificates             │        │ Mapping: certificates              │
│ - id: 1                         │        │                                    │
│ - certificate_number: CERT-...  │───────>│ - certificateId: CERT-2026-00001   │
│ - owner_name: Alice Smith       │       │ - ownerName: Alice Smith           │
│ - hash: 0x5a1b3c... (SHA-256)   │<──────>│ - certificateHash: 0x5a1b3c...     │
│ - aes_key: h2Kj9f... (Base64)   │        │ - issuer: 0x123... (wallet)        │
│ - encrypted_file: cert_1.enc    │        │ - issuedAt: 1782390123             │
│ - blockchain_tx: 0xfa39...      │        │ - revoked: false                   │
│ - status: Active                │        └────────────────────────────────────┘
└─────────────────────────────────┘
```

1. **Pemetaan Kunci (Key Binding)**: Kolom `hash` di SQLite memiliki nilai yang sama persis dengan `certificateHash` di Smart Contract. Hash ini bertindak sebagai jembatan verifikasi utama.
2. **Kerahasiaan Dokumen**: File PDF asli yang berisi data sensitif dienkripsi dengan `aes_key` dan disimpan secara off-chain di server lokal. Blockchain sama sekali tidak menyimpan dokumen asli, melainkan hanya menyimpan sidik jari digital (hash SHA-256) untuk pembuktian integritas.
3. **Validasi Pemilik Transaksi**: Nilai `blockchain_tx` di SQLite menyimpan bukti transaksi sah yang diterbitkan oleh wallet MetaMask Admin (`issuer_wallet` ↔ `issuer`).
