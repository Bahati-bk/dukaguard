import { db } from '@/lib/db';
import type {
  DealerTrustScore,
  Dealer,
  RiskQueueItem,
  RecommendedAction,
  TrustScoreContributingFactors,
} from '@/types';

/**
 * Determines if a verification passed based on method and scores.
 */
function isPass(v: { method: string; cvConfidenceScore: number | null; officialCodeResult: string | null; compositeScore: number | null }): boolean {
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

/**
 * Computes the self-check bonus (up to 10 points).
 * Counts verifications by the dealer owner and awards up to 10.
 */
function selfCheckBonus(count: number): number {
  return Math.min(count * 2, 10);
}

/**
 * Computes the report recency weight using exponential decay.
 * Reports in the last 90 days are considered, with more recent reports weighted higher.
 */
function computeReportRecencyWeight(reports: { createdAt: Date }[]): number {
  if (reports.length === 0) return 0;

  const now = Date.now();
  const ninetyDaysMs = 90 * 24 * 60 * 60 * 1000;
  let totalWeight = 0;

  for (const report of reports) {
    const ageMs = now - report.createdAt.getTime();
    if (ageMs > ninetyDaysMs) continue;
    // Exponential decay: weight = e^(-age/30days). More recent = higher weight.
    const thirtyDaysMs = 30 * 24 * 60 * 60 * 1000;
    const weight = Math.exp(-ageMs / thirtyDaysMs);
    totalWeight += weight;
  }

  // Cap at 20 so the penalty doesn't overwhelm the score
  return Math.min(totalWeight, 20);
}

/**
 * Recomputes a dealer's trust score from scratch.
 *
 * Formula:
 *   verificationPassRate = (pass verifications / total verifications at dealer) * 100
 *   reportDensity = reports count in last 90 days / 10 (capped at 1)
 *   reportRecencyWeight = weighted sum of reports (exponential decay)
 *   selfCheckCount = verifications by the dealer owner
 *
 *   baseScore = verificationPassRate * 0.5 + (1 - reportDensity) * 30 + selfCheckBonus(up to 10) + recencyPenalty
 *   Clamped to 0-100
 */
export async function recomputeTrustScore(dealerId: string): Promise<DealerTrustScore> {
  const dealer = await db.dealer.findUnique({
    where: { id: dealerId },
    include: {
      owner: true,
      verifications: true,
      reports: true,
    },
  });

  if (!dealer) {
    throw new Error(`Dealer not found: ${dealerId}`);
  }

  // 1. Verification pass rate
  const totalVerifications = dealer.verifications.length;
  const passedVerifications = dealer.verifications.filter(isPass).length;
  const verificationPassRate =
    totalVerifications > 0 ? (passedVerifications / totalVerifications) * 100 : 50;

  // 2. Report density (reports in last 90 days / 10, capped at 1)
  const ninetyDaysAgo = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000);
  const recentReports = dealer.reports.filter((r) => r.createdAt >= ninetyDaysAgo);
  const reportDensity = Math.min(recentReports.length / 10, 1);

  // 3. Report recency weight (exponential decay)
  const reportRecencyWeight = computeReportRecencyWeight(dealer.reports);

  // 4. Self-check count (verifications by the dealer owner)
  const selfCheckCount = dealer.verifications.filter(
    (v) => v.userId === dealer.ownerUserId,
  ).length;

  // 5. Score formula
  const selfBonus = selfCheckBonus(selfCheckCount);
  const recencyPenalty = -reportRecencyWeight;
  let baseScore =
    verificationPassRate * 0.5 +
    (1 - reportDensity) * 30 +
    selfBonus +
    recencyPenalty;

  // Clamp to 0-100
  const score = Math.max(0, Math.min(100, Math.round(baseScore * 10) / 10));

  // Build contributing factors
  const contributingFactors: TrustScoreContributingFactors = {
    verificationPassRate: Math.round(verificationPassRate * 10) / 10,
    reportDensity: Math.round(reportDensity * 1000) / 1000,
    reportRecencyWeight: Math.round(reportRecencyWeight * 10) / 10,
    selfCheckCount,
  };

  // Upsert the trust score record
  const trustScore = await db.dealerTrustScore.upsert({
    where: { dealerId },
    update: {
      score,
      verificationPassRate: Math.round(verificationPassRate * 10) / 10,
      reportDensity: Math.round(reportDensity * 1000) / 1000,
      lastRecomputedAt: new Date(),
      contributingFactors: JSON.stringify(contributingFactors),
    },
    create: {
      dealerId,
      score,
      verificationPassRate: Math.round(verificationPassRate * 10) / 10,
      reportDensity: Math.round(reportDensity * 1000) / 1000,
      lastRecomputedAt: new Date(),
      contributingFactors: JSON.stringify(contributingFactors),
    },
    include: { dealer: { include: { owner: true } } },
  });

  return trustScore as unknown as DealerTrustScore;
}

