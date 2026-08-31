'use client';

import { useEffect, useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { Package, Leaf, Droplets, Bug, HeartPulse, Hash, ShieldCheck, BarChart3, Layers } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Skeleton } from '@/components/ui/skeleton';
import { TableSearchBar } from '@/components/shared/table-search-bar';

const CATEGORIES = ['All', 'Seeds', 'Fertilizers', 'Pesticides', 'Veterinary'] as const;
type CategoryFilter = (typeof CATEGORIES)[number];

const categoryBadgeCls: Record<string, string> = {
  seed: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-400',
  fertilizer: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-400',
  pesticide: 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-400',
  veterinary: 'bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-400',
};

const categoryIcon: Record<string, React.ReactNode> = {
  seed: <Leaf className="size-3" />,
  fertilizer: <Droplets className="size-3" />,
  pesticide: <Bug className="size-3" />,
  veterinary: <HeartPulse className="size-3" />,
};

const passRateColor = (rate: number) => {
  if (rate >= 70) return '[&>div]:bg-emerald-500';
  if (rate >= 40) return '[&>div]:bg-amber-500';
  return '[&>div]:bg-red-500';
};

const passRateLabel = (rate: number) => {
  if (rate >= 70) return 'text-emerald-600 dark:text-emerald-400';
  if (rate >= 40) return 'text-amber-600 dark:text-amber-400';
  return 'text-red-600 dark:text-red-400';
};

interface ProductRow {
  id: string;
  productName: string;
  category: string;
  officialCodeScheme: string | null;
  brandName: string | null;
  batchCount: number;
  passCount: number;
  failCount: number;
  reportCount: number;
}

interface StatsRow {
  totalProducts?: number;
  totalBatches?: number;
  totalVerifications?: number;
  totalReports?: number;
  [key: string]: number | undefined;
}

