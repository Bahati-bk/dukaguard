import { NextRequest, NextResponse } from 'next/server';
import { getRegulatorRiskQueue } from '@/services/dashboard';

export const runtime = 'nodejs';

/**
 * GET /api/v1/regulator/risk-queue
 * Query params: district, limit
 * Returns risk-ranked dealer list for inspection prioritization.
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = request.nextUrl;
    const district = searchParams.get('district') ?? undefined;
    const limitParam = searchParams.get('limit');
    const limit = limitParam ? parseInt(limitParam, 10) : 20;

    const queue = await getRegulatorRiskQueue(district, isNaN(limit) ? 20 : limit);

    return NextResponse.json(queue);
  } catch (error) {
    console.error('Error fetching regulator risk queue:', error);
    return NextResponse.json(
      { error: 'Failed to fetch risk queue' },
      { status: 500 },
    );
  }
}
