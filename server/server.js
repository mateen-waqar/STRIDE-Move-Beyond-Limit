// Must stay first: app.js reads process.env while it is being imported.
import 'dotenv/config';
import app from './app.js';
import { connectDB } from './config/db.js';
import { applyThriftCatalog } from './utils/applyThriftCatalog.js';
import { getJwtSecret } from './utils/jwt.js';
import { describeEmailSetup } from './utils/sendEmail.js';
import { SELLER_SYNC_MESSAGES, syncSeller } from './utils/syncSeller.js';

const PORT = Number(process.env.PORT) || 5000;

async function startServer() {
  try {
    // Without it every sign-up would fail after the account is already saved
    getJwtSecret();
    const db = await connectDB();
    if (db) {
      try {
        const updated = await applyThriftCatalog();
        if (updated) console.log(`[Catalog] Moved ${updated} product(s) to thrift prices.`);
      } catch (error) {
        console.error(`[Catalog] Thrift price update failed: ${error.message}`);
      }
      try {
        console.log(`[Seller] ${SELLER_SYNC_MESSAGES[await syncSeller()]}`);
      } catch (error) {
        // Database errors can quote the email, so only the error type is logged.
        console.error(`[Seller] Account setup failed: ${error.name}`);
      }
    }

    console.log(`[Email] ${describeEmailSetup()}`);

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
