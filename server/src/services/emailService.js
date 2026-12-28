import nodemailer from 'nodemailer';
import { env, isRealValue } from '../config/env.js';

let transporter = null;

export const isBrevoConfigured = isRealValue(env.email.brevoApiKey);

export const isSmtpConfigured = Boolean(
  isRealValue(env.email.user) && isRealValue(env.email.pass)
);

export const isEmailConfigured = isBrevoConfigured || isSmtpConfigured;

const parseSender = () => {
  const raw = String(env.email.from || '').trim();
  const match = raw.match(/^(?:"?([^"<]+)"?\s*)?<([^>]+)>$/);
  if (match) {
    return {
      name: (match[1] || 'pass-me Passes').trim(),
      email: (env.email.brevoSenderEmail || match[2]).trim(),
    };
  }
  return {
    name: 'pass-me Passes',
    email: (env.email.brevoSenderEmail || raw || env.email.user).trim(),
  };
};

const getTransporter = () => {
  if (!isEmailConfigured) return null;

  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: 'smtp.gmail.com',
      port: 465,
      secure: true,
      auth: {
        user: env.email.user.trim(),
        pass: env.email.pass.replace(/\s+/g, ''),
      },
      connectionTimeout: 10000,
      greetingTimeout: 10000,
      socketTimeout: 15000,
    });
  }

  return transporter;
};

const escapeHtml = (str) =>
  String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const formatDateIST = (dateValue) => {
  if (!dateValue) return 'TBA';
  return new Intl.DateTimeFormat('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Kolkata',
  }).format(new Date(dateValue));
};

const formatTimeIST = (dateValue) => {
  if (!dateValue) return '';
  return (
    new Intl.DateTimeFormat('en-IN', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
      timeZone: 'Asia/Kolkata',
    }).format(new Date(dateValue)) + ' IST'
  );
};

const buildTicketEmailHtml = ({ ticket, event, user, inlineQr = true }) => {
  const safeName = escapeHtml(user?.name || 'Attendee');
  const safeEvent = escapeHtml(event?.title || 'Campus Event');
  const safeVenue = escapeHtml(event?.venue || 'Venue TBA');
  const safeCategory = escapeHtml(String(event?.category || 'event').toUpperCase());
  const safeCode = escapeHtml(ticket?.ticketCode || 'PM-PASS');
  const safeDate = escapeHtml(formatDateIST(event?.date));
  const safeTime = escapeHtml(formatTimeIST(event?.date));
  const safeOrganizer = escapeHtml(event?.organizerName || env.institutionName);
  const priceLabel =
    ticket?.paymentStatus === 'free' || Number(ticket?.amountPaid) === 0
      ? 'Free Pass'
      : `INR ${Number(ticket.amountPaid).toLocaleString('en-IN')}`;
  const safePayment = escapeHtml(priceLabel);

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Your pass-me QR Pass — ${safeCode}</title>
  </head>
  <body style="margin:0;padding:0;background-color:#F1F5F9;font-family:Inter,Segoe UI,Arial,sans-serif;color:#0F172A;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#F1F5F9;padding:32px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:520px;background-color:#FFFFFF;border-radius:16px;overflow:hidden;border:1px solid #E2E8F0;">
            <!-- Dark Hero Header -->
            <tr>
              <td style="background-color:#0B1220;padding:24px 28px;color:#FFFFFF;">
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                  <tr>
                    <td style="font-size:20px;font-weight:700;letter-spacing:-0.02em;">
                      pass<span style="color:#2DD4BF;">-</span>me
                    </td>
                    <td align="right">
                      <span style="display:inline-block;background-color:#0D9488;color:#FFFFFF;font-size:11px;font-weight:700;padding:4px 10px;border-radius:999px;letter-spacing:0.04em;">
                        CONFIRMED
                      </span>
                    </td>
                  </tr>
                </table>
                <p style="margin:14px 0 4px 0;font-size:11px;font-weight:600;color:#5EEAD4;letter-spacing:0.08em;">
                  ${safeCategory}
                </p>
                <h1 style="margin:0;font-size:22px;line-height:1.25;font-weight:700;color:#FFFFFF;">
                  ${safeEvent}
                </h1>
              </td>
            </tr>

            <!-- Greeting -->
            <tr>
              <td style="padding:24px 28px 12px 28px;">
                <p style="margin:0;font-size:14px;line-height:1.55;color:#334155;">
                  Hi <strong style="color:#0F172A;">${safeName}</strong>, your entry pass is confirmed. Show the QR code below at the gate for instant single-scan check-in.
                </p>
              </td>
            </tr>

            <!-- QR Block -->
            <tr>
              <td align="center" style="padding:12px 28px 20px 28px;">
                <table role="presentation" cellspacing="0" cellpadding="0" style="background-color:#F8FAFC;border:1px solid #E2E8F0;border-radius:14px;padding:18px 22px;text-align:center;">
                  ${
                    inlineQr
                      ? `<tr>
                    <td align="center">
                      <img src="cid:passme-qr" alt="QR Pass ${safeCode}" width="180" height="180" style="display:block;border-radius:8px;border:1px solid #E2E8F0;background:#FFFFFF;padding:8px;" />
                    </td>
                  </tr>`
                      : `<tr>
                    <td align="center" style="padding-bottom:6px;">
                      <span style="display:inline-block;background-color:#CCFBF1;color:#0F766E;font-size:11px;font-weight:700;padding:4px 10px;border-radius:999px;">
                        QR PNG Attached: ${safeCode}.png
                      </span>
                    </td>
                  </tr>`
                  }
                  <tr>
                    <td align="center" style="padding-top:12px;">
                      <p style="margin:0;font-size:10px;font-weight:700;letter-spacing:0.1em;color:#64748B;text-transform:uppercase;">
                        Pass Code
                      </p>
                      <p style="margin:4px 0 0 0;font-family:Consolas,Menlo,monospace;font-size:22px;font-weight:700;color:#0F172A;letter-spacing:0.06em;">
                        ${safeCode}
                      </p>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>

            <!-- Dashed Tear Line -->
            <tr>
              <td style="padding:0 20px;">
                <div style="border-top:2px dashed #CBD5E1;height:1px;"></div>
              </td>
            </tr>

            <!-- Event Details Table -->
            <tr>
              <td style="padding:20px 28px;">
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="font-size:13px;">
                  <tr>
                    <td style="padding:6px 0;color:#64748B;width:110px;">Date</td>
                    <td style="padding:6px 0;color:#0F172A;font-weight:600;">${safeDate}</td>
                  </tr>
                  <tr>
                    <td style="padding:6px 0;color:#64748B;">Time</td>
                    <td style="padding:6px 0;color:#0F172A;font-weight:600;">${safeTime}</td>
                  </tr>
                  <tr>
                    <td style="padding:6px 0;color:#64748B;">Venue</td>
                    <td style="padding:6px 0;color:#0F172A;font-weight:600;">${safeVenue}</td>
                  </tr>
                  <tr>
                    <td style="padding:6px 0;color:#64748B;">Organizer</td>
                    <td style="padding:6px 0;color:#0F172A;font-weight:500;">${safeOrganizer}</td>
                  </tr>
                  <tr>
                    <td style="padding:6px 0;color:#64748B;">Pass Type</td>
                    <td style="padding:6px 0;color:#0D9488;font-weight:700;">${safePayment}</td>
                  </tr>
                </table>
              </td>
            </tr>

            <!-- Footer -->
            <tr>
              <td style="background-color:#F8FAFC;border-top:1px solid #E2E8F0;padding:16px 28px;text-align:center;">
                <p style="margin:0;font-size:11px;color:#64748B;line-height:1.5;">
                  This pass is valid for a <strong>single entry</strong>. Do not share your QR code publicly.
                </p>
                <p style="margin:6px 0 0 0;font-size:11px;color:#94A3B8;">
                  pass-me &middot; Instant QR fest passes. Zero gate queues.
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
};

