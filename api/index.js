import app from '../server.js';
import { initDatabase } from '../db.js';

export default async function handler(req, res) {
  try {
    await initDatabase();
    return app(req, res);
  } catch (err) {
    console.error('Vercel API / MySQL initialization error:', err.code || err.message);
    return res.status(500).json({
      error: 'Database connection failed',
      code: err.code || 'DB_INIT_ERROR',
      details: err.message,
    });
  }
}
