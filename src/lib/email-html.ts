/** Wraps editor HTML in a simple, email-client-friendly template for pasting into Klaviyo / Mailchimp / Shopify Email. */
export function emailHtml({ subject, previewText, body }: { subject: string; previewText: string; body: string }) {
  const styled = body
    .replace(/<h2>/g, '<h2 style="font-size:22px;line-height:1.3;margin:24px 0 8px;">')
    .replace(/<h3>/g, '<h3 style="font-size:18px;line-height:1.3;margin:20px 0 8px;">')
    .replace(/<p>/g, '<p style="margin:0 0 14px;">')
    .replace(/<img /g, '<img style="max-width:100%;height:auto;border-radius:6px;" ')
    .replace(/<a /g, '<a style="color:#d9532b;" ');
  const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  return `<!doctype html>
<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${esc(subject)}</title></head>
<body style="margin:0;padding:0;background:#f7f6f3;">
<div style="display:none;max-height:0;overflow:hidden;">${esc(previewText)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f7f6f3;"><tr><td align="center" style="padding:32px 16px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;border-radius:8px;">
<tr><td style="padding:28px 32px 0;font-family:Arial,Helvetica,sans-serif;font-size:22px;font-weight:900;letter-spacing:6px;color:#111;">GAAZE</td></tr>
<tr><td style="padding:20px 32px 32px;font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:1.6;color:#111;">
${styled}
</td></tr></table>
</td></tr></table>
</body></html>`;
}
