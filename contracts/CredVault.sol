// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * @title CredVault
 * @author CredVault Engineering Team
 * @notice Universal On-Chain Document & Certificate Verification System
 * @dev Stores cryptographic hashes of documents along with metadata for immutable verification.
 *      Supports client-side hashing (SHA-256 / Keccak-256) and role-based issuance and revocation.
 */
contract CredVault {
    // ------------------------------------------------------------------------
    // DATA STRUCTURES
    // ------------------------------------------------------------------------

    /**
     * @dev Structure representing on-chain record for a verified document.
     * @param docHash Keccak-256 or SHA-256 document cryptographic hash (bytes32).
     * @param holderName Full name or identifier of document holder/recipient.
     * @param docTitle Title or description of the document/certificate.
     * @param category Classification tag ("Academic", "Legal", "Medical", "Identity", "General").
     * @param issueTimestamp Block timestamp when document was issued.
     * @param issuer Wallet address of the issuing authority.
     * @param isValid Revocation status flag (true = valid/active, false = revoked or unissued).
     */
    struct Document {
        bytes32 docHash;
        string holderName;
        string docTitle;
        string category;
        uint256 issueTimestamp;
        address issuer;
        bool isValid;
    }

    // ------------------------------------------------------------------------
    // STATE VARIABLES
    // ------------------------------------------------------------------------

    /// @notice Contract owner address with administrative rights
    address public owner;

    /// @dev Primary hash lookup table mapping document hash to Document struct
    mapping(bytes32 => Document) private documents;

    /// @notice Mapping of approved addresses authorized to issue and revoke documents
    mapping(address => bool) public authorizedIssuers;

    // ------------------------------------------------------------------------
    // CUSTOM ERRORS (Gas Optimized)
    // ------------------------------------------------------------------------

    error CallerNotOwner();
    error CallerNotAuthorizedIssuer();
    error DocumentAlreadyExists();
    error DocumentDoesNotExist();
    error DocumentAlreadyRevoked();
    error InvalidDocumentHash();
    error ZeroAddress();
    error EmptyStringParameter(string field);

    // ------------------------------------------------------------------------
    // CUSTOM EVENTS
    // ------------------------------------------------------------------------

    /**
     * @notice Emitted when a new document is successfully registered on-chain.
     * @param docHash The unique bytes32 hash of the document.
     * @param holderName The name of the recipient/holder.
     * @param issuer The address of the issuing authority.
     */
    event DocumentIssued(
        bytes32 indexed docHash,
        string holderName,
        address indexed issuer
    );

    /**
     * @notice Emitted when an existing document is revoked.
     * @param docHash The unique bytes32 hash of the revoked document.
     * @param revoker The address executing the revocation.
     */
    event DocumentRevoked(
        bytes32 indexed docHash,
        address indexed revoker
    );

    /**
     * @notice Emitted when an issuer's authorization status is updated.
     * @param issuer The address whose role was modified.
     * @param isAuthorized The new authorization status (true = active, false = disabled).
     */
    event IssuerStatusUpdated(
        address indexed issuer,
        bool isAuthorized
    );

    // ------------------------------------------------------------------------
    // ACCESS CONTROL MODIFIERS
    // ------------------------------------------------------------------------

    /**
     * @dev Restricts administrative management to the contract owner.
     */
    modifier onlyOwner() {
        if (msg.sender != owner) {
            revert CallerNotOwner();
        }
        _;
    }

    /**
     * @dev Restricts issuing and revoking permissions to approved addresses or contract owner.
     */
    modifier onlyAuthorizedIssuer() {
        if (msg.sender != owner && !authorizedIssuers[msg.sender]) {
            revert CallerNotAuthorizedIssuer();
        }
        _;
    }

    // ------------------------------------------------------------------------
    // CONSTRUCTOR
    // ------------------------------------------------------------------------

    /**
     * @notice Initializes CredVault, sets the deployer as owner and authorizes them as default issuer.
     */
    constructor() {
        owner = msg.sender;
        authorizedIssuers[msg.sender] = true;
        emit IssuerStatusUpdated(msg.sender, true);
    }

    // ------------------------------------------------------------------------
    // ADMINISTRATIVE FUNCTIONS
    // ------------------------------------------------------------------------

    /**
     * @notice Authorizes or deauthorizes an issuer address.
     * @param _issuer Address to grant or revoke issuance privileges.
     * @param _status True to authorize, false to deauthorize.
     */
    function setIssuerStatus(address _issuer, bool _status) external onlyOwner {
        if (_issuer == address(0)) {
            revert ZeroAddress();
        }
        authorizedIssuers[_issuer] = _status;
        emit IssuerStatusUpdated(_issuer, _status);
    }

    // ------------------------------------------------------------------------
    // CORE ISSUANCE & REVOCATION FUNCTIONS
    // ------------------------------------------------------------------------

    /**
     * @notice Registers a new document hash and its metadata on-chain.
     * @dev Only callable by contract owner or authorized issuers.
     *      Reverts if document hash already exists or any string field is empty.
     * @param _docHash The 32-byte hash (SHA-256 or Keccak-256) of the document.
     * @param _holderName Name of the document recipient/holder.
     * @param _docTitle Official title of the document.
     * @param _category Categorization tag (e.g. Academic, Legal, Medical, Identity, General).
     */
    function issueDocument(
        bytes32 _docHash,
        string calldata _holderName,
        string calldata _docTitle,
        string calldata _category
    ) external onlyAuthorizedIssuer {
        if (_docHash == bytes32(0)) {
            revert InvalidDocumentHash();
        }
        if (bytes(_holderName).length == 0) {
            revert EmptyStringParameter("holderName");
        }
        if (bytes(_docTitle).length == 0) {
            revert EmptyStringParameter("docTitle");
        }
        if (bytes(_category).length == 0) {
            revert EmptyStringParameter("category");
        }
        // Duplicate check: issueTimestamp > 0 indicates existing document
        if (documents[_docHash].issueTimestamp != 0) {
            revert DocumentAlreadyExists();
        }

        documents[_docHash] = Document({
            docHash: _docHash,
            holderName: _holderName,
            docTitle: _docTitle,
            category: _category,
            issueTimestamp: block.timestamp,
            issuer: msg.sender,
            isValid: true
        });

        emit DocumentIssued(_docHash, _holderName, msg.sender);
    }

    /**
     * @notice Revokes a previously issued document, rendering it invalid.
     * @dev Only callable by contract owner or authorized issuers.
     * @param _docHash The 32-byte hash of the document to revoke.
     */
    function revokeDocument(bytes32 _docHash) external onlyAuthorizedIssuer {
        Document storage doc = documents[_docHash];

        if (doc.issueTimestamp == 0) {
            revert DocumentDoesNotExist();
        }
        if (!doc.isValid) {
            revert DocumentAlreadyRevoked();
        }

        doc.isValid = false;

        emit DocumentRevoked(_docHash, msg.sender);
    }

    // ------------------------------------------------------------------------
    // VERIFICATION FUNCTIONS
    // ------------------------------------------------------------------------

    /**
     * @notice Verifies a document's authenticity and retrieves full metadata.
     * @dev Public view function accessible by anyone without gas cost.
     * @param _docHash The 32-byte cryptographic hash of the document.
     * @return isValid Boolean indicating if document exists and is not revoked.
     * @return holderName Name of the document recipient.
     * @return docTitle Title of the document.
     * @return category Document category.
     * @return issueTimestamp Unix timestamp of issuance (0 if not found).
     * @return issuer Address of issuing authority (address(0) if not found).
     */
    function verifyDocument(bytes32 _docHash)
        external
        view
        returns (
            bool isValid,
            string memory holderName,
            string memory docTitle,
            string memory category,
            uint256 issueTimestamp,
            address issuer
        )
    {
        Document storage doc = documents[_docHash];
        return (
            doc.isValid,
            doc.holderName,
            doc.docTitle,
            doc.category,
            doc.issueTimestamp,
            doc.issuer
        );
    }

    /**
     * @notice Helper view function to check if a document exists on-chain.
     * @param _docHash The 32-byte cryptographic hash of the document.
     * @return True if document has been registered, false otherwise.
     */
    function documentExists(bytes32 _docHash) external view returns (bool) {
        return documents[_docHash].issueTimestamp != 0;
    }
}
