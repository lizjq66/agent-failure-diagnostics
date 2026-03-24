import { prisma } from "./db";

const WINDOW_MS = 60 * 1000; // 1 minute
const MAX_REQUESTS = 5;

export async function checkRateLimit(ip: string): Promise<{
  allowed: boolean;
  remaining: number;
  resetAt: Date;
}> {
  const now = new Date();
  const windowStart = new Date(now.getTime() - WINDOW_MS);

  // Clean up old entries and count recent requests in one go
  await prisma.rateLimit.deleteMany({
    where: { ip, windowStart: { lt: windowStart } },
  });

  const recentCount = await prisma.rateLimit.count({
    where: { ip, windowStart: { gte: windowStart } },
  });

  if (recentCount >= MAX_REQUESTS) {
    // Find the oldest entry in the window to calculate reset time
    const oldest = await prisma.rateLimit.findFirst({
      where: { ip, windowStart: { gte: windowStart } },
      orderBy: { windowStart: "asc" },
    });

    const resetAt = oldest
      ? new Date(oldest.windowStart.getTime() + WINDOW_MS)
      : new Date(now.getTime() + WINDOW_MS);

    return {
      allowed: false,
      remaining: 0,
      resetAt,
    };
  }

  // Record this request
  await prisma.rateLimit.create({
    data: {
      id: `${ip}-${now.getTime()}`,
      ip,
      windowStart: now,
    },
  });

  return {
    allowed: true,
    remaining: MAX_REQUESTS - recentCount - 1,
    resetAt: new Date(now.getTime() + WINDOW_MS),
  };
}
