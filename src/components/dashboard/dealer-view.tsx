'use client';

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Shield, Store, MapPin, ScanLine, CheckCircle, GitCompareArrows, ChevronDown, ChevronUp } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import {
  Table, TableHeader, TableBody, TableHead, TableRow, TableCell,
} from '@/components/ui/table';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import { useDashboardStore } from '@/lib/store';
import { TableSearchBar } from '@/components/shared/table-search-bar';
import { DealerComparison } from '@/components/dashboard/dealer-comparison';

// ── Helpers ────────────────────────────────────────────────────────────

const scoreColor = (s: number) => (s >= 70 ? 'text-emerald-600' : s >= 40 ? 'text-amber-600' : 'text-red-600');
const ringColor = (s: number) => (s >= 70 ? 'ring-emerald-500' : s >= 40 ? 'ring-amber-500' : 'ring-red-500');
const bgColor = (s: number) => (s >= 70 ? 'bg-emerald-50' : s >= 40 ? 'bg-amber-50' : 'bg-red-50');
const barCls = (v: number) => (v >= 70 ? '[&>div]:bg-emerald-500' : v >= 40 ? '[&>div]:bg-amber-500' : '[&>div]:bg-red-500');

const getGrade = (s: number): string => {
  if (s >= 90) return 'A+';
  if (s >= 80) return 'A';
  if (s >= 65) return 'B';
  if (s >= 50) return 'C';
  if (s >= 35) return 'D';
  return 'F';
};

const fadeIn = { initial: { opacity: 0 }, animate: { opacity: 1 }, transition: { duration: 0.4 } };

// ── Types ──────────────────────────────────────────────────────────────

interface DealerOption {
  id: string;
  shopName: string;
  district: string;
  trustScore?: number;
}

interface TrustData {
  score: number;
  verificationPassRate: number;
  reportDensity: number;
  contributingFactors: {
    verificationPassRate: number;
    reportDensity: number;
    reportRecencyWeight: number;
    selfCheckCount: number;
  };
}

interface VerificationRow {
  id: string;
  method: string;
  cvConfidenceScore: number | null;
  officialCodeResult: string | null;
  compositeScore: number | null;
  createdAt: string;
  product?: { productName: string } | null;
  dealer?: { shopName: string } | null;
}

const methodLabel = (m: string) => ({ cv_scan: 'CV Scan', official_code: 'Code Lookup', composite: 'Composite' }[m] ?? m);
const methodBadgeCls = (m: string) => (m === 'cv_scan' ? 'bg-emerald-100 text-emerald-700' : m === 'official_code' ? 'bg-amber-100 text-amber-700' : 'bg-purple-100 text-purple-700');

const passResult = (v: VerificationRow) => {
  if (v.method === 'official_code') return v.officialCodeResult === 'valid';
  const score = v.compositeScore ?? v.cvConfidenceScore;
  return score !== null && score >= 50;
};

// ── Component ────────────────────────────────────────────────────────────

