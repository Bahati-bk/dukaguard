import { NextRequest, NextResponse } from 'next/server';
import { getTrustScore } from '@/services/trust-score';

export const runtime = 'nodejs';

/**
 * GET /api/v1/dealers/[id]/trust-score
 * Returns a dealer's trust score with full contributing factors (parsed JSON).
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;

    const trustScore = await getTrustScore(id);

    if (!trustScore) {
      return NextResponse.json(
        { error: 'Trust score not found for this dealer' },
        { status: 404 },
      );
    }

    // Parse contributing factors JSON
    let contributingFactors = {};
    try {
      contributingFactors = JSON.parse(trustScore.contributingFactors);
    } catch {
      // If parsing fails, return empty object
    }

    return NextResponse.json({
      id: trustScore.id,
      dealerId: trustScore.dealerId,
      score: trustScore.score,
      verificationPassRate: trustScore.verificationPassRate,
      reportDensity: trustScore.reportDensity,
      lastRecomputedAt: trustScore.lastRecomputedAt,
      contributingFactors,
      dealer: {
        id: trustScore.dealer.id,
        shopName: trustScore.dealer.shopName,
        district: trustScore.dealer.district,
      },
    });
  } catch (error) {
    console.error('Error fetching trust score:', error);
    return NextResponse.json(
      { error: 'Failed to fetch trust score' },
      { status: 500 },
    );
  }
}
