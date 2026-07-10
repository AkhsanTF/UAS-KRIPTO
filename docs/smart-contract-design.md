# Smart Contract Design

Dokumen ini menjelaskan spesifikasi rancangan Smart Contract Solidity yang akan disebarkan di jaringan Ethereum Sepolia Testnet.

---

## 1. Antarmuka Smart Contract (Interface Design)

Nama Smart Contract: `CertificateVerification.sol`

### State Variables
- `owner`: Alamat dompet pembuat/pemilik smart contract (deployer).
- `authorizedIssuers`: Pemetaan (`mapping`) alamat wallet yang diizinkan untuk menerbitkan sertifikat.
- `certificates`: Pemetaan (`mapping`) dari SHA-256 hash (`bytes32`) ke struct `Certificate`.

### Struct `Certificate`
```solidity
struct Certificate {
    string certificateId;       // Nomor Sertifikat (off-chain & on-chain)
    string ownerName;           // Nama Pemilik Sertifikat
    bytes32 certificateHash;    // Hash SHA-256 berkas PDF asli
    address issuer;             // Alamat wallet penerbit sertifikat
    uint256 issuedAt;           // UNIX timestamp saat ditambahkan ke blockchain
    bool revoked;               // Status pencabutan (true = dicabut)
}
```

---

## 2. Event Log (Peristiwa Kriptografis)

Event digunakan untuk memantau perubahan status kontrak pintar secara off-chain (oleh frontend/backend).

### 2.1. `CertificateIssued`
Dilemparkan saat sertifikat baru berhasil diterbitkan di blockchain.
```solidity
event CertificateIssued(
    bytes32 indexed certificateHash,
    string certificateId,
    string ownerName,
    address indexed issuer,
    uint256 issuedAt
);
```

### 2.2. `CertificateRevoked`
Dilemparkan saat sertifikat dicabut status keabsahannya.
```solidity
event CertificateRevoked(
    bytes32 indexed certificateHash,
    address indexed issuer,
    uint256 revokedAt
);
```

### 2.3. `IssuerAuthorized` & `IssuerDeauthorized`
Dilemparkan untuk manajemen hak akses penerbit.
```solidity
event IssuerAuthorized(address indexed issuer);
event IssuerDeauthorized(address indexed issuer);
```

---

## 3. Fungsi-Fungsi Kontrak Pintar (Functions)

### 3.1. Modifier (Pembatasan Akses)
- `onlyOwner`: Membatasi eksekusi fungsi hanya untuk deployer kontrak pintar.
- `onlyAuthorizedIssuer`: Membatasi eksekusi fungsi penerbitan/pencabutan hanya untuk alamat wallet yang diberi otorisasi.

---

### 3.2. Fungsi Penerbitan: `issueCertificate`
Digunakan oleh penerbit (issuer) terdaftar untuk mencatat hash sertifikat.

- **Deklarasi**:
  ```solidity
  function issueCertificate(
      bytes32 _certificateHash,
      string memory _certificateId,
      string memory _ownerName
  ) public onlyAuthorizedIssuer
  ```
- **Kondisi Batasan (Validation)**:
  - Hash sertifikat tidak boleh bernilai kosong (`0x0`).
  - Hash sertifikat belum pernah terdaftar sebelumnya (`certificates[_certificateHash].issuedAt == 0`).
  - Panjang nama pemilik dan ID sertifikat harus lebih dari nol.
- **Logika Internal**:
  - Membuat struct `Certificate` baru.
  - Memetakan `_certificateHash` ke struct tersebut.
  - Memicu event `CertificateIssued`.

---

### 3.3. Fungsi Pencabutan: `revokeCertificate`
Mengubah status keabsahan sertifikat menjadi tidak berlaku.

- **Deklarasi**:
  ```solidity
  function revokeCertificate(
      bytes32 _certificateHash
  ) public onlyAuthorizedIssuer
  ```
- **Kondisi Batasan (Validation)**:
  - Hash sertifikat harus sudah terdaftar (`certificates[_certificateHash].issuedAt > 0`).
  - Sertifikat belum dalam keadaan dicabut (`certificates[_certificateHash].revoked == false`).
- **Logika Internal**:
  - Mengubah nilai properti `revoked` menjadi `true`.
  - Memicu event `CertificateRevoked`.

---

### 3.4. Fungsi Verifikasi: `verifyCertificate` (Atau `getCertificate`)
Fungsi read-only (tidak memerlukan gas fee) untuk mengecek status hash di blockchain.

- **Deklarasi**:
  ```solidity
  function getCertificate(
      bytes32 _certificateHash
  ) public view returns (
      string memory certificateId,
      string memory ownerName,
      address issuer,
      uint256 issuedAt,
      bool revoked
  )
  ```
- **Logika Internal**:
  - Mengambil data dari mapping `certificates[_certificateHash]`.
  - Mengembalikan seluruh informasi jika terdaftar. Jika tidak terdaftar, nilai kembalian akan kosong atau default.

---

### 3.5. Fungsi Manajemen Akses (Oleh Owner Kontrak)
- `authorizeIssuer(address _issuer)`: Menambahkan alamat wallet admin baru yang berhak mencatatkan sertifikat.
- `deauthorizeIssuer(address _issuer)`: Menghapus hak akses wallet admin tertentu.
