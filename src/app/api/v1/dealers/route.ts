import { NextRequest, NextResponse } from 'next/server';
import { getDealersWithScores } from '@/services/trust-score';

export const runtime = 'nodejs';

/**
 * GET /api/v1/dealers
 * Query params: district, min_score, sort ('risk'|'name')
 * Returns JSON array of dealers with trust scores and verification/report counts.
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = request.nextUrl;
    const district = searchParams.get('district') ?? undefined;
    const minScoreParam = searchParams.get('min_score');
    const sort = (searchParams.get('sort') as 'risk' | 'name' | null) ?? 'name';

    const minScore = minScoreParam ? parseFloat(minScoreParam) : undefined;

    const dealers = await getDealersWithScores({
      district,
      minScore: isNaN(minScore ?? NaN) ? undefined : minScore,
      sort,
    });

    return NextResponse.json(dealers);
  } catch (error) {
    console.error('Error fetching dealers:', error);
    return NextResponse.json(
      { error: 'Failed to fetch dealers' },
      { status: 500 },
    );
  }
}
