import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getBrandHeatmap } from '@/services/dashboard';

export const runtime = 'nodejs';

/**
 * GET /api/v1/brands/[id]/dashboard/heatmap
 * Query params: district
 * Returns district heatmap data for a brand with summary stats.
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const { searchParams } = request.nextUrl;
    const district = searchParams.get('district') ?? undefined;

    const [heatmap, productCount, batchCount] = await Promise.all([
      getBrandHeatmap(id, district),
      db.product.count({ where: { brandId: id } }),
      db.productBatch.count({
        where: { product: { brandId: id } },
      }),
    ]);

    return NextResponse.json({
      districts: heatmap,
      summary: { productCount, batchCount },
    });
  } catch (error) {
    console.error('Error fetching brand heatmap:', error);
    return NextResponse.json(
      { error: 'Failed to fetch heatmap data' },
      { status: 500 },
    );
  }
}
