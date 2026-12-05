import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

// One Prisma client per serverless instance, cached on globalThis in
// EVERY environment (including production). Creating a fresh client on
// every request was slow and opened a new Neon connection each time —
// that is what made the site slow and made server actions fail live
// with "Connection closed".
export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });

globalForPrisma.prisma = prisma;
