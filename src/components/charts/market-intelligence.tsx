'use client';

import { useEffect, useState } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Skeleton } from '@/components/ui/skeleton';

interface ReportRow {
  id: string;
  product: { productName: string } | null;
  dealer: { district: string } | null;
}

interface VerificationRow {
  id: string;
  method: 'cv_scan' | 'official_code' | 'composite';
  cvConfidenceScore: number | null;
  officialCodeResult: string | null;
  compositeScore: number | null;
}
function topN<T extends string>(map: Record<string, number>, n: number): { label: T; count: number }[] {
  return Object.entries(map)
    .sort(([, a], [, b]) => b - a)
    .slice(0, n)
    .map(([label, count]) => ({ label: label as T, count }));
}

function rankBadge(rank: number) {
  const colors = ['bg-red-500', 'bg-amber-500', 'bg-yellow-600'];
  return (
    <span className={`inline-flex items-center justify-center h-6 w-6 rounded-full text-white text-xs font-bold ${colors[rank - 1] ?? 'bg-muted text-muted-foreground'}`}>
      {rank}
    </span>
  );
}

function riskColor(count: number, max: number): string {
  if (max === 0) return 'bg-emerald-500';
  const pct = (count / max) * 100;
  if (pct > 66) return 'bg-red-500';
  if (pct > 33) return 'bg-amber-500';
  return 'bg-emerald-500';
}

function methodLabel(m: string): string {
  if (m === 'cv_scan') return 'CV Scan';
  if (m === 'official_code') return 'Official Code';
  return 'Composite';
}

function passRateColor(rate: number): string {
  if (rate >= 70) return '[&>div]:bg-emerald-500';
  if (rate >= 40) return '[&>div]:bg-amber-500';
  return '[&>div]:bg-red-500';
}

export function MarketIntelligence() {
  const [topProducts, setTopProducts] = useState<{ label: string; count: number }[]>([]);
  const [topDistricts, setTopDistricts] = useState<{ label: string; count: number }[]>([]);
  const [passRates, setPassRates] = useState<{ method: string; rate: number; total: number }[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const [repRes, verRes] = await Promise.all([
          fetch('/api/v1/reports'),
          fetch('/api/v1/verifications'),
        ]);
        if (!repRes.ok || !verRes.ok) throw new Error('Failed to fetch market data');
        const reports: ReportRow[] = await repRes.json();
        const verData = await verRes.json();
        const verifications: VerificationRow[] = Array.isArray(verData) ? verData : verData.verifications ?? [];
        const prodMap: Record<string, number> = {};
        for (const r of reports) {
          const name = r.product?.productName ?? 'Unknown';
          prodMap[name] = (prodMap[name] || 0) + 1;
        }
        setTopProducts(topN(prodMap, 3));

        const distMap: Record<string, number> = {};
        for (const r of reports) {
          const d = r.dealer?.district ?? 'Unknown';
          distMap[d] = (distMap[d] || 0) + 1;
        }
        setTopDistricts(topN(distMap, 3));

        const groups: Record<string, { pass: number; total: number }> = { cv_scan: { pass: 0, total: 0 }, official_code: { pass: 0, total: 0 }, composite: { pass: 0, total: 0 } };
        for (const v of verifications) {
          const g = groups[v.method];
          if (!g) continue;
          g.total++;
          if (v.method === 'cv_scan' && (v.cvConfidenceScore ?? 0) >= 50) g.pass++;
          else if (v.method === 'official_code' && v.officialCodeResult === 'valid') g.pass++;
          else if (v.method === 'composite' && (v.compositeScore ?? 0) >= 50) g.pass++;
        }
        setPassRates(
          Object.entries(groups)
            .filter(([, g]) => g.total > 0)
            .map(([m, g]) => ({ method: m, rate: Math.round((g.pass / g.total) * 100), total: g.total })),
        );
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unknown error');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (error) {
    return (
      <Card className="border-red-200 dark:border-red-800 p-6 text-center">
        <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
      </Card>
    );
  }

  const maxProd = Math.max(...topProducts.map((p) => p.count), 1);
  const maxDist = Math.max(...topDistricts.map((d) => d.count), 1);

  return (
    <Card>
      <CardHeader><CardTitle>Market Intelligence</CardTitle></CardHeader>
      <CardContent>
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-40 w-full" />)}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <h4 className="text-sm font-medium text-muted-foreground mb-3">Top Counterfeited Products</h4>
              {topProducts.length === 0 ? (
                <p className="text-xs text-muted-foreground">No product reports</p>
              ) : (
                <div className="space-y-2.5">
                  {topProducts.map((p) => (
                    <div key={p.label}>
                      <div className="flex items-center justify-between text-xs mb-1">
                        <span className="truncate font-medium max-w-[140px]">{p.label}</span>
                        <span className="text-muted-foreground">{p.count}</span>
                      </div>
                      <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
                        <div className={`h-full rounded-full ${riskColor(p.count, maxProd)}`} style={{ width: `${(p.count / maxProd) * 100}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div>
              <h4 className="text-sm font-medium text-muted-foreground mb-3">District Risk Ranking</h4>
              {topDistricts.length === 0 ? (
                <p className="text-xs text-muted-foreground">No district data</p>
              ) : (
                <div className="space-y-2.5">
                  {topDistricts.map((d, i) => (
                    <div key={d.label} className="flex items-center gap-2.5">
                      {rankBadge(i + 1)}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between text-xs mb-1">
                          <span className="truncate font-medium">{d.label}</span>
                          <span className="text-muted-foreground">{d.count}</span>
                        </div>
                        <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
                          <div className={`h-full rounded-full ${riskColor(d.count, maxDist)}`} style={{ width: `${(d.count / maxDist) * 100}%` }} />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div>
              <h4 className="text-sm font-medium text-muted-foreground mb-3">Pass Rate by Method</h4>
              {passRates.length === 0 ? (
                <p className="text-xs text-muted-foreground">No verification data</p>
              ) : (
                <div className="space-y-2.5">
                  {passRates.map((p) => (
                    <div key={p.method}>
                      <div className="flex items-center justify-between text-xs mb-1">
                        <span className="font-medium">{methodLabel(p.method)}</span>
                        <span className="text-muted-foreground">{p.rate}% ({p.total})</span>
                      </div>
                      <Progress value={p.rate} className={`h-2 ${passRateColor(p.rate)}`} />
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
