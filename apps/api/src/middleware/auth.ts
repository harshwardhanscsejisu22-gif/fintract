import { NextFunction, Request, Response } from "express";
import { Forbidden, Unauthorized } from "../lib/errors";
import { verifyToken, JwtPayload } from "../lib/jwt";

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: JwtPayload;
    }
  }
}

export function getBearerToken(req: Request): string | null {
  const h = req.header("authorization") ?? req.header("Authorization");
  if (!h) return null;
  const m = /^Bearer\s+(.+)$/i.exec(h);
  return m ? m[1] : null;
}

export function authRequired(req: Request, _res: Response, next: NextFunction): void {
  const token = getBearerToken(req);
  if (!token) return next(Unauthorized("Missing bearer token"));
  try {
    req.user = verifyToken(token);
    next();
  } catch {
    next(Unauthorized("Invalid or expired token"));
  }
}

export function authOptional(req: Request, _res: Response, next: NextFunction): void {
  const token = getBearerToken(req);
  if (!token) return next();
  try {
    req.user = verifyToken(token);
  } catch {
    /* ignore — anonymous */
  }
  next();
}

export function requireRole(...roles: Array<JwtPayload["role"]>) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) return next(Unauthorized());
    if (!roles.includes(req.user.role)) return next(Forbidden("Insufficient role"));
    next();
  };
}