export function DealerView() {
  const { selectedDealerId, setSelectedDealerId } = useDashboardStore();
  const [dealers, setDealers] = useState<DealerOption[]>([]);
  const [dealerId, setDealerId] = useState(selectedDealerId || '');
  const [trust, setTrust] = useState<TrustData | null>(null);
  const [verifications, setVerifications] = useState<VerificationRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showCompare, setShowCompare] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Fetch dealer list
  useEffect(() => {
    (async () => {
      try {
        const res = await fetch('/api/v1/dealers?limit=50');
        if (!res.ok) throw new Error('Failed to fetch dealers');
        const json = await res.json();
        const list = Array.isArray(json) ? json : Array.isArray(json.dealers) ? json.dealers : Array.isArray(json.data) ? json.data : [];
        setDealers(list.map((d: any) => ({ id: d.id, shopName: d.shopName, district: d.district, trustScore: d.trustScore ?? d.trust_score })));
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Unknown error');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  // Fetch trust score & verifications when dealer selected
  useEffect(() => {
    if (!dealerId) { setTrust(null); setVerifications([]); return; }
    setSelectedDealerId(dealerId);
    setLoadingDetail(true);
    (async () => {
      try {
        const [tRes, vRes] = await Promise.all([
          fetch(`/api/v1/dealers/${dealerId}/trust-score`),
          fetch(`/api/v1/verifications?dealerId=${dealerId}&limit=20`),
        ]);
        if (!tRes.ok) throw new Error('Failed to fetch trust score');
        const tJson = await tRes.json();
        const tData = tJson.trustScore ?? tJson.data ?? tJson;
        const cf = typeof tData.contributingFactors === 'string' ? JSON.parse(tData.contributingFactors) : (tData.contributingFactors || {});
        setTrust({ score: tData.score ?? 0, verificationPassRate: tData.verificationPassRate ?? 0, reportDensity: tData.reportDensity ?? 0, contributingFactors: cf });

        if (vRes.ok) {
          const vJson = await vRes.json();
          const vList = Array.isArray(vJson.verifications) ? vJson.verifications : Array.isArray(vJson.data) ? vJson.data : [];
          setVerifications(vList);
        }
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Unknown error');
      } finally {
        setLoadingDetail(false);
      }
    })();
  }, [dealerId, setSelectedDealerId]);

  const selectedDealer = dealers.find((d) => d.id === dealerId);
  const score = trust?.score ?? 0;
  const grade = getGrade(score);
  const cf = trust?.contributingFactors;

  return (
    <motion.div {...fadeIn} className="space-y-6">
      {/* Error */}
      {error && <Card className="border-red-200 bg-red-50"><CardContent className="p-4 text-red-700 text-sm">⚠ {error}</CardContent></Card>}

      {/* Dealer Selector */}
      <Card>
        <CardContent className="p-4">
          <label className="text-sm font-medium mb-2 block">Select Dealer</label>
          {loading ? <Skeleton className="h-9 w-full max-w-xs" /> : !dealers.length ? (
            <p className="text-muted-foreground text-sm">No dealers available.</p>
          ) : (
            <Select value={dealerId} onValueChange={setDealerId}>
              <SelectTrigger className="w-full max-w-xs"><SelectValue placeholder="Choose a dealer..." /></SelectTrigger>
              <SelectContent>
                {dealers.map((d) => <SelectItem key={d.id} value={d.id}>{d.shopName} ({d.district})</SelectItem>)}
              </SelectContent>
            </Select>
          )}
        </CardContent>
      </Card>

      {!dealerId && <p className="text-muted-foreground text-sm text-center py-12">Select a dealer to view their trust portal.</p>}

      {dealerId && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Trust Score Circle */}
          <Card className="card-hover">
            <CardContent className="p-6 flex flex-col items-center">
              {loadingDetail ? <Skeleton className="h-36 w-36 rounded-full" /> : (
                <>
                  <div className={`relative h-44 w-44 rounded-full ring-4 ring-emerald-200/50 dark:ring-emerald-800/30 ${ringColor(score)} ${bgColor(score)} flex items-center justify-center`}>
                    <Shield className={`absolute -top-1 -right-1 h-6 w-6 ${scoreColor(score)}`} />
                    <span className={`text-4xl font-bold ${scoreColor(score)}`}>{score}</span>
                  </div>
                  <p className={`text-lg font-semibold mt-3 ${scoreColor(score)}`}>Grade: {grade}</p>
                  {selectedDealer && (
                    <div className="mt-2 text-center text-sm text-muted-foreground">
                      <p className="flex items-center justify-center gap-1"><Store className="h-3.5 w-3.5" />{selectedDealer.shopName}</p>
                      <p className="flex items-center justify-center gap-1"><MapPin className="h-3.5 w-3.5" />{selectedDealer.district}</p>
                    </div>
                  )}
                </>
              )}
            </CardContent>
          </Card>

          {/* Score Breakdown + Verifications */}
          <div className="lg:col-span-2 space-y-6">
            {/* Breakdown Card */}
            <Card>
              <CardHeader><CardTitle className="text-base flex items-center gap-2"><ScanLine className="h-4 w-4 text-emerald-600" />Trust Score Breakdown</CardTitle></CardHeader>
              <CardContent>
                {loadingDetail ? <div className="space-y-3">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-6 w-full" />)}</div> : trust ? (
                  <div className="space-y-3">
                    {[
                      { label: 'Verification Pass Rate', value: cf?.verificationPassRate ?? trust.verificationPassRate },
                      { label: 'Report Density', value: 100 - Math.min((cf?.reportDensity ?? trust.reportDensity) * 100, 100) },
                      { label: 'Self-Check Activity', value: Math.min((cf?.selfCheckCount ?? 0) * 10, 100) },
                      { label: 'Recency Weight', value: 100 - Math.min((cf?.reportRecencyWeight ?? 0) * 100, 100) },
                    ].map((row) => (
                      <div key={row.label} className="flex items-center gap-3">
                        <span className="text-sm text-muted-foreground w-40 shrink-0">{row.label}</span>
                        <Progress value={row.value} className={`flex-1 h-2 ${barCls(row.value)}`} />
                        <span className={`text-xs font-semibold w-10 text-right ${scoreColor(row.value)}`}>{Math.round(row.value)}%</span>
                      </div>
                    ))}
                  </div>
                ) : <p className="text-muted-foreground text-sm">No breakdown data.</p>}
              </CardContent>
            </Card>

            {/* Verifications Table */}
            <Card className="card-hover">
              <CardHeader><CardTitle className="text-base flex items-center justify-between"><span className="flex items-center gap-2"><CheckCircle className="h-4 w-4 text-emerald-600" />Recent Verifications</span><TableSearchBar value={searchQuery} onChange={setSearchQuery} placeholder="Search verifications..." className="w-56" /></CardTitle></CardHeader>
              <CardContent>
                {(() => {
                  const q = searchQuery.toLowerCase();
                  const items = q
                    ? verifications.filter((v) =>
                        (v.product?.productName ?? '').toLowerCase().includes(q) ||
                        v.method.toLowerCase().includes(q) ||
                        (v as any).batch?.batchCode?.toLowerCase().includes(q),
                      )
                    : verifications;
                  return loadingDetail ? <div className="space-y-2">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-8 w-full" />)}</div> : !items.length ? (
                  <p className="text-muted-foreground text-sm py-4 text-center">No verifications found.</p>
                ) : (
                  <div className="max-h-64 overflow-y-auto">
                    <Table><TableHeader><TableRow>
                      <TableHead>Date</TableHead>
                      <TableHead>Method</TableHead>
                      <TableHead>Product</TableHead>
                      <TableHead>Score</TableHead>
                      <TableHead>Result</TableHead>
                    </TableRow></TableHeader><TableBody>
                      {items.map((v) => {
                        const passed = passResult(v);
                        const s = v.compositeScore ?? v.cvConfidenceScore;
                        return (
                          <TableRow key={v.id} className="data-table-row">
                            <TableCell className="text-xs text-muted-foreground">{new Date(v.createdAt).toLocaleDateString()}</TableCell>
                            <TableCell><Badge className={methodBadgeCls(v.method)}>{methodLabel(v.method)}</Badge></TableCell>
                            <TableCell className="text-sm">{v.product?.productName ?? '—'}</TableCell>
                            <TableCell>{s !== null ? <span className={scoreColor(s)}>{s}</span> : '—'}</TableCell>
                            <TableCell><Badge className={passed ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'}>{passed ? 'Pass' : 'Fail'}</Badge></TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody></Table>
                  </div>
                );
                })()}
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {/* Compare Dealers Toggle */}
      <div className="mt-6">
        <button
          onClick={() => setShowCompare(!showCompare)}
          className="flex items-center gap-2 text-sm font-medium text-emerald-600 dark:text-emerald-400 hover:text-emerald-700 dark:hover:text-emerald-300 transition-colors"
        >
          <GitCompareArrows className="size-4" />
          Compare Dealers
          {showCompare ? <ChevronUp className="size-3.5" /> : <ChevronDown className="size-3.5" />}
        </button>
        {showCompare && <div className="mt-4"><DealerComparison /></div>}
      </div>
    </motion.div>
  );
}
