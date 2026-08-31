'use client';

import { useEffect, useState, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Package, Layers, AlertTriangle, Shield, Eye } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from '@/components/ui/table';
import { Skeleton } from '@/components/ui/skeleton';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { MarketIntelligence } from '@/components/charts/market-intelligence';
import { BrandDetailDialog } from '@/components/dashboard/brand-detail-dialog';

type Severity = 'critical' | 'high' | 'medium' | 'low';

interface HeatmapRow {
  district: string;
  reportCount: number;
  verificationPassRate: number;
  avgTrustScore: number;
}

interface AlertRow {
  productName: string;
  batchCode: string;
  district: string;
  count: number;
  severity: Severity;
}

// ── Helpers ────────────────────────────────────────────────────────────────

const fadeIn = { initial: { opacity: 0, y: 10 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.3 } };

function rateColor(rate: number): string {
  if (rate >= 70) return 'text-emerald-600 dark:text-emerald-400';
  if (rate >= 40) return 'text-amber-600 dark:text-amber-400';
  return 'text-red-600 dark:text-red-400';
}

function rateBarClass(rate: number): string {
  if (rate >= 70) return '[&>div]:bg-emerald-500';
  if (rate >= 40) return '[&>div]:bg-amber-500';
  return '[&>div]:bg-red-500';
}

function severityBadge(s: Severity) {
  const m: Record<Severity, string> = {
    critical: 'bg-red-100 text-red-700 border-red-200 dark:bg-red-950 dark:text-red-300 dark:border-red-800',
    high: 'bg-orange-100 text-orange-700 border-orange-200 dark:bg-orange-950 dark:text-orange-300 dark:border-orange-800',
    medium: 'bg-amber-100 text-amber-700 border-amber-200 dark:bg-amber-950 dark:text-amber-300 dark:border-amber-800',
    low: 'bg-yellow-100 text-yellow-700 border-yellow-200 dark:bg-yellow-950 dark:text-yellow-300 dark:border-yellow-800',
  };
  return <Badge className={m[s]}>{s[0].toUpperCase() + s.slice(1)}</Badge>;
}

function densityBar(reportCount: number, maxCount: number) {
  if (maxCount === 0) return <div className="h-2 w-0 rounded-full bg-emerald-500" />;
  const pct = Math.round((reportCount / maxCount) * 100);
  const color = pct > 70 ? 'bg-red-500' : pct > 40 ? 'bg-amber-500' : 'bg-emerald-500';
  return <div className="h-2 w-full rounded-full bg-muted overflow-hidden"><div className={`h-full rounded-full ${color}`} style={{ width: `${pct}%` }} /></div>;
}

// ── KPI Card ───────────────────────────────────────────────────────────────

function KpiCard({ icon: Icon, label, value, sub, accent }: {
  icon: React.ElementType; label: string; value: string | number; sub?: string;
  accent: 'emerald' | 'amber' | 'red';
}) {
  const bg = accent === 'emerald'
    ? 'bg-gradient-to-br from-emerald-50 to-teal-50 text-emerald-600 dark:from-emerald-950/50 dark:to-teal-950/50 dark:text-emerald-400'
    : accent === 'amber'
    ? 'bg-gradient-to-br from-amber-50 to-orange-50 text-amber-600 dark:from-amber-950/50 dark:to-orange-950/50 dark:text-amber-400'
    : 'bg-gradient-to-br from-red-50 to-rose-50 text-red-600 dark:from-red-950/50 dark:to-rose-950/50 dark:text-red-400';
  return (
    <Card className="card-hover p-5">
      <div className="flex items-start justify-between">
        <div className={`rounded-xl p-3 ${bg}`}><Icon className="h-5 w-5" /></div>
      </div>
      <div className="mt-3">
        <p className="text-4xl font-extrabold tracking-tighter tabular-nums kpi-value leading-none">{value}</p>
        <p className="mt-1.5 text-[0.65rem] font-semibold uppercase tracking-[0.08em] text-muted-foreground/60">{label}</p>
      </div>
      {sub && <p className="mt-2.5 text-xs text-muted-foreground border-t border-border/60 pt-2.5">{sub}</p>}
    </Card>
  );
}

