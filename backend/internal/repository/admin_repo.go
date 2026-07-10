package repository

import (
	"cert-verify-backend/internal/models"
	"log"

	"golang.org/x/crypto/bcrypt"
	"gorm.io/gorm"
)

type AdminRepository interface {
	GetByUsername(username string) (*models.Admin, error)
	SeedDefaultAdmin() error
}

type adminRepo struct {
	db *gorm.DB
}

func NewAdminRepository(db *gorm.DB) AdminRepository {
	return &adminRepo{db: db}
}

func (r *adminRepo) GetByUsername(username string) (*models.Admin, error) {
	var admin models.Admin
	err := r.db.Where("username = ?", username).First(&admin).Error
	if err != nil {
		return nil, err
	}
	return &admin, nil
}

func (r *adminRepo) SeedDefaultAdmin() error {
	var count int64
	r.db.Model(&models.Admin{}).Count(&count)
	if count > 0 {
		return nil // Sudah ada admin, tidak perlu seeding
	}

	hashedPassword, err := bcrypt.GenerateFromPassword([]byte("admin123"), bcrypt.DefaultCost)
	if err != nil {
		return err
	}

	admin := &models.Admin{
		Username:      "admin",
		PasswordHash:  string(hashedPassword),
		WalletAddress: "0x123F62aD49C73347bF53A048Ed0c2E29929505a7", // Alamat wallet demo/default admin
	}

	err = r.db.Create(admin).Error
	if err == nil {
		log.Println("Database: Default admin seeded (username: 'admin', password: 'admin123')")
	}
	return err
}
