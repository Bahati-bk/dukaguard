'use client';
import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { FileWarning, AlertCircle, ShieldAlert, Filter, MoreHorizontal, Loader2, FileText, BarChart3 } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Table, TableHeader, TableBody, TableHead, TableRow, TableCell,
} from '@/components/ui/table';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import { useDashboardStore } from '@/lib/store';
import { TableSearchBar } from '@/components/shared/table-search-bar';
import { ExportCsvButton } from '@/components/shared/export-csv-button';
import { Tooltip, TooltipTrigger, TooltipContent } from '@/components/ui/tooltip';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { ReportCounterfeitDialog } from '@/components/dashboard/report-counterfeit-dialog';

const DISTRICTS = ['All', 'Lira', 'Mbale', 'Mbarara', 'Gulu', 'Jinja', 'Wakiso', 'Bukomansimbi'];
const STATUSES = ['All', 'open', 'under_review', 'confirmed', 'dismissed'];
const STATUS_OPTIONS = ['open', 'under_review', 'confirmed', 'dismissed'] as const;

const statusBadgeCls = (s: string) => ({ open: 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-400', under_review: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-400', confirmed: 'bg-red-600 text-white dark:bg-red-700 dark:text-white', dismissed: 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400' }[s] ?? '');
const statusLabel = (s: string) => s.replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase());
const failureLabel = (f: string) => f.replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase());
const fadeIn = { initial: { opacity: 0 }, animate: { opacity: 1 }, transition: { duration: 0.4 } };

interface ReportRow {
  id: string;
  failureType: string;
  status: string;
  description: string;
  createdAt: string;
  dealer?: { shopName: string; district: string } | null;
  product?: { productName: string } | null;
}

