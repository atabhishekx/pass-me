import app from './app.js';
import { connectDB, disconnectDB } from './config/db.js';
import { env, validateRequiredEnv } from './config/env.js';

const startServer = async () => {
  try {
    validateRequiredEnv();
    await connectDB();

    const server = app.listen(env.port, () => {
      console.log(
        `[${env.appName}] Server running in ${env.nodeEnv} mode on http://localhost:${env.port}`
      );
    });

    const shutdown = async (signal) => {
      console.log(`\n[${env.appName}] Received ${signal}. Shutting down gracefully...`);
      server.close(async () => {
        await disconnectDB();
        process.exit(0);
      });
    };

    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));
  } catch (err) {
    console.error(`[${env.appName}] Failed to start server:`, err.message);
    process.exit(1);
  }
};

startServer();
