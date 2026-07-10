# REST API Specification

Dokumen ini mendefinisikan kontrak API RESTful untuk komunikasi antara Frontend (React) dan Backend (Go/Gin).

---

## 1. Standar Respons HTTP

Semua respons API menggunakan format JSON standar berikut:

### Respons Sukses (Standard Success Response)
```json
{
  "success": true,
  "message": "Pesan sukses detail",
  "data": {} // Objek data atau array (opsional)
}
```

### Respons Gagal (Standard Error Response)
```json
{
  "success": false,
  "message": "Pesan error detail",
  "errors": [] // Array string detail kesalahan validasi (opsional)
}
```

---

## 2. Autentikasi JWT (JSON Web Token)

Semua endpoint yang ditandai dengan **[PROTECTED]** memerlukan header otorisasi Bearer JWT:
```http
Authorization: Bearer <your_jwt_token>
```
Sesi berlaku selama **24 jam** sejak login berhasil.

---

## 3. Daftar Endpoint API

### 3.1. POST `/api/login`
Digunakan oleh Admin untuk melakukan login ke dalam sistem.

- **Autentikasi**: Public (Tanpa Token)
- **Request Body (`application/json`)**:
  ```json
  {
    "username": "admin",
    "password": "adminpassword"
  }
  ```
- **Responses**:
  - **200 OK** (Login Berhasil):
    ```json
    {
      "success": true,
      "message": "Login berhasil",
      "data": {
        "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
        "username": "admin",
        "wallet_address": "0x123F62aD49C73347bF53A048Ed0c2E29929505a7"
      }
    }
    ```
  - **401 Unauthorized** (Kredensial Salah):
    ```json
    {
      "success": false,
      "message": "Username atau password salah"
    }
    ```

---

### 3.2. POST `/api/certificates`
Mengunggah sertifikat baru, menghitung hash SHA-256 asli, membangkitkan kunci AES, mengenkripsi PDF, dan menyimpannya di SQLite dengan status `Pending`.

- **Autentikasi**: **[PROTECTED]**
- **Request Headers**:
  - `Content-Type: multipart/form-data`
- **Request Body (`form-data`)**:
  - `file`: (File PDF, maks. 5MB)
  - `owner_name`: "Ahmad Dani"
  - `issuer_name`: "Universitas ABC"
  - `issue_date`: "2026-06-26T00:00:00Z" (RFC3339 format)
  - `issuer_wallet`: "0x123F62aD49C73347bF53A048Ed0c2E29929505a7"
- **Responses**:
  - **201 Created**:
    ```json
    {
      "success": true,
      "message": "Sertifikat berhasil dienkripsi dan disimpan di database lokal",
      "data": {
        "id": 15,
        "certificate_number": "CERT-2026-00015",
        "owner_name": "Ahmad Dani",
        "issuer_name": "Universitas ABC",
        "issue_date": "2026-06-26T00:00:00Z",
        "hash": "8f435b801a6bc94c39129532822aef912ad5f62dfbc4955b2938eef0129a3f2d",
        "status": "Pending"
      }
    }
    ```
  - **400 Bad Request** (Validasi Gagal/File Bukan PDF):
    ```json
    {
      "success": false,
      "message": "Ukuran file melebihi 5MB atau jenis file bukan PDF"
    }
    ```

---

### 3.3. PUT `/api/certificates/:id/confirm-tx`
Mengonfirmasi bahwa transaksi smart contract `issueCertificate` telah sukses ditambang (mined) di blockchain Sepolia, memperbarui status lokal menjadi `Active`.

- **Autentikasi**: **[PROTECTED]**
- **Request Body (`application/json`)**:
  ```json
  {
    "blockchain_tx": "0xf9a39d885a3c20202e88a38df3cf12019ab728e83347fcf1e29d71c4c1a2938e"
  }
  ```
- **Responses**:
  - **200 OK**:
    ```json
    {
      "success": true,
      "message": "Status sertifikat di database berhasil diperbarui menjadi Active",
      "data": {
        "id": 15,
        "status": "Active",
        "blockchain_tx": "0xf9a39d885a3c20202e88a38df3cf12019ab728e83347fcf1e29d71c4c1a2938e"
      }
    }
    ```

---

### 3.4. GET `/api/certificates`
Mengambil semua sertifikat yang diterbitkan untuk ditampilkan pada daftar di dashboard admin.

- **Autentikasi**: **[PROTECTED]**
- **Responses**:
  - **200 OK**:
    ```json
    {
      "success": true,
      "message": "Berhasil mengambil data sertifikat",
      "data": [
        {
          "id": 15,
          "certificate_number": "CERT-2026-00015",
          "owner_name": "Ahmad Dani",
          "issue_date": "2026-06-26T00:00:00Z",
          "hash": "8f435b801a6bc94c39129532822aef912ad5f62dfbc4955b2938eef0129a3f2d",
          "status": "Active",
          "blockchain_tx": "0xf9a39d885a3c20202e88a38df3cf12019ab728e83347fcf1e29d71c4c1a2938e"
        }
      ]
    }
    ```

