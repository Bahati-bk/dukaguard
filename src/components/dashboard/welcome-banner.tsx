'use client';

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowUp, ArrowDown } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { useTranslation } from '@/lib/i18n';

interface ComparisonData {
  current: { total: number; passRate: number; avgScore: number; reports: number };
  previous: { total: number; passRate: number; avgScore: number; reports: number };
  changes: { verifications: string; passRate: string; avgScore: string; reports: string };
}

function getGreeting(t: (k: string) => string): string {
  const h = new Date().getHours();
  if (h < 12) return t('good_morning');
  if (h < 17) return t('good_afternoon');
  return t('good_evening');
}

function isPositive(val: string): boolean {
  return val.startsWith('+') && val !== '+0%' && val !== '+0pp' && val !== '+0';
}

function ChangeChip({ label, value }: { label: string; value: string }) {
  const positive = isPositive(value);
  return (
    <div className="flex items-center gap-1 text-xs sm:text-sm">
      {positive
        ? <ArrowUp className="h-3 w-3 text-emerald-300" />
        : <ArrowDown className="h-3 w-3 text-red-300" />
      }
      <span className={positive ? 'text-emerald-100 font-medium' : 'text-red-200 font-medium'}>{value}</span>
      <span className="text-teal-100/70 hidden sm:inline">{label}</span>
    </div>
  );
}

export function WelcomeBanner() {
  const { t } = useTranslation();
  const [data, setData] = useState<ComparisonData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch('/api/v1/stats/comparison');
        if (!res.ok) throw new Error();
        setData(await res.json());
      } catch { setError(true); } finally { setLoading(false); }
    })();
  }, []);

  if (error || (!loading && !data)) return null;

  if (loading) {
    return (
      <div className="rounded-xl bg-gradient-to-r from-emerald-600/95 via-emerald-600 to-teal-600 px-5 py-4 shadow-lg ring-1 ring-emerald-500/20">
        <div className="flex items-center gap-4">
          <Skeleton className="h-5 w-40 bg-white/20" />
          <div className="flex gap-4">
            <Skeleton className="h-4 w-28 bg-white/15" />
            <Skeleton className="h-4 w-24 bg-white/15" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: 'easeOut' }}
      className="rounded-xl bg-gradient-to-r from-emerald-600/95 via-emerald-600 to-teal-600 px-5 py-4 text-white shadow-lg ring-1 ring-emerald-500/20 relative overflow-hidden"
    >
      <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent" />
      <div className="relative flex flex-wrap items-center gap-x-4 gap-y-1">
        <span className="text-base sm:text-xl font-semibold">{getGreeting(t)} 👋</span>
        <div className="hidden sm:block h-4 w-px bg-white/25" />
        <ChangeChip label={t('verification_count')} value={data!.changes.verifications} />
        <ChangeChip label={t('pass_rate')} value={data!.changes.passRate} />
        <ChangeChip label={t('avg_trust_score')} value={data!.changes.avgScore} />
        <ChangeChip label={t('report_count')} value={data!.changes.reports} />
      </div>
    </motion.div>
  );
}
