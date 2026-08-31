import { db } from '@/lib/db';
import type {
  Report,
  Dealer,
  Product,
  User,
  CreateReportRequest,
  ReportStatus,
} from '@/types';

/**
 * Creates a new report.
 */
export async function createReport(
  data: CreateReportRequest,
  userId: string,
): Promise<Report> {
  const report = await db.report.create({
    data: {
      userId,
      dealerId: data.dealerId ?? null,
      productId: data.productId ?? null,
      batchId: data.batchId ?? null,
      failureType: data.failureType,
      description: data.description ?? '',
      imageUrl: data.imageUrl ?? null,
      latitude: data.latitude ?? null,
      longitude: data.longitude ?? null,
    },
    include: {
      user: true,
      dealer: { include: { owner: true } },
      product: true,
      batch: true,
    },
  });

  return report as unknown as Report;
}

/**
 * Gets reports with optional filters, including dealer, product, and user info.
 */
export async function getReports(filters?: {
  district?: string;
  status?: string;
  dealerId?: string;
}): Promise<(Report & { dealer?: Dealer; product?: Product; user?: User })[]> {
  const where: Record<string, unknown> = {};

  if (filters?.status) {
    where.status = filters.status as ReportStatus;
  }

  if (filters?.dealerId) {
    where.dealerId = filters.dealerId;
  }

  if (filters?.district) {
    const dealerIds = await db.dealer
      .findMany({
        where: { district: filters.district },
        select: { id: true },
      })
      .then((ds) => ds.map((d) => d.id));
    where.dealerId = { in: dealerIds };
  }

  const reports = await db.report.findMany({
    where,
    include: {
      user: true,
      dealer: { include: { owner: true } },
      product: true,
      batch: true,
    },
    orderBy: { createdAt: 'desc' },
  });

  return reports as unknown as (Report & { dealer?: Dealer; product?: Product; user?: User })[];
}

/**
 * Updates a report's status.
 */
export async function updateReportStatus(id: string, status: string): Promise<Report> {
  const report = await db.report.update({
    where: { id },
    data: { status: status as ReportStatus },
    include: {
      user: true,
      dealer: { include: { owner: true } },
      product: true,
      batch: true,
    },
  });

  return report as unknown as Report;
}

/**
 * Gets aggregated report statistics, optionally filtered by district.
 */
export async function getReportStats(district?: string): Promise<{
  total: number;
  byStatus: Record<string, number>;
  byFailureType: Record<string, number>;
}> {
  const where: Record<string, unknown> = {};

  if (district) {
    const dealerIds = await db.dealer
      .findMany({
        where: { district },
        select: { id: true },
      })
      .then((ds) => ds.map((d) => d.id));
    where.dealerId = { in: dealerIds };
  }

  const [total, reports] = await Promise.all([
    db.report.count({ where }),
    db.report.findMany({ where, select: { status: true, failureType: true } }),
  ]);

  const byStatus: Record<string, number> = {};
  const byFailureType: Record<string, number> = {};

  for (const r of reports) {
    byStatus[r.status] = (byStatus[r.status] ?? 0) + 1;
    byFailureType[r.failureType] = (byFailureType[r.failureType] ?? 0) + 1;
  }

  return { total, byStatus, byFailureType };
}
