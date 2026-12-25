// Must stay first: app.js reads process.env while it is being imported.
import 'dotenv/config';
import app from './app.js';
import { connectDB } from './config/db.js';
import { addThriftPairs } from './utils/addThriftPairs.js';
import { applyThriftCatalog } from './utils/applyThriftCatalog.js';

const PORT = Number(process.env.PORT) || 5000;

async function startServer() {
  try {
    const db = await connectDB();
    if (db) {
      try {
        const updated = await applyThriftCatalog();
        if (updated) console.log(`[Catalog] Moved ${updated} product(s) to thrift prices.`);
        const added = await addThriftPairs();
        if (added) console.log(`[Catalog] Added ${added} thrift pair(s).`);
      } catch (error) {
        console.error(`[Catalog] Thrift catalog update failed: ${error.message}`);
      }
    }

    const server = app.listen(PORT, () => {
      console.log(`[Server] STRIDE API running on http://localhost:${PORT}`);
    });

    const shutdown = (signal) => {
      console.log(`[Server] ${signal} received. Closing HTTP server...`);
      server.close(() => {
        console.log('[Server] HTTP server closed.');
        process.exit(0);
      });
    };

    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));
  } catch (error) {
    console.error(`[Server] Startup failed: ${error.message}`);
    process.exit(1);
  }
}

startServer();
