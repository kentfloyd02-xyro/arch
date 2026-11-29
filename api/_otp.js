import crypto from 'node:crypto';

const COOKIE_NAME = 'archon_otp';
const MAX_AGE_SECONDS = 10 * 60;
const MAX_ATTEMPTS = 5;

function secret() {
  const value = process.env.OTP_SIGNING_SECRET;
  if (!value) throw new Error('OTP_SIGNING_SECRET is not configured.');
  return value;
}

function sign(value) {
  return crypto.createHmac('sha256', secret()).update(value).digest('base64url');
}

function safeEqual(left, right) {
  const a = Buffer.from(left || '');
  const b = Buffer.from(right || '');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export function createOtpChallenge(email, purpose) {
  const code = String(crypto.randomInt(0, 1_000_000)).padStart(6, '0');
  const nonce = crypto.randomBytes(16).toString('base64url');
  const payload = {
    email: String(email).trim().toLowerCase(),
    purpose,
    nonce,
    codeHash: crypto.createHash('sha256').update(`${code}:${nonce}`).digest('base64url'),
    expiresAt: Date.now() + MAX_AGE_SECONDS * 1000,
    attempts: 0
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  return { code, value: `${encoded}.${sign(encoded)}` };
}

export function readOtpChallenge(cookieHeader) {
  const token = String(cookieHeader || '').split(';').map(item => item.trim())
    .find(item => item.startsWith(`${COOKIE_NAME}=`))?.slice(COOKIE_NAME.length + 1);
  if (!token) return null;
  const [encoded, signature] = token.split('.');
  if (!encoded || !signature || !safeEqual(signature, sign(encoded))) return null;
  try {
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
    if (!payload.expiresAt || payload.expiresAt < Date.now()) return null;
    return { payload, encoded };
  } catch {
    return null;
  }
}

export function matchesOtp(payload, code) {
  const actual = crypto.createHash('sha256').update(`${String(code)}:${payload.nonce}`).digest('base64url');
  return safeEqual(actual, payload.codeHash);
}

export function hasAttemptsRemaining(payload) {
  return Number(payload.attempts || 0) < MAX_ATTEMPTS;
}

export function incrementAttempts(payload) {
  return { ...payload, attempts: Number(payload.attempts || 0) + 1 };
}

export function serializeOtpChallenge(payload) {
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  return `${encoded}.${sign(encoded)}`;
}

export function setOtpCookie(res, value, maxAge = MAX_AGE_SECONDS) {
  res.setHeader('Set-Cookie', `${COOKIE_NAME}=${value}; Path=/; Max-Age=${maxAge}; HttpOnly; Secure; SameSite=Strict`);
}

export const OTP_MAX_AGE_SECONDS = MAX_AGE_SECONDS;
