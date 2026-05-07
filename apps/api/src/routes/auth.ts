import argon2 from "argon2";
import { Router } from "express";
import { z } from "zod";
import { config } from "../config";
import { prisma } from "../lib/db";
import { BadRequest, Conflict, Unauthorized } from "../lib/errors";
import { signToken } from "../lib/jwt";
import { asyncHandler } from "../lib/asyncHandler";
import { authRequired } from "../middleware/auth";
import { authLimiter } from "../middleware/rateLimit";
import { issueOtp, verifyOtp } from "../services/otp";

const router = Router();

const usernameRe = /^[a-zA-Z0-9_]{3,24}$/;
const emailRe = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

const signupSchema = z.object({
  email: z.string().regex(emailRe),
  username: z.string().regex(usernameRe),
  password: z.string().min(8).max(128).optional(),
});

router.post(
  "/signup",
  authLimiter,
  asyncHandler(async (req, res) => {
    const { email, username, password } = signupSchema.parse(req.body);
    const norm = email.toLowerCase();
    const exists = await prisma.user.findFirst({
      where: { OR: [{ email: norm }, { username }] },
    });
    if (exists) throw Conflict("Email or username already in use");

    const passwordHash = password ? await argon2.hash(password) : null;
    const isAdmin = config.adminEmails.includes(norm);
    const user = await prisma.user.create({
      data: {
        email: norm,
        username,
        passwordHash,
        role: isAdmin ? "ADMIN" : "USER",
        forecastPoints: config.initialForecastPoints,
      },
    });
    await issueOtp({ email: norm, userId: user.id, purpose: "verify" });
    res.status(201).json({
      ok: true,
      message: "Signed up. OTP sent to email (or printed in dev console).",
      userId: user.id,
    });
  })
);

const loginPwSchema = z.object({
  email: z.string().regex(emailRe),
  password: z.string().min(1),
});

router.post(
  "/login",
  authLimiter,
  asyncHandler(async (req, res) => {
    const { email, password } = loginPwSchema.parse(req.body);
    const user = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
    if (!user || !user.passwordHash) throw Unauthorized("Invalid credentials");
    if (user.banned) throw Unauthorized("Account banned");
    const ok = await argon2.verify(user.passwordHash, password);
    if (!ok) throw Unauthorized("Invalid credentials");
    const token = signToken({
      sub: user.id,
      email: user.email,
      role: user.role as "USER" | "MOD" | "ADMIN",
    });
    res.json({
      token,
      user: { id: user.id, email: user.email, username: user.username, role: user.role },
    });
  })
);

const otpRequestSchema = z.object({ email: z.string().regex(emailRe) });
router.post(
  "/otp/request",
  authLimiter,
  asyncHandler(async (req, res) => {
    const { email } = otpRequestSchema.parse(req.body);
    const norm = email.toLowerCase();
    const user = await prisma.user.findUnique({ where: { email: norm } });
    if (!user) {
      // Don't leak existence — but for an MVP demo flow we accept and do nothing.
      res.json({ ok: true });
      return;
    }
    if (user.banned) throw Unauthorized("Account banned");
    await issueOtp({ email: norm, userId: user.id, purpose: "login" });
    res.json({ ok: true });
  })
);

const otpVerifySchema = z.object({
  email: z.string().regex(emailRe),
  code: z.string().regex(/^\d{6}$/),
  purpose: z.enum(["login", "verify"]).default("login"),
});

router.post(
  "/otp/verify",
  authLimiter,
  asyncHandler(async (req, res) => {
    const { email, code, purpose } = otpVerifySchema.parse(req.body);
    const norm = email.toLowerCase();
    const user = await prisma.user.findUnique({ where: { email: norm } });
    if (!user) throw Unauthorized("Invalid OTP");
    if (user.banned) throw Unauthorized("Account banned");
    const ok = await verifyOtp({ email: norm, code, purpose });
    if (!ok) throw Unauthorized("Invalid or expired OTP");

    if (purpose === "verify") {
      await prisma.user.update({ where: { id: user.id }, data: { emailVerified: true } });
    }
    const token = signToken({
      sub: user.id,
      email: user.email,
      role: user.role as "USER" | "MOD" | "ADMIN",
    });
    res.json({
      token,
      user: { id: user.id, email: user.email, username: user.username, role: user.role },
    });
  })
);

router.get(
  "/me",
  authRequired,
  asyncHandler(async (req, res) => {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.sub },
      select: {
        id: true,
        email: true,
        username: true,
        avatarUrl: true,
        role: true,
        forecastPoints: true,
        reputation: true,
        emailVerified: true,
        createdAt: true,
        bio: true,
      },
    });
    if (!user) throw Unauthorized();
    res.json({ user });
  })
);

const profileSchema = z.object({
  username: z.string().regex(usernameRe).optional(),
  avatarUrl: z.string().url().max(500).optional().nullable(),
  bio: z.string().max(280).optional().nullable(),
});

router.patch(
  "/profile",
  authRequired,
  asyncHandler(async (req, res) => {
    const data = profileSchema.parse(req.body);
    if (data.username) {
      const taken = await prisma.user.findFirst({
        where: { username: data.username, NOT: { id: req.user!.sub } },
        select: { id: true },
      });
      if (taken) throw BadRequest("Username taken");
    }
    const user = await prisma.user.update({
      where: { id: req.user!.sub },
      data,
      select: {
        id: true,
        email: true,
        username: true,
        avatarUrl: true,
        role: true,
        forecastPoints: true,
        reputation: true,
        bio: true,
      },
    });
    res.json({ user });
  })
);

export default router;
