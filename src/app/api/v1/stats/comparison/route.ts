import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export const runtime = 'nodejs';

function isPass(v: { method: string; cvConfidenceScore: number | null; officialCodeResult: string | null; compositeScore: number | null }): boolean {
  if (v.method === 'official_code') return v.officialCodeResult === 'valid';
  const score = v.method === 'composite' ? v.compositeScore : v.cvConfidenceScore;
  return (score ?? 0) >= 50;
}

export async function GET() {
  try {
    const [verifications, reports] = await Promise.all([
      db.verification.findMany({ orderBy: { createdAt: 'asc' } }),
      db.report.findMany({ orderBy: { createdAt: 'asc' } }),
    ]);

    if (verifications.length === 0) {
      return NextResponse.json({ current: { total: 0, passRate: 0, avgScore: 0, reports: 0 }, previous: { total: 0, passRate: 0, avgScore: 0, reports: 0 }, changes: { verifications: '+0%', passRate: '+0pp', avgScore: '+0', reports: '+0%' } });
    }

    const mid = Math.ceil(verifications.length / 2);
    const vPrev = verifications.slice(0, mid);
    const vCurr = verifications.slice(mid);

    const splitTime = vCurr[0]?.createdAt ?? new Date();
    const rPrev = reports.filter((r) => r.createdAt < splitTime);
    const rCurr = reports.filter((r) => r.createdAt >= splitTime);

    const calcVerif = (list: typeof verifications) => {
      const total = list.length;
      const passed = list.filter(isPass).length;
      const passRate = total > 0 ? Math.round((passed / total) * 1000) / 10 : 0;
      const scores = list.map((v) => v.compositeScore ?? v.cvConfidenceScore).filter((s): s is number => s !== null);
      const avgScore = scores.length > 0 ? Math.round((scores.reduce((a, b) => a + b, 0) / scores.length) * 10) / 10 : 0;
      return { total, passRate, avgScore };
    };

    const prev = { ...calcVerif(vPrev), reports: rPrev.length };
    const curr = { ...calcVerif(vCurr), reports: rCurr.length };

    const pctChange = (a: number, b: number) => {
      if (b === 0) return a > 0 ? '+100%' : '+0%';
      const v = Math.round(((a - b) / b) * 1000) / 10;
      return `${v >= 0 ? '+' : ''}${v}%`;
    };

    return NextResponse.json({
      current: curr,
      previous: prev,
      changes: {
        verifications: pctChange(curr.total, prev.total),
        passRate: `${curr.passRate - prev.passRate >= 0 ? '+' : ''}${Math.round((curr.passRate - prev.passRate) * 10) / 10}pp`,
        avgScore: `${curr.avgScore - prev.avgScore >= 0 ? '+' : ''}${Math.round((curr.avgScore - prev.avgScore) * 10) / 10}`,
        reports: pctChange(curr.reports, prev.reports),
      },
    });
  } catch (error) {
    console.error('Stats comparison error:', error);
    return NextResponse.json({ error: 'Failed to compute comparison' }, { status: 500 });
  }
}