---

### 3.5. GET `/api/certificates/:id`
Mendapatkan informasi detail lengkap dari satu sertifikat spesifik (termasuk path file terenkripsi dan kunci AES).

- **Autentikasi**: **[PROTECTED]**
- **Responses**:
  - **200 OK**:
    ```json
    {
      "success": true,
      "message": "Detail sertifikat ditemukan",
      "data": {
        "id": 15,
        "certificate_number": "CERT-2026-00015",
        "owner_name": "Ahmad Dani",
        "issuer_name": "Universitas ABC",
        "issue_date": "2026-06-26T00:00:00Z",
        "encrypted_file": "cert_1719391032.enc",
        "aes_key": "M0t4U2U2N1M4dDlB... (Base64)",
        "hash": "8f435b801a6bc94c39129532822aef912ad5f62dfbc4955b2938eef0129a3f2d",
        "blockchain_tx": "0xf9a39d885a3c20202e88a38df3cf12019ab728e83347fcf1e29d71c4c1a2938e",
        "issuer_wallet": "0x123F62aD49C73347bF53A048Ed0c2E29929505a7",
        "status": "Active"
      }
    }
    ```
  - **404 Not Found**:
    ```json
    {
      "success": false,
      "message": "Sertifikat tidak ditemukan"
    }
    ```

---

### 3.6. DELETE `/api/certificates/:id/revoke`
Memproses pencabutan sertifikat di database lokal setelah transaksi blockchain `revokeCertificate` berhasil dikonfirmasi.

- **Autentikasi**: **[PROTECTED]**
- **Request Body (`application/json`)**:
  ```json
  {
    "blockchain_tx": "0xa4d3f2348512e3458ef12c3d52329384812aef98bc72de98cf1e9bcaef1a938c"
  }
  ```
- **Responses**:
  - **200 OK**:
    ```json
    {
      "success": true,
      "message": "Status sertifikat berhasil diperbarui menjadi Revoked",
      "data": {
        "id": 15,
        "status": "Revoked",
        "blockchain_tx": "0xa4d3f2348512e3458ef12c3d52329384812aef98bc72de98cf1e9bcaef1a938c"
      }
    }
    ```

---

### 3.7. POST `/api/verify`
Digunakan oleh publik untuk memverifikasi file sertifikat dengan mengirimkan hash SHA-256 berkas PDF asli. Backend akan mencocokkan hash ke Smart Contract Sepolia.

- **Autentikasi**: Public (Tanpa Token)
- **Request Body (`application/json`)**:
  ```json
  {
    "hash": "8f435b801a6bc94c39129532822aef912ad5f62dfbc4955b2938eef0129a3f2d"
  }
  ```
- **Responses**:
  - **200 OK** (Status Terdaftar & Aktif):
    ```json
    {
      "success": true,
      "message": "Sertifikat Terverifikasi",
      "data": {
        "status": "VALID",
        "blockchain_info": {
          "certificate_id": "CERT-2026-00015",
          "owner_name": "Ahmad Dani",
          "issuer": "0x123F62aD49C73347bF53A048Ed0c2E29929505a7",
          "issued_at": 1782390123,
          "revoked": false
        }
      }
    }
    ```
  - **200 OK** (Status Terdaftar tapi Dicabut):
    ```json
    {
      "success": true,
      "message": "Sertifikat Telah Dicabut oleh Penerbit",
      "data": {
        "status": "REVOKED",
        "blockchain_info": {
          "certificate_id": "CERT-2026-00015",
          "owner_name": "Ahmad Dani",
          "issuer": "0x123F62aD49C73347bF53A048Ed0c2E29929505a7",
          "issued_at": 1782390123,
          "revoked": true
        }
      }
    }
    ```
  - **200 OK** (Status Tidak Terdaftar):
    ```json
    {
      "success": true,
      "message": "Sertifikat Tidak Terdaftar di Blockchain",
      "data": {
        "status": "INVALID",
        "blockchain_info": null
      }
    }
    ```

---

### 3.8. GET `/api/dashboard/statistics`
Mengambil statistik untuk widget pada dashboard admin.

- **Autentikasi**: **[PROTECTED]**
- **Responses**:
  - **200 OK**:
    ```json
    {
      "success": true,
      "message": "Berhasil mengambil statistik dashboard",
      "data": {
        "total_certificates": 120,
        "active_certificates": 115,
        "revoked_certificates": 3,
        "pending_certificates": 2
      }
    }
    ```
