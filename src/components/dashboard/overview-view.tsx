'use client';

import { useEffect, useState, useCallback } from 'react';
import { motion } from 'framer-motion';
import { formatDistanceToNow } from 'date-fns';
import {
  ScanLine,
  Store,
  AlertTriangle,
  Shield,
  TrendingUp,
  TrendingDown,
  MapPin,
  CheckCircle,
  XCircle,
} from 'lucide-react';

import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from '@/components/ui/table';
import { Skeleton } from '@/components/ui/skeleton';
import { Separator } from '@/components/ui/separator';
import { Tooltip, TooltipTrigger, TooltipContent } from '@/components/ui/tooltip';
import { OverviewCharts } from '@/components/charts/overview-charts';
import { TableSearchBar } from '@/components/shared/table-search-bar';
import { ActivityTimeline } from '@/components/dashboard/activity-timeline';
import { WelcomeBanner } from '@/components/dashboard/welcome-banner';
import { useDashboardStore } from '@/lib/store';

// ── API Response Types ──────────────────────────────────────────────────────

interface VerificationRow {
  id: string;
  method: 'cv_scan' | 'official_code' | 'composite';
  cvConfidenceScore: number | null;
  officialCodeResult: string | null;
  compositeScore: number | null;
  createdAt: string;
  dealer: { id: string; shopName: string; district: string } | null;
  product: { id: string; productName: string; category: string } | null;
  batch: { id: string; batchCode: string; isRecalled: boolean } | null;
}

interface ReportRow {
  id: string;
  failureType: string;
  description: string;
  status: string;
  createdAt: string;
  dealer: { id: string; shopName: string; district: string } | null;
  product: { id: string; productName: string; category: string } | null;
}

interface DealerRow {
  id: string;
  shopName: string;
  district: string;
  trustScore: { score: number; verificationPassRate: number; reportDensity: number; lastRecomputedAt: string } | null;
  verificationCount: number;
  reportCount: number;
}

interface PlatformStats {
  totalUsers: number;
  totalDealers: number;
  totalVerifications: number;
  totalReports: number;
  avgTrustScore: number;
  topRiskDistricts: { district: string; avgScore: number }[];
}

// ── Helpers ──────────────────────────────────────────────────────────────────

function scoreColor(score: number): string {
  if (score >= 70) return 'text-emerald-600 dark:text-emerald-400';
  if (score >= 40) return 'text-amber-600 dark:text-amber-400';
  return 'text-amber-600 dark:text-amber-400';
}

function scoreBarColor(score: number): string {
  if (score >= 70) return '[&>div]:bg-emerald-500';
  if (score >= 40) return '[&>div]:bg-amber-500';
  return '[&>div]:bg-red-500';
}

function riskDotColor(score: number): string {
  if (score >= 70) return 'bg-emerald-500';
  if (score >= 40) return 'bg-amber-500';
  return 'bg-red-500';
}

function riskLabel(score: number): string {
  if (score >= 70) return 'Low';
  if (score >= 40) return 'Medium';
  return 'High';
}

function methodBadge(method: string) {
  switch (method) {
    case 'cv_scan':
      return <Badge className="bg-emerald-100 text-emerald-700 border-emerald-200 dark:bg-emerald-950 dark:text-emerald-300 dark:border-emerald-800">CV Scan</Badge>;
    case 'official_code':
      return <Badge className="bg-amber-100 text-amber-700 border-amber-200 dark:bg-amber-950 dark:text-amber-300 dark:border-amber-800">Code Lookup</Badge>;
    case 'composite':
      return <Badge className="bg-purple-100 text-purple-700 border-purple-200 dark:bg-purple-950 dark:text-purple-300 dark:border-purple-800">Composite</Badge>;
    default:
      return <Badge variant="secondary">{method}</Badge>;
  }
}

function statusBadge(status: string) {
  switch (status) {
    case 'open':
      return <Badge className="bg-red-100 text-red-700 border-red-200 dark:bg-red-950 dark:text-red-300 dark:border-red-800">Open</Badge>;
    case 'under_review':
      return <Badge className="bg-amber-100 text-amber-700 border-amber-200 dark:bg-amber-950 dark:text-amber-300 dark:border-amber-800">Under Review</Badge>;
    case 'confirmed':
      return <Badge className="bg-red-100 text-red-800 border-red-300 dark:bg-red-950 dark:text-red-200 dark:border-red-800 font-semibold">Confirmed</Badge>;
    case 'dismissed':
      return <Badge className="bg-gray-100 text-gray-600 border-gray-200 dark:bg-gray-800 dark:text-gray-400 dark:border-gray-700">Dismissed</Badge>;
    default:
      return <Badge variant="secondary">{status}</Badge>;
  }
}