function KpiSkeleton() {
  return (<Card className="p-4"><div className="flex items-center gap-3"><Skeleton className="h-10 w-10 rounded-lg" /><div><Skeleton className="h-8 w-16" /><Skeleton className="mt-1.5 h-4 w-24" /></div></div></Card>);
}

// ── Main Component ─────────────────────────────────────────────────────────

export function BrandDashboard() {
  const [selectedBrand, setSelectedBrand] = useState('all');
  const [brandOptions, setBrandOptions] = useState<{ id: string; name: string }[]>([{ id: 'all', name: 'All Brands (Overview)' }]);
  const [heatmap, setHeatmap] = useState<HeatmapRow[]>([]);
  const [alerts, setAlerts] = useState<AlertRow[]>([]);
  const [brandSummary, setBrandSummary] = useState({ productCount: 0, batchCount: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);

  const effectiveBrandId = selectedBrand === 'all' ? brandOptions[1]?.id ?? '' : selectedBrand;

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const brandId = effectiveBrandId;
      const [hmRes, alRes] = await Promise.all([
        fetch(`/api/v1/brands/${brandId}/dashboard/heatmap`),
        fetch(`/api/v1/brands/${brandId}/dashboard/alerts`),
      ]);
      if (!hmRes.ok || !alRes.ok) throw new Error('Failed to fetch dashboard data');
      const hm = await hmRes.json();
      const al = await alRes.json();
      setHeatmap(Array.isArray(hm.districts) ? hm.districts : Array.isArray(hm) ? hm : []);
      setAlerts(Array.isArray(al) ? al : []);
      if (hm.summary) setBrandSummary(hm.summary);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setLoading(false);
    }
  }, [effectiveBrandId]);

  useEffect(() => {
    fetch('/api/v1/brands').then(r => r.json()).then(data => {
      if (Array.isArray(data) && data.length > 0) {
        setBrandOptions([
          { id: 'all', name: 'All Brands (Overview)' },
          ...data.map((b: { id: string; name: string }) => ({ id: b.id, name: b.name })),
        ]);
      }
    }).catch(() => {});
  }, []);

  useEffect(() => {
    if (effectiveBrandId) fetchData();
  }, [fetchData, effectiveBrandId]);

  const maxReports = Math.max(...heatmap.map(h => h.reportCount), 0);
  const criticalCount = alerts.filter(a => a.severity === 'critical').length;
  const highCount = alerts.filter(a => a.severity === 'high').length;
  const avgPassRate = heatmap.length > 0
    ? Math.round(heatmap.reduce((sum, h) => sum + h.verificationPassRate, 0) / heatmap.length)
    : 0;

  if (error) {
    return (
      <motion.div {...fadeIn} className="space-y-6">
        <Card className="border-red-200 bg-red-50 dark:bg-red-950/20 p-6 text-center">
          <AlertTriangle className="mx-auto h-8 w-8 text-red-500" />
          <p className="mt-2 text-red-600 dark:text-red-400">{error}</p>
        </Card>
      </motion.div>
    );
  }

  return (
    <motion.div {...fadeIn} className="space-y-6">
      {/* Brand Selector */}
      <div className="flex items-center gap-3">
        <Select value={selectedBrand} onValueChange={setSelectedBrand}>
          <SelectTrigger className="w-[240px]"><SelectValue placeholder="Select brand" /></SelectTrigger>
          <SelectContent>{brandOptions.map(b => <SelectItem key={b.id} value={b.id}>{b.name}</SelectItem>)}</SelectContent>
        </Select>
        {selectedBrand !== 'all' && (
          <Button variant="outline" size="sm" className="gap-1.5" onClick={() => setDetailOpen(true)}><Eye className="h-3.5 w-3.5" />View Brand Details</Button>
        )}
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {loading ? Array.from({ length: 4 }).map((_, i) => <KpiSkeleton key={i} />) : (
          <>
            <KpiCard icon={Package} label="Products Monitored" value={brandSummary.productCount || '—'} accent="emerald" />
            <KpiCard icon={Layers} label="Batches Tracked" value={brandSummary.batchCount || '—'} accent="emerald" />
            <KpiCard
              icon={AlertTriangle} label="Active Alerts"
              value={alerts.length} accent="red"
              sub={criticalCount + highCount > 0 ? `${criticalCount} critical, ${highCount} high` : 'No critical alerts'}
            />
            <KpiCard
              icon={Shield} label="Avg Pass Rate"
              value={avgPassRate > 0 ? `${avgPassRate}%` : '—'}
              accent={avgPassRate >= 70 ? 'emerald' : avgPassRate >= 40 ? 'amber' : 'red'}
              sub={avgPassRate >= 70 ? 'Good' : avgPassRate >= 40 ? 'Needs attention' : 'Critical'}
            />
          </>
        )}
      </div>

      {/* Heatmap + Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* District Counterfeit Heatmap */}
        <Card>
          <CardHeader><CardTitle>District Counterfeit Heatmap</CardTitle><CardDescription>District-level report density and verification pass rates</CardDescription></CardHeader>
          <CardContent>
            {loading ? (
              <div className="space-y-3">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-8 w-full" />)}</div>
            ) : heatmap.length === 0 ? (
              <p className="text-center text-muted-foreground py-8">No district data available</p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>District</TableHead>
                    <TableHead className="text-right">Reports</TableHead>
                    <TableHead>Pass Rate</TableHead>
                    <TableHead className="w-28">Density</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {[...heatmap].sort((a, b) => b.reportCount - a.reportCount).map(row => (
                    <TableRow key={row.district} className="data-table-row">
                      <TableCell className="font-medium">{row.district}</TableCell>
                      <TableCell className={`text-right font-semibold ${row.reportCount > 3 ? 'text-red-600 dark:text-red-400' : row.reportCount > 1 ? 'text-amber-600 dark:text-amber-400' : ''}`}>{row.reportCount}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2 min-w-[120px]">
                          <Progress value={row.verificationPassRate} className={`h-2 w-16 ${rateBarClass(row.verificationPassRate)}`} />
                          <span className={`text-xs font-medium ${rateColor(row.verificationPassRate)}`}>{Math.round(row.verificationPassRate)}%</span>
                        </div>
                      </TableCell>
                      <TableCell>{densityBar(row.reportCount, maxReports)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        {/* Batch Fraud Alerts */}
        <Card>
          <CardHeader><CardTitle>Batch Fraud Alerts</CardTitle><CardDescription>Batches flagged by counterfeit report volume</CardDescription></CardHeader>
          <CardContent>
            {loading ? (
              <div className="space-y-3">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-16 w-full" />)}</div>
            ) : alerts.length === 0 ? (
              <p className="text-center text-muted-foreground py-8">No active alerts</p>
            ) : (
              <div className="space-y-2 max-h-96 overflow-y-auto">
                {alerts.map((a, i) => (
                  <div
                    key={`${a.batchCode}-${i}`}
                    className={`card-hover rounded-lg border-l-4 p-3 ${
                      a.severity === 'critical' ? 'border-l-red-500 bg-red-50 dark:bg-red-950/30'
                      : a.severity === 'high' ? 'border-l-orange-500 bg-orange-50 dark:bg-orange-950/30'
                      : a.severity === 'medium' ? 'border-l-amber-500 bg-amber-50 dark:bg-amber-950/30'
                      : 'border-l-transparent'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium text-sm truncate">{a.productName}</span>
                      {severityBadge(a.severity)}
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                      <span className="font-mono">{a.batchCode}</span>
                      <span>{a.district}</span>
                      <span className={a.count > 3 ? 'text-red-600 dark:text-red-400 font-semibold' : ''}>{a.count} reports</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <MarketIntelligence />
      <BrandDetailDialog brandId={effectiveBrandId} open={detailOpen} onOpenChange={setDetailOpen} />
    </motion.div>
  );
}
