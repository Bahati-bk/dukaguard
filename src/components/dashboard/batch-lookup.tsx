'use client'

import { useState, useEffect, useCallback } from 'react'
import { motion } from 'framer-motion'
import { formatDistanceToNow } from 'date-fns'
import { Search, Clock, Info, AlertTriangle, CheckCircle2, XCircle, Loader2, X } from 'lucide-react'
import { useTranslation } from '@/lib/i18n'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'

interface BatchVif {
  id: string; method: string; compositeScore: number | null
  cvConfidenceScore: number | null; officialCodeResult: string | null
  createdAt: string; dealer?: { shopName: string; district: string } | null
  batch?: { batchCode: string; isRecalled: boolean } | null
  product?: { productName: string; category: string } | null
}

interface BatchResult {
  batchCode: string; productName: string; category: string
  isRecalled: boolean; verifications: BatchVif[]
}

const STORAGE_KEY = 'dukaguard-recent-batches'
const METHOD_LABELS: Record<string, string> = { cv_scan: 'CV Scan', official_code: 'Code Check', composite: 'Composite' }

function loadRecent(): string[] {
  if (typeof window === 'undefined') return []
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]') } catch { return [] }
}

function saveRecent(codes: string[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(codes.slice(0, 5)))
}

export function BatchLookup() {
  const { t } = useTranslation()
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<BatchResult | null>(null)
  const [notFound, setNotFound] = useState(false)
  const [recent, setRecent] = useState<string[]>(() => loadRecent())
  const [allVifs, setAllVifs] = useState<BatchVif[]>([])

  useEffect(() => {
    fetch('/api/v1/verifications')
      .then(r => r.json())
      .then(d => setAllVifs(d.verifications || []))
      .catch(() => {})
  }, [])

  const doSearch = useCallback((code: string) => {
    const trimmed = code.trim()
    if (!trimmed) return
    setQuery(trimmed); setLoading(true); setNotFound(false); setResult(null)
    const timer = setTimeout(() => {
      const matched = allVifs.filter(v => v.batch?.batchCode?.toLowerCase() === trimmed.toLowerCase())
      if (matched.length === 0) { setNotFound(true); setResult(null) }
      else {
        const first = matched[0]
        setResult({
          batchCode: first.batch!.batchCode, productName: first.product?.productName || 'Unknown',
          category: first.product?.category || 'N/A', isRecalled: first.batch!.isRecalled,
          verifications: matched.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        })
      }
      setRecent(prev => {
        const next = [trimmed, ...prev.filter(c => c.toLowerCase() !== trimmed.toLowerCase())]
        saveRecent(next); return next
      })
      setLoading(false)
    }, 150)
    return () => clearTimeout(timer)
  }, [allVifs])

  const handleKeyDown = (e: React.KeyboardEvent) => { if (e.key === 'Enter') doSearch(query) }

  const scoreBadge = (score: number | null) => {
    if (score === null) return <Badge variant='outline'>N/A</Badge>
    const pass = score >= 50
    return <Badge className={pass ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400' : 'bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-400'}>{score}% {pass ? <CheckCircle2 className='inline size-3 ml-1' /> : <XCircle className='inline size-3 ml-1' />}</Badge>
  }

  return (
    <div className='space-y-6'>
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
        <Card className='card-hover'>
          <CardHeader className='pb-3'>
            <CardTitle className='flex items-center gap-2'><Search className='size-5 text-emerald-600' /> {t('lookup')}</CardTitle>
            <CardDescription>{t('enter_batch_code')}</CardDescription>
          </CardHeader>
          <CardContent>
            <div className='relative'>
              <Search className='absolute left-2.5 top-1/2 -translate-y-1/2 size-4 text-muted-foreground' />
              <Input value={query} onChange={e => setQuery(e.target.value)} onKeyDown={handleKeyDown}
                placeholder={t('enter_batch_code')} className='pl-9 pr-10 h-11 bg-muted/50' />
              {loading && <Loader2 className='absolute right-3 top-1/2 -translate-y-1/2 size-4 animate-spin text-emerald-600' />}
              {query && !loading && <button onClick={() => { setQuery(''); setResult(null); setNotFound(false) }} className='absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground'><X className='size-4' /></button>}
            </div>
            {recent.length > 0 && !result && !notFound && (
              <div className='flex items-center gap-2 mt-3 flex-wrap'>
                <Clock className='size-3.5 text-muted-foreground shrink-0' />
                <span className='text-xs text-muted-foreground'>{t('recent_searches')}:</span>
                {recent.map(code => (
                  <Button key={code} variant='outline' size='sm' className='h-7 text-xs'
                    onClick={() => doSearch(code)}>{code}</Button>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>

      {notFound && (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
          <Card className='border-amber-300 dark:border-amber-800'>
            <CardContent className='py-8 text-center'>
              <AlertTriangle className='size-10 text-amber-500 mx-auto mb-3' />
              <p className='font-semibold text-amber-700 dark:text-amber-400'>Batch Not Found</p>
              <p className='text-sm text-muted-foreground mt-1'>No batch matches &quot;{query}&quot;. Check the code and try again, or try one of the recent searches above.</p>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {result && (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className='space-y-4'>
          <Card className='card-hover'>
            <CardHeader className='pb-3'>
              <div className='flex items-center justify-between flex-wrap gap-2'>
                <div>
                  <CardTitle className='text-lg font-mono'>{result.batchCode}</CardTitle>
                  <CardDescription className='mt-1'>{result.productName} · {result.category}</CardDescription>
                </div>
                <div className='flex items-center gap-2'>
                  {result.isRecalled && <Badge className='bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-400'><AlertTriangle className='size-3 mr-1' />Recalled</Badge>}
                  <Badge variant='outline'>{result.verifications.length} checks</Badge>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className='grid grid-cols-2 sm:grid-cols-4 gap-3'>
                {[
                  { label: 'Pass Rate', value: result.verifications.length ? Math.round(result.verifications.filter(v => (v.compositeScore ?? v.cvConfidenceScore ?? 0) >= 50).length / result.verifications.length * 100) + '%' : 'N/A', color: 'text-emerald-600' },
                  { label: 'Avg Score', value: result.verifications.length ? Math.round(result.verifications.reduce((s, v) => s + (v.compositeScore ?? v.cvConfidenceScore ?? 0), 0) / result.verifications.length) + '%' : 'N/A', color: '' },
                  { label: 'Category', value: result.category, color: '' },
                  { label: 'Status', value: result.isRecalled ? 'Recalled' : 'Active', color: result.isRecalled ? 'text-red-600' : 'text-emerald-600' },
                ].map(item => (
                  <div key={item.label} className='rounded-lg bg-muted/50 p-3'>
                    <p className='text-xs text-muted-foreground'>{item.label}</p>
                    <p className={`text-sm font-semibold mt-0.5 ${item.color}`}>{item.value}</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card className='card-hover'>
            <CardHeader className='pb-3'>
              <CardTitle className='text-base'>Verification History</CardTitle>
              <CardDescription>All checks performed on this batch</CardDescription>
            </CardHeader>
            <CardContent>
              <div className='max-h-96 overflow-y-auto rounded-md border'>
                <Table><TableHeader><TableRow className='hover:bg-transparent'>
                  <TableHead>Date</TableHead><TableHead>Method</TableHead><TableHead>Score</TableHead><TableHead>Dealer</TableHead>
                </TableRow></TableHeader><TableBody>
                  {result.verifications.map(v => (
                    <TableRow key={v.id} className='data-table-row'>
                      <TableCell className='text-xs whitespace-nowrap'>{formatDistanceToNow(new Date(v.createdAt), { addSuffix: true })}</TableCell>
                      <TableCell><Badge variant='outline'>{METHOD_LABELS[v.method] || v.method}</Badge></TableCell>
                      <TableCell>{scoreBadge(v.compositeScore ?? v.cvConfidenceScore)}</TableCell>
                      <TableCell className='text-xs'>{v.dealer ? `${v.dealer.shopName} (${v.dealer.district})` : '—'}</TableCell>
                    </TableRow>
                  ))}
                </TableBody></Table>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}

      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }}>
        <Card className='bg-muted/30'>
          <CardContent className='py-4'>
            <div className='flex items-start gap-3'>
              <Info className='size-5 text-emerald-600 shrink-0 mt-0.5' />
              <div className='text-sm text-muted-foreground space-y-1'>
                <p className='font-medium text-foreground'>What is Batch Verification?</p>
                <p>Each agricultural product batch is assigned a unique code at manufacture. DukaGuard verifies these batches using CV scans, official code checks, and composite analysis to detect counterfeit inputs before they reach Uganda&apos;s farmers.</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  )
}
