import { NextRequest, NextResponse } from 'next/server';
import { getVerifications, getVerificationStats } from '@/services/verification';
import type { VerificationMethod } from '@/types';

export const runtime = 'nodejs';

/**
 * GET /api/v1/verifications
 * Query params: dealerId, method
 * Returns verifications with basic stats.
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = request.nextUrl;
    const dealerId = searchParams.get('dealerId') ?? undefined;
    const methodParam = searchParams.get('method') ?? undefined;

    const method = methodParam as VerificationMethod | undefined;

    const verifications = await getVerifications({ dealerId, method });
    const stats = await getVerificationStats();

    const result = verifications.map((v) => ({
      id: v.id,
      method: v.method,
      cvConfidenceScore: v.cvConfidenceScore,
      officialCodeResult: v.officialCodeResult,
      compositeScore: v.compositeScore,
      createdAt: v.createdAt,
      dealer: v.dealer
        ? {
            id: v.dealer.id,
            shopName: v.dealer.shopName,
            district: v.dealer.district,
          }
        : null,
      product: v.product
        ? {
            id: v.product.id,
            productName: v.product.productName,
            category: v.product.category,
          }
        : null,
      batch: v.batch
        ? {
            id: v.batch.id,
            batchCode: v.batch.batchCode,
            isRecalled: v.batch.isRecalled,
          }
        : null,
    }));

    return NextResponse.json({
      verifications: result,
      stats,
    });
  } catch (error) {
    console.error('Error fetching verifications:', error);
    return NextResponse.json(
      { error: 'Failed to fetch verifications' },
      { status: 500 },
    );
  }
}
