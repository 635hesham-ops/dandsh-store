const { sql, ensureInventoryTable } = require('../../lib/db');
const products = require('../../products.json');
const { isAuthenticated } = require('../../lib/admin-auth');

module.exports = async function handler(req, res) {
  if (!isAuthenticated(req)) {
    return res.status(401).json({ error: 'سجل دخول الإدارة أولًا' });
  }

  try {
    await ensureInventoryTable();

    if (req.method === 'GET') {
      const items = await sql`
        SELECT product_id, size, quantity, enabled
        FROM dandsh_inventory
        ORDER BY product_id, size
      `;
      res.setHeader('Cache-Control', 'no-store');
      return res.status(200).json({ items });
    }

    if (req.method === 'POST') {
      const body = req.body || {};
      const product = products.find(item => item.id === body.product_id);
      const size = typeof body.size === 'string' ? body.size : '';
      const quantity = body.quantity;
      const enabled = body.enabled;

      if (!product || !(product.sizes || []).includes(size)) {
        return res.status(400).json({ error: 'الموديل أو المقاس غير صحيح' });
      }

      if (quantity !== null &&
          (!Number.isInteger(quantity) || quantity < 0 || quantity > 100000)) {
        return res.status(400).json({
          error: 'اكتب كمية صحيحة من صفر إلى 100000'
        });
      }

      if (typeof enabled !== 'boolean') {
        return res.status(400).json({ error: 'حالة المقاس غير صحيحة' });
      }

      const rows = await sql`
        INSERT INTO dandsh_inventory
          (product_id, size, quantity, enabled, updated_at)
        VALUES
          (${product.id}, ${size}, ${quantity}, ${enabled}, NOW())
        ON CONFLICT (product_id, size) DO UPDATE
        SET quantity = EXCLUDED.quantity,
            enabled = EXCLUDED.enabled,
            updated_at = NOW()
        RETURNING product_id, size, quantity, enabled
      `;

      return res.status(200).json({ item: rows[0] });
    }

    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ error: 'الطريقة غير مسموحة' });
  } catch (error) {
    console.error('Admin inventory error:', error);
    return res.status(500).json({ error: 'تعذر حفظ المخزون حاليًا' });
  }
};
