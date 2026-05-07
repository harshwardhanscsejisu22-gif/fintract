import cron from "node-cron";
import { prisma } from "../lib/db";
import { logger } from "../lib/logger";

/** Auto-close markets past expiry; admins must still resolve. */
export function startExpirationWorker(): void {
  cron.schedule("*/2 * * * *", async () => {
    try {
      const now = new Date();
      const result = await prisma.market.updateMany({
        where: { status: "ACTIVE", expiresAt: { lt: now } },
        data: { status: "CLOSED" },
      });
      if (result.count > 0) {
        logger.info({ count: result.count }, "Expired markets auto-closed");
      }
    } catch (err) {
      logger.error({ err }, "expirationWorker failed");
    }
  });
}
