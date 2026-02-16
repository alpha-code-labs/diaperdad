// =============================================================================
// Email Service
// Lightweight wrapper around nodemailer for transactional emails.
// Failures are logged but never crash the calling code.
// =============================================================================

import nodemailer, { Transporter } from 'nodemailer';

// ---------------------------------------------------------------------------
// Configuration
// ---------------------------------------------------------------------------

const SMTP_HOST = process.env.SMTP_HOST || 'smtp.mailtrap.io';
const SMTP_PORT = Number(process.env.SMTP_PORT) || 587;
const SMTP_USER = process.env.SMTP_USER || '';
const SMTP_PASS = process.env.SMTP_PASS || '';
const FROM_NAME = process.env.EMAIL_FROM_NAME || 'DiaperDad';
const FROM_ADDRESS = process.env.EMAIL_FROM_ADDRESS || 'noreply@diaperdad.com';
const CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:3000';

// ---------------------------------------------------------------------------
// Transporter singleton
// ---------------------------------------------------------------------------

let transporter: Transporter | null = null;

function getTransporter(): Transporter {
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: SMTP_HOST,
      port: SMTP_PORT,
      secure: SMTP_PORT === 465, // TLS on port 465, STARTTLS otherwise
      auth: {
        user: SMTP_USER,
        pass: SMTP_PASS,
      },
    });
  }
  return transporter;
}

// ---------------------------------------------------------------------------
// Internal helper
// ---------------------------------------------------------------------------

async function sendMail(to: string, subject: string, html: string): Promise<boolean> {
  try {
    const transport = getTransporter();
    await transport.sendMail({
      from: `"${FROM_NAME}" <${FROM_ADDRESS}>`,
      to,
      subject,
      html,
    });
    console.log(`[EmailService] Email sent to ${to} — subject: "${subject}"`);
    return true;
  } catch (error) {
    console.error('[EmailService] Failed to send email:', error);
    return false;
  }
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Send a password-reset email containing a reset link with the provided token.
 */
export async function sendPasswordResetEmail(to: string, resetToken: string): Promise<boolean> {
  const resetLink = `${CLIENT_URL}/reset-password?token=${encodeURIComponent(resetToken)}`;

  const html = `
    <!DOCTYPE html>
    <html lang="en">
    <head><meta charset="UTF-8"></head>
    <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
      <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
        <h2 style="color: #2563eb;">Password Reset Request</h2>
        <p>Hi,</p>
        <p>We received a request to reset your password on the DiaperDad. Click the button below to set a new password:</p>
        <div style="text-align: center; margin: 30px 0;">
          <a href="${resetLink}"
             style="background-color: #2563eb; color: #fff; text-decoration: none; padding: 12px 30px; border-radius: 6px; font-weight: bold; display: inline-block;">
            Reset Password
          </a>
        </div>
        <p>If the button doesn't work, copy and paste this link into your browser:</p>
        <p style="word-break: break-all; color: #2563eb;">${resetLink}</p>
        <p>This link will expire in <strong>1 hour</strong>. If you didn't request a password reset, you can safely ignore this email.</p>
        <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 30px 0;">
        <p style="font-size: 12px; color: #9ca3af;">DiaperDad &mdash; A place for dads to connect, share, and grow.</p>
      </div>
    </body>
    </html>
  `;

  return sendMail(to, 'Reset your password — DiaperDad', html);
}

/**
 * Send a welcome email when a new user registers.
 */
export async function sendWelcomeEmail(to: string, displayName: string): Promise<boolean> {
  const html = `
    <!DOCTYPE html>
    <html lang="en">
    <head><meta charset="UTF-8"></head>
    <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
      <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
        <h2 style="color: #2563eb;">Welcome to the DiaperDad!</h2>
        <p>Hi ${displayName},</p>
        <p>Thanks for joining our community! We're excited to have you here.</p>
        <p>Here are a few things you can do to get started:</p>
        <ul>
          <li><strong>Complete your profile</strong> &mdash; add a bio and a photo so others can get to know you.</li>
          <li><strong>Join a group</strong> &mdash; connect with dads who share your interests and experiences.</li>
          <li><strong>Start a conversation</strong> &mdash; post a question, share a tip, or just say hello!</li>
        </ul>
        <div style="text-align: center; margin: 30px 0;">
          <a href="${CLIENT_URL}"
             style="background-color: #2563eb; color: #fff; text-decoration: none; padding: 12px 30px; border-radius: 6px; font-weight: bold; display: inline-block;">
            Visit the Community
          </a>
        </div>
        <p>If you have any questions, feel free to reach out. We're here to help!</p>
        <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 30px 0;">
        <p style="font-size: 12px; color: #9ca3af;">DiaperDad &mdash; A place for dads to connect, share, and grow.</p>
      </div>
    </body>
    </html>
  `;

  return sendMail(to, `Welcome to the DiaperDad, ${displayName}!`, html);
}

/**
 * Send a generic notification email.
 */
export async function sendNotificationEmail(
  to: string,
  subject: string,
  body: string,
): Promise<boolean> {
  const html = `
    <!DOCTYPE html>
    <html lang="en">
    <head><meta charset="UTF-8"></head>
    <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
      <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
        <h2 style="color: #2563eb;">${subject}</h2>
        <div>${body}</div>
        <div style="text-align: center; margin: 30px 0;">
          <a href="${CLIENT_URL}"
             style="background-color: #2563eb; color: #fff; text-decoration: none; padding: 12px 30px; border-radius: 6px; font-weight: bold; display: inline-block;">
            Go to DiaperDad
          </a>
        </div>
        <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 30px 0;">
        <p style="font-size: 12px; color: #9ca3af;">DiaperDad &mdash; A place for dads to connect, share, and grow.</p>
      </div>
    </body>
    </html>
  `;

  return sendMail(to, subject, html);
}
