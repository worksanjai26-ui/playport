/**
 * The email that carries a 6-digit code. Kept plain on purpose, because spam filters
 * trust it more: one clear code, the same words in text and HTML, no links and no images.
 * `supabase/templates/reset-password.html` is the same design for the reset email.
 */
export function codeEmail(code: string, minutes: number) {
  const subject = `${code} is your PlayPort verification code`;
  const text = [
    "Hi,",
    "Enter this verification code in PlayPort to continue:",
    code,
    `This code expires in ${minutes} minutes.`,
    "If you didn't request it, you can safely ignore this email.",
    "PlayPort, Chennai",
  ].join("\n\n");
  const html = `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${subject}</title></head>
<body style="margin:0;padding:0;background:#ffffff;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 16px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;font-family:Poppins,Arial,sans-serif;color:#18181b;text-align:left;">
<tr><td style="font-size:24px;font-weight:600;color:#18181b;padding-bottom:24px;">PlayPort</td></tr>
<tr><td style="font-size:16px;line-height:24px;padding-bottom:16px;">Hi,<br><br>Enter this verification code in PlayPort to continue:</td></tr>
<tr><td style="background:#f4f4f5;border-radius:12px;padding:20px 24px;font-size:32px;line-height:40px;font-weight:600;letter-spacing:4px;">${code}</td></tr>
<tr><td style="font-size:14px;line-height:22px;color:#52525b;padding-top:16px;">This code expires in ${minutes} minutes.<br>If you didn&#39;t request it, you can safely ignore this email.</td></tr>
<tr><td style="font-size:12px;line-height:18px;color:#71717a;padding-top:24px;">PlayPort, Chennai</td></tr>
</table></td></tr></table>
</body>
</html>`;
  return { subject, text, html };
}