export function ProductCatalog() {
  const [products, setProducts] = useState<ProductRow[]>([]);
  const [stats, setStats] = useState<StatsRow>({});
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<CategoryFilter>('All');

  useEffect(() => {
    Promise.all([
      fetch('/api/v1/products').then((r) => r.json()),
      fetch('/api/v1/stats').then((r) => r.json()),
    ])
      .then(([p, s]) => { setProducts(p); setStats(s); })
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    let list = products;
    if (filter !== 'All') {
      const catMap: Record<string, string> = { Seeds: 'seed', Fertilizers: 'fertilizer', Pesticides: 'pesticide', Veterinary: 'veterinary' };
      list = list.filter((p) => p.category === catMap[filter]);
    }
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        (p) => p.productName.toLowerCase().includes(q) || (p.brandName ?? '').toLowerCase().includes(q),
      );
    }
    return list;
  }, [products, filter, search]);

  const avgPassRate = useMemo(() => {
    if (!products.length) return 0;
    const total = products.reduce((s, p) => s + ((p.passCount / Math.max(p.passCount + p.failCount, 1)) * 100), 0);
    return Math.round(total / products.length);
  }, [products]);

  const mostVerified = useMemo(() => {
    if (!products.length) return '—';
    return products.reduce((a, b) => (a.passCount + a.failCount > b.passCount + b.failCount ? a : b)).productName;
  }, [products]);

  const categories = useMemo(() => new Set(products.map((p) => p.category)).size, [products]);

  const getPassRate = (p: ProductRow) => Math.round((p.passCount / Math.max(p.passCount + p.failCount, 1)) * 100);

  if (loading) {
    return (
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 }} className="space-y-6">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-24 rounded-xl" />)}</div>
        <div className="flex gap-3"><Skeleton className="h-9 w-64" /><Skeleton className="h-9 w-48" /></div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-44 rounded-xl" />)}</div>
      </motion.div>
    );
  }

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 }} className="space-y-6">
      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="card-hover"><CardContent className="p-4"><div className="flex items-center gap-3"><div className="rounded-lg bg-emerald-100 dark:bg-emerald-950/60 p-2"><Package className="size-4 text-emerald-600 dark:text-emerald-400" /></div><div><p className="text-xs text-muted-foreground">Total Products</p><p className="text-xl font-bold tabular-nums">{products.length}</p></div></div></CardContent></Card>
        <Card className="card-hover"><CardContent className="p-4"><div className="flex items-center gap-3"><div className="rounded-lg bg-teal-100 dark:bg-teal-950/60 p-2"><BarChart3 className="size-4 text-teal-600 dark:text-teal-400" /></div><div><p className="text-xs text-muted-foreground">Avg Pass Rate</p><p className="text-xl font-bold tabular-nums">{avgPassRate}%</p></div></div></CardContent></Card>
        <Card className="card-hover"><CardContent className="p-4"><div className="flex items-center gap-3"><div className="rounded-lg bg-amber-100 dark:bg-amber-950/60 p-2"><ShieldCheck className="size-4 text-amber-600 dark:text-amber-400" /></div><div><p className="text-xs text-muted-foreground">Most Verified</p><p className="text-sm font-semibold truncate max-w-[140px]">{mostVerified}</p></div></div></CardContent></Card>
        <Card className="card-hover"><CardContent className="p-4"><div className="flex items-center gap-3"><div className="rounded-lg bg-purple-100 dark:bg-purple-950/60 p-2"><Layers className="size-4 text-purple-600 dark:text-purple-400" /></div><div><p className="text-xs text-muted-foreground">Categories</p><p className="text-xl font-bold tabular-nums">{categories}</p></div></div></CardContent></Card>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center">
        <div className="flex flex-wrap gap-1.5">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setFilter(cat)}
              className={`px-3 py-1.5 text-xs font-medium rounded-full transition-colors ${
                filter === cat
                  ? 'bg-emerald-600 text-white dark:bg-emerald-500'
                  : 'bg-muted text-muted-foreground hover:bg-muted/80 hover:text-foreground'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
        <TableSearchBar
          value={search}
          onChange={setSearch}
          placeholder="Search products or brands..."
          className="w-full sm:w-64 ml-auto"
        />
      </div>

      {/* Product Grid */}
      {filtered.length === 0 ? (
        <Card><CardContent className="flex flex-col items-center justify-center py-16 text-center"><Package className="size-10 text-muted-foreground/40 mb-3" /><p className="text-sm text-muted-foreground">No products match your filter.</p></CardContent></Card>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((p) => {
            const rate = getPassRate(p);
            return (
              <Card key={p.id} className="card-hover">
                <CardContent className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-semibold text-sm leading-tight">{p.productName}</h3>
                    {p.brandName && <Badge variant="outline" className="text-[10px] shrink-0">{p.brandName}</Badge>}
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <Badge variant="secondary" className={`text-[10px] gap-1 ${categoryBadgeCls[p.category] ?? ''}`}>
                      {categoryIcon[p.category]}{p.category.charAt(0).toUpperCase() + p.category.slice(1)}
                    </Badge>
                    {p.officialCodeScheme && (
                      <span className="flex items-center gap-1 text-[10px] text-muted-foreground"><Hash className="size-3" />{p.officialCodeScheme.replace(/_/g, ' ')} Verified</span>
                    )}
                  </div>
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-muted-foreground">Pass Rate</span>
                      <span className={`font-semibold tabular-nums ${passRateLabel(rate)}`}>{rate}%</span>
                    </div>
                    <Progress value={rate} className={`h-2 ${passRateColor(rate)}`} />
                  </div>
                  <div className="flex items-center gap-3 text-xs text-muted-foreground tabular-nums">
                    <span>{p.batchCount} batch{p.batchCount !== 1 ? 'es' : ''}</span>
                    <span>{p.passCount + p.failCount} verifications</span>
                    <span>{p.reportCount} report{p.reportCount !== 1 ? 's' : ''}</span>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </motion.div>
  );
}
