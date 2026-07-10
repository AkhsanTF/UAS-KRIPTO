package models

import (
	"time"
)

type Certificate struct {
	ID                uint      `gorm:"primaryKey;autoIncrement" json:"id"`
	CertificateNumber string    `gorm:"type:varchar(50);unique;not null" json:"certificate_number"`
	OwnerName         string    `gorm:"type:varchar(100);not null" json:"owner_name"`
	IssuerName        string    `gorm:"type:varchar(100);not null" json:"issuer_name"`
	IssueDate         time.Time `gorm:"not null" json:"issue_date"`
	EncryptedFile     string    `gorm:"type:varchar(255);not null" json:"encrypted_file"`
	AESKey            string    `gorm:"type:text;not null" json:"aes_key,omitempty"` // Omit empty when sending to public verify if needed
	Hash              string    `gorm:"type:varchar(64);unique;not null" json:"hash"`
	BlockchainTx      string    `gorm:"type:varchar(66);column:blockchain_tx" json:"blockchain_tx"`
	IssuerWallet      string    `gorm:"type:varchar(42);not null" json:"issuer_wallet"`
	Status            string    `gorm:"type:varchar(20);default:'Pending'" json:"status"` // Pending, Active, Revoked
	CreatedAt         time.Time `json:"created_at"`
	UpdatedAt         time.Time `json:"updated_at"`
}
