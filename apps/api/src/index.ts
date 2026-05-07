import http from "http";
import { config } from "./config";
import { logger } from "./lib/logger";
import { buildApp } from "./app";
import { setupSocket } from "./sockets/setup";
import { startExpirationWorker } from "./jobs/expirationWorker";

async function main(): Promise<void> {
  const app = buildApp();
  const server = http.createServer(app);
  setupSocket(server);
  startExpirationWorker();

  server.listen(config.port, () => {
    logger.info(
      { port: config.port, env: config.nodeEnv },
      "🟢 ForesightX API is up"
    );
  });

  const shutdown = (signal: string) => {
    logger.info({ signal }, "Shutting down");
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(1), 5000).unref();
  };
  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));
}

main().catch((err) => {
  logger.error({ err }, "Fatal startup error");
  process.exit(1);
});
