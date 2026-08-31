'use client';

import { useCallback, useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Package, Layers, Shield, BarChart3, AlertTriangle } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from '@/components/ui/table';
import { Skeleton } from '@/components/ui/skeleton';

interface ProductRow {
  id: string; productName: string; category: string;
  batchCount: number; totalVerifications: number; passRate: number; recalledBatches: number;
}

interface BrandDetail {
  brand: { id: string; name: string; country: string };
  products: ProductRow[];
  summary: { totalProducts: number; totalBatches: number; avgPassRate: number; totalVerifications: number; recalledBatches: number };
}

const fadeIn = { initial: { opacity: 0, y: 8 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.25 } };

function rateColor(r: number) {
  return r >= 70 ? 'text-emerald-600 dark:text-emerald-400' : r >= 40 ? 'text-amber-600 dark:text-amber-400' : 'text-red-600 dark:text-red-400';
}

function rateBarClass(r: number) {
  return r >= 70 ? '[&>div]:bg-emerald-500' : r >= 40 ? '[&>div]:bg-amber-500' : '[&>div]:bg-red-500';
}

function MiniKpi({ icon: Icon, label, value, accent }: { icon: React.ElementType; label: string; value: string | number; accent: 'emerald' | 'amber' | 'red' }) {
  const bg = accent === 'emerald'
    ? 'bg-gradient-to-br from-emerald-50 to-teal-50 text-emerald-600 dark:from-emerald-950/50 dark:to-teal-950/50 dark:text-emerald-400'
    : accent === 'amber'
    ? 'bg-gradient-to-br from-amber-50 to-orange-50 text-amber-600 dark:from-amber-950/50 dark:to-orange-950/50 dark:text-amber-400'
    : 'bg-gradient-to-br from-red-50 to-rose-50 text-red-600 dark:from-red-950/50 dark:to-rose-950/50 dark:text-red-400';
  return (
    <Card className="card-hover p-3.5">
      <div className={`inline-flex rounded-lg p-2 ${bg}`}><Icon className="h-4 w-4" /></div>
      <p className="mt-2 text-2xl font-extrabold tracking-tighter tabular-nums kpi-value leading-none">{value}</p>
      <p className="mt-1 text-[0.6rem] font-semibold uppercase tracking-[0.08em] text-muted-foreground/60">{label}</p>
    </Card>
  );
}

export function BrandDetailDialog({ brandId, open, onOpenChange }: {
  brandId: string | null; open: boolean; onOpenChange: (open: boolean) => void;
}) {
  const [data, setData] = useState<BrandDetail | null>(null);
  const [loading, setLoading] = useState(false);

  const fetchData = useCallback(async (id: string) => {
    setLoading(true);
    setData(null);
    try {
      const res = await fetch(`/api/v1/brands/${id}/detail`);
      if (res.ok) setData(await res.json());
    } catch {} finally { setLoading(false); }
  }, []);

  useEffect(() => {
    if (open && brandId) fetchData(brandId);
  }, [open, brandId, fetchData]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-3xl max-h-[85vh] overflow-y-auto">
        <AnimatePresence mode="wait">
          {loading ? (
            <motion.div key="skeleton" {...fadeIn} className="space-y-4">
              <div className="flex items-center gap-3"><Skeleton className="h-6 w-40" /><Skeleton className="h-5 w-16 rounded-full" /></div>
              <div className="grid grid-cols-4 gap-3">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-20 rounded-lg" />)}</div>
              {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-10 w-full" />)}
            </motion.div>
          ) : data ? (
            <motion.div key="content" {...fadeIn} className="space-y-5">
              <DialogHeader>
                <div className="flex items-center gap-2.5">
                  <DialogTitle className="text-xl">{data.brand.name}</DialogTitle>
                  <Badge variant="outline" className="border-emerald-300 text-emerald-700 dark:border-emerald-700 dark:text-emerald-400">{data.brand.country}</Badge>
                  {data.summary.recalledBatches > 0 && (
                    <Badge className="bg-amber-100 text-amber-700 border-amber-200 dark:bg-amber-950 dark:text-amber-300 dark:border-amber-800">
                      <AlertTriangle className="mr-1 h-3 w-3" />{data.summary.recalledBatches} Recalled
                    </Badge>
                  )}
                </div>
                <DialogDescription>Product and verification overview</DialogDescription>
              </DialogHeader>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <MiniKpi icon={Package} label="Products" value={data.summary.totalProducts} accent="emerald" />
                <MiniKpi icon={Layers} label="Batches" value={data.summary.totalBatches} accent="emerald" />
                <MiniKpi icon={Shield} label="Avg Pass Rate" value={`${data.summary.avgPassRate}%`} accent={data.summary.avgPassRate >= 70 ? 'emerald' : data.summary.avgPassRate >= 40 ? 'amber' : 'red'} />
                <MiniKpi icon={BarChart3} label="Verifications" value={data.summary.totalVerifications} accent="amber" />
              </div>
              <div className="max-h-64 overflow-y-auto">
                <Table>
                  <TableHeader><TableRow>
                    <TableHead>Product</TableHead><TableHead>Category</TableHead><TableHead className="text-center">Batches</TableHead>
                    <TableHead className="text-center">Verifications</TableHead><TableHead className="w-28">Pass Rate</TableHead><TableHead>Status</TableHead>
                  </TableRow></TableHeader>
                  <TableBody>
                    {data.products.map(p => (
                      <TableRow key={p.id} className="data-table-row">
                        <TableCell className="font-medium text-sm">{p.productName}</TableCell>
                        <TableCell className="text-sm text-muted-foreground capitalize">{p.category}</TableCell>
                        <TableCell className="text-center text-sm">{p.batchCount}</TableCell>
                        <TableCell className="text-center text-sm">{p.totalVerifications}</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1.5">
                            <Progress value={p.passRate} className={`h-1.5 w-14 ${rateBarClass(p.passRate)}`} />
                            <span className={`text-xs font-medium ${rateColor(p.passRate)}`}>{Math.round(p.passRate)}%</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          {p.recalledBatches > 0 ? (
                            <Badge className="bg-amber-100 text-amber-700 border-amber-200 dark:bg-amber-950 dark:text-amber-300 dark:border-amber-800 text-[0.65rem]">
                              <AlertTriangle className="mr-0.5 h-2.5 w-2.5" />{p.recalledBatches} recalled
                            </Badge>
                          ) : (
                            <Badge className="bg-emerald-100 text-emerald-700 border-emerald-200 dark:bg-emerald-950 dark:text-emerald-300 dark:border-emerald-800 text-[0.65rem]">Normal</Badge>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </DialogContent>
    </Dialog>
  );
}
