package handlers

import (
	"cert-verify-backend/internal/services"
	"net/http"

	"github.com/gin-gonic/gin"
)

type DashboardHandler struct {
	certService services.CertificateService
}

func NewDashboardHandler(certService services.CertificateService) *DashboardHandler {
	return &DashboardHandler{
		certService: certService,
	}
}

func (h *DashboardHandler) GetStatistics(c *gin.Context) {
	stats, err := h.certService.GetStatistics()
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{
			"success": false,
			"message": "Gagal mengambil statistik dashboard",
		})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"message": "Berhasil mengambil statistik dashboard",
		"data":    stats,
	})
}
