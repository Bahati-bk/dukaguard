import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

export const runtime = 'nodejs';

function isPass(v: { method: string; cvConfidenceScore: number | null; officialCodeResult: string | null; compositeScore: number | null }) {
  if (v.method === 'cv_scan') return (v.cvConfidenceScore ?? 0) >= 50;
  if (v.method === 'official_code') return v.officialCodeResult === 'valid';
  if (v.method === 'composite') return (v.compositeScore ?? 0) >= 50;
  return false;
}

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;

  try {
    const brand = await db.brand.findUnique({
      where: { id },
      include: {
        contactUser: { select: { district: true } },
        products: {
          include: {
            batches: { select: { id: true, isRecalled: true, verifications: {
              select: { method: true, cvConfidenceScore: true, officialCodeResult: true, compositeScore: true },
            }}},
            verifications: {
              select: { method: true, cvConfidenceScore: true, officialCodeResult: true, compositeScore: true },
            },
          },
        },
      },
    });

    if (!brand) return NextResponse.json({ error: 'Brand not found' }, { status: 404 });

    const products = brand.products.map(p => {
      const allVerifications = [...p.verifications, ...p.batches.flatMap(b => b.verifications)];
      const passCount = allVerifications.filter(isPass).length;
      const total = allVerifications.length;
      const recalledBatches = p.batches.filter(b => b.isRecalled).length;
      return {
        id: p.id,
        productName: p.productName,
        category: p.category,
        registrationNumber: p.officialCodeScheme ?? '',
        batchCount: p.batches.length,
        totalVerifications: total,
        passRate: total > 0 ? Math.round((passCount / total) * 1000) / 10 : 0,
        recalledBatches,
      };
    });

    const summary = {
      totalProducts: products.length,
      totalBatches: products.reduce((s, p) => s + p.batchCount, 0),
      avgPassRate: products.length > 0
        ? Math.round((products.reduce((s, p) => s + p.passRate, 0) / products.length) * 10) / 10 : 0,
      totalVerifications: products.reduce((s, p) => s + p.totalVerifications, 0),
      recalledBatches: products.reduce((s, p) => s + p.recalledBatches, 0),
    };

    return NextResponse.json({
      brand: { id: brand.id, name: brand.name, country: 'Uganda' },
      products,
      summary,
    });
  } catch (error) {
    console.error('Failed to fetch brand detail:', error);
    return NextResponse.json({ error: 'Failed to fetch brand detail' }, { status: 500 });
  }
}
