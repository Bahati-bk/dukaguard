'use client';

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { formatDistanceToNow } from 'date-fns';
import { CheckCircle, XCircle, AlertTriangle, Clock, Activity } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';

// ── Types ────────────────────────────────────────────────────────────────────

interface VifRow {
  id: string; method: string; cvConfidenceScore: number | null;
  officialCodeResult: string | null; compositeScore: number | null;
  createdAt: string;
  product: { productName: string } | null;
}

interface RptRow {
  id: string; failureType: string; createdAt: string;
  dealer: { district: string } | null;
}

interface TimelineEntry {
  id: string;
  icon: React.ReactNode;
  dotColor: string;
  message: string;
  method: string;
  timestamp: string;
}

// ── Helpers ──────────────────────────────────────────────────────────────────

function methodBadge(method: string) {
  switch (method) {
    case 'cv_scan': return <Badge className="bg-emerald-100 text-emerald-700 border-emerald-200 dark:bg-emerald-950 dark:text-emerald-300 dark:border-emerald-800 text-[10px] px-1.5 py-0">CV Scan</Badge>;
    case 'official_code': return <Badge className="bg-amber-100 text-amber-700 border-amber-200 dark:bg-amber-950 dark:text-amber-300 dark:border-amber-800 text-[10px] px-1.5 py-0">Code</Badge>;
    case 'composite': return <Badge className="bg-purple-100 text-purple-700 border-purple-200 dark:bg-purple-950 dark:text-purple-300 dark:border-purple-800 text-[10px] px-1.5 py-0">Composite</Badge>;
    default: return null;
  }
}

function getScore(v: VifRow): number | null {
  if (v.method === 'cv_scan') return v.cvConfidenceScore;
  if (v.method === 'composite') return v.compositeScore;
  return v.officialCodeResult === 'valid' ? 100 : v.officialCodeResult === 'invalid' ? 0 : null;
}

function methodLabel(m: string) {
  switch (m) {
    case 'cv_scan': return 'CV Scan';
    case 'official_code': return 'Code Lookup';
    case 'composite': return 'Composite';
    default: return m;
  }
}

function failureLabel(ft: string) {
  return ft.replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase());
}

// ── Component ────────────────────────────────────────────────────────────────

export function ActivityTimeline() {
  const [entries, setEntries] = useState<TimelineEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const [vRes, rRes] = await Promise.all([
          fetch('/api/v1/verifications?limit=15'),
          fetch('/api/v1/reports?limit=10'),
        ]);
        const vData = await vRes.json();
        const vifs: VifRow[] = (vData.verifications ?? vData).slice(0, 15);
        const rpts: RptRow[] = (await rRes.json()).slice(0, 10);

        const items: TimelineEntry[] = [];

        for (const v of vifs) {
          const score = getScore(v);
          const pass = score !== null && score >= 50;
          const fail = score !== null && score < 50;
          items.push({
            id: v.id,
            icon: pass ? <CheckCircle className="h-4 w-4 text-emerald-500" /> : fail ? <XCircle className="h-4 w-4 text-red-500" /> : <CheckCircle className="h-4 w-4 text-muted-foreground" />,
            dotColor: pass ? 'bg-emerald-500' : fail ? 'bg-red-500' : 'bg-gray-400',
            message: score !== null
              ? `CV scan of ${v.product?.productName ?? 'Unknown'} — Score: ${Math.round(score)} (${pass ? 'Pass' : 'Fail'})`
              : `Verification of ${v.product?.productName ?? 'Unknown'} — Pending`,
            method: methodLabel(v.method),
            timestamp: v.createdAt,
          });
        }

        for (const r of rpts) {
          items.push({
            id: r.id,
            icon: <AlertTriangle className="h-4 w-4 text-amber-500" />,
            dotColor: 'bg-amber-500',
            message: `Report: ${failureLabel(r.failureType)} in ${r.dealer?.district ?? 'Unknown'}`,
            method: 'Report',
            timestamp: r.createdAt,
          });
        }

        items.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
        setEntries(items);
      } catch {
        /* silently fail */
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, delay: 0.25 }}>
      <Card className="card-hover">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2">
            <Activity className="h-5 w-5 text-emerald-600" />
            Activity Timeline
          </CardTitle>
          <CardDescription>Unified verification and report activity</CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-4 px-2">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="flex gap-3 items-start">
                  <Skeleton className="h-5 w-5 rounded-full shrink-0 mt-0.5" />
                  <div className="flex-1 space-y-1.5">
                    <Skeleton className="h-3.5 w-full" />
                    <Skeleton className="h-3 w-20" />
                  </div>
                </div>
              ))}
            </div>
          ) : entries.length === 0 ? (
            <p className="text-sm text-muted-foreground py-8 text-center">No recent activity</p>
          ) : (
            <div className="max-h-[400px] overflow-y-auto pr-1" style={{ scrollbarWidth: 'thin' }}>
              <div className="relative pl-6">
                <div className="absolute left-[9px] top-1 bottom-1 w-px bg-border" />
                {entries.map((e) => (
                  <div key={e.id} className="relative flex items-start gap-3 py-2.5">
                    <span className={`absolute -left-6 top-3.5 h-[10px] w-[10px] rounded-full ${e.dotColor} ring-2 ring-background`} />
                    <div className="mt-0.5 shrink-0">{e.icon}</div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm leading-snug">{e.message}</p>
                      <div className="mt-1 flex items-center gap-2 flex-wrap">
                        {methodBadge(e.method)}
                        <span className="text-xs text-muted-foreground flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {formatDistanceToNow(new Date(e.timestamp), { addSuffix: true })}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
}
