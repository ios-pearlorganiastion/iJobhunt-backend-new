const escapeHtml = value => String(value ?? '')
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;')
  .replace(/'/g, '&#39;');

const COPY = {
  register: {
    subject: 'Verify your ijobhunt email address',
    badge: 'Email Verification',
    heading: 'Confirm your email address',
    intro: 'Welcome to ijobhunt! Enter the one-time verification code below to verify your email and activate your account.'
  },
  reset: {
    subject: 'Reset your ijobhunt password',
    badge: 'Password Reset',
    heading: 'Password reset code',
    intro: 'We received a request to reset your ijobhunt password. Enter the verification code below to set a new password.'
  },
  verification: {
    subject: 'Your ijobhunt verification code',
    badge: 'Security Code',
    heading: 'Verify your identity',
    intro: 'Use the one-time verification code below to complete your verification on ijobhunt.'
  }
};

exports.buildOtpEmail = ({ name, otp, purpose = 'verification', expiresMinutes = 10 } = {}) => {
  const copy = COPY[purpose] || COPY.verification;
  const safeOtp = escapeHtml(otp);
  const safeName = name ? escapeHtml(String(name).trim()) : '';
  const greeting = safeName ? `Hi ${safeName},` : 'Hi there,';
  const preheader = `Your ijobhunt verification code is ${safeOtp} (valid for ${expiresMinutes} minutes).`;

  const text = [
    `Code: ${otp} (valid ${expiresMinutes} minutes)`,
    '',
    `${greeting}`,
    copy.intro,
    '',
    'If you did not request this code, you can safely ignore this email.'
  ].join('\n');

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(copy.subject)}</title>
</head>
<body style="margin:0;padding:0;background-color:#f3f6fb;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0f172a;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">${preheader}</div>
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#f3f6fb;padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:560px;background-color:#ffffff;border:1px solid #e2e8f0;border-radius:16px;overflow:hidden;box-shadow:0 8px 24px rgba(15,23,42,0.06);">
          <tr>
            <td style="background:#1e3a8a;background:linear-gradient(135deg,#0f172a 0%,#1d4ed8 100%);padding:26px 32px;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                <tr>
                  <td style="font-size:22px;font-weight:700;letter-spacing:-0.4px;color:#ffffff;">ijobhunt</td>
                  <td align="right">
                    <span style="display:inline-block;padding:5px 12px;border-radius:999px;background-color:rgba(255,255,255,0.16);color:#e0e7ff;font-size:12px;font-weight:600;letter-spacing:0.3px;">${escapeHtml(copy.badge)}</span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:32px 32px 24px 32px;">
              <h1 style="margin:0 0 12px 0;font-size:22px;line-height:1.3;font-weight:700;color:#0f172a;">${escapeHtml(copy.heading)}</h1>
              <p style="margin:0 0 14px 0;font-size:15px;line-height:1.6;color:#334155;">${greeting}</p>
              <p style="margin:0 0 24px 0;font-size:15px;line-height:1.6;color:#475569;">${escapeHtml(copy.intro)}</p>
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:0 0 24px 0;">
                <tr>
                  <td align="center" style="background-color:#f8fafc;border:1px dashed #94a3b8;border-radius:12px;padding:22px 16px;">
                    <div style="font-size:11px;font-weight:600;text-transform:uppercase;letter-spacing:1.4px;color:#64748b;margin-bottom:8px;">One-Time Verification Code</div>
                    <div style="font-family:'SFMono-Regular',Consolas,'Liberation Mono',Menlo,monospace;font-size:34px;font-weight:700;letter-spacing:10px;color:#0f172a;line-height:1.2;padding-left:10px;">${safeOtp}</div>
                  </td>
                </tr>
              </table>
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#eff6ff;border-left:4px solid #2563eb;border-radius:8px;">
                <tr>
                  <td style="padding:12px 14px;font-size:13px;line-height:1.5;color:#1e40af;">
                    This code is valid for <strong>${expiresMinutes} minutes</strong>. Never share it with anyone—ijobhunt will never ask for your verification code.
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:18px 32px 26px 32px;border-top:1px solid #f1f5f9;background-color:#fafafa;">
              <p style="margin:0 0 6px 0;font-size:12px;line-height:1.5;color:#64748b;">
                If you didn't request this email, you can safely ignore it—your account remains secure.
              </p>
              <p style="margin:0;font-size:12px;color:#94a3b8;">&copy; ${new Date().getFullYear()} ijobhunt. All rights reserved.</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  return { subject: copy.subject, text, html };
};
