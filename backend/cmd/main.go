package main

import (
	"cert-verify-backend/configs"
	"cert-verify-backend/internal/blockchain"
	"cert-verify-backend/internal/crypto"
	"cert-verify-backend/internal/handlers"
	"cert-verify-backend/internal/middleware"
	"cert-verify-backend/internal/models"
	"cert-verify-backend/internal/repository"
	"cert-verify-backend/internal/services"
	"fmt"
	"log"
	"net/http"
	"os"

	"github.com/gin-gonic/gin"
	"gorm.io/driver/sqlite"
	"gorm.io/gorm"
)

func main() {
	// 1. Load Configurations
	config := configs.LoadConfig()

	// 2. Connect SQLite Database
	db, err := gorm.Open(sqlite.Open(config.DBPath), &gorm.Config{})
	if err != nil {
		log.Fatalf("Gagal menghubungkan ke database SQLite: %v", err)
	}
	log.Println("Database: Berhasil terhubung ke SQLite di", config.DBPath)

	// 3. Auto Migration Models
	err = db.AutoMigrate(&models.Admin{}, &models.Certificate{})
	if err != nil {
		log.Fatalf("Gagal melakukan migrasi skema database: %v", err)
	}
	log.Println("Database: Skema tabel berhasil dimigrasikan")

	// 4. Initialize Repositories
	adminRepo := repository.NewAdminRepository(db)
	certRepo := repository.NewCertificateRepository(db)

	// Seed default admin
	if err := adminRepo.SeedDefaultAdmin(); err != nil {
		log.Printf("Peringatan: Gagal melakukan seeding admin: %v", err)
	}

	// 5. Initialize Services
	certService := services.NewCertificateService(certRepo, config)

	// 6. Initialize Blockchain Client
	bcClient := blockchain.NewBlockchainClient(config.SepoliaRPCURL, config.ContractAddress)

	// 7. Initialize Handlers
	authHandler := handlers.NewAuthHandler(adminRepo, config.JWTSecret)
	certHandler := handlers.NewCertificateHandler(certService)
	verifyHandler := handlers.NewVerifyHandler(certRepo, bcClient)
	dashboardHandler := handlers.NewDashboardHandler(certService)

	// 7. Setup Gin Router
	r := gin.Default()

	// Gunakan Middleware
	r.Use(middleware.CORSMiddleware())

	// Sajikan file statis terenkripsi (hanya jika terotentikasi, tapi untuk kemudahan verifikasi sementara, layani statis opsional)
	// Kita bisa buat endpoint terpisah jika ingin admin mengunduh file PDF terenkripsi dan mendekripsinya.
	// Mari buat rute download sertifikat terpisah untuk mendekripsi file PDF sebelum dikembalikan ke Admin.
	// File terenkripsi disimpan di disk, admin bisa download lewat API khusus.
	r.StaticFS("/uploads_raw", http.Dir(config.UploadDir)) // Raw encrypted files

	// Rute Publik
	api := r.Group("/api")
	{
		api.POST("/login", authHandler.Login)
		api.POST("/verify", verifyHandler.Verify)
	}

	// Rute Terproteksi (Admin)
	adminRoutes := r.Group("/api")
	adminRoutes.Use(middleware.AuthMiddleware(config.JWTSecret))
	{
		adminRoutes.POST("/certificates", certHandler.Issue)
		adminRoutes.GET("/certificates", certHandler.GetAll)
		adminRoutes.GET("/certificates/:id", certHandler.GetByID)
		adminRoutes.PUT("/certificates/:id/confirm-tx", certHandler.ConfirmTx)
		adminRoutes.DELETE("/certificates/:id/revoke", certHandler.Revoke)
		adminRoutes.GET("/dashboard/statistics", dashboardHandler.GetStatistics)

		// Endpoint download yang otomatis mendekripsi PDF terenkripsi menggunakan kunci AES
		adminRoutes.GET("/certificates/:id/download", func(c *gin.Context) {
			idStr := c.Param("id")
			id, err := strconvParseUint(idStr)
			if err != nil {
				c.JSON(http.StatusBadRequest, gin.H{"success": false, "message": "ID tidak valid"})
				return
			}
			cert, err := certRepo.GetByID(id)
			if err != nil {
				c.JSON(http.StatusNotFound, gin.H{"success": false, "message": "Sertifikat tidak ditemukan"})
				return
			}
			// Baca file terenkripsi
			encryptedPath := fmt.Sprintf("%s/%s", config.UploadDir, cert.EncryptedFile)
			encryptedData, err := os.ReadFile(encryptedPath)
			if err != nil {
				c.JSON(http.StatusInternalServerError, gin.H{"success": false, "message": "Gagal membaca berkas terenkripsi"})
				return
			}
			// Dekripsi file
			decryptedData, err := crypto.DecryptAES(encryptedData, cert.AESKey)
			if err != nil {
				c.JSON(http.StatusInternalServerError, gin.H{"success": false, "message": "Gagal mendekripsi berkas"})
				return
			}
			c.Header("Content-Disposition", fmt.Sprintf("attachment; filename=%s.pdf", cert.CertificateNumber))
			c.Data(http.StatusOK, "application/pdf", decryptedData)
		})
	}

	// 8. Start Server
	log.Printf("Server: Berjalan di port %s", config.Port)
	if err := r.Run(fmt.Sprintf(":%s", config.Port)); err != nil {
		log.Fatalf("Gagal menjalankan server: %v", err)
	}
}

// Pembantu konversi string ke uint
func strconvParseUint(s string) (uint, error) {
	var val uint
	_, err := fmt.Sscan(s, &val)
	return val, err
}
