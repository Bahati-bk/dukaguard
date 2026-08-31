import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

export const runtime = 'nodejs';

export async function GET(request: NextRequest) {
  try {
    const products = await db.product.findMany({
      select: {
        id: true,
        productName: true,
        category: true,
        officialCodeScheme: true,
        brand: {
          select: {
            name: true,
          },
        },
        batches: {
          select: { id: true },
        },
        verifications: {
          select: { compositeScore: true, cvConfidenceScore: true, method: true, officialCodeResult: true },
        },
        reports: {
          select: { id: true },
        },
      },
      orderBy: { productName: 'asc' },
    });

    const result = products.map((p) => {
      const passCount = p.verifications.filter((v) => {
        if (v.method === 'composite' && v.compositeScore !== null) return v.compositeScore >= 50;
        if (v.method === 'cv_scan' && v.cvConfidenceScore !== null) return v.cvConfidenceScore >= 50;
        if (v.method === 'official_code') return v.officialCodeResult === 'valid';
        return false;
      }).length;

      const failCount = p.verifications.filter((v) => {
        if (v.method === 'composite' && v.compositeScore !== null) return v.compositeScore < 50;
        if (v.method === 'cv_scan' && v.cvConfidenceScore !== null) return v.cvConfidenceScore < 50;
        if (v.method === 'official_code') return v.officialCodeResult !== null && v.officialCodeResult !== 'valid';
        return false;
      }).length;

      return {
        id: p.id,
        productName: p.productName,
        category: p.category,
        officialCodeScheme: p.officialCodeScheme,
        brandName: p.brand?.name ?? null,
        batchCount: p.batches.length,
        passCount,
        failCount,
        reportCount: p.reports.length,
      };
    });

    return NextResponse.json(result);
  } catch (error) {
    console.error('Failed to fetch products:', error);
    return NextResponse.json({ error: 'Failed to fetch products' }, { status: 500 });
  }
}
