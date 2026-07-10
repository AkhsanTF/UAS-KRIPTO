package configs

import (
	"log"
	"os"
	"path/filepath"

	"github.com/joho/godotenv"
)

type Config struct {
	Port            string
	DBPath          string
	JWTSecret       string
	UploadDir       string
	SepoliaRPCURL   string
	ContractAddress string
}

func LoadConfig() *Config {
	// Memuat file .env jika ada
	if err := godotenv.Load(); err != nil {
		log.Println("Peringatan: File .env tidak ditemukan, menggunakan environment variables bawaan")
	}

	port := getEnv("PORT", "8080")
	dbPath := getEnv("DB_PATH", "database/certs.db")
	jwtSecret := getEnv("JWT_SECRET", "super-secret-jwt-key-uas-kriptografi-2026")
	uploadDir := getEnv("UPLOAD_DIR", "uploads")
	sepoliaRPC := getEnv("SEPOLIA_RPC_URL", "https://ethereum-sepolia-rpc.publicnode.com")
	contractAddr := getEnv("CONTRACT_ADDRESS", "0x0000000000000000000000000000000000000000") // Isi setelah deploy

	// Membuat direktori jika belum ada
	createDir(filepath.Dir(dbPath))
	createDir(uploadDir)

	return &Config{
		Port:            port,
		DBPath:          dbPath,
		JWTSecret:       jwtSecret,
		UploadDir:       uploadDir,
		SepoliaRPCURL:   sepoliaRPC,
		ContractAddress: contractAddr,
	}
}

func getEnv(key, defaultValue string) string {
	if value, exists := os.LookupEnv(key); exists {
		return value
	}
	return defaultValue
}

func createDir(path string) {
	if _, err := os.Stat(path); os.IsNotExist(err) {
		err := os.MkdirAll(path, 0755)
		if err != nil {
			log.Fatalf("Gagal membuat direktori %s: %v", path, err)
		}
	}
}
