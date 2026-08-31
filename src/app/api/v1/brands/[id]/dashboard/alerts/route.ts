import { NextRequest, NextResponse } from 'next/server';
import { getBrandAlerts } from '@/services/dashboard';

export const runtime = 'nodejs';

/**
 * GET /api/v1/brands/[id]/dashboard/alerts
 * Returns batch-level fraud alerts for a brand.
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;

    const alerts = await getBrandAlerts(id);

    return NextResponse.json(alerts);
  } catch (error) {
    console.error('Error fetching brand alerts:', error);
    return NextResponse.json(
      { error: 'Failed to fetch brand alerts' },
      { status: 500 },
    );
  }
}
