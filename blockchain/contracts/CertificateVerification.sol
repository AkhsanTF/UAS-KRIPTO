// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/**
 * @title CertificateVerification
 * @dev Kontrak Pintar untuk memverifikasi keaslian hash SHA-256 sertifikat digital di blockchain.
 */
contract CertificateVerification {
    
    // Alamat dompet pemilik kontrak (deployer)
    address public owner;
    
    // Struktur data sertifikat
    struct Certificate {
        string certificateId;       // Nomor sertifikat
        string ownerName;           // Nama pemilik
        bytes32 certificateHash;    // Hash SHA-256 berkas PDF asli
        address issuer;             // Alamat dompet penerbit
        uint256 issuedAt;           // UNIX timestamp penerbitan
        bool revoked;               // Status pencabutan
    }
    
    // Mapping dari SHA-256 Hash ke Struct Certificate
    mapping(bytes32 => Certificate) public certificates;
    
    // Mapping untuk mengecek apakah wallet diizinkan menerbitkan sertifikat
    mapping(address => bool) public authorizedIssuers;
    
    // Peristiwa (Events)
    event CertificateIssued(
        bytes32 indexed certificateHash,
        string certificateId,
        string ownerName,
        address indexed issuer,
        uint256 issuedAt
    );
    
    event CertificateRevoked(
        bytes32 indexed certificateHash,
        address indexed issuer,
        uint256 revokedAt
    );
    
    event IssuerAuthorized(address indexed issuer);
    event IssuerDeauthorized(address indexed issuer);
    
    // Modifiers
    modifier onlyOwner() {
        require(msg.sender == owner, "Hanya pemilik kontrak yang dapat memanggil fungsi ini");
        _;
    }
    
    modifier onlyAuthorizedIssuer() {
        require(authorizedIssuers[msg.sender], "Hanya penerbit resmi yang diizinkan");
        _;
    }
    
    constructor() {
        owner = msg.sender;
        authorizedIssuers[msg.sender] = true; // Deployer otomatis menjadi issuer pertama
        emit IssuerAuthorized(msg.sender);
    }
    
    /**
     * @dev Menambahkan otorisasi untuk alamat wallet penerbit baru.
     */
    function authorizeIssuer(address _issuer) public onlyOwner {
        require(_issuer != address(0), "Alamat wallet tidak boleh nol");
        require(!authorizedIssuers[_issuer], "Alamat wallet sudah terdaftar sebagai penerbit");
        
        authorizedIssuers[_issuer] = true;
        emit IssuerAuthorized(_issuer);
    }
    
    /**
     * @dev Mencabut otorisasi alamat wallet penerbit.
     */
    function deauthorizeIssuer(address _issuer) public onlyOwner {
        require(authorizedIssuers[_issuer], "Alamat wallet tidak terdaftar sebagai penerbit");
        require(_issuer != owner, "Tidak dapat mencabut hak akses pemilik kontrak sendiri");
        
        authorizedIssuers[_issuer] = false;
        emit IssuerDeauthorized(_issuer);
    }
    
    /**
     * @dev Menerbitkan sertifikat baru dengan menyimpan metadata penting dan hash ke blockchain.
     */
    function issueCertificate(
        bytes32 _certificateHash,
        string memory _certificateId,
        string memory _ownerName
    ) public onlyAuthorizedIssuer {
        require(_certificateHash != bytes32(0), "Hash sertifikat tidak boleh kosong");
        require(certificates[_certificateHash].issuedAt == 0, "Hash sertifikat sudah terdaftar sebelumnya");
        require(bytes(_certificateId).length > 0, "ID sertifikat tidak boleh kosong");
        require(bytes(_ownerName).length > 0, "Nama pemilik tidak boleh kosong");
        
        certificates[_certificateHash] = Certificate({
            certificateId: _certificateId,
            ownerName: _ownerName,
            certificateHash: _certificateHash,
            issuer: msg.sender,
            issuedAt: block.timestamp,
            revoked: false
        });
        
        emit CertificateIssued(
            _certificateHash,
            _certificateId,
            _ownerName,
            msg.sender,
            block.timestamp
        );
    }
    
    /**
     * @dev Mencabut keabsahan sertifikat terdaftar.
     */
    function revokeCertificate(bytes32 _certificateHash) public onlyAuthorizedIssuer {
        require(certificates[_certificateHash].issuedAt > 0, "Sertifikat tidak terdaftar");
        require(!certificates[_certificateHash].revoked, "Sertifikat sudah dicabut sebelumnya");
        
        certificates[_certificateHash].revoked = true;
        
        emit CertificateRevoked(
            _certificateHash,
            msg.sender,
            block.timestamp
        );
    }
    
    /**
     * @dev Memverifikasi keaslian sertifikat dan mengambil metadatanya (read-only).
     */
    function getCertificate(
        bytes32 _certificateHash
    ) public view returns (
        string memory certificateId,
        string memory ownerName,
        address issuer,
        uint256 issuedAt,
        bool revoked
    ) {
        Certificate memory cert = certificates[_certificateHash];
        require(cert.issuedAt > 0, "Sertifikat tidak terdaftar");
        return (
            cert.certificateId,
            cert.ownerName,
            cert.issuer,
            cert.issuedAt,
            cert.revoked
        );
    }
}
