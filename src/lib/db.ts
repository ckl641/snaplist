import { Pool } from 'pg';

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

export default pool;

export async function initDB() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      email VARCHAR(255) UNIQUE NOT NULL,
      password_hash VARCHAR(255) NOT NULL,
      name VARCHAR(255),
      plan VARCHAR(50) DEFAULT 'trial',
      stripe_customer_id VARCHAR(255),
      trial_ends_at TIMESTAMP DEFAULT (NOW() + INTERVAL '7 days'),
      listings_this_month INT DEFAULT 0,
      created_at TIMESTAMP DEFAULT NOW()
    );
    CREATE TABLE IF NOT EXISTS listings (
      id SERIAL PRIMARY KEY,
      user_id INT REFERENCES users(id),
      photo_url TEXT,
      identified_brand VARCHAR(255),
      identified_model VARCHAR(255),
      identified_category VARCHAR(255),
      comps_data JSONB,
      generated_title VARCHAR(255),
      generated_description TEXT,
      generated_price DECIMAL(10,2),
      item_specifics JSONB,
      status VARCHAR(50) DEFAULT 'draft',
      marketplace VARCHAR(50),
      marketplace_listing_id VARCHAR(255),
      mode VARCHAR(50) DEFAULT 'quick',
      created_at TIMESTAMP DEFAULT NOW()
    );
    CREATE TABLE IF NOT EXISTS comps_cache (
      id SERIAL PRIMARY KEY,
      search_key VARCHAR(255),
      results JSONB,
      fetched_at TIMESTAMP DEFAULT NOW()
    );
  `);
}
