import { db } from '@/lib/db';
import type {
  Verification,
  VerificationMethod,
  CreateVerificationRequest,
} from '@/types';

/**
 * Creates a new verification record.
 */
export async function createVerification(
  data: CreateVerificationRequest,
  userId: string,
): Promise<Verification> {
  const verification = await db.verification.create({
    data: {
      userId,
      dealerId: data.dealerId ?? null,
      productId: data.productId ?? null,
      batchId: data.batchId ?? null,
      method: data.method,
      cvConfidenceScore: data.cvConfidenceScore ?? null,
      officialCodeResult: data.officialCodeResult ?? null,
      compositeScore: data.compositeScore ?? null,
      imageUrl: data.imageUrl ?? null,
      latitude: data.latitude ?? null,
      longitude: data.longitude ?? null,
      clientCreatedAt: data.clientCreatedAt ? new Date(data.clientCreatedAt) : null,
      syncedAt: new Date(),
    },
    include: {
      user: true,
      dealer: { include: { owner: true } },
      product: true,
      batch: true,
    },
  });

  return verification as unknown as Verification;
}

/**
 * Gets a single verification by ID.
 */
export async function getVerification(id: string): Promise<Verification | null> {
  const verification = await db.verification.findUnique({
    where: { id },
    include: {
      user: true,
      dealer: { include: { owner: true } },
      product: true,
      batch: true,
    },
  });

  return (verification as unknown as Verification) ?? null;
}

/**
 * Gets all verifications for a dealer.
 */
export async function getVerificationsByDealer(dealerId: string): Promise<Verification[]> {
  const verifications = await db.verification.findMany({
    where: { dealerId },
    include: {
      user: true,
      dealer: { include: { owner: true } },
      product: true,
      batch: true,
    },
    orderBy: { createdAt: 'desc' },
  });

  return verifications as unknown as Verification[];
}

/**
 * Gets verifications with optional filters.
 */
export async function getVerifications(filters?: {
  dealerId?: string;
  method?: VerificationMethod;
  limit?: number;
}): Promise<Verification[]> {
  const where: Record<string, unknown> = {};
  if (filters?.dealerId) {
    where.dealerId = filters.dealerId;
  }
  if (filters?.method) {
    where.method = filters.method;
  }

  const verifications = await db.verification.findMany({
    where,
    include: {
      user: true,
      dealer: { include: { owner: true } },
      product: true,
      batch: true,
    },
    orderBy: { createdAt: 'desc' },
    take: filters?.limit ?? 100,
  });

  return verifications as unknown as Verification[];
}

/**
 * Simulates checking a batch against the official registry.
 * Returns valid if the batch has officialCodeVerified=true.
 */
export async function getOfficialCodeCheck(
  productId: string,
  batchCode: string,
): Promise<{ valid: boolean; message: string }> {
  const batch = await db.productBatch.findUnique({
    where: {
      productId_batchCode: {
        productId,
        batchCode,
      },
    },
    include: { product: true },
  });

  if (!batch) {
    return {
      valid: false,
      message: `Batch ${batchCode} not found for the specified product.`,
    };
  }

  if (batch.isRecalled) {
    return {
      valid: false,
      message: `Batch ${batchCode} has been recalled. Do not use this product.`,
    };
  }

  if (batch.officialCodeVerified) {
    return {
      valid: true,
      message: `Batch ${batchCode} for ${batch.product.productName} is verified authentic.`,
    };
  }

  return {
    valid: false,
    message: `Batch ${batchCode} could not be verified against the official registry.`,
  };
}

/**
 * Gets aggregated verification statistics, optionally filtered by district.
 */
export async function getVerificationStats(district?: string): Promise<{
  total: number;
  passRate: number;
  avgCvScore: number;
  methodBreakdown: Record<string, number>;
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

  const [total, verifications] = await Promise.all([
    db.verification.count({ where }),
    db.verification.findMany({ where }),
  ]);

  // Determine pass/fail for each verification
  let passCount = 0;
  let cvScoreSum = 0;
  let cvScoreCount = 0;
  const methodBreakdown: Record<string, number> = {};

  for (const v of verifications) {
    // Method breakdown
    methodBreakdown[v.method] = (methodBreakdown[v.method] ?? 0) + 1;

    // Pass determination
    let passed = false;
    switch (v.method) {
      case 'cv_scan':
        passed = (v.cvConfidenceScore ?? 0) >= 50;
        cvScoreSum += v.cvConfidenceScore ?? 0;
        cvScoreCount++;
        break;
      case 'official_code':
        passed = v.officialCodeResult === 'valid';
        break;
      case 'composite':
        passed = (v.compositeScore ?? 0) >= 50;
        cvScoreSum += v.compositeScore ?? 0;
        cvScoreCount++;
        break;
    }
    if (passed) passCount++;
  }

  return {
    total,
    passRate: total > 0 ? Math.round((passCount / total) * 1000) / 10 : 0,
    avgCvScore: cvScoreCount > 0 ? Math.round((cvScoreSum / cvScoreCount) * 10) / 10 : 0,
    methodBreakdown,
  };
}
