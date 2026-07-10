package handlers

import (
	"cert-verify-backend/internal/services"
	"net/http"
	"strconv"
	"time"

	"github.com/gin-gonic/gin"
)

type CertificateHandler struct {
	certService services.CertificateService
}

func NewCertificateHandler(certService services.CertificateService) *CertificateHandler {
	return &CertificateHandler{
		certService: certService,
	}
}

// Issue handles certificate uploading, encryption, hashing, and SQLite storage.
func (h *CertificateHandler) Issue(c *gin.Context) {
	// Parse multipart form
	ownerName := c.PostForm("owner_name")
	issuerName := c.PostForm("issuer_name")
	issueDateStr := c.PostForm("issue_date")
	issuerWallet := c.PostForm("issuer_wallet")

	if ownerName == "" || issuerName == "" || issueDateStr == "" || issuerWallet == "" {
		c.JSON(http.StatusBadRequest, gin.H{
			"success": false,
			"message": "Seluruh data form (owner_name, issuer_name, issue_date, issuer_wallet) wajib diisi",
		})
		return
	}

	issueDate, err := time.Parse(time.RFC3339, issueDateStr)
	if err != nil {
		// Coba format YYYY-MM-DD
		issueDate, err = time.Parse("2006-01-02", issueDateStr)
		if err != nil {
			c.JSON(http.StatusBadRequest, gin.H{
				"success": false,
				"message": "Format tanggal penerbitan tidak valid, gunakan RFC3339 atau YYYY-MM-DD",
			})
			return
		}
	}

	file, err := c.FormFile("file")
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"success": false,
			"message": "Berkas sertifikat PDF wajib diunggah",
		})
		return
	}

	cert, err := h.certService.Issue(ownerName, issuerName, issueDate, file, issuerWallet)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"success": false,
			"message": err.Error(),
		})
		return
	}

	c.JSON(http.StatusCreated, gin.H{
		"success": true,
		"message": "Sertifikat berhasil dienkripsi dan disimpan secara lokal",
		"data":    cert,
	})
}

// GetAll retrieves all certificates.
func (h *CertificateHandler) GetAll(c *gin.Context) {
	certs, err := h.certService.GetAll()
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{
			"success": false,
			"message": "Gagal mengambil daftar sertifikat",
		})
		return
	}

	// Sembunyikan kunci AES saat memulangkan data list massal demi performa/keamanan umum
	for i := range certs {
		certs[i].AESKey = ""
	}

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"message": "Berhasil mengambil data sertifikat",
		"data":    certs,
	})
}

// GetByID retrieves a single certificate details including AES Key.
func (h *CertificateHandler) GetByID(c *gin.Context) {
	idStr := c.Param("id")
	id, err := strconv.ParseUint(idStr, 10, 32)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"success": false,
			"message": "ID sertifikat tidak valid",
		})
		return
	}

	cert, err := h.certService.GetByID(uint(id))
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{
			"success": false,
			"message": "Sertifikat tidak ditemukan",
		})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"message": "Detail sertifikat ditemukan",
		"data":    cert,
	})
}

type TxConfirmRequest struct {
	BlockchainTx string `json:"blockchain_tx" binding:"required"`
}

// ConfirmTx updates local status to Active when transaction is mined on-chain.
func (h *CertificateHandler) ConfirmTx(c *gin.Context) {
	idStr := c.Param("id")
	id, err := strconv.ParseUint(idStr, 10, 32)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"success": false,
			"message": "ID sertifikat tidak valid",
		})
		return
	}

	var req TxConfirmRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"success": false,
			"message": "Hash transaksi blockchain wajib disertakan",
		})
		return
	}

	cert, err := h.certService.ConfirmTx(uint(id), req.BlockchainTx)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"success": false,
			"message": err.Error(),
		})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"message": "Transaksi blockchain berhasil dikonfirmasi di database lokal",
		"data":    cert,
	})
}

// Revoke updates local status to Revoked.
func (h *CertificateHandler) Revoke(c *gin.Context) {
	idStr := c.Param("id")
	id, err := strconv.ParseUint(idStr, 10, 32)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"success": false,
			"message": "ID sertifikat tidak valid",
		})
		return
	}

	var req TxConfirmRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"success": false,
			"message": "Hash transaksi blockchain pencabutan wajib disertakan",
		})
		return
	}

	cert, err := h.certService.Revoke(uint(id), req.BlockchainTx)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"success": false,
			"message": err.Error(),
		})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"message": "Sertifikat berhasil dicabut",
		"data":    cert,
	})
}
