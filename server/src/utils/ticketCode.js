import crypto from 'node:crypto';

export const TICKET_CODE_PREFIX = 'PM-';
export const TICKET_CODE_REGEX = /^PM-[0-9A-F]{8}$/;

/**
 * Generates a unique pass-me ticket code in the format:
 * PM-<8 uppercase hexadecimal characters>
 * Example: PM-3A9F0C12
 */
export const generateTicketCode = () => {
  const randomHex = crypto.randomBytes(4).toString('hex').toUpperCase();
  return `${TICKET_CODE_PREFIX}${randomHex}`;
};
