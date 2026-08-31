'use client';

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { AlertOctagon, AlertTriangle, MapPin, Eye, Shield } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from '@/components/ui/table';
import { Skeleton } from '@/components/ui/skeleton';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogHeader, DialogTitle, DialogDescription, DialogContent, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { useDashboardStore } from '@/lib/store';
import { TableSearchBar } from '@/components/shared/table-search-bar';
import { ExportCsvButton } from '@/components/shared/export-csv-button';

// ── Constants & Helpers ──────────────────────────────────────────────────

const DISTRICTS = ['All', 'Lira', 'Mbale', 'Mbarara', 'Gulu', 'Jinja', 'Wakiso', 'Bukomansimbi'];

const scoreColor = (s: number) => (s >= 70 ? 'text-emerald-600 dark:text-emerald-400' : s >= 35 ? 'text-amber-600 dark:text-amber-400' : 'text-red-600 dark:text-red-400');
const barColor = (s: number) => (s >= 70 ? '[&>div]:bg-emerald-500' : s >= 35 ? '[&>div]:bg-amber-500' : '[&>div]:bg-red-500');

const priorityLabel = (s: number, r: number) => {
  if (s < 25 && r > 5) return { text: 'Critical', cls: 'bg-red-600 text-white' };
  if (s < 35) return { text: 'High', cls: 'bg-red-500 text-white' };
  if (s < 55) return { text: 'Medium', cls: 'bg-amber-500 text-white' };
  return { text: 'Low', cls: 'bg-emerald-500 text-white' };
};

const fadeIn = { initial: { opacity: 0 }, animate: { opacity: 1 }, transition: { duration: 0.4 } };

// ── Types ──────────────────────────────────────────────────────────────

interface QueueItem {
  dealer: { id: string; shopName: string; district: string };
  trustScore: number;
  reportCount: number;
  district: string;
  priorityRank: number;
  recommendedAction: string;
  _verificationCount?: number;
}

interface DistrictSummary {
  district: string;
  avgScore: number;
  dealers: number;
  reports: number;
}

// ── Component ────────────────────────────────────────────────────────────

