package handlers

import (
	"cert-verify-backend/internal/middleware"
	"cert-verify-backend/internal/repository"
	"net/http"

	"github.com/gin-gonic/gin"
	"golang.org/x/crypto/bcrypt"
)

type AuthHandler struct {
	adminRepo repository.AdminRepository
	jwtSecret string
}

func NewAuthHandler(adminRepo repository.AdminRepository, jwtSecret string) *AuthHandler {
	return &AuthHandler{
		adminRepo: adminRepo,
		jwtSecret: jwtSecret,
	}
}

type LoginRequest struct {
	Username string `json:"username" binding:"required"`
	Password string `json:"password" binding:"required"`
}

func (h *AuthHandler) Login(c *gin.Context) {
	var req LoginRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"success": false,
			"message": "Input tidak valid, username dan password wajib diisi",
		})
		return
	}

	admin, err := h.adminRepo.GetByUsername(req.Username)
	if err != nil {
		c.JSON(http.StatusUnauthorized, gin.H{
			"success": false,
			"message": "Username atau password salah",
		})
		return
	}

	// Membandingkan password plaintext dengan hash bcrypt
	err = bcrypt.CompareHashAndPassword([]byte(admin.PasswordHash), []byte(req.Password))
	if err != nil {
		c.JSON(http.StatusUnauthorized, gin.H{
			"success": false,
			"message": "Username atau password salah",
		})
		return
	}

	// Generate JWT Token
	token, err := middleware.GenerateJWT(admin.ID, admin.Username, h.jwtSecret)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{
			"success": false,
			"message": "Gagal menjana token otentikasi",
		})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"message": "Login berhasil",
		"data": gin.H{
			"token":          token,
			"username":       admin.Username,
			"wallet_address": admin.WalletAddress,
		},
	})
}
