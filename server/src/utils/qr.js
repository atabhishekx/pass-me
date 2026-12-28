import QRCode from 'qrcode';
import { TICKET_CODE_REGEX } from './ticketCode.js';

/**
 * Builds the compact JSON payload encoded inside each pass-me QR code.
 * Gate scanners always verify the ticketCode against the database—this payload
 * is never trusted on its own.
 */
export const buildQrPayload = ({ ticketCode, eventId, userId }) => {
  return JSON.stringify({
    v: 1,
    app: 'pass-me',
    ticketCode,
    eventId: String(eventId),
    userId: String(userId),
  });
};

/**
 * Generates a base64 PNG data URL for displaying a ticket QR code.
 */
export const generateQrDataUrl = async ({ ticketCode, eventId, userId }) => {
  const payload = buildQrPayload({ ticketCode, eventId, userId });
  return QRCode.toDataURL(payload, {
    errorCorrectionLevel: 'M',
    margin: 2,
    width: 320,
    color: {
      dark: '#0F172A',
      light: '#FFFFFF',
    },
  });
};

/**
 * Extracts and validates a PM-XXXXXXXX ticket code from either a plain string
 * (manual entry) or a scanned pass-me QR JSON payload.
 */
export const extractTicketCode = (rawInput) => {
  if (!rawInput || typeof rawInput !== 'string') return null;
  const trimmed = rawInput.trim();

  // Direct ticket code (case-insensitive)
  const upper = trimmed.toUpperCase();
  if (TICKET_CODE_REGEX.test(upper)) {
    return upper;
  }

  // JSON payload from scanned QR code
  if (trimmed.startsWith('{')) {
    try {
      const parsed = JSON.parse(trimmed);
      const candidate = String(parsed.ticketCode || '').trim().toUpperCase();
      if (TICKET_CODE_REGEX.test(candidate)) {
        return candidate;
      }
    } catch {
      return null;
    }
  }

  return null;
};
