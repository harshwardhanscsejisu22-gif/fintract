import type { Server as IoServer } from "socket.io";

let io: IoServer | null = null;

export function setIo(server: IoServer): void {
  io = server;
}

export function getIo(): IoServer | null {
  return io;
}

export function emitMarketUpdate(marketId: string, payload: unknown): void {
  io?.to(`market:${marketId}`).emit("market:update", payload);
  io?.emit("markets:tick", { marketId, ...((payload as object) ?? {}) });
}

export function emitTrade(marketId: string, payload: unknown): void {
  io?.to(`market:${marketId}`).emit("market:trade", payload);
  io?.emit("trades:feed", payload);
}

export function emitLeaderboard(payload: unknown): void {
  io?.emit("leaderboard:update", payload);
}

export function emitNotification(userId: string, payload: unknown): void {
  io?.to(`user:${userId}`).emit("notification:new", payload);
}
