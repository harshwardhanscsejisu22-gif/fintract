import "dotenv/config";

function env(key: string, fallback?: string): string {
  const v = process.env[key];
  if (v !== undefined && v !== "") return v;
  if (fallback !== undefined) return fallback;
  throw new Error(`Missing required environment variable: ${key}`);
}

function envInt(key: string, fallback: number): number {
  const v = process.env[key];
  if (!v) return fallback;
  const n = parseInt(v, 10);
  return Number.isFinite(n) ? n : fallback;
}

export const config = {
  nodeEnv: env("NODE_ENV", "development"),
  port: envInt("PORT", 4000),
  databaseUrl: env("DATABASE_URL", "postgresql://foresight:foresight@localhost:5432/foresightx?schema=public"),
  jwtSecret: env("JWT_SECRET", "dev-jwt-secret-change-me"),
  jwtExpiresIn: env("JWT_EXPIRES_IN", "7d"),
  otpExpiresMin: envInt("OTP_EXPIRES_MIN", 10),
  otpTransport: env("OTP_TRANSPORT", "console") as "console" | "smtp",
  smtp: {
    host: process.env.SMTP_HOST ?? "",
    port: envInt("SMTP_PORT", 587),
    user: process.env.SMTP_USER ?? "",
    pass: process.env.SMTP_PASS ?? "",
    from: env("SMTP_FROM", "ForesightX <no-reply@foresightx.local>"),
  },
  corsOrigin: env("CORS_ORIGIN", "http://localhost:3000")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean),
  aiServiceUrl: env("AI_SERVICE_URL", "http://localhost:8000"),
  adminEmails: env("ADMIN_EMAILS", "admin@foresightx.local")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean),
  initialForecastPoints: envInt("INITIAL_FORECAST_POINTS", 10000),
};

export type AppConfig = typeof config;
