import app from '../server.js';
import { initDatabase } from '../db.js';

let databaseReady;

export default async function handler(req, res) {
  try {
    if (!databaseReady) {
      databaseReady = initDatabase().catch((err) => {
        databaseReady = null;
        throw err;
      });
    }
    await databaseReady;
    return app(req, res);
  } catch (err) {
    console.error('Vercel API / MySQL initialization error:', err);
    return res.status(500).json({
      error: 'Database connection failed',
      details: err.message,
    });
  }
}
