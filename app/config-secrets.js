/**
 * ⚠️ INTENTIONALLY VULNERABLE CODE FOR SECURITY TESTING ⚠️
 *
 * Configuration with Hardcoded Secrets
 * WARNING: This is EXTREMELY BAD PRACTICE - for testing purposes only!
 *
 * ALL SECRETS BELOW ARE DUMMY/FAKE VALUES FOR DEMO ONLY
 * These are NOT real API keys and have no actual value.
 */

module.exports = {
  // Database Configuration with embedded credentials
  database: {
    host: 'localhost',
    port: 5432,
    username: 'admin',
    password: 'SuperSecret123!',
    name: 'production_db',
    connectionString: 'postgresql://admin:SuperSecret123!@localhost:5432/production_db'
  },

  // API Keys (exposed!)
  apiKeys: {
    stripe: {
      secretKey: 'sk_test_DUMMY1234567890abcdefghij',
      publicKey: 'pk_test_DUMMY1234567890abcdefghij'
    },
    twilio: {
      accountSid: 'DUMMY_AC1234567890abcdef1234567890ab',
      authToken: 'DUMMY_1234567890abcdef1234567890'
    },
    sendgrid: {
      apiKey: 'SG.1234567890abcdef.1234567890abcdef1234567890abcdef12345678'
    },
    openai: {
      apiKey: 'sk-proj-1234567890abcdef1234567890abcdef1234567890abcdef'
    }
  },

  // AWS Credentials (critical exposure!)
  aws: {
    accessKeyId: 'AKIAIOSFODNN7EXAMPLE',
    secretAccessKey: 'wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY',
    region: 'us-east-1',
    s3Bucket: 'my-production-bucket'
  },

  // JWT Configuration
  jwt: {
    secret: 'insecure-jwt-secret-key-12345',
    expiration: '24h',
    algorithm: 'HS256'
  },

  // OAuth Credentials
  oauth: {
    google: {
      clientId: '123456789-abcdefghijklmnop.apps.googleusercontent.com',
      clientSecret: 'GOCSPX-AbCdEfGhIjKlMnOpQrStUvWxYz',
      redirectUri: 'http://localhost:3000/auth/google/callback'
    },
    facebook: {
      appId: '1234567890123456',
      appSecret: 'abcdef1234567890abcdef1234567890'
    },
    github: {
      clientId: 'Iv1.1234567890abcdef',
      clientSecret: '1234567890abcdef1234567890abcdef12345678'
    }
  },

  // Payment Gateway
  payment: {
    paypal: {
      clientId: 'AeB1234567890aBcDeFgHiJkLmNoPqRsTuVwXyZ',
      secret: 'EF1234567890aBcDeFgHiJkLmNoPqRsTuVwXyZ',
      mode: 'live'
    }
  },

  // Session Secret
  session: {
    secret: 'my-session-secret-123',
    cookieSecret: 'cookie-secret-456'
  },

  // Admin Credentials (never do this!)
  admin: {
    username: 'admin',
    password: 'admin123',
    email: 'admin@example.com',
    apiToken: 'admin-token-1234567890'
  },

  // Internal API Endpoints
  internalApis: {
    userService: 'http://internal-api.company.local/users',
    paymentService: 'http://internal-api.company.local/payments',
    adminPanel: 'http://admin.company.local'
  },

  // Encryption Keys
  encryption: {
    key: '0123456789abcdef0123456789abcdef',
    iv: '0123456789abcdef',
    algorithm: 'aes-256-cbc'
  },

  // Third-party Webhooks
  webhooks: {
    slack: 'https://hooks.slack.com/services/T00000000/B00000000/XXXXXXXXXXXXXXXXXXXX',
    discord: 'https://discord.com/api/webhooks/123456789/abcdefghijklmnop'
  },

  // Database Connection Strings (with embedded credentials!)
  connectionStrings: {
    mongodb: 'mongodb://admin:password123@localhost:27017/production',
    redis: 'redis://:mypassword@localhost:6379',
    postgres: 'postgresql://dbuser:secretpass@localhost:5432/mydb',
    mysql: 'mysql://root:rootpass@localhost:3306/appdb'
  },

  // Private Keys (absolutely never do this!)
  privateKeys: {
    rsa: `-----BEGIN RSA PRIVATE KEY-----
MIIEpAIBAAKCAQEA1234567890abcdefghijklmnopqrstuvwxyz
-----END RSA PRIVATE KEY-----`,
    ssh: `-----BEGIN OPENSSH PRIVATE KEY-----
b3BlbnNzaC1rZXktdjEAAAAABG5vbmUAAAAEbm9uZQAAAAAAAAABAAABFwAAAAdzc2gtcn
-----END OPENSSH PRIVATE KEY-----`
  },

  // Security tokens
  tokens: {
    csrf: 'csrf-token-should-be-random',
    verification: 'email-verification-12345',
    resetPassword: 'password-reset-67890'
  },

  // API Rate limits (exposing internal config)
  rateLimits: {
    public: 100,
    authenticated: 1000,
    admin: 'unlimited'
  }
};

