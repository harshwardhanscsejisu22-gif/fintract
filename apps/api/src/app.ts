import cors from "cors";
import express from "express";
import helmet from "helmet";
import morgan from "morgan";
import { config } from "./config";
import { errorHandler, notFoundHandler } from "./middleware/error";
import { generalLimiter } from "./middleware/rateLimit";
import authRoutes from "./routes/auth";
import marketRoutes from "./routes/markets";
import tradeRoutes from "./routes/trades";
import portfolioRoutes from "./routes/portfolio";
import leaderboardRoutes from "./routes/leaderboard";
import notificationRoutes from "./routes/notifications";
import adminRoutes from "./routes/admin";
import analyticsRoutes from "./routes/analytics";
import aiRoutes from "./routes/ai";

export function buildApp(): express.Express {
  const app = express();
  app.disable("x-powered-by");
  app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
  app.use(
    cors({
      origin: (origin, cb) => {
        if (!origin) return cb(null, true);
        const ok = config.corsOrigin.includes(origin) || config.corsOrigin.includes("*");
        cb(ok ? null : new Error("CORS blocked"), ok);
      },
      credentials: true,
    })
  );
  app.use(express.json({ limit: "1mb" }));
  app.use(morgan(config.nodeEnv === "production" ? "combined" : "dev"));
  app.use(generalLimiter);

  app.get("/health", (_req, res) => {
    res.json({ ok: true, service: "foresightx-api", time: new Date().toISOString() });
  });

  app.use("/api/auth", authRoutes);
  app.use("/api/markets", marketRoutes);
  // trades nested under a market: /api/markets/:id/trades
  app.use("/api/markets/:id/trades", tradeRoutes);
  app.use("/api/portfolio", portfolioRoutes);
  app.use("/api/leaderboard", leaderboardRoutes);
  app.use("/api/notifications", notificationRoutes);
  app.use("/api/admin", adminRoutes);
  app.use("/api/analytics", analyticsRoutes);
  app.use("/api/ai", aiRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
