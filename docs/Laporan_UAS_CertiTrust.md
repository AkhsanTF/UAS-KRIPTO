# LAPORAN UJIAN AKHIR SEMESTER (UAS) KRIPTOGRAFI
## Sistem Verifikasi Keaslian Sertifikat Digital Berbasis Blockchain & Hybrid Cryptography (AES-256 & SHA-256)

---

### DAFTAR ISI
1. [BAB 1: PENDAHULUAN](#bab-1-pendahuluan)
   - 1.1 Latar Belakang Masalah
   - 1.2 Deskripsi & Solusi Sistem
   - 1.3 Keunggulan Desain Hybrid
2. [BAB 2: DESAIN SISTEM & ARSITEKTUR](#bab-2-desain-sistem--arsitektur)
   - 2.1 Diagram Arsitektur Komponen
   - 2.2 Alur Kriptografi (Penerbitan & Verifikasi)
   - 2.3 Entity Relationship Diagram (SQLite)
   - 2.3 On-Chain Data Structure (Solidity Struct)
3. [BAB 3: IMPLEMENTASI KODE SUMBER INTI](#bab-3-implementasi-kode-sumber-inti)
   - 3.1 Smart Contract (Solidity)
   - 3.2 Utilitas Kriptografi Hybrid (Go)
   - 3.3 Handler Verifikasi API (Go)
   - 3.4 Hashing & Integrasi MetaMask (React)
4. [BAB 4: TATA CARA PEMBUATAN & INSTALASI DARI AWAL](#bab-4-tata-cara-pembuatan--instalasi-dari-awal)
   - 4.1 Langkah 1: Inisialisasi Proyek & Smart Contract
   - 4.2 Langkah 2: Pembuatan Server Backend Go
   - 4.3 Langkah 3: Pembuatan Antarmuka Frontend React
   - 4.4 Langkah 4: Deployment & Konfigurasi Akhir
5. [BAB 5: PANDUAN PENGUJIAN SISTEM](#bab-5-panduan-pengujian-sistem)
   - 5.1 Skenario 1: Penerbitan Sertifikat Baru
   - 5.2 Skenario 2: Verifikasi Sertifikat Asli
   - 5.3 Skenario 3: Verifikasi Sertifikat Palsu / Dimanipulasi
   - 5.4 Skenario 4: Pencabutan Sertifikat (Revocation)
6. [BAB 6: ANALISIS KEAMANAN & KESIMPULAN](#bab-6-analisis-keamanan--kesimpulan)
   - 6.1 Analisis Keamanan Kriptografi & Blockchain
   - 6.2 Kesimpulan

---

## BAB 1: PENDAHULUAN

### 1.1 Latar Belakang Masalah
Dalam era digitalisasi dokumen akademis dan profesional, pemalsuan sertifikat digital menjadi ancaman serius. Metode tradisional seperti PDF bertanda tangan digital biasa masih rentan terhadap:
1. **Manipulasi Metadata**: Penyerang dapat menyunting teks di dalam PDF tanpa mengubah tampilan luar secara drastis.
2. **Single Point of Failure (SPOF)**: Database verifikasi sentral dapat diretas, dimanipulasi oleh administrator internal yang korup, atau tidak dapat diakses saat server mati.
3. **Ketiadaan Transparansi**: Publik kesulitan memvalidasi keabsahan sertifikat secara instan dan mandiri tanpa melalui proses birokrasi instansi terkait.

### 1.2 Deskripsi & Solusi Sistem
Proyek **CertiTrust** ini dirancang untuk mengatasi kelemahan tersebut dengan menggabungkan **Hybrid Cryptography** (kombinasi enkripsi simetris AES-256 dan hash SHA-256) serta **Blockchain Ethereum** (Sepolia Testnet).
* **Keamanan File**: Berkas sertifikat PDF asli disimpan di server dalam keadaan terenkripsi penuh menggunakan **AES-256-GCM** dengan kunci acak unik. Tanpa kunci AES yang disimpan di database terpisah, berkas tidak dapat dibaca.
* **Integritas & Imutabilitas**: Sidik jari digital berkas asli dihitung menggunakan **SHA-256**, lalu hash ini dicatat secara permanen di blockchain melalui transaksi Smart Contract yang ditandatangani secara kriptografis menggunakan **MetaMask** admin.
* **Verifikasi Publik**: Siapa pun dapat mengunggah file PDF sertifikat ke portal verifikasi. Sistem akan menghitung ulang hash dokumen tersebut dan mencocokkannya langsung ke blockchain. Jika isi PDF diubah sekecil satu karakter pun, nilai hash akan berubah drastis dan status verifikasi langsung dinyatakan **INVALID**.

### 1.3 Keunggulan Desain Hybrid
Menyimpan file dokumen besar secara langsung di blockchain membutuhkan biaya gas (*gas fee*) yang sangat tinggi dan tidak efisien. Solusi hybrid ini memisahkan:
1. **Off-chain Storage**: Dokumen terenkripsi AES disimpan di local server, metadata pendukung disimpan di SQLite.
2. **On-chain Anchor**: Hash SHA-256 berukuran 32 bytes (sangat murah) dikunci secara abadi di blockchain sebagai jangkar keabsahan dokumen.

---

## BAB 2: DESAIN SISTEM & ARSITEKTUR

### 2.1 Diagram Arsitektur Komponen
Sistem terbagi ke dalam arsitektur 3-tier hybrid yang memisahkan client browser, backend API, dan ledger blockchain.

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

### 2.2 Alur Kriptografi (Penerbitan & Verifikasi)

```mermaid
flowchart TD
    subgraph Issuance [Proses Penerbitan oleh Admin]
        PDF[File PDF Asli]
        
        PDF -->|Proses 1: Hashing| SHA[SHA-256 Algorithm]
        SHA -->|Hasil| DocHash[SHA-256 Hash\n32 bytes / 64 hex]
        DocHash -->|Dicatat via MetaMask| Blockchain[(Ethereum Blockchain)]

        PDF -->|Proses 2: Enkripsi| AES[AES-256-GCM]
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

### 2.3 Entity Relationship Diagram (SQLite)
Penyimpanan lokal off-chain menggunakan SQLite untuk menyimpan status transaksi MetaMask dan kunci dekripsi berkas.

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

### 2.4 On-Chain Data Structure (Solidity Struct)
Di smart contract Solidity, setiap sertifikat dipetakan menggunakan `mapping` hash SHA-256 ke struktur data berikut:

```solidity
struct Certificate {
    string certificateId;       // Nomor Sertifikat (format: CERT-YYYY-XXXXX)
    string ownerName;           // Nama Pemilik Sertifikat
    bytes32 certificateHash;    // Hash SHA-256 (32 bytes) berkas PDF asli
    address issuer;             // Alamat Ethereum wallet penerbit
    uint256 issuedAt;           // Timestamp UNIX pembuatan block
    bool revoked;               // Status pembatalan sertifikat
}
```

---

## BAB 3: IMPLEMENTASI KODE SUMBER INTI

### 3.1 Smart Contract (Solidity)
Smart contract diimplementasikan pada jaringan Ethereum Sepolia untuk menjamin transparansi data.

```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract CertificateVerification {
    address public owner;
    
    struct Certificate {
        string certificateId;
        string ownerName;
        bytes32 certificateHash;
        address issuer;
        uint256 issuedAt;
        bool revoked;
    }
    
    mapping(bytes32 => Certificate) public certificates;
    mapping(address => bool) public authorizedIssuers;
    
    event CertificateIssued(bytes32 indexed certificateHash, string certificateId, string ownerName, address indexed issuer, uint256 issuedAt);
    event CertificateRevoked(bytes32 indexed certificateHash, address indexed issuer, uint256 revokedAt);
    event IssuerAuthorized(address indexed issuer);
    
    modifier onlyOwner() {
        require(msg.sender == owner, "Hanya pemilik kontrak");
        _;
    }
    
    modifier onlyAuthorizedIssuer() {
        require(authorizedIssuers[msg.sender], "Hanya penerbit resmi");
        _;
    }
    
    constructor() {
        owner = msg.sender;
        authorizedIssuers[msg.sender] = true;
        emit IssuerAuthorized(msg.sender);
    }
    
    function authorizeIssuer(address _issuer) public onlyOwner {
        require(_issuer != address(0), "Alamat tidak boleh nol");
        authorizedIssuers[_issuer] = true;
        emit IssuerAuthorized(_issuer);
    }
    
    function issueCertificate(bytes32 _certificateHash, string memory _certificateId, string memory _ownerName) public onlyAuthorizedIssuer {
        require(certificates[_certificateHash].issuedAt == 0, "Hash sudah terdaftar");
        
        certificates[_certificateHash] = Certificate({
            certificateId: _certificateId,
            ownerName: _ownerName,
            certificateHash: _certificateHash,
            issuer: msg.sender,
            issuedAt: block.timestamp,
            revoked: false
        });
        
        emit CertificateIssued(_certificateHash, _certificateId, _ownerName, msg.sender, block.timestamp);
    }
    
    function revokeCertificate(bytes32 _certificateHash) public onlyAuthorizedIssuer {
        require(certificates[_certificateHash].issuedAt > 0, "Sertifikat tidak ditemukan");
        require(!certificates[_certificateHash].revoked, "Sudah dicabut sebelumnya");
        
        certificates[_certificateHash].revoked = true;
        emit CertificateRevoked(_certificateHash, msg.sender, block.timestamp);
    }
    
    function getCertificate(bytes32 _certificateHash) public view returns (
        string memory certificateId,
        string memory ownerName,
        address issuer,
        uint256 issuedAt,
        bool revoked
    ) {
        Certificate memory cert = certificates[_certificateHash];
        require(cert.issuedAt > 0, "Sertifikat tidak ditemukan");
        return (cert.certificateId, cert.ownerName, cert.issuer, cert.issuedAt, cert.revoked);
    }
}
```

### 3.2 Utilitas Kriptografi Hybrid (Go)
Di sisi backend Go, berkas PDF asli diproses untuk dihitung hash SHA-256-nya dan dienkripsi secara simetris dengan kunci AES-256-GCM.

```go
package crypto

import (
	"crypto/aes"
	"crypto/cipher"
	"crypto/rand"
	"crypto/sha256"
	"encoding/base64"
	"encoding/hex"
	"errors"
	"io"
)

// GenerateAESKey menghasilkan kunci AES 256-bit acak dalam format Base64
func GenerateAESKey() (string, error) {
	key := make([]byte, 32)
	if _, err := io.ReadFull(rand.Reader, key); err != nil {
		return "", err
	}
	return base64.StdEncoding.EncodeToString(key), nil
}

// EncryptAES mengenkripsi byte dokumen dengan kunci Base64
func EncryptAES(plaintext []byte, keyBase64 string) ([]byte, error) {
	key, err := base64.StdEncoding.DecodeString(keyBase64)
	if err != nil || len(key) != 32 {
		return nil, errors.New("kunci AES tidak valid")
	}

	block, err := aes.NewCipher(key)
	if err != nil {
		return nil, err
	}

	aesGCM, err := cipher.NewGCM(block)
	if err != nil {
		return nil, err
	}

	nonce := make([]byte, aesGCM.NonceSize())
	if _, err := io.ReadFull(rand.Reader, nonce); err != nil {
		return nil, err
	}

	return aesGCM.Seal(nonce, nonce, plaintext, nil), nil
}

// CalculateSHA256 menghitung nilai hash berkas PDF asli
func CalculateSHA256(reader io.Reader) (string, error) {
	hasher := sha256.New()
	if _, err := io.Copy(hasher, reader); err != nil {
		return "", err
	}
	return hex.EncodeToString(hasher.Sum(nil)), nil
}
```

### 3.3 Handler Verifikasi API (Go)
Endpoint `/api/verify` menerima hash file dari frontend, kemudian mencocokkannya ke blockchain menggunakan RPC Call.

```go
package handlers

import (
	"cert-verify-backend/internal/blockchain"
	"cert-verify-backend/internal/repository"
	"net/http"
	"github.com/gin-gonic/gin"
)

type VerifyHandler struct {
	certRepo repository.CertificateRepository
	bcClient blockchain.BlockchainClient
}

func (h *VerifyHandler) Verify(c *gin.Context) {
	var req struct {
		Hash string `json:"hash" binding:"required"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"success": false, "message": "Hash wajib diisi"})
		return
	}

	// 1. Cek status di Blockchain Sepolia menggunakan Selector f333fe08
	chainCert, err := h.bcClient.GetCertificate(req.Hash)
	if err == nil {
		status := "VALID"
		if chainCert.Revoked {
			status = "REVOKED"
		}
		c.JSON(http.StatusOK, gin.H{
			"success": true,
			"data": gin.H{
				"status": status,
				"blockchain_info": gin.H{
					"certificate_id": chainCert.CertificateId,
					"owner_name":     chainCert.OwnerName,
					"issuer":         chainCert.Issuer,
					"issued_at":      chainCert.IssuedAt.Unix(),
					"revoked":        chainCert.Revoked,
				},
			},
		})
		return
	}

	// 2. Cek lokal SQLite jika statusnya masih Pending (MetaMask belum ditekan)
	cert, localErr := h.certRepo.GetByHash(req.Hash)
	if localErr == nil && cert.Status == "Pending" {
		c.JSON(http.StatusOK, gin.H{
			"success": true,
			"data": gin.H{
				"status": "PENDING",
				"blockchain_info": gin.H{
					"certificate_id": cert.CertificateNumber,
					"owner_name":     cert.OwnerName,
					"issuer":         cert.IssuerWallet,
					"issued_at":      cert.IssueDate.Unix(),
				},
			},
		})
		return
	}

	// 3. Sertifikat tidak terdaftar
	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"data": gin.H{"status": "INVALID", "blockchain_info": nil},
	})
}
```

### 3.4 Hashing & Integrasi MetaMask (React)
Di frontend, berkas PDF dihitung hash SHA-256-nya secara lokal agar data sensitif tidak perlu dikirim dalam bentuk asli selama verifikasi publik. MetaMask digunakan admin untuk mengirim transaksi ke Ethereum.

```javascript
// A. Perhitungan Hash SHA-256 Lokal (Web Crypto API)
const calculateSHA256 = async (file) => {
  const arrayBuffer = await file.arrayBuffer();
  const hashBuffer = await crypto.subtle.digest('SHA-256', arrayBuffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
};

// B. Interaksi Smart Contract MetaMask & Ethers.js
const issueOnChain = async (signer, contractAddress, certData) => {
  const contractABI = [
    "function issueCertificate(bytes32 _certificateHash, string memory _certificateId, string memory _ownerName) public"
  ];
  const contract = new ethers.Contract(contractAddress, contractABI, signer);
  const hashBytes32 = "0x" + certData.hash;
  
  // Kirim transaksi ke wallet MetaMask untuk ditandatangani
  const tx = await contract.issueCertificate(
    hashBytes32,
    certData.certificate_number,
    certData.owner_name
  );
  
  // Tunggu konfirmasi block mining
  const receipt = await tx.wait();
  return receipt.hash;
};
```

---

## BAB 4: TATA CARA PEMBUATAN & INSTALASI DARI AWAL

### 4.1 Langkah 1: Inisialisasi Proyek & Smart Contract
1. Buat folder proyek utama dan inisialisasi Hardhat:
   ```bash
   mkdir cert-trust && cd cert-trust
   mkdir blockchain && cd blockchain
   npm init -y
   npm install --save-dev hardhat
   npx hardhat init
   ```
   *(Pilih: Create a JavaScript project)*
2. Pasang dependensi tambahan untuk pengujian dan konfigurasi:
   ```bash
   npm install dotenv @nomicfoundation/hardhat-toolbox
   ```
3. Buat kontrak `contracts/CertificateVerification.sol` seperti kode di Bab 3.1.
4. Siapkan skrip deployment `scripts/deploy.js`:
   ```javascript
   const hre = require("hardhat");
   async function main() {
     const Contract = await hre.ethers.getContractFactory("CertificateVerification");
     const contract = await Contract.deploy();
     await contract.waitForDeployment();
     console.log("Smart Contract berhasil dideploy ke:", await contract.getAddress());
   }
   main().catch((error) => { console.error(error); process.exitCode = 1; });
   ```
5. Deploy ke jaringan Sepolia:
   ```bash
   npx hardhat run scripts/deploy.js --network sepolia
   ```

### 4.2 Langkah 2: Pembuatan Server Backend Go
1. Inisialisasi modul Go di dalam folder `backend/`:
   ```bash
   mkdir backend && cd backend
   go mod init cert-verify-backend
   go get github.com/gin-gonic/gin gorm.io/gorm gorm.io/driver/sqlite golang.com/x/crypto
   ```
2. Buat berkas-berkas struktur kode backend:
   ```
   backend/
   ├── cmd/
   │   └── main.go
   ├── configs/
   │   └── config.go
   ├── database/
   ├── internal/
   │   ├── blockchain/ (klien RPC Sepolia)
   │   ├── crypto/ (utilitas AES & SHA256)
   │   ├── handlers/ (handler REST API)
   │   ├── middleware/ (CORS & Auth JWT)
   │   ├── models/ (skema tabel SQLite)
   │   └── repository/ (operasi query GORM)
   ├── uploads/
   └── .env
   ```
3. Buat file `.env` untuk konfigurasi port dan RPC Sepolia:
   ```env
   PORT=8080
   DB_PATH=database/certs.db
   JWT_SECRET=super-secret-jwt-key-uas-kriptografi-2026
   UPLOAD_DIR=uploads
   SEPOLIA_RPC_URL=https://ethereum-sepolia-rpc.publicnode.com
   CONTRACT_ADDRESS="MASUKKAN_ALAMAT_CONTRACT_SEPOLIA"
   ```
4. Jalankan kompilasi dan jalankan server backend:
   ```bash
   go run cmd/main.go
   ```

### 4.3 Langkah 3: Pembuatan Antarmuka Frontend React
1. Jalankan inisialisasi React menggunakan Vite di folder `frontend/`:
   ```bash
   npx -y create-vite@latest frontend --template react
   cd frontend
   npm install
   npm install axios ethers lucide-react react-router-dom
   ```
2. Konfigurasikan file `vite.config.js` untuk mengaktifkan proxy API ke backend:
   ```javascript
   export default defineConfig({
     plugins: [react()],
     server: {
       port: 3000,
       proxy: { '/api': { target: 'http://localhost:8080', changeOrigin: true } }
     }
   })
   ```
3. Buat implementasi halaman `Home.jsx` (halaman verifikasi publik) dan `UploadCertificate.jsx` (untuk admin).
4. Jalankan server frontend:
   ```bash
   npm run dev
   ```

### 4.4 Langkah 4: Deployment & Konfigurasi Akhir
* Pastikan alamat kontrak pintar di `backend/.env` dan `frontend/src/context/AppContext.jsx` terisi dengan alamat Ethereum Sepolia yang sama.
* Lakukan registrasi admin default di SQLite secara otomatis via seeding saat backend dijalankan pertama kali (akun bawaan: `admin` / `admin123`).

---

## BAB 5: PANDUAN PENGUJIAN SISTEM

### 5.1 Skenario 1: Penerbitan Sertifikat Baru
1. Masuk ke halaman admin di `http://localhost:3000/login`, isi username `admin` dan password `admin123`.
2. Klik **Connect Wallet** untuk menghubungkan wallet MetaMask Anda ke Sepolia Testnet.
3. Masuk ke tab **Terbitkan Baru**, masukkan nama pemilik sertifikat, instansi penerbit, dan unggah berkas PDF asli.
4. Klik **Proses & Menerbitkan**.
5. Tahap 1: Backend Go menerima file, mengenkripsi dengan AES-256, menghitung hash SHA-256 asli, dan menyimpannya di server lokal dengan status status `Pending`.
6. Tahap 2: MetaMask secara otomatis memunculkan pop-up transaksi untuk memanggil fungsi `issueCertificate` di Sepolia. Setujui transaksi dan tunggu konfirmasi block (~15 detik).
7. Setelah transaksi sukses ditambang, backend mengonfirmasi dan mengubah status sertifikat menjadi `Active`.

### 5.2 Skenario 2: Verifikasi Sertifikat Asli
1. Di halaman utama verifikator (`http://localhost:3000`), seret berkas PDF asli yang baru saja diterbitkan ke dropzone verifikasi.
2. Hasil verifikasi akan memunculkan status berwarna hijau: **VALID / ASLI**.
3. Sistem menampilkan nomor sertifikat, nama pemilik, alamat wallet penerbit, tanggal terbit, dan hash SHA-256 yang cocok dengan data blockchain.

### 5.3 Skenario 3: Verifikasi Sertifikat Palsu / Dimanipulasi
1. Buka berkas PDF asli di aplikasi editor PDF, ubah satu huruf pada nama pemilik atau nomor sertifikat, kemudian simpan kembali.
2. Unggah berkas yang dimanipulasi tersebut ke dropzone verifikator.
3. Hasil verifikasi akan memunculkan status berwarna merah: **INVALID / TIDAK VALID**, karena nilai hash SHA-256 berkas yang diubah tidak lagi cocok dengan hash terdaftar di smart contract blockchain.

### 5.4 Skenario 4: Pencabutan Sertifikat (Revocation)
1. Sebagai admin, masuk ke menu **Daftar Sertifikat** dan klik detail sertifikat.
2. Klik tombol **Cabut Sertifikat (Revoke)**.
3. Setujui transaksi pencabutan melalui MetaMask.
4. Unggah berkas PDF asli ke verifikator utama. Hasil verifikasi akan memunculkan status berwarna oranye: **REVOKED / DICABUT**, menandakan berkas itu asli namun sudah tidak berlaku lagi.

---

## BAB 6: ANALISIS KEAMANAN & KESIMPULAN

### 6.1 Analisis Keamanan Kriptografi & Blockchain
Sistem CertiTrust menjamin tiga pilar keamanan informasi (*CIA Triad*):
1. **Confidentiality (Kerahasiaan)**: Kerahasiaan dokumen terjamin melalui enkripsi **AES-256-GCM**. Kehilangan atau kebocoran akses file server tidak membahayakan privasi pemilik karena file PDF tersimpan dalam bentuk tersandi.
2. **Integrity (Integritas)**: Nilai hash **SHA-256** menjadi penanda unik (sidik jari digital) dokumen. Algoritma ini bersifat *collision-resistant*, sehingga tidak mungkin ada dua berkas berbeda yang menghasilkan nilai hash yang sama.
3. **Non-Repudiation (Penyangkalan)**: Setiap pencatatan transaksi dilakukan melalui penandatanganan kunci privat wallet admin di MetaMask menggunakan algoritma **ECDSA (secp256k1)**. Admin tidak dapat menyangkal bahwa mereka adalah pihak yang menerbitkan sertifikat tersebut.

### 6.2 Kesimpulan
Integrasi teknologi **Hybrid Cryptography** dan **Blockchain Ethereum** mampu memecahkan tantangan kerentanan manipulasi sertifikat digital secara efisien. Kunci sukses dari sistem ini terletak pada pemisahan beban data, di mana berkas PDF yang besar disimpan secara off-chain dengan enkripsi yang kuat, sementara integritas hukum dokumen divalidasi secara on-chain secara terdesentralisasi, independen, dan instan.
