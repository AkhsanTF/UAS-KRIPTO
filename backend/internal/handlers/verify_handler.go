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

func NewVerifyHandler(certRepo repository.CertificateRepository, bcClient blockchain.BlockchainClient) *VerifyHandler {
	return &VerifyHandler{
		certRepo: certRepo,
		bcClient: bcClient,
	}
}

type VerifyRequest struct {
	Hash string `json:"hash" binding:"required"`
}

func (h *VerifyHandler) Verify(c *gin.Context) {
	var req VerifyRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"success": false,
			"message": "Hash SHA-256 wajib disertakan",
		})
		return
	}

	// 1. Coba kueri status di blockchain Sepolia (Sumber kebenaran tunggal)
	chainCert, err := h.bcClient.GetCertificate(req.Hash)
	if err == nil {
		// Ditemukan di Blockchain!
		var status string
		if chainCert.Revoked {
			status = "REVOKED"
		} else {
			status = "VALID"
		}

		c.JSON(http.StatusOK, gin.H{
			"success": true,
			"message": "Sertifikat berhasil terverifikasi di blockchain Sepolia",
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

	// 2. Jika tidak ditemukan di blockchain, cek apakah statusnya 'Pending' di SQLite lokal
	// (Admin baru upload file tapi belum/sedang tanda tangan MetaMask)
	cert, localErr := h.certRepo.GetByHash(req.Hash)
	if localErr == nil && cert.Status == "Pending" {
		c.JSON(http.StatusOK, gin.H{
			"success": true,
			"message": "Sertifikat sedang dalam proses penerbitan on-chain (MetaMask pending)",
			"data": gin.H{
				"status": "PENDING",
				"blockchain_info": gin.H{
					"certificate_id": cert.CertificateNumber,
					"owner_name":     cert.OwnerName,
					"issuer":         cert.IssuerWallet,
					"issued_at":      cert.IssueDate.Unix(),
					"revoked":        false,
				},
			},
		})
		return
	}

	// 3. Tidak terdaftar sama sekali
	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"message": "Sertifikat tidak terdaftar di blockchain",
		"data": gin.H{
			"status":          "INVALID",
			"blockchain_info": nil,
		},
	})
}
