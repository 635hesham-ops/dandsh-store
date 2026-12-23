const { sql, ensureInventoryTable } = require('../lib/db');

module.exports = async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'الطريقة غير مسموحة' });
  }

  try {
    await ensureInventoryTable();
    const items = await sql`
      SELECT product_id, size, quantity, enabled
      FROM dandsh_inventory
      ORDER BY product_id, size
    `;
    res.setHeader('Cache-Control', 'no-store');
    return res.status(200).json({ items });
  } catch (error) {
    console.error('Public inventory error:', error);
    return res.status(500).json({ error: 'تعذر تحميل المخزون حاليًا' });
  }
};
