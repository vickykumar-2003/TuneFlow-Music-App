import 'dotenv/config';
import app from './app.js';
import { env, validateProductionEnv } from './config/env.js';
import { connectDB, disconnectDB } from './config/db.js';

let server;

async function startServer() {
  validateProductionEnv();
  await connectDB();

  server = app.listen(env.port, () => {
    console.log(`TuneFlow API server listening on port ${env.port} (${env.nodeEnv})`);
  });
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
  console.error('[Unhandled Rejection]', reason);
});

startServer();
