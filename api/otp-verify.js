import { hasAttemptsRemaining, incrementAttempts, matchesOtp, readOtpChallenge, serializeOtpChallenge, setOtpCookie } from './_otp.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ message: 'Method not allowed.' });
  const challenge = readOtpChallenge(req.headers.cookie);
  const email = String(req.body?.email || '').trim().toLowerCase();
  const purpose = String(req.body?.purpose || 'LOGIN').trim().toUpperCase();
  const code = String(req.body?.code || '').trim();
  if (!challenge || challenge.payload.email !== email || challenge.payload.purpose !== purpose) {
    return res.status(400).json({ message: 'Verification challenge is missing or expired.' });
  }
  if (!hasAttemptsRemaining(challenge.payload)) {
    setOtpCookie(res, '', 0);
    return res.status(429).json({ message: 'Too many incorrect verification attempts. Request a new code.' });
  }
  if (!/^\d{6}$/.test(code) || !matchesOtp(challenge.payload, code)) {
    const next = incrementAttempts(challenge.payload);
    setOtpCookie(res, serializeOtpChallenge(next));
    return res.status(400).json({ message: 'Invalid verification code.' });
  }
  setOtpCookie(res, '', 0);
  return res.status(200).json({ success: true, message: 'Verification successful.' });
}
