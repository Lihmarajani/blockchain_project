
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract CertificateRegistry {
    address public owner;

    struct Certificate {
        bytes32 certificateHash;
        address issuer;
        uint256 issuedAt;
        uint256 revokedAt;
        bool exists;
        bool revoked;
    }

    mapping(bytes32 => Certificate) private certificates;
    mapping(address => bool) public authorizedIssuers;

    event IssuerAuthorized(address indexed issuer);
    event IssuerRemoved(address indexed issuer);

    event CertificateIssued(
        bytes32 indexed certificateHash,
        address indexed issuer,
        uint256 issuedAt
    );

    event CertificateRevoked(
        bytes32 indexed certificateHash,
        address indexed issuer,
        uint256 revokedAt
    );

    modifier onlyOwner() {
        require(msg.sender == owner, "Only contract owner");
        _;
    }

    modifier onlyAuthorizedIssuer() {
        require(
            authorizedIssuers[msg.sender],
            "Issuer is not authorized"
        );
        _;
    }

    constructor() {
        owner = msg.sender;
    }

    function addIssuer(address issuer) external onlyOwner {
        require(issuer != address(0), "Invalid issuer address");
        require(!authorizedIssuers[issuer], "Issuer already authorized");

        authorizedIssuers[issuer] = true;

        emit IssuerAuthorized(issuer);
    }

    function removeIssuer(address issuer) external onlyOwner {
        require(authorizedIssuers[issuer], "Issuer not authorized");

        authorizedIssuers[issuer] = false;

        emit IssuerRemoved(issuer);
    }

    function issueCertificate(
        bytes32 certificateHash
    ) external onlyAuthorizedIssuer {
        require(
            certificateHash != bytes32(0),
            "Invalid certificate hash"
        );

        require(
            !certificates[certificateHash].exists,
            "Certificate already registered"
        );

        certificates[certificateHash] = Certificate({
            certificateHash: certificateHash,
            issuer: msg.sender,
            issuedAt: block.timestamp,
            revokedAt: 0,
            exists: true,
            revoked: false
        });

        emit CertificateIssued(
            certificateHash,
            msg.sender,
            block.timestamp
        );
    }

    function revokeCertificate(
        bytes32 certificateHash
    ) external {
        Certificate storage certificate = certificates[certificateHash];

        require(certificate.exists, "Certificate not found");

        require(
            msg.sender == certificate.issuer || msg.sender == owner,
            "Not authorized to revoke"
        );

        require(!certificate.revoked, "Already revoked");

        certificate.revoked = true;
        certificate.revokedAt = block.timestamp;

        emit CertificateRevoked(
            certificateHash,
            certificate.issuer,
            block.timestamp
        );
    }

    function verifyCertificate(
        bytes32 certificateHash
    )
        external
        view
        returns (
            bool exists,
            bool revoked,
            address issuer,
            uint256 issuedAt,
            uint256 revokedAt
        )
    {
        Certificate memory certificate = certificates[certificateHash];

        return (
            certificate.exists,
            certificate.revoked,
            certificate.issuer,
            certificate.issuedAt,
            certificate.revokedAt
        );
    }
}
