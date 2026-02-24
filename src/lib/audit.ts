import { prisma } from "./db";

export async function logAudit(
  action: string,
  nodeId?: string | null,
  meta?: Record<string, unknown>
) {
  await prisma.auditEvent.create({
    data: {
      action,
      nodeId: nodeId || null,
      meta: meta ? JSON.stringify(meta) : null,
    },
  });
}
