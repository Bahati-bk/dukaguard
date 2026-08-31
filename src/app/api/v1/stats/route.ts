import { NextResponse } from 'next/server';
import { getPlatformStats } from '@/services/dashboard';

export const runtime = 'nodejs';

/**
 * GET /api/v1/stats
 * Returns overall platform statistics for the dashboard home page.
 */
export async function GET() {
  try {
    const stats = await getPlatformStats();
    return NextResponse.json(stats);
  } catch (error) {
    console.error('Error fetching platform stats:', error);
    return NextResponse.json(
      { error: 'Failed to fetch platform stats' },
      { status: 500 },
    );
  }
}
