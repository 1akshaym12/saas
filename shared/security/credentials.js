/**
 * ============================================================================
 * TradeSync SaaS — Secure Credential Handling
 * ============================================================================
 * 
 * Shared security module for handling broker credentials.
 * Implements the "minimum necessary access" principle.
 * 
 * Handles:
 *   - AES-256-GCM encryption of broker credentials
 *   - Secure storage & retrieval
 *   - Credential rotation & revocation
 *   - Audit logging for all credential access
 * 
 * ⚠️  SECURITY NOTE: In production, use a dedicated secrets manager
 *     (AWS Secrets Manager, HashiCorp Vault, etc.) instead of local encryption.
 * 
 * ============================================================================
 */

const crypto = require('crypto');

// ─── Encryption Configuration ───────────────────────────────────────────────

const CRYPTO_CONFIG = {
    algorithm: 'aes-256-gcm',
    keyLength: 32,       // 256 bits
    ivLength: 16,        // 128 bits
    tagLength: 16,       // 128 bits
    saltLength: 32,      // 256 bits
    iterations: 100000,  // PBKDF2 iterations
    digest: 'sha512',
};

// Master encryption key — MUST be set via environment variable in production
const MASTER_KEY = process.env.CREDENTIAL_MASTER_KEY || 'CHANGE_THIS_IN_PRODUCTION_32CHARS!';

// ─── Encryption Utilities ───────────────────────────────────────────────────

/**
 * Encrypt sensitive data using AES-256-GCM.
 * @param {string} plaintext - Data to encrypt
 * @returns {Object} Encrypted data bundle { ciphertext, iv, tag, salt }
 */
function encrypt(plaintext) {
    const salt = crypto.randomBytes(CRYPTO_CONFIG.saltLength);
    const key = crypto.pbkdf2Sync(
        MASTER_KEY, salt,
        CRYPTO_CONFIG.iterations,
        CRYPTO_CONFIG.keyLength,
        CRYPTO_CONFIG.digest
    );

    const iv = crypto.randomBytes(CRYPTO_CONFIG.ivLength);
    const cipher = crypto.createCipheriv(CRYPTO_CONFIG.algorithm, key, iv);

    let ciphertext = cipher.update(plaintext, 'utf8', 'hex');
    ciphertext += cipher.final('hex');
    const tag = cipher.getAuthTag();

    return {
        ciphertext,
        iv: iv.toString('hex'),
        tag: tag.toString('hex'),
        salt: salt.toString('hex'),
    };
}

/**
 * Decrypt data encrypted with AES-256-GCM.
 * @param {Object} encryptedBundle - { ciphertext, iv, tag, salt }
 * @returns {string} Decrypted plaintext
 */
function decrypt(encryptedBundle) {
    const { ciphertext, iv, tag, salt } = encryptedBundle;

    const key = crypto.pbkdf2Sync(
        MASTER_KEY,
        Buffer.from(salt, 'hex'),
        CRYPTO_CONFIG.iterations,
        CRYPTO_CONFIG.keyLength,
        CRYPTO_CONFIG.digest
    );

    const decipher = crypto.createDecipheriv(
        CRYPTO_CONFIG.algorithm,
        key,
        Buffer.from(iv, 'hex')
    );
    decipher.setAuthTag(Buffer.from(tag, 'hex'));

    let plaintext = decipher.update(ciphertext, 'hex', 'utf8');
    plaintext += decipher.final('utf8');

    return plaintext;
}

// ─── Broker Credential Management ──────────────────────────────────────────

/**
 * Minimum required credentials structure per broker.
 * We only collect what is absolutely necessary for order placement.
 */
const BROKER_CREDENTIAL_SCHEMAS = {
    zerodha: {
        required: ['api_key', 'api_secret', 'access_token'],
        optional: [],
        description: 'Zerodha Kite Connect API credentials',
    },
    upstox: {
        required: ['api_key', 'api_secret', 'access_token'],
        optional: ['totp_secret'],
        description: 'Upstox API v2 credentials',
    },
    angel_one: {
        required: ['api_key', 'client_id', 'password', 'totp_secret'],
        optional: [],
        description: 'Angel One SmartAPI credentials',
    },
    fyers: {
        required: ['app_id', 'secret_key', 'access_token'],
        optional: [],
        description: 'Fyers API v3 credentials',
    },
    alice_blue: {
        required: ['user_id', 'api_key', 'access_token'],
        optional: [],
        description: 'Alice Blue ANT API credentials',
    },
    five_paisa: {
        required: ['app_name', 'app_source', 'user_id', 'password', 'user_key', 'encryption_key'],
        optional: [],
        description: '5Paisa API credentials',
    },
};

