package services

import (
	"cert-verify-backend/configs"
	"cert-verify-backend/internal/crypto"
	"cert-verify-backend/internal/models"
	"cert-verify-backend/internal/repository"
	"errors"
	"fmt"
	"io"
	"mime/multipart"
	"os"
	"path/filepath"
	"time"
)

type CertificateService interface {
	Issue(ownerName, issuerName string, issueDate time.Time, file *multipart.FileHeader, issuerWallet string) (*models.Certificate, error)
	ConfirmTx(id uint, txHash string) (*models.Certificate, error)
	Revoke(id uint, txHash string) (*models.Certificate, error)
	GetByID(id uint) (*models.Certificate, error)
	GetAll() ([]models.Certificate, error)
	GetStatistics() (map[string]int64, error)
}

type certificateService struct {
	repo   repository.CertificateRepository
	config *configs.Config
}

func NewCertificateService(repo repository.CertificateRepository, config *configs.Config) CertificateService {
	return &certificateService{
		repo:   repo,
		config: config,
	}
}

func (s *certificateService) Issue(ownerName, issuerName string, issueDate time.Time, fileHeader *multipart.FileHeader, issuerWallet string) (*models.Certificate, error) {
	// 1. Validasi Ukuran File (Max 5MB)
	if fileHeader.Size > 5*1024*1024 {
		return nil, errors.New("ukuran berkas melebihi batas maksimum 5 MB")
	}

	// 2. Validasi Tipe File (Wajib PDF)
	ext := filepath.Ext(fileHeader.Filename)
	if ext != ".pdf" {
		return nil, errors.New("format berkas harus PDF")
	}

	// Buka file asal
	src, err := fileHeader.Open()
	if err != nil {
		return nil, fmt.Errorf("gagal membuka berkas: %v", err)
	}
	defer src.Close()

	// 3. Hitung SHA-256 berkas PDF asli
	hash, err := crypto.CalculateSHA256(src)
	if err != nil {
		return nil, fmt.Errorf("gagal menghitung hash berkas: %v", err)
	}

	// Cek apakah hash sudah ada di DB
	existing, _ := s.repo.GetByHash(hash)
	if existing != nil {
		return nil, errors.New("sertifikat dengan isi konten dokumen yang sama sudah pernah terdaftar")
	}

	// Posisikan kembali pointer file ke awal untuk enkripsi
	if _, err := src.Seek(0, 0); err != nil {
		return nil, fmt.Errorf("gagal mereset pointer berkas: %v", err)
	}

	// 4. Bangkitkan Kunci AES-256 Unik
	aesKey, err := crypto.GenerateAESKey()
	if err != nil {
		return nil, fmt.Errorf("gagal membangkitkan kunci enkripsi: %v", err)
	}

	// Baca seluruh byte file asli
	originalBytes, err := io.ReadAll(src)
	if err != nil {
		return nil, fmt.Errorf("gagal membaca isi berkas: %v", err)
	}

	// 5. Enkripsi PDF Asli menggunakan AES-256-GCM
	encryptedBytes, err := crypto.EncryptAES(originalBytes, aesKey)
	if err != nil {
		return nil, fmt.Errorf("gagal melakukan enkripsi berkas: %v", err)
	}

	// 6. Simpan File Terenkripsi ke Local Storage
	encryptedFilename := fmt.Sprintf("%d_%s.enc", time.Now().UnixNano(), hash[:8])
	encryptedFilePath := filepath.Join(s.config.UploadDir, encryptedFilename)
	
	err = os.WriteFile(encryptedFilePath, encryptedBytes, 0644)
	if err != nil {
		return nil, fmt.Errorf("gagal menyimpan file terenkripsi di server: %v", err)
	}

	// 7. Dapatkan Nomor Sertifikat Auto-Generated
	certNumber, err := s.repo.GetNextCertificateNumber()
	if err != nil {
		// Cleanup file jika gagal DB
		os.Remove(encryptedFilePath)
		return nil, fmt.Errorf("gagal menjana nomor sertifikat: %v", err)
	}

	// 8. Buat Record di Database SQLite (Status: Pending)
	cert := &models.Certificate{
		CertificateNumber: certNumber,
		OwnerName:         ownerName,
		IssuerName:        issuerName,
		IssueDate:         issueDate,
		EncryptedFile:     encryptedFilename,
		AESKey:            aesKey,
		Hash:              hash,
		IssuerWallet:      issuerWallet,
		Status:            "Pending",
	}

	err = s.repo.Create(cert)
	if err != nil {
		os.Remove(encryptedFilePath)
		return nil, fmt.Errorf("gagal mencatat data sertifikat ke database lokal: %v", err)
	}

	return cert, nil
}

func (s *certificateService) ConfirmTx(id uint, txHash string) (*models.Certificate, error) {
	cert, err := s.repo.GetByID(id)
	if err != nil {
		return nil, errors.New("sertifikat tidak ditemukan")
	}

	if cert.Status != "Pending" {
		return nil, fmt.Errorf("sertifikat tidak dapat dikonfirmasi karena status saat ini adalah %s", cert.Status)
	}

	cert.BlockchainTx = txHash
	cert.Status = "Active"

	err = s.repo.Update(cert)
	if err != nil {
		return nil, err
	}

	return cert, nil
}

func (s *certificateService) Revoke(id uint, txHash string) (*models.Certificate, error) {
	cert, err := s.repo.GetByID(id)
	if err != nil {
		return nil, errors.New("sertifikat tidak ditemukan")
	}

	if cert.Status != "Active" {
		return nil, fmt.Errorf("sertifikat tidak dapat dicabut karena status saat ini adalah %s", cert.Status)
	}

	cert.BlockchainTx = txHash
	cert.Status = "Revoked"

	err = s.repo.Update(cert)
	if err != nil {
		return nil, err
	}

	return cert, nil
}

func (s *certificateService) GetByID(id uint) (*models.Certificate, error) {
	return s.repo.GetByID(id)
}

func (s *certificateService) GetAll() ([]models.Certificate, error) {
	return s.repo.GetAll()
}

func (s *certificateService) GetStatistics() (map[string]int64, error) {
	total, active, revoked, pending, err := s.repo.GetStatistics()
	if err != nil {
		return nil, err
	}

	stats := map[string]int64{
		"total_certificates":   total,
		"active_certificates":  active,
		"revoked_certificates": revoked,
		"pending_certificates": pending,
	}

	return stats, nil
}
