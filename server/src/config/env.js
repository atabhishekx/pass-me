import dotenv from 'dotenv';

dotenv.config();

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
