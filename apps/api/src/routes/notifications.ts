import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/db";
import { asyncHandler } from "../lib/asyncHandler";
import { authRequired } from "../middleware/auth";

const router = Router();

router.get(
  "/",
  authRequired,
  asyncHandler(async (req, res) => {
    const items = await prisma.notification.findMany({
      where: { userId: req.user!.sub },
      orderBy: { createdAt: "desc" },
      take: 50,
    });
    res.json({ items });
  })
);

router.post(
  "/:id/read",
  authRequired,
  asyncHandler(async (req, res) => {
    await prisma.notification.updateMany({
      where: { id: req.params.id, userId: req.user!.sub },
      data: { read: true },
    });
    res.json({ ok: true });
  })
);

router.post(
  "/read-all",
  authRequired,
  asyncHandler(async (req, res) => {
    await prisma.notification.updateMany({
      where: { userId: req.user!.sub, read: false },
      data: { read: true },
    });
    res.json({ ok: true });
  })
);

const ackSchema = z.object({ ids: z.array(z.string()).max(200) });
router.post(
  "/ack",
  authRequired,
  asyncHandler(async (req, res) => {
    const { ids } = ackSchema.parse(req.body);
    await prisma.notification.updateMany({
      where: { id: { in: ids }, userId: req.user!.sub },
      data: { read: true },
    });
    res.json({ ok: true });
  })
);

export default router;
