'use client';

import { useEffect, useState, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Cpu, Upload, CheckCircle, Clock, AlertCircle, Plus } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogClose,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';

interface ModelVersion {
  id: string; versionTag: string; category: string;
  fileUrl: string | null; signatureHash: string | null;
  isActive: boolean; releasedAt: string;
}

const fadeIn = { initial: { opacity: 0, y: 10 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.3 } };

function categoryBadge(cat: string) {
  const s = cat === 'seed'
    ? 'bg-emerald-100 text-emerald-700 border-emerald-200 dark:bg-emerald-950 dark:text-emerald-300 dark:border-emerald-800'
    : 'bg-amber-100 text-amber-700 border-amber-200 dark:bg-amber-950 dark:text-amber-300 dark:border-amber-800';
  return <Badge className={s}>{cat === 'seed' ? 'Seeds' : 'Fertilizer'}</Badge>;
}

function statusIcon(active: boolean) {
  if (active) return <CheckCircle className="h-4 w-4 text-emerald-500" />;
  return <Clock className="h-4 w-4 text-muted-foreground" />;
}

export function ModelVersionMgmt() {
  const [versions, setVersions] = useState<ModelVersion[]>([]);
  const [cvPassRate, setCvPassRate] = useState(0);
  const [totalCv, setTotalCv] = useState(0);
  const [loading, setLoading] = useState(true);
  const [deployOpen, setDeployOpen] = useState(false);
  const [newTag, setNewTag] = useState('');
  const [newCat, setNewCat] = useState('seed');
  const [newActivate, setNewActivate] = useState(true);
  const [deploying, setDeploying] = useState(false);

  const fetchData = useCallback(async () => {
    try {
      const res = await fetch('/api/v1/model-versions');
      if (!res.ok) throw new Error();
      const d = await res.json();
      setVersions(d.versions || []);
      setCvPassRate(d.cvPassRate || 0);
      setTotalCv(d.totalCvVerifications || 0);
    } catch {} finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleDeploy = async () => {
    if (!newTag.trim()) return;
    setDeploying(true);
    try {
      const res = await fetch('/api/v1/model-versions', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ versionTag: newTag, category: newCat, activate: newActivate }),
      });
      if (res.ok) { setDeployOpen(false); setNewTag(''); fetchData(); }
    } catch {} finally { setDeploying(false); }
  };

  const activeVersions = versions.filter(v => v.isActive);

  return (
    <motion.div {...fadeIn} className="space-y-6">
      {/* KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {loading ? Array.from({ length: 3 }).map((_, i) => (
          <Card key={i} className="p-5"><Skeleton className="h-10 w-10 rounded-xl" /><Skeleton className="mt-3 h-8 w-20" /><Skeleton className="mt-1 h-3 w-28" /></Card>
        )) : (
          <>
            <Card className="card-hover p-5 border-b-2 border-emerald-200 dark:border-emerald-800">
              <div className="rounded-xl p-3 bg-gradient-to-br from-emerald-50 to-teal-50 text-emerald-600 dark:from-emerald-950/50 dark:to-teal-950/50 dark:text-emerald-400">
                <Cpu className="h-5 w-5" />
              </div>
              <div className="mt-3">
                <p className="text-4xl font-extrabold tracking-tighter tabular-nums kpi-value leading-none">{activeVersions.length}</p>
                <p className="mt-1.5 text-[0.65rem] font-semibold uppercase tracking-[0.08em] text-muted-foreground/60">Active Models</p>
              </div>
            </Card>
            <Card className="card-hover p-5 border-b-2 border-amber-200 dark:border-amber-800">
              <div className="rounded-xl p-3 bg-gradient-to-br from-amber-50 to-orange-50 text-amber-600 dark:from-amber-950/50 dark:to-orange-950/50 dark:text-amber-400">
                <CheckCircle className="h-5 w-5" />
              </div>
              <div className="mt-3">
                <p className="text-4xl font-extrabold tracking-tighter tabular-nums kpi-value leading-none">{cvPassRate}%</p>
                <p className="mt-1.5 text-[0.65rem] font-semibold uppercase tracking-[0.08em] text-muted-foreground/60">CV Pass Rate</p>
              </div>
            </Card>
            <Card className="card-hover p-5 border-b-2 border-purple-200 dark:border-purple-800">
              <div className="rounded-xl p-3 bg-gradient-to-br from-purple-50 to-fuchsia-50 text-purple-600 dark:from-purple-950/50 dark:to-fuchsia-950/50 dark:text-purple-400">
                <Upload className="h-5 w-5" />
              </div>
              <div className="mt-3">
                <p className="text-4xl font-extrabold tracking-tighter tabular-nums kpi-value leading-none">{totalCv}</p>
                <p className="mt-1.5 text-[0.65rem] font-semibold uppercase tracking-[0.08em] text-muted-foreground/60">Total CV Scans</p>
              </div>
            </Card>
          </>
        )}
      </div>

      {/* Version List + Deploy */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div><CardTitle>Model Registry</CardTitle><CardDescription>CV model versions deployed for product verification</CardDescription></div>
          <Dialog open={deployOpen} onOpenChange={setDeployOpen}>
            <DialogTrigger asChild>
              <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700 text-white btn-press"><Plus className="h-4 w-4 mr-1.5" />Deploy New</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Deploy New Model Version</DialogTitle></DialogHeader>
              <div className="space-y-4 py-2">
                <div><label className="text-sm font-medium">Version Tag</label><Input placeholder="e.g. v2.1.0-rc1" value={newTag} onChange={e => setNewTag(e.target.value)} className="mt-1" /></div>
                <div><label className="text-sm font-medium">Category</label><Select value={newCat} onValueChange={setNewCat}><SelectTrigger className="mt-1"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="seed">Seeds</SelectItem><SelectItem value="fertilizer">Fertilizer</SelectItem></SelectContent></Select></div>
                <div className="flex items-center justify-between"><label className="text-sm font-medium">Activate Immediately</label><Switch checked={newActivate} onCheckedChange={setNewActivate} /></div>
              </div>
              <DialogFooter>
                <DialogClose asChild><Button variant="outline">Cancel</Button></DialogClose>
                <Button onClick={handleDeploy} disabled={deploying || !newTag.trim()} className="bg-emerald-600 hover:bg-emerald-700 text-white btn-press">{deploying ? 'Deploying...' : 'Deploy'}</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </CardHeader>
        <CardContent>
          {loading ? <div className="space-y-3">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-16 w-full" />)}</div>
          : versions.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground"><AlertCircle className="mx-auto h-8 w-8 mb-2 opacity-40" /><p>No model versions registered</p></div>
          ) : (
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {versions.map((v, i) => (
                <div key={v.id} className={`flex items-center justify-between gap-3 rounded-lg border p-3 transition-colors data-table-row ${v.isActive ? 'border-emerald-200 bg-emerald-50/50 dark:border-emerald-800 dark:bg-emerald-950/20' : ''}`}
                  style={{ animationDelay: `${i * 0.04}s` }}>
                  <div className="flex items-center gap-3 min-w-0">
                    {statusIcon(v.isActive)}
                    <div className="min-w-0">
                      <div className="flex items-center gap-2"><span className="font-mono font-semibold text-sm">{v.versionTag}</span>{categoryBadge(v.category)}{v.isActive && <Badge className="bg-emerald-600 text-white text-[0.6rem] px-1.5">LIVE</Badge>}</div>
                      <p className="text-xs text-muted-foreground mt-0.5">Released {new Date(v.releasedAt).toLocaleDateString()}</p>
                    </div>
                  </div>
                  {v.signatureHash && <span className="text-[0.6rem] font-mono text-muted-foreground truncate max-w-[100px]" title={v.signatureHash}>{v.signatureHash.slice(0, 12)}…</span>}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
}
