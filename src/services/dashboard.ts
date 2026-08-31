import { db } from '@/lib/db';
import type {
  DistrictHeatmapData,
  BrandAlert,
  AlertSeverity,
  FailureType,
} from '@/types';
import { getRiskQueue as getTrustScoreRiskQueue } from '@/services/trust-score';

/**
 * Returns district-level heatmap data for a brand.
 * Groups by dealer district, filters to products belonging to the brand (or all if no brand filter).
 */
export async function getBrandHeatmap(
  brandId: string,
  district?: string,
): Promise<DistrictHeatmapData[]> {
  // Get all product IDs for this brand
  const products = await db.product.findMany({
    where: { brandId },
    select: { id: true },
  });
  const productIds = products.map((p) => p.id);

  if (productIds.length === 0) return [];

  // Build dealer filter
  const dealerWhere: Record<string, unknown> = {};
  if (district) {
    dealerWhere.district = district;
  }

  // Get all dealers
  const dealers = await db.dealer.findMany({
    where: dealerWhere,
    select: { id: true, district: true },
  });
  const dealerIds = dealers.map((d) => d.id);

  if (dealerIds.length === 0) return [];

  // Get reports per dealer for brand products
  const reports = await db.report.findMany({
    where: {
      dealerId: { in: dealerIds },
      productId: { in: productIds },
    },
    select: { dealerId: true },
  });

  const reportCountByDealer = new Map<string, number>();
  for (const r of reports) {
    if (r.dealerId) {
      reportCountByDealer.set(
        r.dealerId,
        (reportCountByDealer.get(r.dealerId) ?? 0) + 1,
      );
    }
  }

  // Get verifications per dealer for brand products
  const verifications = await db.verification.findMany({
    where: {
      dealerId: { in: dealerIds },
      productId: { in: productIds },
    },
    select: {
      dealerId: true,
      method: true,
      cvConfidenceScore: true,
      officialCodeResult: true,
      compositeScore: true,
    },
  });

  // Group verifications and compute pass rate by dealer
  const verificationsByDealer = new Map<string, typeof verifications>();
  for (const v of verifications) {
    if (!v.dealerId) continue;
    const list = verificationsByDealer.get(v.dealerId) ?? [];
    list.push(v);
    verificationsByDealer.set(v.dealerId, list);
  }

  function isPass(v: (typeof verifications)[number]): boolean {
    switch (v.method) {
      case 'cv_scan':
        return (v.cvConfidenceScore ?? 0) >= 50;
      case 'official_code':
        return v.officialCodeResult === 'valid';
      case 'composite':
        return (v.compositeScore ?? 0) >= 50;
      default:
        return false;
    }
  }

  // Get trust scores for dealers
  const trustScores = await db.dealerTrustScore.findMany({
    where: { dealerId: { in: dealerIds } },
  });
  const scoreByDealer = new Map<string, number>();
  for (const ts of trustScores) {
    scoreByDealer.set(ts.dealerId, ts.score);
  }

  // Aggregate by district
  const districtMap = new Map<
    string,
    { reportCount: number; totalVerifications: number; passVerifications: number; trustScoreSum: number; dealerCount: number }
  >();

  for (const dealer of dealers) {
    const dName = dealer.district;
    const entry = districtMap.get(dName) ?? {
      reportCount: 0,
      totalVerifications: 0,
      passVerifications: 0,
      trustScoreSum: 0,
      dealerCount: 0,
    };

    entry.reportCount += reportCountByDealer.get(dealer.id) ?? 0;
    entry.dealerCount += 1;

    const dealerV = verificationsByDealer.get(dealer.id) ?? [];
    entry.totalVerifications += dealerV.length;
    entry.passVerifications += dealerV.filter(isPass).length;

    const ts = scoreByDealer.get(dealer.id);
    if (ts !== undefined) {
      entry.trustScoreSum += ts;
    }

    districtMap.set(dName, entry);
  }

  const result: DistrictHeatmapData[] = [];
  for (const [districtName, data] of districtMap) {
    result.push({
      district: districtName,
      reportCount: data.reportCount,
      verificationPassRate:
        data.totalVerifications > 0
          ? Math.round((data.passVerifications / data.totalVerifications) * 1000) / 10
          : 0,
      avgTrustScore: Math.round((data.trustScoreSum / data.dealerCount) * 10) / 10,
    });
  }

  return result;
}

/**
 * Determines alert severity from report count.
 * critical > 5, high > 3, medium > 1, low otherwise.
 */
function getSeverity(count: number): AlertSeverity {
  if (count > 5) return 'critical';
  if (count > 3) return 'high';
  if (count > 1) return 'medium';
  return 'low';
}

/**
 * Returns batch-level fraud alerts for a brand.
 * Batches with high report counts or low verification scores.
 * Sorted by severity (critical first) then recency.
 */
