import './config/env.js';
import app from './app.js';
import { env, validateProductionEnv } from './config/env.js';
import { connectDB, disconnectDB } from './config/db.js';

let server;

async function startServer() {
  try {
    validateProductionEnv();
    await connectDB();

    server = app.listen(env.port, '0.0.0.0', () => {
      console.log(
        `TuneFlow API server listening on port ${env.port} (${env.nodeEnv})`
      );
    });
  } catch (err) {
    console.error(`[TuneFlow DB] Startup aborted: ${err.message}`);
    process.exit(1);
  }
}

async function shutdown(signal) {
  console.log(`\nReceived ${signal}. Shutting down TuneFlow API gracefully...`);

  if (server) {
    await new Promise((resolve) => server.close(resolve));
    console.log('HTTP server closed.');
  }

  await disconnectDB();
  process.exit(0);
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

process.on('unhandledRejection', (reason) => {
  console.error('[Unhandled Rejection]', reason?.message || reason);
});

startServer();
