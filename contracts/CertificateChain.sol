 // SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract CertificateChain {

    address public owner;
    uint256 private nextCertificateId;

    struct Certificate {
        uint256 id;
        string recipientName;
        string certificateName;
        string ipfsCID;
        uint256 issuedAt;
        bool exists;
        bool revoked;
    }

    mapping(uint256 => Certificate) public certificates;
    uint256[] public certificateIds;

    event CertificateIssued(
        uint256 indexed certificateId,
        string recipientName,
        string certificateName,
        string ipfsCID
    );

    event CertificateRevoked(uint256 indexed certificateId);

    modifier onlyOwner() {
        require(msg.sender == owner, "Only owner");
        _;
    }

    constructor() {
        owner = msg.sender;
        nextCertificateId = 1;
    }

    function issueCertificate(
        string memory _recipientName,
        string memory _certificateName,
        string memory _ipfsCID
    ) public onlyOwner returns (uint256) {

        require(bytes(_recipientName).length > 0, "Name required");
        require(bytes(_certificateName).length > 0, "Certificate required");
        require(bytes(_ipfsCID).length > 0, "CID required");

        uint256 newId = nextCertificateId++;

        certificates[newId] = Certificate({
            id: newId,
            recipientName: _recipientName,
            certificateName: _certificateName,
            ipfsCID: _ipfsCID,
            issuedAt: block.timestamp,
            exists: true,
            revoked: false
        });

        certificateIds.push(newId);

        emit CertificateIssued(
            newId,
            _recipientName,
            _certificateName,
            _ipfsCID
        );

        return newId;
    }

    function verifyCertificate(
        uint256 _certificateId
    ) public view returns (bool) {
        Certificate memory cert = certificates[_certificateId];
        return cert.exists && !cert.revoked;
    }

    function getCertificate(
        uint256 _certificateId
    ) public view returns (
        uint256,
        string memory,
        string memory,
        string memory,
        uint256,
        bool,
        bool
    ) {
        require(certificates[_certificateId].exists, "Not found");

        Certificate memory cert = certificates[_certificateId];

        return (
            cert.id,
            cert.recipientName,
            cert.certificateName,
            cert.ipfsCID,
            cert.issuedAt,
            cert.exists,
            cert.revoked
        );
    }

    function revokeCertificate(
        uint256 _certificateId
    ) public onlyOwner {
        require(certificates[_certificateId].exists, "Not found");
        require(!certificates[_certificateId].revoked, "Already revoked");

        certificates[_certificateId].revoked = true;

        emit CertificateRevoked(_certificateId);
    }

    function getTotalCertificates() public view returns (uint256) {
        return certificateIds.length;
    }
}
