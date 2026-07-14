import { Pool } from 'pg';

// Extend the Node.js global interface to cache the connection pool in development
declare global {
  var pgPool: Pool | undefined;
}

let pool: Pool;

const connectionString = process.env.DATABASE_URL || 'postgresql://postgres:anway@localhost:5432/knowyourrepo';

if (process.env.NODE_ENV === 'production') {
  pool = new Pool({
    connectionString,
    ssl: process.env.DATABASE_SSL === 'true' ? { rejectUnauthorized: false } : false
  });
} else {
  if (!global.pgPool) {
    global.pgPool = new Pool({
      connectionString
    });
  }
  pool = global.pgPool;
}

// Automatically create repository_files table if it does not exist
pool.query(`
  CREATE TABLE IF NOT EXISTS repository_files (
      id SERIAL PRIMARY KEY,
      repository_id INTEGER REFERENCES repositories(id) ON DELETE CASCADE,
      file_path TEXT NOT NULL,
      language VARCHAR(50),
      content TEXT NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      UNIQUE (repository_id, file_path)
  );
`).catch((err) => {
  console.error('[Database Init] Failed to create repository_files table:', err);
});

export { pool };

/**
 * Executes a simple SQL query and returns the results.
 * This helper avoids boilerplate client connections for simple operations.
 */
export async function query(text: string, params?: any[]) {
  const start = Date.now();
  const res = await pool.query(text, params);
  const duration = Date.now() - start;

  // Debug logging for database queries in development
  if (process.env.NODE_ENV !== 'production') {
    console.log(`[Database Query] executed query: ${text.slice(0, 100)}... in ${duration}ms`);
  }

  return res;
}
