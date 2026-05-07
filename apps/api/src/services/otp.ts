import argon2 from "argon2";
import nodemailer, { Transporter } from "nodemailer";
import { config } from "../config";
import { logger } from "../lib/logger";
import { prisma } from "../lib/db";

let transporter: Transporter | null = null;
function getTransporter(): Transporter | null {
  if (config.otpTransport !== "smtp") return null;
  if (transporter) return transporter;
  if (!config.smtp.host) {
    logger.warn("OTP_TRANSPORT=smtp but SMTP_HOST is empty — falling back to console");
    return null;
  }
  transporter = nodemailer.createTransport({
    host: config.smtp.host,
    port: config.smtp.port,
    secure: config.smtp.port === 465,
    auth: config.smtp.user ? { user: config.smtp.user, pass: config.smtp.pass } : undefined,
  });
  return transporter;
}

function generateCode(): string {
  return String(Math.floor(100000 + Math.random() * 900000));
}

export interface IssueOtpInput {
  email: string;
  userId?: string | null;
  purpose?: string;
}

export async function issueOtp({
  email,
  userId,
  purpose = "login",
}: IssueOtpInput): Promise<{ code: string; expiresAt: Date }> {
  const code = generateCode();
  const codeHash = await argon2.hash(code);
  const expiresAt = new Date(Date.now() + config.otpExpiresMin * 60_000);

  await prisma.otpCode.create({
    data: { email: email.toLowerCase(), userId: userId ?? null, codeHash, expiresAt, purpose },
  });

  const t = getTransporter();
  if (t) {
    try {
      await t.sendMail({
        from: config.smtp.from,
        to: email,
        subject: `Your ForesightX verification code: ${code}`,
        text: `Your verification code is ${code}. It expires in ${config.otpExpiresMin} minutes.`,
      });
      logger.info({ email }, "OTP sent via SMTP");
    } catch (err) {
      logger.error({ err, email }, "SMTP send failed; falling back to console");
      logger.info({ email, code }, "[OTP] DEV CONSOLE TRANSPORT");
    }
  } else {
    logger.info({ email, code, purpose }, "[OTP] DEV CONSOLE TRANSPORT");
  }

  return { code, expiresAt };
}

export interface VerifyOtpInput {
  email: string;
  code: string;
  purpose?: string;
}

export async function verifyOtp({
  email,
  code,
  purpose = "login",
}: VerifyOtpInput): Promise<boolean> {
  const normalized = email.toLowerCase();
  const candidate = await prisma.otpCode.findFirst({
    where: { email: normalized, purpose, consumed: false, expiresAt: { gt: new Date() } },
    orderBy: { createdAt: "desc" },
  });
  if (!candidate) return false;
  if (candidate.attempts >= 5) {
    await prisma.otpCode.update({ where: { id: candidate.id }, data: { consumed: true } });
    return false;
  }
  const ok = await argon2.verify(candidate.codeHash, code);
  if (!ok) {
    await prisma.otpCode.update({
      where: { id: candidate.id },
      data: { attempts: candidate.attempts + 1 },
    });
    return false;
  }
  await prisma.otpCode.update({ where: { id: candidate.id }, data: { consumed: true } });
  return true;
}