export function RegulatorDashboard() {
  const { selectedDistrict, setSelectedDistrict } = useDashboardStore();
  const [district, setDistrict] = useState(selectedDistrict || 'All');
  const [pageSize, setPageSize] = useState('10');
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [detailDealer, setDetailDealer] = useState<QueueItem | null>(null);
  const [detailVifs, setDetailVifs] = useState<{ method: string; compositeScore: number; createdAt: string }[]>([]);

  const fetchData = async (d: string, limit: number) => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (d !== 'All') params.set('district', d);
      params.set('limit', String(limit));
      const res = await fetch(`/api/v1/regulator/risk-queue?${params}`);
      if (!res.ok) throw new Error('Failed to fetch risk queue');
      const json = await res.json();
      setQueue(Array.isArray(json) ? json : Array.isArray(json.queue) ? json.queue : Array.isArray(json.data) ? json.data : []);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unknown error');
      setQueue([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData(district, Number(pageSize));
  }, [district, pageSize]);

  // Sync from store when navigating from Overview
  useEffect(() => {
    if (selectedDistrict && selectedDistrict !== district) {
      setDistrict(selectedDistrict);
    }
  }, [selectedDistrict]);

  useEffect(() => {
    if (!detailDealer) { setDetailVifs([]); return; }
    fetch(`/api/v1/verifications?dealerId=${detailDealer.dealer.id}`)
      .then((r) => r.json())
      .then((j) => {
        const list = j.verifications ?? j.data ?? j;
        setDetailVifs((Array.isArray(list) ? list : []).slice(0, 10));
      })
      .catch(() => setDetailVifs([]));
  }, [detailDealer]);

  const handleDistrictChange = (v: string) => {
    setDistrict(v);
    setSelectedDistrict(v === 'All' ? null : v);
  };

  // KPIs
  const highRisk = queue.filter((i) => i.trustScore < 35).length;
  const medRisk = queue.filter((i) => i.trustScore >= 35 && i.trustScore < 65).length;
  const activeDistricts = new Set(queue.map((i) => i.district)).size;

  // District summary derived from queue
  const districtMap = new Map<string, { totalScore: number; count: number; reports: number }>();
  for (const item of queue) {
    const existing = districtMap.get(item.district) || { totalScore: 0, count: 0, reports: 0 };
    existing.totalScore += item.trustScore;
    existing.count += 1;
    existing.reports += item.reportCount;
    districtMap.set(item.district, existing);
  }
  const districtSummary: DistrictSummary[] = Array.from(districtMap.entries())
    .map(([d, v]) => ({ district: d, avgScore: Math.round(v.totalScore / v.count), dealers: v.count, reports: v.reports }))
    .sort((a, b) => a.avgScore - b.avgScore);

  const q = searchQuery.toLowerCase();
  const filtered = q
    ? queue.filter((i) =>
        i.dealer.shopName.toLowerCase().includes(q) ||
        i.district.toLowerCase().includes(q),
      )
    : queue;
  const displayed = filtered.slice(0, Number(pageSize));
  const csvData = displayed.map(i => ({
    rank: i.priorityRank,
    dealer: i.dealer.shopName,
    district: i.district,
    trustScore: i.trustScore,
    reports: i.reportCount,
    priority: priorityLabel(i.trustScore, i.reportCount).text,
  }));

  return (
    <motion.div {...fadeIn} className="space-y-6">
      {/* Filter Bar */}
      <div className="flex flex-wrap items-center gap-3">
        <Select value={district} onValueChange={handleDistrictChange}>
          <SelectTrigger className="w-[160px]"><SelectValue placeholder="District" /></SelectTrigger>
          <SelectContent>
            {DISTRICTS.map((d) => <SelectItem key={d} value={d}>{d}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={pageSize} onValueChange={setPageSize}>
          <SelectTrigger className="w-[120px]"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="10">10 rows</SelectItem>
            <SelectItem value="25">25 rows</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {loading ? Array.from({ length: 3 }).map((_, i) => (
          <Card key={i}><CardContent className="p-4"><Skeleton className="h-16 w-full" /></CardContent></Card>
        )) : (
          <>
            <Card className="card-hover"><CardContent className="p-4 flex items-center gap-3">
              <div className="rounded-lg bg-gradient-to-br from-red-50 to-rose-50 p-2.5 dark:from-red-950/50 dark:to-rose-950/50"><AlertOctagon className="h-5 w-5 text-red-600 dark:text-red-400" /></div>
              <div><p className="text-2xl font-bold text-red-600 dark:text-red-400">{highRisk}</p><p className="text-xs text-muted-foreground">High-Risk Dealers</p></div>
            </CardContent></Card>
            <Card className="card-hover"><CardContent className="p-4 flex items-center gap-3">
              <div className="rounded-lg bg-gradient-to-br from-amber-50 to-orange-50 p-2.5 dark:from-amber-950/50 dark:to-orange-950/50"><AlertTriangle className="h-5 w-5 text-amber-600 dark:text-amber-400" /></div>
              <div><p className="text-2xl font-bold text-amber-600 dark:text-amber-400">{medRisk}</p><p className="text-xs text-muted-foreground">Medium-Risk Dealers</p></div>
            </CardContent></Card>
            <Card className="card-hover"><CardContent className="p-4 flex items-center gap-3">
              <div className="rounded-lg bg-gradient-to-br from-emerald-50 to-teal-50 p-2.5 dark:from-emerald-950/50 dark:to-teal-950/50"><MapPin className="h-5 w-5 text-emerald-600 dark:text-emerald-400" /></div>
              <div><p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">{activeDistricts}</p><p className="text-xs text-muted-foreground">Districts Active</p></div>
            </CardContent></Card>
            <Card className="card-hover"><CardContent className="p-4 flex items-center gap-3">
              <div className="rounded-lg bg-gradient-to-br from-emerald-50 to-teal-50 p-2.5 dark:from-emerald-950/50 dark:to-teal-950/50"><Shield className="h-5 w-5 text-emerald-600 dark:text-emerald-400" /></div>
              <div><p className="text-2xl font-bold">{queue.length}</p><p className="text-xs text-muted-foreground">Total in Queue</p></div>
            </CardContent></Card>
          </>
        )}
      </div>

      {/* Error State */}
      {error && (
        <Card className="border-red-200 bg-red-50"><CardContent className="p-4 text-red-700 text-sm">⚠ {error}</CardContent></Card>
      )}

      {/* Risk Queue Table */}
      <Card>
        <CardHeader><CardTitle className="text-base flex items-center justify-between"><span>Risk-Ranked Inspection Queue</span><div className="flex items-center gap-2"><ExportCsvButton data={csvData} filename="risk-queue" columns={[{ key: 'rank', label: 'Rank' }, { key: 'dealer', label: 'Dealer' }, { key: 'district', label: 'District' }, { key: 'trustScore', label: 'Trust Score' }, { key: 'reports', label: 'Reports' }, { key: 'priority', label: 'Priority' }]} /><TableSearchBar value={searchQuery} onChange={setSearchQuery} placeholder="Search dealers..." className="w-56" /></div></CardTitle><CardDescription>Dealers prioritized by trust score, report density, and inspection urgency</CardDescription></CardHeader>
        <CardContent>
          {loading ? <div className="space-y-2">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-10 w-full" />)}</div> : !displayed.length ? (
            <p className="text-muted-foreground text-sm py-8 text-center">No data available for this selection.</p>
          ) : (
            <div className="max-h-96 overflow-y-auto">
              <Table><TableHeader><TableRow>
                <TableHead className="w-12">Rank</TableHead>
                <TableHead>Dealer</TableHead>
                <TableHead>District</TableHead>
                <TableHead className="w-40">Trust Score</TableHead>
                <TableHead className="w-16">Reports</TableHead>
                <TableHead className="w-24">Priority</TableHead>
                <TableHead className="w-16">Action</TableHead>
              </TableRow></TableHeader><TableBody>
                {displayed.map((item) => {
                  const pri = priorityLabel(item.trustScore, item.reportCount);
                  return (
                    <TableRow key={item.dealer.id} className={`data-table-row ${item.priorityRank <= 3 ? 'bg-red-50/50 dark:bg-red-950/20' : ''}`}>
                      <TableCell>
                        {item.priorityRank <= 3 ? (
                          <Badge className={item.priorityRank === 1 ? 'bg-red-600 text-white' : item.priorityRank === 2 ? 'bg-red-500 text-white' : 'bg-amber-500 text-white'}>#{item.priorityRank}</Badge>
                        ) : <span className="text-muted-foreground">#{item.priorityRank}</span>}
                      </TableCell>
                      <TableCell className="font-medium">{item.dealer.shopName}</TableCell>
                      <TableCell><span className="text-muted-foreground text-xs">{item.district}</span></TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Progress value={item.trustScore} className={`flex-1 h-2 ${barColor(item.trustScore)}`} />
                          <span className={`text-xs font-semibold w-8 text-right ${scoreColor(item.trustScore)}`}>{item.trustScore}</span>
                        </div>
                      </TableCell>
                      <TableCell><Badge variant="outline">{item.reportCount}</Badge></TableCell>
                      <TableCell><Badge className={pri.cls}>{pri.text}</Badge></TableCell>
                      <TableCell>
                        <button onClick={() => setDetailDealer(item)} className="text-emerald-600 hover:text-emerald-800 p-1" aria-label="View dealer">
                          <Eye className="h-4 w-4" />
                        </button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody></Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* District Summary */}
      <Card>
        <CardHeader><CardTitle className="text-base">District Risk Summary</CardTitle></CardHeader>
        <CardContent>
          {loading ? <Skeleton className="h-32 w-full" /> : !districtSummary.length ? (
            <p className="text-muted-foreground text-sm py-4 text-center">No district data.</p>
          ) : (
            <Table><TableHeader><TableRow>
              <TableHead>District</TableHead>
              <TableHead className="w-16">Dealers</TableHead>
              <TableHead className="w-40">Avg Score</TableHead>
              <TableHead className="w-16">Reports</TableHead>
            </TableRow></TableHeader><TableBody>
              {districtSummary.map((d) => (
                <TableRow key={d.district} className="data-table-row">
                  <TableCell className="font-medium flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5 text-muted-foreground" />{d.district}</TableCell>
                  <TableCell>{d.dealers}</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Progress value={d.avgScore} className={`flex-1 h-2 ${barColor(d.avgScore)}`} />
                      <span className={`text-xs font-semibold w-8 text-right ${scoreColor(d.avgScore)}`}>{d.avgScore}</span>
                    </div>
                  </TableCell>
                  <TableCell><Badge variant="outline">{d.reports}</Badge></TableCell>
                </TableRow>
              ))}
            </TableBody></Table>
          )}
        </CardContent>
      </Card>

      {/* Dealer Detail Dialog */}
      <Dialog open={!!detailDealer} onOpenChange={(o) => { if (!o) setDetailDealer(null); }}>
        {detailDealer && <DialogContent className="sm:max-w-md max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">{detailDealer.dealer.shopName}
              <Badge variant="outline" className="text-xs"><MapPin className="size-3 mr-1" />{detailDealer.district}</Badge>
            </DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground">
              Trust score: {detailDealer.trustScore}/100 · {detailDealer.reportCount} reports · Rank #{detailDealer.priorityRank}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="flex items-end gap-3">
              <span className={`text-4xl font-bold tabular-nums ${scoreColor(detailDealer.trustScore)}`}>{detailDealer.trustScore}</span>
              <Badge className={priorityLabel(detailDealer.trustScore, detailDealer.reportCount).cls}>{priorityLabel(detailDealer.trustScore, detailDealer.reportCount).text}</Badge>
              <span className="text-sm text-muted-foreground">{detailDealer.reportCount} reports</span>
            </div>
            <div>
              <p className="text-xs font-medium text-muted-foreground mb-2">Recent Activity</p>
              {detailVifs.length === 0 ? <p className="text-sm text-muted-foreground">No verifications found.</p> : (
                <Table><TableHeader><TableRow>
                  <TableHead className="text-xs">Date</TableHead><TableHead className="text-xs">Method</TableHead><TableHead className="text-xs">Score</TableHead>
                </TableRow></TableHeader><TableBody>
                  {detailVifs.map((v, i) => (
                    <TableRow key={i}><TableCell className="text-xs py-1.5">{new Date(v.createdAt).toLocaleDateString()}</TableCell>
                      <TableCell className="text-xs py-1.5"><Badge variant="secondary" className="text-[10px]">{v.method}</Badge></TableCell>
                      <TableCell className={`text-xs font-semibold py-1.5 ${scoreColor(v.compositeScore)}`}>{v.compositeScore}</TableCell>
                    </TableRow>
                  ))}
                </TableBody></Table>
              )}
            </div>
            {/* Score History */}
            <div>
              <p className="text-xs font-medium text-muted-foreground mb-2">Score History</p>
              {detailVifs.length === 0 ? null : (
                <div className="flex items-end gap-1 h-24">
                  {[...detailVifs].reverse().map((v, i) => {
                    const pass = v.compositeScore >= 50;
                    const barH = Math.max((v.compositeScore / 100) * 80, 6);
                    return (
                      <div key={i} className="flex flex-col items-center gap-0.5 flex-1 min-w-0">
                        <span className={`text-[9px] font-semibold tabular-nums ${pass ? 'text-emerald-500' : 'text-red-500'}`}>{v.compositeScore}</span>
                        <div className={`w-full rounded-t-sm ${pass ? 'bg-emerald-500' : 'bg-red-500'}`} style={{ height: `${barH}px` }} />
                        <span className="text-[7px] text-muted-foreground truncate leading-tight">{new Date(v.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDetailDealer(null)}>Close</Button>
          </DialogFooter>
        </DialogContent>}
      </Dialog>
    </motion.div>
  );
}
