import { NextRequest, NextResponse } from 'next/server';
import { getReports } from '@/services/report';

export const runtime = 'nodejs';

/**
 * GET /api/v1/reports
 * Query params: district, status, dealerId
 * Returns filtered reports with dealer and product info.
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = request.nextUrl;
    const district = searchParams.get('district') ?? undefined;
    const status = searchParams.get('status') ?? undefined;
    const dealerId = searchParams.get('dealerId') ?? undefined;

    const reports = await getReports({ district, status, dealerId });

    const result = reports.map((r) => ({
      id: r.id,
      failureType: r.failureType,
      description: r.description,
      status: r.status,
      imageUrl: r.imageUrl,
      latitude: r.latitude,
      longitude: r.longitude,
      createdAt: r.createdAt,
      dealer: r.dealer
        ? {
            id: r.dealer.id,
            shopName: r.dealer.shopName,
            district: r.dealer.district,
          }
        : null,
      product: r.product
        ? {
            id: r.product.id,
            productName: r.product.productName,
            category: r.product.category,
          }
        : null,
      user: r.user
        ? {
            id: r.user.id,
            phoneNumber: r.user.phoneNumber,
            role: r.user.role,
          }
        : null,
    }));

    return NextResponse.json(result);
  } catch (error) {
    console.error('Error fetching reports:', error);
    return NextResponse.json(
      { error: 'Failed to fetch reports' },
      { status: 500 },
    );
  }
}