export function ReportsView() {
  const { selectedDistrict, setSelectedDistrict } = useDashboardStore();
  const [status, setStatus] = useState('All');
  const [district, setDistrict] = useState(selectedDistrict || 'All');
  const [reports, setReports] = useState<ReportRow[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusLoadingId, setStatusLoadingId] = useState<string | null>(null);
  const [reportOpen, setReportOpen] = useState(false);
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 10;

  const fetchReports = async (s: string, d: string) => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (s !== 'All') params.set('status', s);
      if (d !== 'All') params.set('district', d);
      const res = await fetch(`/api/v1/reports?${params}`);
      if (!res.ok) throw new Error('Failed to fetch reports');
      const json = await res.json();
      const list = Array.isArray(json) ? json : Array.isArray(json.reports) ? json.reports : Array.isArray(json.data) ? json.data : [];
      setReports(list);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unknown error');
      setReports([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchReports(status, district); setPage(1); }, [status, district]);
  useEffect(() => { setPage(1); }, [searchQuery]);

  const handleDistrictChange = (v: string) => {
    setDistrict(v);
    setSelectedDistrict(v === 'All' ? null : v);
  };

  const totalReports = reports.length;
  const openReports = reports.filter((r) => r.status === 'open').length;
  const confirmedReports = reports.filter((r) => r.status === 'confirmed').length;
  const failureBreakdown = Object.entries(reports.reduce<Record<string, number>>((m, r) => { m[r.failureType] = (m[r.failureType] ?? 0) + 1; return m; }, {})).sort((a, b) => b[1] - a[1]);
  const maxFailureCount = failureBreakdown.length ? failureBreakdown[0][1] : 1;
  const handleStatusChange = async (reportId: string, newStatus: string) => {
    setStatusLoadingId(reportId);
    try {
      const res = await fetch(`/api/v1/reports/${reportId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      });
      if (res.ok) {
        setReports(prev => prev.map(r => r.id === reportId ? { ...r, status: newStatus } : r));
      }
    } catch { /* silently fail */ }
    setStatusLoadingId(null);
  };

  const q = searchQuery.toLowerCase();
  const filtered = q
    ? reports.filter((r) =>
        r.description.toLowerCase().includes(q) ||
        r.failureType.toLowerCase().includes(q) ||
        (r.dealer?.district ?? '').toLowerCase().includes(q) ||
        r.status.toLowerCase().includes(q),
      )
    : reports;

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paged = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const csvData = filtered.map(r => ({
    date: new Date(r.createdAt).toLocaleDateString(),
    failureType: failureLabel(r.failureType),
    district: r.dealer?.district ?? '',
    status: statusLabel(r.status),
    description: r.description,
  }));
  return (
    <motion.div {...fadeIn} className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <Filter className="h-4 w-4 text-muted-foreground" />
        <Select value={status} onValueChange={setStatus}>
          <SelectTrigger className="w-[160px]"><SelectValue placeholder="Status" /></SelectTrigger>
          <SelectContent>
            {STATUSES.map((s) => <SelectItem key={s} value={s}>{s === 'All' ? 'All Statuses' : statusLabel(s)}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={district} onValueChange={handleDistrictChange}>
          <SelectTrigger className="w-[160px]"><SelectValue placeholder="District" /></SelectTrigger>
          <SelectContent>
            {DISTRICTS.map((d) => <SelectItem key={d} value={d}>{d}</SelectItem>)}
          </SelectContent>
        </Select>
        <Button variant="outline" onClick={() => setReportOpen(true)} className="ml-auto">
          <FileWarning className="h-4 w-4 mr-2" />New Report
        </Button>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {loading ? Array.from({ length: 3 }).map((_, i) => (
          <Card key={i}><CardContent className="p-4"><Skeleton className="h-16 w-full" /></CardContent></Card>
        )) : (
          <>
            <Card className="card-hover"><CardContent className="p-4 flex items-center gap-3">
              <div className="rounded-lg bg-gradient-to-br from-gray-50 to-gray-100/80 p-2.5 dark:from-gray-900/50 dark:to-gray-800/30"><FileWarning className="h-5 w-5 text-gray-600 dark:text-gray-400" /></div>
              <div><p className="text-2xl font-bold tabular-nums">{totalReports}</p><p className="text-xs text-muted-foreground">Total Reports</p></div>
            </CardContent></Card>
            <Card className="card-hover"><CardContent className="p-4 flex items-center gap-3">
              <div className="rounded-lg bg-gradient-to-br from-red-50 to-rose-50 p-2.5 dark:from-red-950/50 dark:to-rose-950/50"><AlertCircle className="h-5 w-5 text-red-600 dark:text-red-400" /></div>
              <div><p className="text-2xl font-bold text-red-600 dark:text-red-400 tabular-nums">{openReports}</p><p className="text-xs text-muted-foreground">Open Reports</p></div>
            </CardContent></Card>
            <Card className="card-hover"><CardContent className="p-4 flex items-center gap-3">
              <div className="rounded-lg bg-gradient-to-br from-red-50 to-rose-50 p-2.5 dark:from-red-950/50 dark:to-rose-950/50"><ShieldAlert className="h-5 w-5 text-red-600 dark:text-red-400" /></div>
              <div><p className="text-2xl font-bold text-red-600 dark:text-red-400 tabular-nums">{confirmedReports}</p><p className="text-xs text-muted-foreground">Confirmed Counterfeits</p></div>
            </CardContent></Card>
          </>
        )}
      </div>
      {error && <Card className="border-red-200 bg-red-50"><CardContent className="p-4 text-red-700 text-sm">⚠ {error}</CardContent></Card>}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <CardHeader><CardTitle className="text-base flex items-center justify-between"><span>Counterfeit Reports</span><div className="flex items-center gap-2"><ExportCsvButton data={csvData} filename="reports" columns={[{ key: 'date', label: 'Date' }, { key: 'failureType', label: 'Failure Type' }, { key: 'district', label: 'District' }, { key: 'status', label: 'Status' }, { key: 'description', label: 'Description' }]} /><TableSearchBar value={searchQuery} onChange={setSearchQuery} placeholder="Search reports..." className="w-56" /></div></CardTitle></CardHeader>
          <CardContent>
            {loading ? <div className="space-y-2">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-10 w-full" />)}</div> : !filtered.length ? (
              <div className="flex flex-col items-center justify-center py-12 gap-3 text-muted-foreground"><FileText className="size-8 opacity-30" /><p className="text-sm">No reports found for this selection.</p><p className="text-xs opacity-60">Try adjusting your filters or search terms.</p></div>
            ) : (
              <>
              <Table><TableHeader><TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Failure Type</TableHead>
                  <TableHead>District</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="max-w-[180px]">Description</TableHead>
                  <TableHead className="w-10" />
                </TableRow></TableHeader><TableBody>
                  {paged.map((r) => (
                    <TableRow key={r.id} className="data-table-row">
                      <TableCell className="text-xs text-muted-foreground">{new Date(r.createdAt).toLocaleDateString()}</TableCell>
                      <TableCell><Badge variant="outline">{failureLabel(r.failureType)}</Badge></TableCell>
                      <TableCell className="text-xs">{r.dealer?.district ?? '—'}</TableCell>
                      <TableCell><Badge className={statusBadgeCls(r.status)}>{statusLabel(r.status)}</Badge></TableCell>
                      <TableCell className="max-w-[180px]"><Tooltip><TooltipTrigger asChild><span className="text-xs text-foreground/80 dark:text-foreground/70 block truncate cursor-default">{r.description}</span></TooltipTrigger><TooltipContent side="bottom" className="max-w-xs"><p className="text-xs">{r.description}</p></TooltipContent></Tooltip></TableCell>
                      <TableCell>
                        {r.status !== 'dismissed' && (
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <button className="p-1 rounded hover:bg-muted text-muted-foreground hover:text-foreground" disabled={statusLoadingId === r.id}>
                                {statusLoadingId === r.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <MoreHorizontal className="h-3.5 w-3.5" />}
                              </button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              {STATUS_OPTIONS.map(s => (
                                <DropdownMenuItem key={s} onClick={() => handleStatusChange(r.id, s)}>{statusLabel(s)}</DropdownMenuItem>
                              ))}
                            </DropdownMenuContent>
                          </DropdownMenu>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody></Table>
              {totalPages > 1 && (
                <div className="flex items-center justify-between pt-3 border-t mt-3">
                  <p className="text-xs text-muted-foreground">Showing {(safePage - 1) * PAGE_SIZE + 1}–{Math.min(safePage * PAGE_SIZE, filtered.length)} of {filtered.length}</p>
                  <div className="flex items-center gap-1">
                    <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={safePage <= 1} className="px-2.5 py-1 text-xs rounded-md border hover:bg-muted disabled:opacity-40 disabled:pointer-events-none">Prev</button>
                    {Array.from({ length: totalPages }, (_, i) => i + 1).slice(Math.max(0, safePage - 2), safePage + 1).map(p => (
                      <button key={p} onClick={() => setPage(p)} className={`w-7 h-7 text-xs rounded-md ${p === safePage ? 'bg-emerald-600 text-white' : 'hover:bg-muted'}`}>{p}</button>
                    ))}
                    <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={safePage >= totalPages} className="px-2.5 py-1 text-xs rounded-md border hover:bg-muted disabled:opacity-40 disabled:pointer-events-none">Next</button>
                  </div>
                </div>
              )}
              </>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle className="text-base">Report Statistics</CardTitle></CardHeader>
          <CardContent>
            {loading ? <Skeleton className="h-48 w-full" /> : !failureBreakdown.length ? (
              <div className="flex flex-col items-center justify-center py-8 gap-2 text-muted-foreground"><BarChart3 className="size-6 opacity-30" /><p className="text-sm">No statistics available.</p></div>
            ) : (
              <div className="space-y-3">
                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Failure Type Breakdown</p>
                {failureBreakdown.map(([type, count]) => (
                  <div key={type}>
                    <div className="flex items-center justify-between text-sm mb-1">
                      <span>{failureLabel(type)}</span>
                      <span className="font-semibold">{count}</span>
                    </div>
                    <div className="h-2.5 w-full bg-gray-100 rounded-full overflow-hidden">
                      <div className="h-full bg-emerald-500 rounded-full transition-all" style={{ width: `${(count / maxFailureCount) * 100}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
      <ReportCounterfeitDialog open={reportOpen} onOpenChange={setReportOpen} />
    </motion.div>
  );
}
