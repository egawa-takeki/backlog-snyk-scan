// Vulnerable Authentication Module
const crypto = require('crypto');

// Hardcoded credentials - Critical vulnerability
const ADMIN_USERNAME = 'admin';
const ADMIN_PASSWORD = 'admin123';
const SECRET_TOKEN = 'mySecretToken12345';

// Weak session management
const sessions = {};

// Insecure authentication function
function authenticate(username, password) {
  // Using weak comparison (can be bypassed)
  if (username == ADMIN_USERNAME && password == ADMIN_PASSWORD) {
    return true;
  }

  // SQL Injection vulnerable query string
  const query = `SELECT * FROM users WHERE username='${username}' AND password='${password}'`;
  console.log('Executing query:', query);

  return false;
}

// Weak password hashing using MD5
function hashPassword(password) {
  return crypto.createHash('md5').update(password).digest('hex');
}

// Insecure session token generation
function generateSessionToken(username) {
  // Predictable token generation
  const timestamp = Date.now();
  const token = crypto.createHash('md5').update(username + timestamp).digest('hex');
  sessions[token] = { username, createdAt: timestamp };
  return token;
}

// No session validation
function validateSession(token) {
  // No expiration check
  // No secure comparison
  return sessions[token] ? sessions[token].username : null;
}

// JWT with hardcoded secret (vulnerable)
function createInsecureJWT(payload) {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64');
  const body = Buffer.from(JSON.stringify(payload)).toString('base64');
  const signature = crypto.createHmac('sha256', SECRET_TOKEN).update(header + '.' + body).digest('base64');
  return `${header}.${body}.${signature}`;
}

// Timing attack vulnerable comparison
function insecureCompare(a, b) {
  if (a.length !== b.length) {
    return false;
  }
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) {
      return false; // Returns immediately on first mismatch
    }
  }
  return true;
}

module.exports = {
  authenticate,
  hashPassword,
  generateSessionToken,
  validateSession,
  createInsecureJWT,
  insecureCompare,
  ADMIN_USERNAME,
  ADMIN_PASSWORD,
  SECRET_TOKEN
};

