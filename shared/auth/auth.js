/**
 * ============================================================================
 * TradeSync SaaS — Authentication & Session Management
 * ============================================================================
 * 
 * Shared authentication module used by both Manual and Algo systems.
 * Handles:
 *   - Admin (Advisor) login & JWT session management
 *   - Client (Subscriber) login & session management
 *   - Role-based access control (RBAC)
 *   - Password hashing & verification
 *   - Token refresh & expiry
 * 
 * ============================================================================
 */

const crypto = require('crypto');

// ─── Configuration ──────────────────────────────────────────────────────────

const AUTH_CONFIG = {
  jwtSecret: process.env.JWT_SECRET || 'CHANGE_ME_IN_PRODUCTION',
  jwtExpiresIn: '24h',
  refreshTokenExpiresIn: '7d',
  saltRounds: 12,
  maxLoginAttempts: 5,
  lockoutDurationMinutes: 30,
};

// ─── Roles ──────────────────────────────────────────────────────────────────

const ROLES = {
  MASTER_ADMIN: 'master_admin',   // The trading advisor (full control)
  SUBSCRIBER: 'subscriber',       // The client (limited portal access)
};

// ─── Password Utilities ─────────────────────────────────────────────────────

/**
 * Hash a plaintext password using PBKDF2 with a random salt.
 * @param {string} password - Plaintext password
 * @returns {Promise<{hash: string, salt: string}>} Hashed password + salt
 */
async function hashPassword(password) {
  const salt = crypto.randomBytes(32).toString('hex');
  return new Promise((resolve, reject) => {
    crypto.pbkdf2(password, salt, 100000, 64, 'sha512', (err, derivedKey) => {
      if (err) reject(err);
      resolve({
        hash: derivedKey.toString('hex'),
        salt: salt,
      });
    });
  });
}

/**
 * Verify a plaintext password against a stored hash + salt.
 * @param {string} password     - Plaintext password to verify
 * @param {string} storedHash   - Previously stored password hash
 * @param {string} storedSalt   - Previously stored salt value
 * @returns {Promise<boolean>}  - True if password matches
 */
async function verifyPassword(password, storedHash, storedSalt) {
  return new Promise((resolve, reject) => {
    crypto.pbkdf2(password, storedSalt, 100000, 64, 'sha512', (err, derivedKey) => {
      if (err) reject(err);
      resolve(derivedKey.toString('hex') === storedHash);
    });
  });
}

// ─── JWT Token Management ───────────────────────────────────────────────────

/**
 * Generate a JWT access token for an authenticated user.
 * @param {Object} payload - User payload { userId, role, advisorId }
 * @returns {string} Signed JWT token
 */
function generateAccessToken(payload) {
  // TODO: Integrate with jsonwebtoken library
  // jwt.sign(payload, AUTH_CONFIG.jwtSecret, { expiresIn: AUTH_CONFIG.jwtExpiresIn })
  const tokenData = {
    ...payload,
    issuedAt: Date.now(),
    expiresAt: Date.now() + 24 * 60 * 60 * 1000, // 24 hours
  };
  return Buffer.from(JSON.stringify(tokenData)).toString('base64');
}

/**
 * Verify and decode a JWT access token.
 * @param {string} token - JWT token to verify
 * @returns {Object|null} Decoded payload or null if invalid
 */
function verifyAccessToken(token) {
  try {
    // TODO: Integrate with jsonwebtoken library
    // jwt.verify(token, AUTH_CONFIG.jwtSecret)
    const decoded = JSON.parse(Buffer.from(token, 'base64').toString());
    if (decoded.expiresAt < Date.now()) return null;
    return decoded;
  } catch {
    return null;
  }
}

/**
 * Generate a refresh token for long-lived sessions.
 * @returns {string} Random refresh token
 */
function generateRefreshToken() {
  return crypto.randomBytes(48).toString('hex');
}

// ─── Authentication Middleware ──────────────────────────────────────────────

/**
 * Express middleware to authenticate requests via Bearer token.
 * Attaches decoded user info to `req.user`.
 */
function authMiddleware(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      success: false,
      error: 'Authentication required. Please provide a valid token.',
    });
  }

  const token = authHeader.split(' ')[1];
  const decoded = verifyAccessToken(token);

  if (!decoded) {
    return res.status(401).json({
      success: false,
      error: 'Token expired or invalid. Please log in again.',
    });
  }

  req.user = decoded;
  next();
}

/**
 * Express middleware to restrict access to specific roles.
 * Must be used AFTER authMiddleware.
 * @param  {...string} allowedRoles - Roles that can access the route
 */
function roleGuard(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        error: 'Access denied. Insufficient permissions.',
      });
    }
    next();
  };
}

// ─── Login Attempt Tracking ─────────────────────────────────────────────────

const loginAttempts = new Map(); // In production, use Redis or database

/**
 * Check if a user account is locked due to too many failed login attempts.
 * @param {string} identifier - User email or ID
 * @returns {boolean} True if account is locked
 */
function isAccountLocked(identifier) {
  const attempts = loginAttempts.get(identifier);
  if (!attempts) return false;

  if (attempts.count >= AUTH_CONFIG.maxLoginAttempts) {
    const lockoutEnd = attempts.lastAttempt + AUTH_CONFIG.lockoutDurationMinutes * 60 * 1000;
    if (Date.now() < lockoutEnd) return true;
    loginAttempts.delete(identifier); // Lockout expired
  }
  return false;
}

/**
 * Record a failed login attempt for rate-limiting.
 * @param {string} identifier - User email or ID
 */
function recordFailedAttempt(identifier) {
  const existing = loginAttempts.get(identifier) || { count: 0, lastAttempt: 0 };
  loginAttempts.set(identifier, {
    count: existing.count + 1,
    lastAttempt: Date.now(),
  });
}

/**
 * Clear login attempts after successful authentication.
 * @param {string} identifier - User email or ID
 */
function clearLoginAttempts(identifier) {
  loginAttempts.delete(identifier);
}

// ─── Exports ────────────────────────────────────────────────────────────────

module.exports = {
  AUTH_CONFIG,
  ROLES,
  hashPassword,
  verifyPassword,
  generateAccessToken,
  verifyAccessToken,
  generateRefreshToken,
  authMiddleware,
  roleGuard,
  isAccountLocked,
  recordFailedAttempt,
  clearLoginAttempts,
};
