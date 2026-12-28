import crypto from 'node:crypto';

/**
 * Computes the expected Razorpay HMAC-SHA256 payment signature.
 */
export const computeRazorpaySignature = ({ orderId, paymentId, secret }) => {
  return crypto
    .createHmac('sha256', secret)
    .update(`${orderId}|${paymentId}`)
    .digest('hex');
};

/**
 * Verifies a Razorpay payment signature using constant-time comparison
 * (`crypto.timingSafeEqual`) to prevent timing side-channel attacks.
 */
export const verifyRazorpaySignature = ({
  orderId,
  paymentId,
  signature,
  secret,
}) => {
  if (!orderId || !paymentId || !signature || !secret) {
    return false;
  }

  const expected = computeRazorpaySignature({ orderId, paymentId, secret });
  const expectedBuf = Buffer.from(expected, 'utf8');
  const receivedBuf = Buffer.from(String(signature), 'utf8');

  if (expectedBuf.length !== receivedBuf.length) {
    return false;
  }

  return crypto.timingSafeEqual(expectedBuf, receivedBuf);
};