function failureTypeLabel(ft: string) {
  return ft.replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase());
}

function getVerificationScore(v: VerificationRow): number | null {
  if (v.method === 'cv_scan') return v.cvConfidenceScore;
  if (v.method === 'composite') return v.compositeScore;
  return v.officialCodeResult === 'valid' ? 100 : v.officialCodeResult === 'invalid' ? 0 : null;
}

function getVerificationResult(v: VerificationRow): 'Pass' | 'Fail' | 'Pending' {
  const score = getVerificationScore(v);
  if (score === null || score === undefined) return 'Pending';
  return score >= 50 ? 'Pass' : 'Fail';
}

// ── Animation Variants ──────────────────────────────────────────────────────

const fadeIn = {
  initial: { opacity: 0, y: 10 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.3 },
};

const staggerContainer = {
  animate: { transition: { staggerChildren: 0.06 } },
};

// ── Sub-Components ───────────────────────────────────────────────────────────

function KpiCard({
  icon: Icon,
  label,
  value,
  trend,
  trendLabel,
  accent,
}: {
  icon: React.ElementType;
  label: string;
  value: string | number;
  trend?: 'up' | 'down';
  trendLabel?: string;
  accent: 'emerald' | 'amber' | 'red' | 'dynamic';
}) {
  const numVal = Number(value) || 0;

  const iconBg = accent === 'emerald'
    ? 'bg-gradient-to-br from-emerald-50 to-teal-50 text-emerald-600 dark:from-emerald-950/50 dark:to-teal-950/50 dark:text-emerald-400'
    : accent === 'amber'
    ? 'bg-gradient-to-br from-amber-50 to-orange-50 text-amber-600 dark:from-amber-950/50 dark:to-orange-950/50 dark:text-amber-400'
    : accent === 'red'
    ? 'bg-gradient-to-br from-red-50 to-rose-50 text-red-600 dark:from-red-950/50 dark:to-rose-950/50 dark:text-red-400'
    : numVal >= 70
      ? 'bg-gradient-to-br from-emerald-50 to-teal-50 text-emerald-600 dark:from-emerald-950/50 dark:to-teal-950/50 dark:text-emerald-400'
      : numVal >= 40
        ? 'bg-gradient-to-br from-amber-50 to-orange-50 text-amber-600 dark:from-amber-950/50 dark:to-orange-950/50 dark:text-amber-400'
        : 'bg-gradient-to-br from-red-50 to-rose-50 text-red-400 dark:from-red-950/50 dark:to-rose-950/50 dark:text-red-400';

  const borderAccent = accent === 'emerald'
    ? 'border-b-2 border-emerald-200 dark:border-emerald-800'
    : accent === 'amber'
    ? 'border-b-2 border-amber-200 dark:border-amber-800'
    : accent === 'red'
    ? 'border-b-2 border-red-200 dark:border-red-800'
    : numVal >= 70
      ? 'border-b-2 border-emerald-200 dark:border-emerald-800'
      : numVal >= 40
        ? 'border-b-2 border-amber-200 dark:border-amber-800'
        : 'border-b-2 border-red-200 dark:border-red-800';

  const valueColor = accent === 'dynamic'
    ? scoreColor(numVal)
    : 'text-foreground';

  return (
    <motion.div {...fadeIn}>
      <Card className={`group card-hover p-6 ${borderAccent} transition-shadow hover:shadow-md`}>
        <div className="flex items-start justify-between">
          <div className={`rounded-xl p-3 ${iconBg}`}>
            <Icon className="h-5 w-5" />
          </div>
          {trend && trendLabel && (
            <div className={`flex items-center gap-1.5 text-xs font-semibold rounded-full px-2.5 py-1 ${
              trend === 'up'
                ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                : 'bg-red-50 text-red-700 dark:bg-red-950/50 dark:text-red-300'
            }`}>
              {trend === 'up' ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
              <span>{trendLabel}</span>
            </div>
          )}
        </div>
        <div className="mt-4">
          <p className={`text-5xl font-extrabold tracking-tighter tabular-nums kpi-value leading-none ${valueColor}`}>{value}</p>
          <p className="mt-1.5 text-[0.65rem] font-semibold uppercase tracking-[0.08em] text-muted-foreground/60">{label}</p>
        </div>
      </Card>
    </motion.div>
  );
}

function KpiSkeleton() {
  return (
    <Card className="p-5">
      <div className="flex items-start justify-between">
        <Skeleton className="h-10 w-10 rounded-lg" />
        <Skeleton className="h-4 w-14" />
      </div>
      <div className="mt-3">
        <Skeleton className="h-10 w-20" />
        <Skeleton className="mt-1 h-3 w-28" />
      </div>
    </Card>
  );
}

function VerificationScoreBar({ score }: { score: number | null }) {
  if (score === null || score === undefined) {
    return <span className="text-muted-foreground text-xs">—</span>;
  }
  return (
    <div className="flex items-center gap-2 min-w-[100px]">
      <Progress value={score} className={`h-2 w-16 ${scoreBarColor(score)}`} />
      <span className={`text-xs font-medium ${scoreColor(score)}`}>{Math.round(score)}</span>
    </div>
  );
}

// ── Main Component ───────────────────────────────────────────────────────────

export function OverviewView() {
  const { setSelectedDistrict, setActiveView } = useDashboardStore();
  const [stats, setStats] = useState<PlatformStats | null>(null);
  const [verifications, setVerifications] = useState<VerificationRow[]>([]);
  const [reports, setReports] = useState<ReportRow[]>([]);
  const [dealers, setDealers] = useState<DealerRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [vifSearch, setVifSearch] = useState('');
  const [rptSearch, setRptSearch] = useState('');

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [statsRes, verificationsRes, reportsRes, dealersRes] = await Promise.all([
        fetch('/api/v1/stats'),
        fetch('/api/v1/verifications?limit=8'),
        fetch('/api/v1/reports?limit=8'),
        fetch('/api/v1/dealers?sort=risk&limit=15'),
      ]);

      if (!statsRes.ok || !verificationsRes.ok || !reportsRes.ok || !dealersRes.ok) {
        throw new Error('Failed to fetch dashboard data');
      }

      const statsData: PlatformStats = await statsRes.json();
      const verificationsData = await verificationsRes.json();
      const reportsData: ReportRow[] = await reportsRes.json();
      const dealersData: DealerRow[] = await dealersRes.json();

      setStats(statsData);
      setVerifications((verificationsData.verifications ?? verificationsData).slice(0, 8));
      setReports(reportsData.slice(0, 8));
      setDealers(dealersData);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // ── Group dealers by district for District Risk Overview ──
  const districtData = (() => {
    const map = new Map<string, { dealers: DealerRow[]; totalReports: number; totalVerifications: number; scoreSum: number; scoredCount: number }>();
    for (const d of dealers) {
      const entry = map.get(d.district) ?? { dealers: [], totalReports: 0, totalVerifications: 0, scoreSum: 0, scoredCount: 0 };
      entry.dealers.push(d);
      entry.totalReports += d.reportCount;
      entry.totalVerifications += d.verificationCount;
      if (d.trustScore) {
        entry.scoreSum += d.trustScore.score;
        entry.scoredCount += 1;
      }
      map.set(d.district, entry);
    }
    return Array.from(map.entries())
      .map(([district, data]) => ({
        district,
        dealerCount: data.dealers.length,
        avgTrustScore: data.scoredCount > 0 ? Math.round((data.scoreSum / data.scoredCount) * 10) / 10 : 0,
        totalReports: data.totalReports,
        totalVerifications: data.totalVerifications,
      }))
      .sort((a, b) => a.avgTrustScore - b.avgTrustScore);
  })();

  // Filtered data for tables
  const vifQ = vifSearch.toLowerCase();
  const filteredVifs = vifQ
    ? verifications.filter((v) =>
        (v.product?.productName ?? '').toLowerCase().includes(vifQ) ||
        v.method.toLowerCase().includes(vifQ) ||
        (v.batch?.batchCode ?? '').toLowerCase().includes(vifQ),
      )
    : verifications;
  const rptQ = rptSearch.toLowerCase();
  const filteredRpts = rptQ
    ? reports.filter((r) =>
        r.failureType.toLowerCase().includes(rptQ) ||
        r.description.toLowerCase().includes(rptQ) ||
        (r.dealer?.district ?? '').toLowerCase().includes(rptQ) ||
        r.status.toLowerCase().includes(rptQ),
      )
    : reports;

  // Open reports count
  const openReportsCount = reports.filter((r) => r.status === 'open' || r.status === 'under_review').length;

  // ── Render ──
  if (error) {
    return (
      <motion.div {...fadeIn} className="flex flex-col items-center justify-center py-20 text-center">
        <AlertTriangle className="h-12 w-12 text-amber-500 mb-4" />
        <h3 className="text-lg font-semibold">Failed to load dashboard</h3>
        <p className="text-sm text-muted-foreground mt-1">{error}</p>
      </motion.div>
    );
  }

  return (
    <div className="space-y-6">
      {/* ── Welcome Banner ──────────────────────────────────────── */}
      <WelcomeBanner />

      {/* ── Top Row: 4 KPI Cards ────────────────────────────────────── */}
      <motion.div
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
        variants={staggerContainer}
        initial="initial"
        animate="animate"
      >
        {loading ? (
          <>
            <KpiSkeleton />
            <KpiSkeleton />
            <KpiSkeleton />
            <KpiSkeleton />
          </>
        ) : (
          <>
            <KpiCard
              icon={ScanLine}
              label="Total Verifications"
              value={stats?.totalVerifications ?? 0}
              trend="up"
              trendLabel="+12%"
              accent="emerald"
            />
            <KpiCard
              icon={Store}
              label="Active Dealers"
              value={stats?.totalDealers ?? 0}
              trend="up"
              trendLabel="+8%"
              accent="emerald"
            />
            <KpiCard
              icon={AlertTriangle}
              label="Open Reports"
              value={openReportsCount}
              trend="down"
              trendLabel="+3 new"
              accent="amber"
            />
            <KpiCard
              icon={Shield}
              label="Avg Trust Score"
              value={`${stats?.avgTrustScore ?? 0}/100`}
              accent="dynamic"
            />
          </>
        )}
      </motion.div>

      {/* ── Middle Row: Recent Verifications + Recent Reports ────────── */}
      <motion.div
        className="grid grid-cols-1 lg:grid-cols-2 gap-6"
        variants={staggerContainer}
        initial="initial"
        animate="animate"
      >
        {/* Recent Verifications Table */}
        <motion.div {...fadeIn} transition={{ delay: 0.1 }}>
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2">
                  <ScanLine className="h-5 w-5 text-emerald-600" />
                  Recent Verifications
                </CardTitle>
                <TableSearchBar value={vifSearch} onChange={setVifSearch} placeholder="Search..." className="w-48" />
              </div>
              <CardDescription>Latest product authentication scans</CardDescription>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="space-y-3">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Skeleton key={i} className="h-10 w-full" />
                  ))}
                </div>
              ) : filteredVifs.length === 0 ? (
                <p className="text-sm text-muted-foreground py-8 text-center">No verifications yet</p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-[110px]">Date</TableHead>
                      <TableHead>Method</TableHead>
                      <TableHead className="hidden sm:table-cell min-w-[200px]">Product</TableHead>
                      <TableHead>CV Score</TableHead>
                      <TableHead className="text-right">Result</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredVifs.slice(0, 8).map((v) => {
                      const score = getVerificationScore(v);
                      const result = getVerificationResult(v);
                      return (
                        <TableRow key={v.id} className="data-table-row">
                          <TableCell className="text-xs text-muted-foreground">
                            {formatDistanceToNow(new Date(v.createdAt), { addSuffix: true })}
                          </TableCell>
                          <TableCell>{methodBadge(v.method)}</TableCell>
                          <TableCell className="hidden sm:table-cell min-w-[200px] text-sm">
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <span className="block truncate">{v.product?.productName ?? '—'}</span>
                              </TooltipTrigger>
                              <TooltipContent side="bottom" className="max-w-xs">{v.product?.productName ?? '—'}</TooltipContent>
                            </Tooltip>
                          </TableCell>
                          <TableCell>
                            <VerificationScoreBar score={score} />
                          </TableCell>
                          <TableCell className="text-right">
                            {result === 'Pass' ? (
                              <span className="flex items-center gap-1 justify-end text-emerald-600 dark:text-emerald-400 text-xs font-medium">
                                <CheckCircle className="h-3.5 w-3.5" />
                                Pass
                              </span>
                            ) : result === 'Fail' ? (
                              <span className="flex items-center gap-1 justify-end text-red-600 dark:text-red-400 text-xs font-medium">
                                <XCircle className="h-3.5 w-3.5" />
                                Fail
                              </span>
                            ) : (
                              <span className="text-xs text-muted-foreground">Pending</span>
                            )}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </motion.div>

        {/* Recent Reports Table */}
        <motion.div {...fadeIn} transition={{ delay: 0.15 }}>
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2">
                  <AlertTriangle className="h-5 w-5 text-red-600" />
                  Recent Counterfeit Reports
                </CardTitle>
                <TableSearchBar value={rptSearch} onChange={setRptSearch} placeholder="Search..." className="w-48" />
              </div>
              <CardDescription>Crowd-sourced product failure reports</CardDescription>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="space-y-3">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Skeleton key={i} className="h-10 w-full" />
                  ))}
                </div>
              ) : filteredRpts.length === 0 ? (
                <p className="text-sm text-muted-foreground py-8 text-center">No reports filed yet</p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-[100px]">Date</TableHead>
                      <TableHead>Failure Type</TableHead>
                      <TableHead className="hidden md:table-cell">District</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="hidden lg:table-cell min-w-[200px]">Description</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredRpts.slice(0, 8).map((r) => (
                      <TableRow key={r.id} className="data-table-row">
                        <TableCell className="text-xs text-muted-foreground">
                          {formatDistanceToNow(new Date(r.createdAt), { addSuffix: true })}
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className="text-xs">
                            {failureTypeLabel(r.failureType)}
                          </Badge>
                        </TableCell>
                        <TableCell className="hidden md:table-cell">
                          <span className="flex items-center gap-1 text-sm">
                            <MapPin className="h-3 w-3 text-muted-foreground" />
                            {r.dealer?.district ?? '—'}
                          </span>
                        </TableCell>
                        <TableCell>{statusBadge(r.status)}</TableCell>
                        <TableCell className="hidden lg:table-cell min-w-[200px] text-xs text-muted-foreground">
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <span className="block truncate">{r.description}</span>
                            </TooltipTrigger>
                            <TooltipContent side="bottom" className="max-w-xs">{r.description}</TooltipContent>
                          </Tooltip>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </motion.div>
      </motion.div>

      {/* ── Bottom Row: District Risk + Activity Feed ────────────────── */}
      <motion.div
        className="grid grid-cols-1 lg:grid-cols-2 gap-6"
        variants={staggerContainer}
        initial="initial"
        animate="animate"
      >
        {/* District Risk Overview */}
        <motion.div {...fadeIn} transition={{ delay: 0.2 }}>
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2">
                <MapPin className="h-5 w-5 text-amber-600" />
                District Risk Overview
              </CardTitle>
              <CardDescription>Dealers grouped by district with trust scores</CardDescription>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="space-y-3">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Skeleton key={i} className="h-9 w-full" />
                  ))}
                </div>
              ) : districtData.length === 0 ? (
                <p className="text-sm text-muted-foreground py-8 text-center">No district data available</p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>District</TableHead>
                      <TableHead className="text-center">Dealers</TableHead>
                      <TableHead>Avg Trust</TableHead>
                      <TableHead className="text-center">Reports</TableHead>
                      <TableHead className="text-center">Risk</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {districtData.map((d) => (
                      <TableRow key={d.district} className="data-table-row cursor-pointer" onClick={() => { setSelectedDistrict(d.district); setActiveView('regulator') }}>
                        <TableCell className="font-medium text-sm flex items-center gap-1.5">
                          <MapPin className="size-3 text-muted-foreground" />
                          <span className="hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors underline decoration-dotted underline-offset-2">{d.district}</span>
                        </TableCell>
                        <TableCell className="text-center text-sm text-muted-foreground">{d.dealerCount}</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Progress value={d.avgTrustScore} className={`h-2 w-14 ${scoreBarColor(d.avgTrustScore)}`} />
                            <span className={`text-xs font-medium ${scoreColor(d.avgTrustScore)}`}>
                              {d.avgTrustScore}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell className="text-center">
                          <span className={d.totalReports > 5 ? 'text-red-600 dark:text-red-400 font-semibold text-sm' : 'text-sm text-muted-foreground'}>
                            {d.totalReports}
                          </span>
                        </TableCell>
                        <TableCell className="text-center">
                          <div className="flex items-center justify-center gap-1.5">
                            <span className={`h-2 w-2 rounded-full ${riskDotColor(d.avgTrustScore)}`} />
                            <span className="text-xs text-muted-foreground">{riskLabel(d.avgTrustScore)}</span>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </motion.div>

        <ActivityTimeline />
      </motion.div>

      {/* ── Charts Row ────────────────────────────────────────────── */}
      <motion.div {...fadeIn} transition={{ delay: 0.3 }}>
        <OverviewCharts />
      </motion.div>
    </div>
  );
}
