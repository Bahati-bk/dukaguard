'use client';
import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { GitCompareArrows, Store, MapPin, Shield, ArrowRight } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';

// ── Helpers ────────────────────────────────────────────────────────────

const scoreColor = (s: number) =>
  s >= 70 ? 'text-emerald-600' : s >= 40 ? 'text-amber-600' : 'text-red-600';
const ringColor = (s: number) =>
  s >= 70 ? 'ring-emerald-500' : s >= 40 ? 'ring-amber-500' : 'ring-red-500';
const barCls = (v: number) =>
  v >= 70
    ? '[&>div]:bg-emerald-500'
    : v >= 40
      ? '[&>div]:bg-amber-500'
      : '[&>div]:bg-red-500';

const getGrade = (s: number) => s >= 90 ? 'A+' : s >= 80 ? 'A' : s >= 65 ? 'B' : s >= 50 ? 'C' : s >= 35 ? 'D' : 'F';

const fadeIn = {
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.35 },
};

// ── Types ──────────────────────────────────────────────────────────────

interface DealerOption {
  id: string;
  shopName: string;
  district: string;
  verificationCount: number;
  reportCount: number;
  trustScore: { score: number; verificationPassRate: number; reportDensity: number } | null;
}

interface TrustDetail {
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

function MetricRow({ label, left, right, invert }: { label: string; left: number; right: number; invert?: boolean }) {
  const better = invert ? left <= right : left >= right;
  return (
    <div className="grid grid-cols-[1fr,2fr,auto,2fr,1fr] items-center gap-2 text-sm">
      <span className={`text-right font-semibold ${better ? scoreColor(left) : 'text-muted-foreground'}`}>{Math.round(left)}</span>
      <Progress value={left} className={`h-2 ${barCls(left)}`} />
      <span className="text-xs text-muted-foreground px-1">{label}</span>
      <Progress value={right} className={`h-2 ${barCls(right)}`} />
      <span className={`font-semibold ${!better ? scoreColor(right) : 'text-muted-foreground'}`}>{Math.round(right)}</span>
    </div>
  );
}

export function DealerComparison() {
  const [dealers, setDealers] = useState<DealerOption[]>([]);
  const [leftId, setLeftId] = useState('');
  const [rightId, setRightId] = useState('');
  const [leftTrust, setLeftTrust] = useState<TrustDetail | null>(null);
  const [rightTrust, setRightTrust] = useState<TrustDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingDetail, setLoadingDetail] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch('/api/v1/dealers?sort=risk&limit=50');
        if (!res.ok) throw new Error('Failed to fetch dealers');
        const json = await res.json();
        const list = Array.isArray(json) ? json : [];
        setDealers(list);
        if (list.length >= 2) {
          setLeftId(list[0].id);
          setRightId(list[1].id);
        }
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const fetchTrust = async (id: string) => {
    const res = await fetch(`/api/v1/dealers/${id}/trust-score`);
    if (!res.ok) return null;
    const json = await res.json();
    const t = json.trustScore ?? json.data ?? json;
    const cf = typeof t.contributingFactors === 'string' ? JSON.parse(t.contributingFactors) : (t.contributingFactors || {});
    return { score: t.score ?? 0, verificationPassRate: t.verificationPassRate ?? 0, reportDensity: t.reportDensity ?? 0, contributingFactors: cf } as TrustDetail;
  };

  useEffect(() => {
    if (!leftId || !rightId) return;
    setLoadingDetail(true);
    Promise.all([fetchTrust(leftId), fetchTrust(rightId)]).then(([lt, rt]) => {
      setLeftTrust(lt);
      setRightTrust(rt);
      setLoadingDetail(false);
    });
  }, [leftId, rightId]);

  const leftDealer = dealers.find((d) => d.id === leftId);
  const rightDealer = dealers.find((d) => d.id === rightId);

