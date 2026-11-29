import { createOtpChallenge, setOtpCookie } from './_otp.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ message: 'Method not allowed.' });
  const email = String(req.body?.email || '').trim().toLowerCase();
  const purpose = String(req.body?.purpose || 'LOGIN').trim().toUpperCase();
  if (!/^\S+@\S+\.\S+$/.test(email)) return res.status(400).json({ message: 'A valid email address is required.' });

  const apiKey = process.env.RESEND_API_KEY;
  const configuredFrom = String(process.env.RESEND_FROM_EMAIL || '').trim();
  if (!apiKey || !configuredFrom) return res.status(503).json({ message: 'OTP email delivery is not configured.' });
  // Allow the environment to contain either a complete Resend sender or just
  // the verified domain, e.g. updates.archonnellincorporated.com.
  const from = configuredFrom.includes('@')
    ? configuredFrom
    : `Archon Nell <noreply@${configuredFrom}>`;

  const { code, value } = createOtpChallenge(email, purpose);
  const emailResponse = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from,
      to: [email],
      subject: 'Your Archon Nell verification code',
      text: `Your ${purpose.toLowerCase()} verification code is ${code}. It expires in 10 minutes. Do not share this code.`,
      html: `<p>Your Archon Nell verification code is:</p><p style="font-size:28px;font-weight:700;letter-spacing:6px">${code}</p><p>This code expires in 10 minutes. Do not share it.</p>`
    })
  });
  if (!emailResponse.ok) {
    const rawDetail = await emailResponse.text();
    let providerMessage = '';
    try {
      const detail = JSON.parse(rawDetail);
      providerMessage = detail.message || detail.error || '';
    } catch {
      providerMessage = rawDetail;
    }
    return res.status(502).json({
      message: providerMessage
        ? `Resend could not send the verification email: ${providerMessage}`
        : 'Resend could not send the verification email. Verify the sender domain and API key.'
    });
  }

  setOtpCookie(res, value);
  return res.status(200).json({ success: true, message: 'Verification code sent.' });
}
