package crypto

import (
	"crypto/sha256"
	"encoding/hex"
	"io"
)

// CalculateSHA256 menghitung hash SHA-256 dari io.Reader dan mengembalikan string heksadesimal.
func CalculateSHA256(reader io.Reader) (string, error) {
	hasher := sha256.New()
	if _, err := io.Copy(hasher, reader); err != nil {
		return "", err
	}
	return hex.EncodeToString(hasher.Sum(nil)), nil
}

// CalculateSHA256Bytes menghitung hash SHA-256 dari byte slice dan mengembalikan string heksadesimal.
func CalculateSHA256Bytes(data []byte) string {
	hash := sha256.Sum256(data)
	return hex.EncodeToString(hash[:])
}
