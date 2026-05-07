import type { Server as HttpServer } from "http";
import { Server as IoServer } from "socket.io";
import { config } from "../config";
import { logger } from "../lib/logger";
import { verifyToken } from "../lib/jwt";
import { setIo } from "./index";

export function setupSocket(httpServer: HttpServer): IoServer {
  const io = new IoServer(httpServer, {
    cors: { origin: config.corsOrigin, credentials: true },
    transports: ["websocket", "polling"],
  });

  io.use((socket, next) => {
    const token =
      (socket.handshake.auth?.token as string | undefined) ||
      (socket.handshake.query?.token as string | undefined);
    if (!token) return next();
    try {
      const payload = verifyToken(token);
      socket.data.userId = payload.sub;
      socket.data.role = payload.role;
    } catch {
      /* anonymous */
    }
    next();
  });

  io.on("connection", (socket) => {
    if (socket.data.userId) socket.join(`user:${socket.data.userId}`);

    socket.on("market:subscribe", (marketId: string) => {
      if (typeof marketId === "string" && marketId.length < 64) socket.join(`market:${marketId}`);
    });
    socket.on("market:unsubscribe", (marketId: string) => {
      if (typeof marketId === "string") socket.leave(`market:${marketId}`);
    });
  });

  setIo(io);
  logger.info("Socket.IO initialized");
  return io;
}