export async function getBrandAlerts(brandId: string): Promise<BrandAlert[]> {
  // Get product IDs for the brand
  const products = await db.product.findMany({
    where: { brandId },
    select: { id: true, productName: true },
  });
  const productIds = products.map((p) => p.id);
  const productNameMap = new Map(products.map((p) => [p.id, p.productName]));

  if (productIds.length === 0) return [];

  // Get all batches for the brand's products
  const batches = await db.productBatch.findMany({
    where: { productId: { in: productIds } },
    include: { product: true },
  });

  if (batches.length === 0) return [];

  // Get reports grouped by batch
  const reports = await db.report.findMany({
    where: { batchId: { in: batches.map((b) => b.id) } },
    select: {
      batchId: true,
      failureType: true,
      createdAt: true,
      dealer: { select: { district: true } },
    },
    orderBy: { createdAt: 'desc' },
  });

  // Group reports by batchId
  const reportsByBatch = new Map<string, typeof reports>();
  for (const r of reports) {
    if (!r.batchId) continue;
    const list = reportsByBatch.get(r.batchId) ?? [];
    list.push(r);
    reportsByBatch.set(r.batchId, list);
  }

  // Build alerts for batches that have at least 1 report
  const alerts: BrandAlert[] = [];

  for (const batch of batches) {
    const batchReports = reportsByBatch.get(batch.id) ?? [];
    if (batchReports.length === 0) continue;

    const count = batchReports.length;
    const severity = getSeverity(count);
    const latestReport = batchReports[0];
    const mostCommonFailureType = getMostCommon(batchReports.map((r) => r.failureType));
    const district = latestReport.dealer?.district ?? 'Unknown';

    alerts.push({
      productName: productNameMap.get(batch.productId) ?? batch.product.productName,
      batchCode: batch.batchCode,
      district,
      count,
      severity,
      date: latestReport.createdAt,
      batchId: batch.id,
      productId: batch.productId,
      failureType: mostCommonFailureType as FailureType | undefined,
    });
  }

  // Sort by severity (critical first) then by date (most recent first)
  const severityOrder: Record<AlertSeverity, number> = {
    critical: 0,
    high: 1,
    medium: 2,
    low: 3,
  };

  alerts.sort((a, b) => {
    const sevDiff = severityOrder[a.severity] - severityOrder[b.severity];
    if (sevDiff !== 0) return sevDiff;
    return b.date.getTime() - a.date.getTime();
  });

  return alerts;
}

/**
 * Returns the most common value in an array.
 */
function getMostCommon<T>(arr: T[]): T | undefined {
  if (arr.length === 0) return undefined;
  const freq = new Map<T, number>();
  for (const item of arr) {
    freq.set(item, (freq.get(item) ?? 0) + 1);
  }
  let maxItem: T | undefined;
  let maxCount = 0;
  for (const [item, count] of freq) {
    if (count > maxCount) {
      maxItem = item;
      maxCount = count;
    }
  }
  return maxItem;
}

/**
 * Returns overall platform statistics for the dashboard home page.
 */
export async function getPlatformStats() {
  const [totalUsers, totalDealers, totalVerifications, totalReports, trustScores] =
    await Promise.all([
      db.user.count(),
      db.dealer.count(),
      db.verification.count(),
      db.report.count(),
      db.dealerTrustScore.findMany({ select: { score: true } }),
    ]);

  const avgTrustScore =
    trustScores.length > 0
      ? Math.round(
          (trustScores.reduce((sum, ts) => sum + ts.score, 0) / trustScores.length) * 10,
        ) / 10
      : 0;

  // Top-risk districts: districts with the lowest average trust scores
  const dealersWithScores = await db.dealer.findMany({
    include: { trustScore: true },
  });

  const districtData = new Map<string, { totalScore: number; count: number }>();
  for (const dealer of dealersWithScores) {
    const entry = districtData.get(dealer.district) ?? { totalScore: 0, count: 0 };
    entry.totalScore += dealer.trustScore?.score ?? 50;
    entry.count += 1;
    districtData.set(dealer.district, entry);
  }

  const topRiskDistricts = Array.from(districtData.entries())
    .map(([district, data]) => ({
      district,
      avgScore: Math.round((data.totalScore / data.count) * 10) / 10,
    }))
    .sort((a, b) => a.avgScore - b.avgScore)
    .slice(0, 5);

  return {
    totalUsers,
    totalDealers,
    totalVerifications,
    totalReports,
    avgTrustScore,
    topRiskDistricts,
  };
}

/**
 * Returns the regulator risk queue, delegating to the trust-score service
 * and enriching with report counts and verification stats.
 */
export async function getRegulatorRiskQueue(
  district?: string,
  limit: number = 20,
) {
  const queue = await getTrustScoreRiskQueue(district, limit);

  // Enrich each item with report counts and verification stats
  const enriched = [];

  for (const item of queue) {
    const [reportCount, verificationCount] = await Promise.all([
      db.report.count({ where: { dealerId: item.dealer.id } }),
      db.verification.count({ where: { dealerId: item.dealer.id } }),
    ]);

    enriched.push({
      ...item,
      reportCount,
      verificationCount,
    });
  }

  return enriched;
}