/**
 * Gets a dealer's current trust score without recomputing.
 */
export async function getTrustScore(dealerId: string): Promise<DealerTrustScore | null> {
  const trustScore = await db.dealerTrustScore.findUnique({
    where: { dealerId },
    include: { dealer: { include: { owner: true } } },
  });

  return (trustScore as unknown as DealerTrustScore) ?? null;
}

/**
 * Gets all trust scores with their dealer info.
 */
export async function getAllTrustScores(): Promise<(DealerTrustScore & { dealer: Dealer })[]> {
  const scores = await db.dealerTrustScore.findMany({
    include: { dealer: { include: { owner: true } } },
    orderBy: { score: 'asc' },
  });

  return scores as unknown as (DealerTrustScore & { dealer: Dealer })[];
}

/**
 * Determines the recommended action based on trust score.
 */
function getRecommendedAction(score: number, reportCount: number): RecommendedAction {
  if (score <= 20 || reportCount >= 5) return 'immediate_investigation';
  if (score <= 35 || reportCount >= 3) return 'schedule_inspection';
  if (score <= 50 || reportCount >= 1) return 'issue_warning';
  if (score <= 70) return 'monitor_closely';
  return 'no_action';
}

/**
 * Returns dealers sorted by risk (ascending trust score), with rank, priority, and recommended action.
 */
export async function getRiskQueue(
  district?: string,
  limit: number = 20,
): Promise<RiskQueueItem[]> {
  const where = district ? { dealer: { district } } : {};

  const scores = await db.dealerTrustScore.findMany({
    where,
    include: {
      dealer: {
        include: {
          owner: true,
          reports: true,
        },
      },
    },
    orderBy: { score: 'asc' },
    take: limit,
  });

  return scores.map((s, index) => {
    const reportCount = s.dealer.reports.length;
    return {
      dealer: {
        id: s.dealer.id,
        shopName: s.dealer.shopName,
        district: s.dealer.district,
        createdAt: s.dealer.createdAt,
      },
      trustScore: s.score,
      reportCount,
      district: s.dealer.district,
      priorityRank: index + 1,
      recommendedAction: getRecommendedAction(s.score, reportCount),
    };
  });
}

/**
 * Gets dealers with their trust scores, verification counts, and report counts.
 * Supports filtering by district, min_score, and sorting by risk or name.
 */
export async function getDealersWithScores(filters?: {
  district?: string;
  minScore?: number;
  sort?: 'risk' | 'name';
}) {
  const where: Record<string, unknown> = {};
  if (filters?.district) {
    where.district = filters.district;
  }

  // If min_score is specified, intersect with trust score filter
  if (filters?.minScore !== undefined) {
    const scores = await db.dealerTrustScore.findMany({
      where: { score: { gte: filters.minScore } },
      select: { dealerId: true },
    });
    const dealerIds = scores.map((s) => s.dealerId);
    if (dealerIds.length === 0) return [];
    where.id = { in: dealerIds };
  }

  const dealers = await db.dealer.findMany({
    where,
    include: {
      owner: true,
      trustScore: true,
      _count: {
        select: {
          verifications: true,
          reports: true,
        },
      },
    },
    orderBy: { shopName: 'asc' },
  });

  const result = dealers.map((d) => ({
    id: d.id,
    shopName: d.shopName,
    district: d.district,
    latitude: d.latitude,
    longitude: d.longitude,
    createdAt: d.createdAt,
    trustScore: d.trustScore
      ? {
          score: d.trustScore.score,
          verificationPassRate: d.trustScore.verificationPassRate,
          reportDensity: d.trustScore.reportDensity,
          lastRecomputedAt: d.trustScore.lastRecomputedAt,
        }
      : null,
    verificationCount: d._count.verifications,
    reportCount: d._count.reports,
  }));

  // If sorting by risk, reorder by trust score ascending
  if (filters?.sort === 'risk') {
    result.sort((a, b) => {
      const scoreA = a.trustScore?.score ?? 50;
      const scoreB = b.trustScore?.score ?? 50;
      return scoreA - scoreB;
    });
  }

  return result;
}

/**
 * Recomputes trust scores for all dealers.
 */
export async function recomputeAllScores(): Promise<void> {
  const dealers = await db.dealer.findMany({ select: { id: true } });

  for (const dealer of dealers) {
    try {
      await recomputeTrustScore(dealer.id);
    } catch {
      // Log but continue with other dealers
      console.error(`Failed to recompute trust score for dealer ${dealer.id}`);
    }
  }
}