  return (
    <motion.div {...fadeIn} className="space-y-6">
      {/* Selectors */}
      <Card>
        <CardHeader><CardTitle className="text-base flex items-center gap-2"><GitCompareArrows className="h-4 w-4 text-emerald-600" />Dealer Comparison</CardTitle></CardHeader>
        <CardContent className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4">
          {loading ? (
            <><Skeleton className="h-9 flex-1" /><Skeleton className="h-9 flex-1" /></>
          ) : (
            <>
              <Select value={leftId} onValueChange={setLeftId}>
                <SelectTrigger className="flex-1"><SelectValue placeholder="Dealer A..." /></SelectTrigger>
                <SelectContent>{dealers.map((d) => <SelectItem key={d.id} value={d.id}>{d.shopName} ({d.district})</SelectItem>)}</SelectContent>
              </Select>
              <ArrowRight className="h-4 w-4 text-muted-foreground hidden sm:block shrink-0" />
              <Select value={rightId} onValueChange={setRightId}>
                <SelectTrigger className="flex-1"><SelectValue placeholder="Dealer B..." /></SelectTrigger>
                <SelectContent>{dealers.map((d) => <SelectItem key={d.id} value={d.id}>{d.shopName} ({d.district})</SelectItem>)}</SelectContent>
              </Select>
            </>
          )}
        </CardContent>
      </Card>

      {(!leftId || !rightId) && <p className="text-muted-foreground text-sm text-center py-12">Select two dealers to compare.</p>}

      {leftId && rightId && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {[{ d: leftDealer, t: leftTrust }, { d: rightDealer, t: rightTrust }].map((side, idx) => {
            const s = side.t?.score ?? side.d?.trustScore?.score ?? 0;
            return (
              <Card key={idx} className={`card-hover ring-2 ${ringColor(s)}/30`}>
                <CardContent className="p-6 flex flex-col items-center">
                  {loadingDetail ? <Skeleton className="h-32 w-32 rounded-full" /> : (
                    <>
                      <div className={`relative h-36 w-36 rounded-full ring-4 ${ringColor(s)} flex items-center justify-center bg-gradient-to-br from-stone-50 to-stone-100 dark:from-stone-900 dark:to-stone-800`}>
                        <Shield className={`absolute -top-1 -right-1 h-5 w-5 ${scoreColor(s)}`} />
                        <span className={`text-3xl font-bold ${scoreColor(s)}`}>{s}</span>
                      </div>
                      <p className={`text-lg font-semibold mt-3 ${scoreColor(s)}`}>Grade {getGrade(s)}</p>
                      {side.d && (
                        <div className="mt-1 text-center text-sm text-muted-foreground space-y-0.5">
                          <p className="flex items-center justify-center gap-1"><Store className="h-3.5 w-3.5" />{side.d.shopName}</p>
                          <p className="flex items-center justify-center gap-1"><MapPin className="h-3.5 w-3.5" />{side.d.district}</p>
                        </div>
                      )}
                      <div className="flex gap-3 mt-3">
                        <Badge variant="secondary">{side.d?.verificationCount ?? 0} verifications</Badge>
                        <Badge variant="outline" className="text-red-600 border-red-200">{side.d?.reportCount ?? 0} reports</Badge>
                      </div>
                    </>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {leftId && rightId && !loadingDetail && leftTrust && rightTrust && (
        <Card>
          <CardHeader><CardTitle className="text-base">Metric Breakdown</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <MetricRow label="Pass Rate" left={leftTrust.verificationPassRate} right={rightTrust.verificationPassRate} />
            <MetricRow label="Report Density" left={leftTrust.reportDensity * 100} right={rightTrust.reportDensity * 100} invert />
            <MetricRow label="Self-Checks" left={Math.min(leftTrust.contributingFactors.selfCheckCount * 10, 100)} right={Math.min(rightTrust.contributingFactors.selfCheckCount * 10, 100)} />
            <MetricRow label="Recency" left={100 - Math.min(leftTrust.contributingFactors.reportRecencyWeight * 100, 100)} right={100 - Math.min(rightTrust.contributingFactors.reportRecencyWeight * 100, 100)} />
          </CardContent>
        </Card>
      )}
    </motion.div>
  );
}
