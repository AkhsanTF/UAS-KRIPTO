package blockchain

import (
	"bytes"
	"encoding/json"
	"encoding/hex"
	"errors"
	"fmt"
	"math/big"
	"net/http"
	"strings"
	"time"
)

type BlockchainClient interface {
	GetCertificate(hashHex string) (*CertificateOnChain, error)
}

type blockchainClient struct {
	rpcURL          string
	contractAddress string
}

type CertificateOnChain struct {
	CertificateId string
	OwnerName     string
	Issuer        string
	IssuedAt      time.Time
	Revoked       bool
}

func NewBlockchainClient(rpcURL, contractAddress string) BlockchainClient {
	return &blockchainClient{
		rpcURL:          rpcURL,
		contractAddress: contractAddress,
	}
}

type rpcRequest struct {
	Jsonrpc string        `json:"jsonrpc"`
	Method  string        `json:"method"`
	Params  []interface{} `json:"params"`
	ID      int           `json:"id"`
}

type rpcResponse struct {
	Jsonrpc string `json:"jsonrpc"`
	Result  string `json:"result"`
	Error   *struct {
		Code    int    `json:"code"`
		Message string `json:"message"`
	} `json:"error"`
	ID int `json:"id"`
}

func (c *blockchainClient) GetCertificate(hashHex string) (*CertificateOnChain, error) {
	// Bersihkan prefix 0x jika ada
	hashHex = strings.TrimPrefix(hashHex, "0x")
	if len(hashHex) != 64 {
		return nil, errors.New("hash SHA-256 tidak valid (harus 32 bytes/64 hex)")
	}

	// 1. Selector fungsi Solidity: getCertificate(bytes32) -> keccak256("getCertificate(bytes32)") -> 0xf333fe08
	selector := "f333fe08"
	// Susun input payload: selector + hash (32 bytes)
	dataPayload := "0x" + selector + hashHex

	// 2. Siapkan Request JSON-RPC
	reqPayload := rpcRequest{
		Jsonrpc: "2.0",
		Method:  "eth_call",
		Params: []interface{}{
			map[string]string{
				"to":   c.contractAddress,
				"data": dataPayload,
			},
			"latest",
		},
		ID: 1,
	}

	jsonBytes, err := json.Marshal(reqPayload)
	if err != nil {
		return nil, err
	}

	// 3. Kirim ke Node RPC Sepolia
	client := &http.Client{Timeout: 10 * time.Second}
	resp, err := client.Post(c.rpcURL, "application/json", bytes.NewBuffer(jsonBytes))
	if err != nil {
		return nil, fmt.Errorf("gagal menghubungi node RPC: %v", err)
	}
	defer resp.Body.Close()

	var rpcResp rpcResponse
	if err := json.NewDecoder(resp.Body).Decode(&rpcResp); err != nil {
		return nil, err
	}

	if rpcResp.Error != nil {
		if strings.Contains(rpcResp.Error.Message, "execution reverted") {
			return nil, errors.New("sertifikat tidak ditemukan di blockchain")
		}
		return nil, fmt.Errorf("rpc error: %s", rpcResp.Error.Message)
	}

	resultHex := strings.TrimPrefix(rpcResp.Result, "0x")
	if len(resultHex) == 0 || resultHex == "0" {
		return nil, errors.New("sertifikat tidak ditemukan di blockchain")
	}

	// 4. Dekode ABI Output dari `getCertificate(bytes32)`
	// Kembalian Solidity: (string certificateId, string ownerName, address issuer, uint256 issuedAt, bool revoked)
	return decodeGetCertificateResult(resultHex)
}

// decodeGetCertificateResult mendekodekan byte ABI-encoded kembali ke struct CertificateOnChain.
func decodeGetCertificateResult(hexStr string) (*CertificateOnChain, error) {
	data, err := hex.DecodeString(hexStr)
	if err != nil {
		return nil, fmt.Errorf("gagal decode hex string: %v", err)
	}

	// Hasil harus memiliki minimal 5 words (160 bytes) untuk pointer dan fixed values
	if len(data) < 160 {
		return nil, errors.New("ukuran data hasil ABI terlalu pendek")
	}

	// Membaca fixed-size values dan offset
	offsetCertID := new(big.Int).SetBytes(data[0:32]).Uint64()
	offsetOwnerName := new(big.Int).SetBytes(data[32:64]).Uint64()
	
	// Address di-pad 32 bytes (20 bytes di bagian akhir)
	issuerBytes := data[64:96]
	issuerAddr := "0x" + hex.EncodeToString(issuerBytes[12:]) // Ambil 20 bytes terakhir

	issuedAtUnix := new(big.Int).SetBytes(data[96:128]).Int64()
	
	revokedVal := new(big.Int).SetBytes(data[128:160]).Uint64()
	revoked := revokedVal != 0

	// Jika issuedAt = 0, berarti sertifikat kosong/tidak terdaftar
	if issuedAtUnix == 0 {
		return nil, errors.New("sertifikat tidak ditemukan di blockchain (timestamp nol)")
	}

	// Dekode string dinamis: certificateId
	certId, err := decodeString(data, offsetCertID)
	if err != nil {
		return nil, fmt.Errorf("gagal decode certificateId: %v", err)
	}

	// Dekode string dinamis: ownerName
	ownerName, err := decodeString(data, offsetOwnerName)
	if err != nil {
		return nil, fmt.Errorf("gagal decode ownerName: %v", err)
	}

	return &CertificateOnChain{
		CertificateId: certId,
		OwnerName:     ownerName,
		Issuer:         issuerAddr,
		IssuedAt:      time.Unix(issuedAtUnix, 0),
		Revoked:       revoked,
	}, nil
}

// decodeString membaca string dinamis dari byte slice ABI pada offset tertentu.
func decodeString(data []byte, offset uint64) (string, error) {
	if offset+32 > uint64(len(data)) {
		return "", errors.New("offset string di luar batas data")
	}

	// Word pertama di offset berisi panjang string
	length := new(big.Int).SetBytes(data[offset : offset+32]).Uint64()
	
	start := offset + 32
	end := start + length

	if end > uint64(len(data)) {
		return "", errors.New("panjang data string melebihi batas data")
	}

	return string(data[start:end]), nil
}
