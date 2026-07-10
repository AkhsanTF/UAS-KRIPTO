package blockchain

import (
	"strings"
	"testing"
)

func TestABIDecoder(t *testing.T) {
	// Buat ABI encoded output secara manual
	words := []string{
		// Offset certId (160 = 0xa0)
		"00000000000000000000000000000000000000000000000000000000000000a0",
		// Offset ownerName (224 = 0xe0)
		"00000000000000000000000000000000000000000000000000000000000000e0",
		// Issuer address (0x123F62aD49C73347bF53A048Ed0c2E29929505a7)
		"000000000000000000000000123f62ad49c73347bf53a048ed0c2e29929505a7",
		// IssuedAt (1719391032 = 0x667be738)
		"00000000000000000000000000000000000000000000000000000000667be738",
		// Revoked (false = 0)
		"0000000000000000000000000000000000000000000000000000000000000000",
		// Length of certId (15 = 0x0f)
		"000000000000000000000000000000000000000000000000000000000000000f",
		// Value of certId ("CERT-2026-00001" - padded)
		"434552542d323032362d30303030310000000000000000000000000000000000",
		// Length of ownerName (5 = 0x05)
		"0000000000000000000000000000000000000000000000000000000000000005",
		// Value of ownerName ("Alice" - padded)
		"416c696365000000000000000000000000000000000000000000000000000000",
	}

	hexString := strings.Join(words, "")
	
	// Jalankan decoder
	cert, err := decodeGetCertificateResult(hexString)
	if err != nil {
		t.Fatalf("Gagal mendekode data ABI: %v", err)
	}

	// Verifikasi hasil
	if cert.CertificateId != "CERT-2026-00001" {
		t.Errorf("ID sertifikat salah. Harap: CERT-2026-00001, Dapat: %s", cert.CertificateId)
	}

	if cert.OwnerName != "Alice" {
		t.Errorf("Nama pemilik salah. Harap: Alice, Dapat: %s", cert.OwnerName)
	}

	expectedIssuer := "0x123f62ad49c73347bf53a048ed0c2e29929505a7"
	if cert.Issuer != expectedIssuer {
		t.Errorf("Penerbit salah. Harap: %s, Dapat: %s", expectedIssuer, cert.Issuer)
	}

	expectedUnix := int64(1719396152)
	if cert.IssuedAt.Unix() != expectedUnix {
		t.Errorf("Waktu penerbitan salah. Harap: %d, Dapat: %d", expectedUnix, cert.IssuedAt.Unix())
	}

	if cert.Revoked != false {
		t.Errorf("Status revoked salah. Harap: false, Dapat: %t", cert.Revoked)
	}
}