/**
 * Sends a rich HTML confirmation email.
 * Uses Brevo HTTPS API (port 443) when BREVO_API_KEY is set — immune to Render
 * Free Tier outbound SMTP blocks — and falls back to Gmail SMTP (with inline CID QR)
 * for local development.
 */
export const sendTicketConfirmationEmail = async ({ ticket, event, user }) => {
  if (!isEmailConfigured) {
    return { sent: false, skipped: true, reason: 'Email service not configured.' };
  }

  const recipient = user?.email;
  if (!recipient) {
    return { sent: false, skipped: true, reason: 'No recipient email.' };
  }

  const qrBase64 = String(ticket?.qrDataUrl || '').replace(
    /^data:image\/png;base64,/,
    ''
  );
  const subject = `Your QR Pass for ${event?.title || 'Event'} (${ticket?.ticketCode})`;
  const textBody = [
    `Hi ${user?.name || 'Attendee'},`,
    '',
    `Your pass for ${event?.title} is confirmed!`,
    `Pass Code: ${ticket?.ticketCode}`,
    `Date: ${formatDateIST(event?.date)} ${formatTimeIST(event?.date)}`,
    `Venue: ${event?.venue}`,
    '',
    'Show your QR code (attached / in pass-me My Tickets) at the entry gate.',
  ].join('\n');

  // 1. Prefer Brevo HTTPS API (works reliably on Render Free Tier)
  if (isBrevoConfigured) {
    const sender = parseSender();
    const res = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        'api-key': env.email.brevoApiKey.trim(),
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        sender,
        to: [{ email: recipient, name: user?.name || recipient }],
        subject,
        textContent: textBody,
        htmlContent: buildTicketEmailHtml({ ticket, event, user, inlineQr: false }),
        ...(qrBase64 && {
          attachment: [
            {
              name: `${ticket.ticketCode}.png`,
              content: qrBase64,
            },
          ],
        }),
      }),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(
        data?.message || `Brevo API request failed with status ${res.status}.`
      );
    }

    return { sent: true, provider: 'brevo', messageId: data.messageId || null };
  }

  // 2. Fallback: Gmail SMTP (with inline CID QR PNG) for local dev
  const mail = getTransporter();
  const info = await mail.sendMail({
    from: env.email.from || env.email.user,
    to: recipient,
    subject,
    text: textBody,
    html: buildTicketEmailHtml({ ticket, event, user, inlineQr: true }),
    attachments: qrBase64
      ? [
          {
            filename: `${ticket.ticketCode}.png`,
            content: Buffer.from(qrBase64, 'base64'),
            contentType: 'image/png',
            cid: 'passme-qr',
          },
        ]
      : [],
  });

  return { sent: true, provider: 'smtp', messageId: info.messageId };
};
