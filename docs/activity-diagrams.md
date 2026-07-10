# Activity Diagrams

Dokumen ini menjelaskan alur aktivitas (Activity Diagram) dari proses-proses utama di dalam **Sistem Verifikasi Keaslian Sertifikat Digital**.

---

## 1. Alur Penerbitan Sertifikat (Certificate Issuance Activity Diagram)

Diagram ini menunjukkan alur kerja ketika Admin mengunggah dan menerbitkan sertifikat baru ke sistem.

```mermaid
flowchart TD
    Start([Mulai]) --> Login[Admin Login & Connect MetaMask]
    Login --> Form[Admin Isi Form & Unggah PDF Asli]
    Form --> ClickSubmit[Klik Tombol 'Issue Certificate']
    
    subgraph Backend [Backend Go]
        ClickSubmit --> CalcHash[Hitung SHA-256 PDF Asli]
        CalcHash --> GenAES[Bangkitkan Kunci AES-256 Unik]
        GenAES --> Encrypt[Enkripsi PDF Asli dengan AES-256]
        Encrypt --> SaveFile[Simpan Encrypted PDF ke uploads/]
        SaveFile --> SaveDB[Simpan Metadata & Kunci AES ke SQLite\nStatus: 'Pending']
        SaveDB --> ReturnMetadata[Kembalikan SHA-256 Hash & ID ke Frontend]
    end

    subgraph Wallet [MetaMask & Smart Contract]
        ReturnMetadata --> TriggerMeta[Picu Pop-up Transaksi MetaMask]
        TriggerMeta --> UserConfirm{Admin Setujui Transaksi?}
        UserConfirm -- Tidak --> TerminateCancel[Batalkan Penerbitan\nStatus di DB Tetap Pending] --> EndCancel([Selesai - Gagal])
        UserConfirm -- Ya --> SignTx[Tanda Tangan Transaksi & Bayar Gas Fee]
        SignTx --> MineTx[Transaksi Diproses di Sepolia Testnet]
        MineTx --> TxSuccess[Emit Event & Dapatkan Tx Hash]
    end

    subgraph Finalize [Finalisasi Data]
        TxSuccess --> SendTxHash[Frontend Kirim Tx Hash ke Backend]
        SendTxHash --> UpdateDB[Backend Update SQLite:\nBlockchain Tx Hash & Status: 'Active']
        UpdateDB --> ShowSuccess[Tampilkan Notifikasi Sukses Ke Admin]
    end
    
    ShowSuccess --> EndSuccess([Selesai - Sukses])
```

---

## 2. Alur Verifikasi Sertifikat (Certificate Verification Activity Diagram)

Diagram ini menggambarkan proses bagi Verifikator (publik) untuk memverifikasi keaslian dokumen PDF sertifikat yang mereka miliki.

```mermaid
flowchart TD
    Start([Mulai]) --> OpenPage[Verifikator Buka Halaman Verifikasi]
    OpenPage --> DragPDF[Unggah/Drag file PDF Sertifikat]
    
    subgraph Frontend [Client Browser]
        DragPDF --> ClientHash[Hitung SHA-256 PDF Asli secara Lokal\nMenggunakan Web Crypto API]
        ClientHash --> APIReq[Kirim SHA-256 Hash ke API /verify]
    end

    subgraph BackendServer [Backend Go & Blockchain RPC]
        APIReq --> QueryChain[Query ke Smart Contract via Sepolia RPC]
        QueryChain --> GetResult[Dapatkan Data: issuedAt, issuer, revoked]
        GetResult --> CheckRegistered{Apakah Hash Terdaftar?}
        
        CheckRegistered -- Tidak --> SetInvalid[Status: INVALID\nSertifikat Palsu / Modifikasi]
        CheckRegistered -- Ya --> CheckRevoked{Apakah status revoked = true?}
        
        CheckRevoked -- Ya --> SetRevoked[Status: REVOKED\nSertifikat Dicabut Penerbit]
        CheckRevoked -- Tidak --> SetValid[Status: VALID\nSertifikat Asli & Aktif]
    end

    subgraph Display [Tampilan Hasil]
        SetInvalid --> RenderResult[Tampilkan Hasil Verifikasi Ke Verifikator]
        SetRevoked --> RenderResult
        SetValid --> RenderResult
        RenderResult --> End([Selesai])
    end
```

---

## 3. Alur Pencabutan Sertifikat (Certificate Revocation Activity Diagram)

Diagram ini menunjukkan langkah-langkah pencabutan sertifikat oleh Admin.

```mermaid
flowchart TD
    Start([Mulai]) --> AuthAdmin[Admin Login & Buka Detail Sertifikat]
    AuthAdmin --> RevokeClick[Klik Tombol 'Revoke Certificate']
    
    subgraph BlockchainTx [Transaksi Blockchain]
        RevokeClick --> TriggerMeta[Picu Pop-up MetaMask\npanggil fungsi revokeCertificate]
        TriggerMeta --> ConfirmMeta{Setujui Transaksi & Gas?}
        ConfirmMeta -- Tidak --> CancelRevoke[Batalkan Proses\nStatus Tetap Active] --> EndCancel([Selesai - Batal])
        ConfirmMeta -- Ya --> ExecTx[Transaksi Diproses di Sepolia]
        ExecTx --> TxReceipt[Dapatkan Bukti Transaksi Sukses]
    end

    subgraph BackendSync [Sinkronisasi Backend]
        TxReceipt --> RequestRevoke[Kirim DELETE /api/certificates/:id/revoke\nbeserta Tx Hash Baru]
        RequestRevoke --> UpdateLocalDB[Backend Perbarui SQLite:\nStatus: 'Revoked']
        UpdateLocalDB --> ShowNotification[Tampilkan Status Revoked Ke Admin]
    end

    ShowNotification --> EndSuccess([Selesai - Sukses])
```
