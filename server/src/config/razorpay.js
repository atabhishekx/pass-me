import Razorpay from 'razorpay';
import { env, isRealValue } from './env.js';

let razorpayInstance = null;

export const isRazorpayConfigured = Boolean(
  isRealValue(env.razorpay.keyId) && isRealValue(env.razorpay.keySecret)
);

/**
 * Lazily creates the Razorpay client so the server can boot cleanly in Phase 1
 * before payment keys are supplied, while failing loudly if payment APIs are called
 * without valid credentials.
 */
export const getRazorpayClient = () => {
  if (!isRazorpayConfigured) {
    throw new Error(
      'Razorpay is not configured. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in server/.env.'
    );
  }

  if (!razorpayInstance) {
    razorpayInstance = new Razorpay({
      key_id: env.razorpay.keyId,
      key_secret: env.razorpay.keySecret,
    });
  }

  return razorpayInstance;
};
