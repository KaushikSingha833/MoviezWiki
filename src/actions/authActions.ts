"use server";

import nodemailer from "nodemailer";

export type OtpEmailPurpose = "login" | "register" | "delete" | "security";

const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

interface PurposeCopy {
  subject: (otp: string) => string;
  preheader: string;
  badge: string;
  badgeBg: string;
  badgeBorder: string;
  badgeColor: string;
  accentHex: string;
  heading: string;
  description: string;
  actionLabel: string;
  warningTitle: string;
  warningBody: string;
}

function getPurposeCopy(purpose: OtpEmailPurpose): PurposeCopy {
  switch (purpose) {
    case "login":
      return {
        subject: (otp) => `${otp} is your MoviezWiki sign-in code`,
        preheader:
          "Use this 6-digit code to finish signing in to your MoviezWiki account. Expires in 10 minutes.",
        badge: "SIGN-IN VERIFICATION",
        badgeBg: "#241f10",
        badgeBorder: "#594816",
        badgeColor: "#F5C518",
        accentHex: "#F5C518",
        heading: "Confirm your sign in",
        description:
          "Enter the 6-digit security code below to finish signing in to your MoviezWiki account and sync your cinema vault.",
        actionLabel: "Two-step sign-in verification",
        warningTitle: "Didn’t try to sign in?",
        warningBody:
          "You can safely ignore this email—no one can access your account without this code. Never share it with anyone.",
      };
    case "register":
      return {
        subject: (otp) => `${otp} is your MoviezWiki activation code`,
        preheader:
          "Enter this 6-digit code to verify your email and activate your MoviezWiki membership.",
        badge: "ACCOUNT ACTIVATION",
        badgeBg: "#241f10",
        badgeBorder: "#594816",
        badgeColor: "#F5C518",
        accentHex: "#F5C518",
        heading: "Verify your email address",
        description:
          "Welcome to MoviezWiki! Enter the 6-digit activation code below to confirm your email and finish creating your account.",
        actionLabel: "New account email verification",
        warningTitle: "Didn’t create an account?",
        warningBody:
          "If you didn’t sign up for MoviezWiki, you can ignore this message and your email will not be activated.",
      };
    case "delete":
      return {
        subject: (otp) => `${otp} — Confirm MoviezWiki account deletion`,
        preheader:
          "Security code to confirm permanent deletion of your MoviezWiki account. Do not share this code.",
        badge: "CRITICAL ACTION · ACCOUNT DELETION",
        badgeBg: "#2a1219",
        badgeBorder: "#6b2135",
        badgeColor: "#fb7185",
        accentHex: "#f43f5e",
        heading: "Confirm account deletion",
        description:
          "We received a request to permanently delete your MoviezWiki account, watchlists, and social connections. Enter this code only if you want to proceed.",
        actionLabel: "Permanent account deletion",
        warningTitle: "Didn’t request deletion?",
        warningBody:
          "Ignore this email immediately and update your password in Settings. Never share this code with anyone.",
      };
    default:
      return {
        subject: (otp) => `${otp} is your MoviezWiki verification code`,
        preheader:
          "Use this 6-digit security code to verify your MoviezWiki request. Valid for 10 minutes.",
        badge: "SECURITY VERIFICATION",
        badgeBg: "#241f10",
        badgeBorder: "#594816",
        badgeColor: "#F5C518",
        accentHex: "#F5C518",
        heading: "Verify your identity",
        description:
          "Use the 6-digit security code below to complete your verification on MoviezWiki.",
        actionLabel: "Account security verification",
        warningTitle: "Didn’t request this code?",
        warningBody:
          "You can safely ignore this email. Never share your verification code with anyone—MoviezWiki will never ask for it.",
      };
  }
}

