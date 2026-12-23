const crypto = require('crypto');

const COOKIE_NAME = 'dandsh_admin_session';
const SESSION_SECONDS = 8 * 60 * 60;

function sign(value) {
  return crypto.createHmac('sha256', process.env.DANDSH_ADMIN_PASSWORD)
    .update(value)
    .digest('base64url');
}

function safeEqual(a, b) {
  const left = Buffer.from(String(a));
  const right = Buffer.from(String(b));
  return left.length === right.length && crypto.timingSafeEqual(left, right);
}

function createSession() {
  const payload = Buffer.from(JSON.stringify({
    exp: Math.floor(Date.now() / 1000) + SESSION_SECONDS
  })).toString('base64url');

  return payload + '.' + sign(payload);
}

function isAuthenticated(req) {
  if (!process.env.DANDSH_ADMIN_PASSWORD) return false;

  const cookieHeader = req.headers.cookie || '';
  const cookie = cookieHeader.split(';').map(x => x.trim())
    .find(x => x.startsWith(COOKIE_NAME + '='));
  if (!cookie) return false;

  try {
    const token = decodeURIComponent(cookie.slice(COOKIE_NAME.length + 1));
    const parts = token.split('.');
    if (parts.length !== 2 || !safeEqual(parts[1], sign(parts[0]))) return false;

    const payload = JSON.parse(Buffer.from(parts[0], 'base64url').toString());
    return Number.isInteger(payload.exp) &&
      payload.exp > Math.floor(Date.now() / 1000);
  } catch {
    return false;
  }
}

function setSessionCookie(res, token) {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  res.setHeader('Set-Cookie',
    COOKIE_NAME + '=' + encodeURIComponent(token) +
    '; HttpOnly; Path=/api/admin; SameSite=Strict; Max-Age=' +
    SESSION_SECONDS + secure);
}

function clearSessionCookie(res) {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  res.setHeader('Set-Cookie',
    COOKIE_NAME + '=; HttpOnly; Path=/api/admin; SameSite=Strict; Max-Age=0' + secure);
}

module.exports = {
  createSession,
  isAuthenticated,
  setSessionCookie,
  clearSessionCookie,
  safeEqual
};
