const {
  createSession,
  setSessionCookie,
  safeEqual
} = require('../../lib/admin-auth');

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'الطريقة غير مسموحة' });
  }

  const expected = process.env.DANDSH_ADMIN_PASSWORD;
  if (!expected) {
    return res.status(500).json({
      error: 'كلمة سر الإدارة غير مضبوطة في إعدادات Vercel'
    });
  }

  const supplied = req.body && typeof req.body.password === 'string'
    ? req.body.password
    : '';

  if (!supplied || supplied.length > 200 || !safeEqual(supplied, expected)) {
    return res.status(401).json({ error: 'كلمة السر غير صحيحة' });
  }

  setSessionCookie(res, createSession());
  return res.status(200).json({ ok: true });
};
