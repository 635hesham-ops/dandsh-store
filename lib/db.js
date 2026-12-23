const { neon } = require('@neondatabase/serverless');
const products = require('../products.json');

const connectionString = process.env.DATABASE_URL || process.env.POSTGRES_URL;
const sql = connectionString ? neon(connectionString) : null;

async function ensureInventoryTable() {
  if (!sql) throw new Error('إعداد قاعدة البيانات غير مكتمل على Vercel');

  await sql`
    CREATE TABLE IF NOT EXISTS dandsh_inventory (
      product_id TEXT NOT NULL,
      size TEXT NOT NULL,
      quantity INTEGER NULL CHECK (quantity IS NULL OR quantity >= 0),
      enabled BOOLEAN NOT NULL DEFAULT TRUE,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      PRIMARY KEY (product_id, size)
    )
  `;

  const seedRows = products.flatMap(product =>
    (product.sizes || []).map(size => ({
      product_id: product.id,
      size
    }))
  );

  if (seedRows.length) {
    await sql`
      INSERT INTO dandsh_inventory (product_id, size, quantity, enabled)
      SELECT seed.product_id, seed.size, NULL, TRUE
      FROM jsonb_to_recordset(${JSON.stringify(seedRows)}::jsonb)
        AS seed(product_id TEXT, size TEXT)
      ON CONFLICT (product_id, size) DO NOTHING
    `;
  }
}

module.exports = { sql, ensureInventoryTable };
