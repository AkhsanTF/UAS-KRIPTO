package repository

import (
	"cert-verify-backend/internal/models"
	"fmt"
	"strconv"
	"strings"
	"time"

	"gorm.io/gorm"
)

type CertificateRepository interface {
	Create(cert *models.Certificate) error
	GetByID(id uint) (*models.Certificate, error)
	GetByHash(hash string) (*models.Certificate, error)
	GetAll() ([]models.Certificate, error)
	Update(cert *models.Certificate) error
	GetStatistics() (total int64, active int64, revoked int64, pending int64, err error)
	GetNextCertificateNumber() (string, error)
}

type certificateRepo struct {
	db *gorm.DB
}

func NewCertificateRepository(db *gorm.DB) CertificateRepository {
	return &certificateRepo{db: db}
}

func (r *certificateRepo) Create(cert *models.Certificate) error {
	return r.db.Create(cert).Error
}

func (r *certificateRepo) GetByID(id uint) (*models.Certificate, error) {
	var cert models.Certificate
	err := r.db.First(&cert, id).Error
	if err != nil {
		return nil, err
	}
	return &cert, nil
}

func (r *certificateRepo) GetByHash(hash string) (*models.Certificate, error) {
	var cert models.Certificate
	err := r.db.Where("hash = ?", hash).First(&cert).Error
	if err != nil {
		return nil, err
	}
	return &cert, nil
}

func (r *certificateRepo) GetAll() ([]models.Certificate, error) {
	var certs []models.Certificate
	err := r.db.Order("id desc").Find(&certs).Error
	return certs, err
}

func (r *certificateRepo) Update(cert *models.Certificate) error {
	return r.db.Save(cert).Error
}

func (r *certificateRepo) GetStatistics() (total int64, active int64, revoked int64, pending int64, err error) {
	err = r.db.Model(&models.Certificate{}).Count(&total).Error
	if err != nil {
		return
	}

	err = r.db.Model(&models.Certificate{}).Where("status = ?", "Active").Count(&active).Error
	if err != nil {
		return
	}

	err = r.db.Model(&models.Certificate{}).Where("status = ?", "Revoked").Count(&revoked).Error
	if err != nil {
		return
	}

	err = r.db.Model(&models.Certificate{}).Where("status = ?", "Pending").Count(&pending).Error
	return
}

func (r *certificateRepo) GetNextCertificateNumber() (string, error) {
	currentYear := time.Now().Format("2006")
	prefix := fmt.Sprintf("CERT-%s-", currentYear)

	var lastCert models.Certificate
	err := r.db.Where("certificate_number LIKE ?", prefix+"%").Order("certificate_number desc").First(&lastCert).Error
	if err != nil {
		if err == gorm.ErrRecordNotFound {
			// Jika belum ada sertifikat di tahun ini
			return prefix + "00001", nil
		}
		return "", err
	}

	// Parsing nomor urut terakhir
	parts := strings.Split(lastCert.CertificateNumber, "-")
	if len(parts) != 3 {
		return prefix + "00001", nil
	}

	lastSeq, err := strconv.Atoi(parts[2])
	if err != nil {
		return prefix + "00001", nil
	}

	nextSeq := lastSeq + 1
	return fmt.Sprintf("%s%05d", prefix, nextSeq), nil
}
