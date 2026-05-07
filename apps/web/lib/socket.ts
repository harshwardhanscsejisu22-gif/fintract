"use client";

import { io, Socket } from "socket.io-client";
import { SOCKET_URL } from "./env";
import { getToken } from "./api";

let socket: Socket | null = null;

export function getSocket(): Socket {
  if (socket) return socket;
  socket = io(SOCKET_URL, {
    autoConnect: true,
    transports: ["websocket", "polling"],
    auth: { token: getToken() ?? undefined },
  });
  return socket;
}

export function refreshSocketAuth(): void {
  if (!socket) return;
  socket.auth = { token: getToken() ?? undefined };
  socket.disconnect().connect();
}
