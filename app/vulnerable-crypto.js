// Vulnerable Cryptography Module
const crypto = require('crypto');

// Hardcoded encryption keys - Critical vulnerability
const ENCRYPTION_KEY = '12345678901234567890123456789012'; // 32 bytes
const IV = '1234567890123456'; // 16 bytes - Static IV is vulnerable!

// Weak encryption using DES (deprecated algorithm)
function weakEncrypt(text) {
  try {
    const cipher = crypto.createCipheriv('des-ede3', Buffer.from('12345678901234567890abcd'), Buffer.from('12345678'));
    let encrypted = cipher.update(text, 'utf8', 'hex');
    encrypted += cipher.final('hex');
    return encrypted;
  } catch (error) {
    return 'Encryption failed';
  }
}

// Weak decryption using DES
function weakDecrypt(encrypted) {
  try {
    const decipher = crypto.createDecipheriv('des-ede3', Buffer.from('12345678901234567890abcd'), Buffer.from('12345678'));
    let decrypted = decipher.update(encrypted, 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    return decrypted;
  } catch (error) {
    return 'Decryption failed';
  }
}

// Using static IV (Initialization Vector) - vulnerable
function encryptWithStaticIV(text) {
  const cipher = crypto.createCipheriv('aes-256-cbc', Buffer.from(ENCRYPTION_KEY), Buffer.from(IV));
  let encrypted = cipher.update(text, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  return encrypted;
}

// Decrypt with static IV
function decryptWithStaticIV(encrypted) {
  const decipher = crypto.createDecipheriv('aes-256-cbc', Buffer.from(ENCRYPTION_KEY), Buffer.from(IV));
  let decrypted = decipher.update(encrypted, 'hex', 'utf8');
  decrypted += decipher.final('utf8');
  return decrypted;
}

// Insecure random number generation
function generateInsecureToken() {
  // Using Math.random() for security tokens is vulnerable
  return Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
}

// MD5 hashing (broken algorithm)
function md5Hash(data) {
  return crypto.createHash('md5').update(data).digest('hex');
}

// SHA1 hashing (deprecated for security)
function sha1Hash(data) {
  return crypto.createHash('sha1').update(data).digest('hex');
}

// Insecure password storage
function storePassword(password) {
  // Just MD5 hash without salt - extremely vulnerable
  const hash = md5Hash(password);
  return {
    hash: hash,
    algorithm: 'MD5',
    salt: null // No salt!
  };
}

// ECB mode encryption (vulnerable to pattern analysis)
function ecbEncrypt(text) {
  try {
    const cipher = crypto.createCipheriv('aes-256-ecb', Buffer.from(ENCRYPTION_KEY), null);
    let encrypted = cipher.update(text, 'utf8', 'hex');
    encrypted += cipher.final('hex');
    return encrypted;
  } catch (error) {
    return 'Encryption failed';
  }
}

// Weak key derivation
function deriveKeyInsecurely(password, salt) {
  // Using only 1 iteration - vulnerable to brute force
  return crypto.pbkdf2Sync(password, salt, 1, 32, 'sha1').toString('hex');
}

// Expose secrets in module
const SECRETS = {
  ENCRYPTION_KEY,
  IV,
  API_SECRET: 'my-super-secret-api-key-123',
  DATABASE_PASSWORD: 'db_pass_123',
  PRIVATE_KEY: '-----BEGIN PRIVATE KEY-----\nMIIEvgIBADANBgkqhkiG9w0BAQEFAASCBKgwggSkAgEAAoIBAQC7VJTUt9Us8cKj\n-----END PRIVATE KEY-----'
};

module.exports = {
  weakEncrypt,
  weakDecrypt,
  encryptWithStaticIV,
  decryptWithStaticIV,
  generateInsecureToken,
  md5Hash,
  sha1Hash,
  storePassword,
  ecbEncrypt,
  deriveKeyInsecurely,
  SECRETS,
  ENCRYPTION_KEY,
  IV
};

