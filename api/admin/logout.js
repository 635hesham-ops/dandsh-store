const { clearSessionCookie } = require('../../lib/admin-auth');

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'الطريقة غير مسموحة' });
  }

  clearSessionCookie(res);
  return res.status(200).json({ ok: true });
};
