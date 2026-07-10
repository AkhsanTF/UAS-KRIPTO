package crypto

import (
	"bytes"
	"strings"
	"testing"
)

func TestAESEncryptionDecryption(t *testing.T) {
	// 1. Generate key
	key, err := GenerateAESKey()
	if err != nil {
		t.Fatalf("Gagal menjana kunci AES: %v", err)
	}

	if len(key) == 0 {
		t.Fatal("Kunci AES kosong")
	}

	plaintext := []byte("Dokumen Sertifikat Sangat Rahasia UAS Kriptografi 2026")

	// 2. Encrypt
	ciphertext, err := EncryptAES(plaintext, key)
	if err != nil {
		t.Fatalf("Gagal mengenkripsi: %v", err)
	}

	if bytes.Equal(plaintext, ciphertext) {
		t.Fatal("Ciphertext sama dengan plaintext!")
	}

	// 3. Decrypt
	decrypted, err := DecryptAES(ciphertext, key)
	if err != nil {
		t.Fatalf("Gagal mendekripsi: %v", err)
	}

	if !bytes.Equal(plaintext, decrypted) {
		t.Fatalf("Hasil dekripsi berbeda! Harap: %s, Dapat: %s", plaintext, decrypted)
	}
}

func TestSHA256Hashing(t *testing.T) {
	data := []byte("Hello, World!")
	expectedHash := "dffd6021bb2bd5b0af676290809ec3a53191dd81c7f70a4b28688a362182986f" // Hash SHA-256 standard untuk "Hello, World!"

	// Test bytes hash
	hashBytes := CalculateSHA256Bytes(data)
	if hashBytes != expectedHash {
		t.Fatalf("SHA-256 byte hash salah! Harap: %s, Dapat: %s", expectedHash, hashBytes)
	}

	// Test stream hash
	reader := strings.NewReader("Hello, World!")
	hashStream, err := CalculateSHA256(reader)
	if err != nil {
		t.Fatalf("Gagal menghitung SHA-256 stream: %v", err)
	}

	if hashStream != expectedHash {
		t.Fatalf("SHA-256 stream hash salah! Harap: %s, Dapat: %s", expectedHash, hashStream)
	}
}