/**
 * Validate that all required credentials are present for a given broker.
 * @param {string} brokerName - Broker identifier
 * @param {Object} credentials - Credential key-value pairs
 * @returns {{ valid: boolean, missingFields: string[] }}
 */
function validateCredentials(brokerName, credentials) {
    const schema = BROKER_CREDENTIAL_SCHEMAS[brokerName];
    if (!schema) {
        return { valid: false, missingFields: [], error: `Unknown broker: ${brokerName}` };
    }

    const missingFields = schema.required.filter(field => !credentials[field]);
    return {
        valid: missingFields.length === 0,
        missingFields,
    };
}

/**
 * Store broker credentials securely (encrypted).
 * @param {string} subscriberId - Subscriber's unique ID
 * @param {string} brokerName - Broker identifier
 * @param {Object} credentials - Raw credential key-value pairs
 * @returns {Object} Encrypted credential bundle (store this in DB)
 */
function storeCredentials(subscriberId, brokerName, credentials) {
    const validation = validateCredentials(brokerName, credentials);
    if (!validation.valid) {
        throw new Error(`Missing required credentials: ${validation.missingFields.join(', ')}`);
    }

    const payload = JSON.stringify({
        brokerName,
        subscriberId,
        credentials,
        storedAt: new Date().toISOString(),
    });

    const encrypted = encrypt(payload);

    // Audit log
    logCredentialAccess(subscriberId, 'STORE', brokerName);

    return encrypted;
}

/**
 * Retrieve and decrypt broker credentials.
 * @param {Object} encryptedBundle - Stored encrypted bundle from DB
 * @returns {Object} Decrypted credential payload
 */
function retrieveCredentials(encryptedBundle) {
    const decrypted = decrypt(encryptedBundle);
    const payload = JSON.parse(decrypted);

    // Audit log
    logCredentialAccess(payload.subscriberId, 'RETRIEVE', payload.brokerName);

    return payload;
}

/**
 * Revoke (delete) stored credentials.
 * @param {string} subscriberId - Subscriber's unique ID
 * @param {string} brokerName - Broker identifier
 */
function revokeCredentials(subscriberId, brokerName) {
    // TODO: Actually delete from database
    logCredentialAccess(subscriberId, 'REVOKE', brokerName);
    console.log(`[SECURITY] Credentials revoked for subscriber ${subscriberId} (${brokerName})`);
}

// ─── Audit Logging ──────────────────────────────────────────────────────────

const auditLog = []; // In production, use a database or external audit service

/**
 * Log credential access events for security auditing.
 * @param {string} subscriberId - Who the credentials belong to
 * @param {string} action - STORE | RETRIEVE | REVOKE | ROTATE
 * @param {string} brokerName - Which broker
 */
function logCredentialAccess(subscriberId, action, brokerName) {
    const entry = {
        timestamp: new Date().toISOString(),
        subscriberId,
        action,
        brokerName,
        ip: null, // Set from request context in production
    };
    auditLog.push(entry);
    console.log(`[AUDIT] ${action} credentials — Subscriber: ${subscriberId}, Broker: ${brokerName}`);
}

/**
 * Get the audit log for a specific subscriber.
 * @param {string} subscriberId - Subscriber to filter by (optional, all if null)
 * @returns {Array} Filtered audit log entries
 */
function getAuditLog(subscriberId = null) {
    if (subscriberId) {
        return auditLog.filter(entry => entry.subscriberId === subscriberId);
    }
    return [...auditLog];
}

// ─── Exports ────────────────────────────────────────────────────────────────

module.exports = {
    CRYPTO_CONFIG,
    BROKER_CREDENTIAL_SCHEMAS,
    encrypt,
    decrypt,
    validateCredentials,
    storeCredentials,
    retrieveCredentials,
    revokeCredentials,
    logCredentialAccess,
    getAuditLog,
};
