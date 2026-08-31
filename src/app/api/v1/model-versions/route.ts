import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET() {
  try {
    const versions = await db.modelVersion.findMany({
      orderBy: { releasedAt: 'desc' },
    });
    // Get verification stats per version category
    const stats: Record<string, { total: number; passCount: number }> = {};
    const verifs = await db.verification.findMany({
      where: { method: 'cv_scan', cvConfidenceScore: { not: null } },
      select: { cvConfidenceScore: true },
    });
    for (const v of verifs) {
      const score = v.cvConfidenceScore ?? 0;
      const key = score >= 50 ? 'pass' : 'fail';
      if (!stats['cv_scan']) stats['cv_scan'] = { total: 0, passCount: 0 };
      stats['cv_scan'].total++;
      if (key === 'pass') stats['cv_scan'].passCount++;
    }
    const cvPassRate = stats['cv_scan']?.total
      ? Math.round((stats['cv_scan'].passCount / stats['cv_scan'].total) * 1000) / 10
      : 0;
    return NextResponse.json({ versions, cvPassRate, totalCvVerifications: stats['cv_scan']?.total ?? 0 });
  } catch (err) {
    return NextResponse.json({ error: 'Failed to fetch model versions' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { versionTag, category, fileUrl, signatureHash, activate } = body;
    if (!versionTag || !category) {
      return NextResponse.json({ error: 'versionTag and category are required' }, { status: 400 });
    }
    if (activate) {
      await db.modelVersion.updateMany({ where: { category }, data: { isActive: false } });
    }
    const version = await db.modelVersion.create({
      data: { versionTag, category, fileUrl: fileUrl || null, signatureHash: signatureHash || null, isActive: activate ?? false },
    });
    return NextResponse.json({ version }, { status: 201 });
  } catch (err) {
    return NextResponse.json({ error: 'Failed to create model version' }, { status: 500 });
  }
}
