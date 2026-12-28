import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Always resolve server/.env relative to this file so running from either
// repo root or server/ loads the right configuration.
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const PLACEHOLDER_PATTERN = /^(your_|replace_with_|rzp_test_your)/i;

export const isRealValue = (value) => {
  const trimmed = String(value || '').trim();
  return Boolean(trimmed) && !PLACEHOLDER_PATTERN.test(trimmed);
};

const parseOrigins = (rawValue) => {
  if (!rawValue) return ['http://localhost:5173'];
  return rawValue
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
};

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  isProduction: process.env.NODE_ENV === 'production',
  port: Number.parseInt(process.env.PORT, 10) || 5000,

  appName: process.env.APP_NAME || 'pass-me',
  appTagline: process.env.APP_TAGLINE || 'Instant QR fest passes. Zero gate queues.',
  institutionName:
    process.env.INSTITUTION_NAME ||
    'Thakur College of Engineering & Technology (TCET), Mumbai',

  clientOrigins: parseOrigins(process.env.CLIENT_URL),

  mongodbUri: process.env.MONGODB_URI || '',
  databaseName: process.env.DATABASE_NAME || '',

  jwtSecret: process.env.JWT_SECRET || '',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',

  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME || '',
    apiKey: process.env.CLOUDINARY_API_KEY || '',
    apiSecret: process.env.CLOUDINARY_API_SECRET || '',
  },

  razorpay: {
    keyId: process.env.RAZORPAY_KEY_ID || '',
    keySecret: process.env.RAZORPAY_KEY_SECRET || '',
  },

  email: {
    user: process.env.EMAIL_USER || '',
    pass: process.env.EMAIL_PASS || '',
    from: process.env.EMAIL_FROM || process.env.EMAIL_USER || '',
    brevoApiKey: process.env.BREVO_API_KEY || '',
    brevoSenderEmail: process.env.BREVO_SENDER_EMAIL || process.env.EMAIL_USER || '',
  },
};

export const validateRequiredEnv = () => {
  const missing = [];

  if (!env.mongodbUri) missing.push('MONGODB_URI');
  if (!env.jwtSecret) missing.push('JWT_SECRET');

  if (missing.length > 0) {
    throw new Error(
      `Missing required environment variable(s): ${missing.join(', ')}. Copy server/.env.example to server/.env and fill in values.`
    );
  }

  if (env.jwtSecret.length < 32 && env.isProduction) {
    throw new Error('JWT_SECRET must be at least 32 characters in production.');
  }
};
