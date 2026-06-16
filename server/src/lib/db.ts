import { Pool, QueryResult, QueryResultRow } from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error('Missing env var: DATABASE_URL');
}

export const pool = new Pool({
  connectionString: databaseUrl,
});

export async function query<T extends QueryResultRow = QueryResultRow>(
  text: string,
  params?: unknown[]
): Promise<QueryResult<T>> {
  const client = await pool.connect();
  try {
    return await client.query<T>(text, params);
  } finally {
    client.release();
  }
}

export async function initDb(): Promise<void> {
  await query(`
    CREATE TABLE IF NOT EXISTS wig_requests (
      id SERIAL PRIMARY KEY,
      seller_id TEXT,
      seller_name TEXT,
      style TEXT,
      color TEXT,
      size TEXT,
      quantity INT,
      notes TEXT,
      status TEXT DEFAULT 'pending',
      created_at TIMESTAMPTZ DEFAULT NOW()
    )
  `);

  await query(`
    CREATE TABLE IF NOT EXISTS recall_requests (
      id SERIAL PRIMARY KEY,
      assignment_id TEXT,
      wig_id TEXT,
      wig_name TEXT,
      wig_color TEXT,
      wig_size TEXT,
      barcode TEXT,
      seller_id TEXT,
      seller_name TEXT,
      status TEXT DEFAULT 'pending',
      created_at TIMESTAMPTZ DEFAULT NOW()
    )
  `);

  await query(`
    CREATE TABLE IF NOT EXISTS shipments (
      id SERIAL PRIMARY KEY,
      style TEXT,
      color TEXT,
      size TEXT,
      quantity INT,
      price NUMERIC,
      status TEXT DEFAULT 'pending',
      created_at TIMESTAMPTZ DEFAULT NOW()
    )
  `);

  await query(`
    CREATE TABLE IF NOT EXISTS shipment_barcodes (
      id SERIAL PRIMARY KEY,
      shipment_id INT REFERENCES shipments(id),
      barcode TEXT UNIQUE,
      received BOOLEAN DEFAULT FALSE,
      received_at TIMESTAMPTZ
    )
  `);

  console.log('Local PostgreSQL tables initialized.');
}
