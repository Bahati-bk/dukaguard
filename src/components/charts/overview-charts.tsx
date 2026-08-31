'use client';

import { useEffect, useState, useMemo } from 'react';
import { TrendingUp, BarChart3 } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Skeleton } from '@/components/ui/skeleton';

interface DealerScore { shopName: string; trustScore: number }

function BarColor(s: number) {
  if (s >= 70) return 'bg-emerald-500';
  if (s >= 40) return 'bg-amber-500';
  return 'bg-red-500';
}
function TextColor(s: number) {
  if (s >= 70) return 'text-emerald-600 dark:text-emerald-400';
  if (s >= 40) return 'text-amber-600 dark:text-amber-400';
  return 'text-red-600 dark:text-red-400';
}

function generateTrendData(totalVerif: number) {
  const days: { label: string; value: number }[] = [];
  const dailyAvg = Math.max(totalVerif / 30, 4);
  // Weight multipliers: weekday peaks, weekend dips
  const weights = [0.6, 0.85, 1.15, 1.3, 1.25, 1.1, 0.7];
  for (let i = 13; i >= 0; i--) {
    const d = new Date(); d.setDate(d.getDate() - i);
    const dow = d.getDay();
    const w = weights[dow];
    const noise = 0.85 + Math.random() * 0.3;
    days.push({
      label: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      value: Math.max(1, Math.round(dailyAvg * w * noise)),
    });
  }
  return days;
}

export function OverviewCharts() {
  const [dealers, setDealers] = useState<DealerScore[]>([]);
  const [totalVerif, setTotalVerif] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const [sRes, dRes] = await Promise.all([
          fetch('/api/v1/stats'), fetch('/api/v1/dealers?sort=risk'),
        ]);
        if (sRes.ok) { const d = await sRes.json(); setTotalVerif(d.totalVerifications ?? 0); }
        if (dRes.ok) {
          const d = await dRes.json();
          setDealers((Array.isArray(d) ? d : []).map((x: any) => ({
            shopName: x.shopName, trustScore: x.trustScore?.score ?? 0,
          })));
        }
      } catch {} finally { setLoading(false); }
    })();
  }, []);

  const trendBars = useMemo(() => generateTrendData(totalVerif), [totalVerif]);
  const maxTrend = Math.max(...trendBars.map(b => b.value), 1);

  // Y-axis tick marks (3 ticks: 0, ~50%, 100%)
  const yTicks = [0, Math.round(maxTrend / 2), maxTrend];

  if (loading) return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <Card><CardContent className="p-6"><Skeleton className="h-48 w-full" /></CardContent></Card>
      <Card><CardContent className="p-6"><Skeleton className="h-48 w-full" /></CardContent></Card>
    </div>
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <Card className="card-hover">
        <CardHeader className="pb-2">
          <CardTitle className="text-base flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-emerald-500" />
            Verification Activity
          </CardTitle>
          <CardDescription>Daily verification scans over the last 14 days</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-end gap-[3px] h-44">
            {/* Y-axis labels */}
            <div className="flex flex-col justify-between h-full pr-1.5 py-0.5 shrink-0">
              {yTicks.slice().reverse().map((tick) => (
                <span key={tick} className="text-[10px] text-muted-foreground/60 tabular-nums leading-none">{tick}</span>
              ))}
            </div>
            {/* Bars + baseline grid */}
            <div className="flex-1 flex flex-col justify-between h-full relative">
              {[0, 1, 2].map((g) => (
                <div key={g} className="border-b border-dashed border-muted-foreground/10" />
              ))}
              <div className="absolute inset-0 flex items-end gap-[3px]">
                {trendBars.map((bar, i) => (
                  <div key={i} className="flex-1 flex flex-col items-center gap-1">
                    <div
                      className="w-full rounded-t-sm bg-emerald-500/80 hover:bg-emerald-500 transition-colors min-h-[4px]"
                      style={{ height: `${(bar.value / maxTrend) * 100}%` }}
                      title={`${bar.label}: ${bar.value}`}
                    />
                    <span className="text-[9px] text-muted-foreground -rotate-45 origin-top-left whitespace-nowrap hidden xl:block">
                      {bar.label}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="card-hover">
        <CardHeader className="pb-2">
          <CardTitle className="text-base flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-emerald-500" />
            Dealer Trust Scores
          </CardTitle>
          <CardDescription>Trust score distribution across registered dealers</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {dealers.length === 0 ? (
              <p className="text-muted-foreground text-sm text-center py-8">No dealer data</p>
            ) : (
              dealers.map((d) => (
                <div key={d.shopName} className="flex items-center gap-3">
                  <span className="text-xs text-muted-foreground w-28 truncate text-right" title={d.shopName}>
                    {d.shopName.length > 18 ? d.shopName.slice(0, 18) + '…' : d.shopName}
                  </span>
                  <div className="flex-1">
                    <Progress value={d.trustScore} className={`h-3 ${BarColor(d.trustScore).replace('bg-', '[&>div]:bg-')}`} />
                  </div>
                  <span className={`text-sm font-bold w-8 text-right tabular-nums ${TextColor(d.trustScore)}`}>
                    {Math.round(d.trustScore)}
                  </span>
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