export async function sendOtpEmail(
  email: string,
  otp: string,
  purpose: OtpEmailPurpose = "security"
) {
  try {
    const copy = getPurposeCopy(purpose);
    const safeOtp = escapeHtml(otp.trim());
    const safeEmail = escapeHtml(email.trim());
    const year = new Date().getFullYear();

    const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="color-scheme" content="dark light" />
  <meta name="supported-color-schemes" content="dark light" />
  <title>${escapeHtml(copy.subject(safeOtp))}</title>
</head>
<body style="margin: 0; padding: 0; background-color: #07070b; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #f4f4f5; -webkit-font-smoothing: antialiased;">
  <!-- Preheader Preview Text -->
  <div style="display: none; max-height: 0; overflow: hidden; opacity: 0; mso-hide: all; font-size: 1px; line-height: 1px; color: #07070b;">
    ${escapeHtml(copy.preheader)} &nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;
  </div>

  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#07070b" style="background-color: #07070b; width: 100%; border-collapse: collapse;">
    <tr>
      <td align="center" style="padding: 28px 14px;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width: 520px; width: 100%; background-color: #0f0f16; border: 1px solid #242432; border-radius: 20px; overflow: hidden; border-collapse: separate;">
          <!-- Top Brand Accent Line -->
          <tr>
            <td height="3" style="height: 3px; line-height: 3px; font-size: 1px; background-color: ${copy.accentHex};">
              &nbsp;
            </td>
          </tr>

          <!-- Header Bar -->
          <tr>
            <td style="padding: 20px 26px; border-bottom: 1px solid #1e1e2a; background-color: #11111a;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <td align="left" valign="middle">
                    <table role="presentation" cellpadding="0" cellspacing="0" border="0">
                      <tr>
                        <td align="center" valign="middle" width="32" height="32" style="width: 32px; height: 32px; background-color: #F5C518; border-radius: 8px; color: #09090b; font-size: 16px; font-weight: 900; line-height: 32px; text-align: center;">
                          M
                        </td>
                        <td style="padding-left: 10px; vertical-align: middle;">
                          <div style="font-size: 17px; font-weight: 800; color: #ffffff; letter-spacing: -0.3px; line-height: 1.1;">
                            MoviezWiki
                          </div>
                          <div style="font-size: 9px; font-weight: 700; color: #71717a; letter-spacing: 1.6px; text-transform: uppercase; margin-top: 2px;">
                            Cinema Ecosystem
                          </div>
                        </td>
                      </tr>
                    </table>
                  </td>
                  <td align="right" valign="middle">
                    <span style="display: inline-block; padding: 4px 10px; border-radius: 999px; background-color: #181824; border: 1px solid #2a2a38; font-size: 10px; font-weight: 700; letter-spacing: 1px; color: #a1a1aa; text-transform: uppercase;">
                      Security
                    </span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Main Body -->
          <tr>
            <td style="padding: 28px 26px 8px 26px;">
              <!-- Purpose Pill -->
              <div style="margin-bottom: 14px;">
                <span style="display: inline-block; padding: 5px 11px; border-radius: 999px; background-color: ${copy.badgeBg}; border: 1px solid ${copy.badgeBorder}; color: ${copy.badgeColor}; font-size: 10px; font-weight: 800; letter-spacing: 1.2px; text-transform: uppercase;">
                  ${copy.badge}
                </span>
              </div>

              <h1 style="margin: 0 0 10px 0; font-size: 22px; line-height: 1.25; font-weight: 800; color: #ffffff; letter-spacing: -0.3px;">
                ${copy.heading}
              </h1>

              <p style="margin: 0; font-size: 14px; line-height: 1.6; color: #a1a1aa;">
                ${copy.description}
              </p>
            </td>
          </tr>

          <!-- OTP Vault Box -->
          <tr>
            <td style="padding: 20px 26px;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: #161622; border: 1px solid #2d2d3d; border-radius: 16px;">
                <tr>
                  <td align="center" style="padding: 24px 16px;">
                    <div style="font-size: 10px; font-weight: 700; letter-spacing: 2px; color: #71717a; text-transform: uppercase; margin-bottom: 12px;">
                      One-Time Verification Code
                    </div>
                    <div style="font-family: 'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, Courier, monospace; font-size: 36px; line-height: 1.15; font-weight: 800; letter-spacing: 10px; padding-left: 10px; color: ${copy.accentHex}; margin: 0; white-space: nowrap;">
                      ${safeOtp}
                    </div>
                    <div style="margin-top: 14px; font-size: 12px; color: #a1a1aa;">
                      Valid for <strong style="color: #ffffff;">10 minutes</strong> &nbsp;&bull;&nbsp; Single-use code
                    </div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Request Metadata Summary -->
          <tr>
            <td style="padding: 0 26px 18px 26px;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: #111119; border: 1px solid #1e1e2b; border-radius: 12px;">
                <tr>
                  <td style="padding: 12px 16px; border-bottom: 1px solid #1c1c28; font-size: 12px;">
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                      <tr>
                        <td align="left" style="color: #71717a; font-weight: 600; padding-right: 12px; white-space: nowrap;">
                          Account
                        </td>
                        <td align="right" style="color: #e4e4e7; font-weight: 600; word-break: break-all;">
                          ${safeEmail}
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
                <tr>
                  <td style="padding: 12px 16px; font-size: 12px;">
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                      <tr>
                        <td align="left" style="color: #71717a; font-weight: 600; padding-right: 12px; white-space: nowrap;">
                          Action
                        </td>
                        <td align="right" style="color: #e4e4e7; font-weight: 600;">
                          ${copy.actionLabel}
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Security Advisory -->
          <tr>
            <td style="padding: 0 26px 26px 26px;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: #13131d; border-left: 3px solid ${copy.accentHex}; border-radius: 0 10px 10px 0;">
                <tr>
                  <td style="padding: 12px 14px; font-size: 12px; line-height: 1.55; color: #a1a1aa;">
                    <strong style="color: #f4f4f5;">${copy.warningTitle}</strong> ${copy.warningBody}
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td align="center" style="padding: 18px 26px; background-color: #0b0b11; border-top: 1px solid #1e1e2a;">
              <div style="font-size: 12px; margin-bottom: 6px;">
                <a href="https://moviez-wiki.vercel.app" style="color: #F5C518; text-decoration: none; font-weight: 700;">MoviezWiki</a>
                <span style="color: #3f3f46; padding: 0 8px;">&bull;</span>
                <a href="https://moviez-wiki.vercel.app/privacy-policy" style="color: #a1a1aa; text-decoration: none; font-weight: 600;">Privacy Policy</a>
              </div>
              <div style="font-size: 11px; color: #52525b; line-height: 1.5;">
                &copy; ${year} MoviezWiki. Automated security email &mdash; replies are not monitored.
              </div>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

    const mailOptions = {
      from: `"MoviezWiki Security" <${process.env.EMAIL_USER}>`,
      to: email,
      subject: copy.subject(safeOtp),
      text: `${copy.heading}\n\nYour MoviezWiki verification code is: ${otp}\n\nValid for 10 minutes (single-use only).\nAccount: ${email}\nAction: ${copy.actionLabel}\n\n${copy.warningTitle} ${copy.warningBody}`,
      html,
    };

    await transporter.sendMail(mailOptions);
    return { success: true };
  } catch (error) {
    console.error("Failed to send OTP email:", error);
    return { success: false, error: "Failed to send email" };
  }
}
