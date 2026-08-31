'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { ScanLine, ShieldCheck, ShieldAlert, ShieldX, RotateCcw, Zap, History, AlertTriangle, Smartphone } from 'lucide-react'
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { Separator } from '@/components/ui/separator'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { formatDistanceToNow } from 'date-fns'
import { ReportCounterfeitDialog } from '@/components/dashboard/report-counterfeit-dialog'
import { UssdSimulator } from '@/components/dashboard/ussd-simulator'

const PRODUCTS = [
  { id: 'naseco-maize', name: 'NASECO Hybrid Maize', category: 'seed', batch: 'NSE-MAIZE-2024-A1' },
  { id: 'naseco-beans', name: 'NASECO Beans (NABE 15)', category: 'seed', batch: 'NSE-BEAN-2024-B3' },
  { id: 'ufl-npk', name: 'UFL NPK 17-17-17', category: 'fertilizer', batch: 'UFL-NPK-2024-C2' },
  { id: 'ufl-dap', name: 'UFL DAP 18-46-0', category: 'fertilizer', batch: 'UFL-DAP-2024-D1' },
  { id: 'agrochem-cyper', name: 'AgroChem Cypermethrin 250EC', category: 'pesticide', batch: 'ACE-CYP-2024-E1' },
  { id: 'vetagri-iver', name: 'VetAgri Ivermectin 1%', category: 'vet', batch: 'VA-IVM-2024-F2' },
  { id: 'sunflower-hybrid', name: 'SUNFLOWER Hybrid Sunflower', category: 'seed', batch: 'SFW-SUN-2024-G1' },
] as const

type Category = 'seed' | 'fertilizer' | 'pesticide' | 'vet'
const RANGE: Record<Category, [number, number]> = { seed: [60, 95], fertilizer: [40, 80], pesticide: [20, 70], vet: [30, 75] }
const SCAN_STEPS = ['Analyzing texture...', 'Checking color consistency...', 'Computing authenticity score...']
const rand = (min: number, max: number) => Math.floor(Math.random() * (max - min + 1)) + min
const scoreColor = (s: number) => s >= 70 ? 'text-emerald-600 dark:text-emerald-400' : s >= 40 ? 'text-amber-600 dark:text-amber-400' : 'text-red-600 dark:text-red-400'
const ringColor = (s: number) => s >= 70 ? 'ring-emerald-500' : s >= 40 ? 'ring-amber-500' : 'ring-red-500'
const bgColor = (s: number) => s >= 70 ? 'bg-emerald-50 dark:bg-emerald-950/40' : s >= 40 ? 'bg-amber-50 dark:bg-amber-950/40' : 'bg-red-50 dark:bg-red-950/40'
const borderLeftColor = (s: number) => s >= 70 ? 'border-l-emerald-500' : s >= 40 ? 'border-l-amber-500' : 'border-l-red-500'
const labelForScore = (s: number) => s >= 70 ? 'Authentic' : s >= 40 ? 'Suspect' : 'Likely Counterfeit'
const barCls = (v: number) => v >= 70 ? '[&>div]:bg-emerald-500' : v >= 40 ? '[&>div]:bg-amber-500' : '[&>div]:bg-red-500'

interface ScanResult { score: number; texture: number; color: number; size: number; productName: string; batchCode: string; timestamp: number }

const ScoreIcon = ({ score }: { score: number }) => {
  if (score >= 70) return <ShieldCheck className={`h-5 w-5 ${scoreColor(score)}`} />
  if (score >= 40) return <ShieldAlert className={`h-5 w-5 ${scoreColor(score)}`} />
  return <ShieldX className={`h-5 w-5 ${scoreColor(score)}`} />
}

export function VerificationSimulator() {
  const [productId, setProductId] = useState(PRODUCTS[0].id)
  const [scanning, setScanning] = useState(false)
  const [progress, setProgress] = useState(0)
  const [stepText, setStepText] = useState('')
  const [result, setResult] = useState<{ score: number; texture: number; color: number; size: number } | null>(null)
  const [history, setHistory] = useState<ScanResult[]>([])
  const [reportOpen, setReportOpen] = useState(false)
  const [reportProduct, setReportProduct] = useState('')
  const [reportBatch, setReportBatch] = useState('')
  const [mode, setMode] = useState<'cv' | 'ussd'>('cv')
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const clearTimers = useCallback(() => {
    if (intervalRef.current) clearInterval(intervalRef.current)
    if (timeoutRef.current) clearTimeout(timeoutRef.current)
    intervalRef.current = null
    timeoutRef.current = null
  }, [])

  useEffect(() => clearTimers, [clearTimers])

  const startScan = (overrideId?: string) => {
    clearTimers()
    const pid = overrideId ?? productId
    setScanning(true)
    setProgress(0)
    setStepText(SCAN_STEPS[0])
    setResult(null)

    let stepIdx = 0
    intervalRef.current = setInterval(() => {
      setProgress((prev) => {
        const next = prev + 15
        if (next >= 100) { clearTimers(); return 100 }
        return next
      })
    }, 100)

    const stepInterval = setInterval(() => {
      stepIdx++
      if (stepIdx < SCAN_STEPS.length) setStepText(SCAN_STEPS[stepIdx])
    }, 700)

    timeoutRef.current = setTimeout(() => {
      clearInterval(stepInterval)
      clearTimers()
      const product = PRODUCTS.find((p) => p.id === pid)!
      const [lo, hi] = RANGE[product.category as Category]
      const score = rand(lo, hi)
      setResult({ score, texture: rand(50, 100), color: rand(40, 100), size: rand(30, 100) })
      setScanning(false)
      setHistory((prev) => [{
        score, texture: rand(50, 100), color: rand(40, 100), size: rand(30, 100),
        productName: product.name, batchCode: product.batch, timestamp: Date.now(),
      }, ...prev].slice(0, 10))
    }, 2000)
  }

  const reset = () => { clearTimers(); setScanning(false); setProgress(0); setStepText(''); setResult(null) }

  // Stats
  const totalScans = history.length
  const passCount = history.filter(h => h.score >= 50).length
  const passRate = totalScans > 0 ? Math.round((passCount / totalScans) * 100) : 0
  const avgScore = totalScans > 0 ? Math.round(history.reduce((s, h) => s + h.score, 0) / totalScans) : 0

  const fadeIn = { initial: { opacity: 0, y: 12 }, animate: { opacity: 1, y: 0 } }

  return (
    <div className="space-y-6">
      {/* Mode Toggle */}
      <div className="flex items-center gap-3">
        <button onClick={() => setMode('cv')} className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${mode === 'cv' ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400 ring-1 ring-emerald-300 dark:ring-emerald-700' : 'text-muted-foreground hover:bg-muted'}`}>
          <ScanLine className="h-4 w-4" /> CV Scanner
        </button>
        <button onClick={() => setMode('ussd')} className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${mode === 'ussd' ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400 ring-1 ring-emerald-300 dark:ring-emerald-700' : 'text-muted-foreground hover:bg-muted'}`}>
          <Smartphone className="h-4 w-4" /> USSD Simulator
        </button>
      </div>
      {mode === 'ussd' ? (
        <div className="max-w-sm mx-auto"><UssdSimulator /></div>
      ) : (
      <div className="max-w-2xl mx-auto space-y-6">
      <Card className="card-hover">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ScanLine className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
            Product Verification Scanner
          </CardTitle>
          <CardDescription>Scan agricultural products to verify authenticity using computer vision analysis</CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="flex-1">
              <label className="text-sm font-medium mb-2 block">Select Product</label>
              <Select value={productId} onValueChange={setProductId} disabled={scanning}>
                <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>{PRODUCTS.map((p) => (<SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>))}</SelectContent>
              </Select>
            </div>
          </div>

          {!result && !scanning && (
            <div className="flex gap-3">
              <Button onClick={() => startScan()} className="flex-1 h-12 text-base bg-emerald-600 hover:bg-emerald-700 text-white">
                <ScanLine className="h-5 w-5" /> Scan Product
              </Button>
              <Button onClick={() => startScan(PRODUCTS[rand(0, PRODUCTS.length - 1)].id)} variant="outline" className="h-12" title="Quick Scan (random product)">
                <Zap className="h-5 w-5 text-amber-500" />
              </Button>
            </div>
          )}

          {scanning && (
            <div className="space-y-3 rounded-lg border p-6 bg-muted/30">
              <div className="scan-line-container h-24 rounded-lg bg-gradient-to-b from-muted to-muted/50 relative overflow-hidden">
                <div className="scan-line" />
                <div className="absolute inset-0 flex items-center justify-center text-muted-foreground text-sm">Scanning...</div>
              </div>
              <Progress value={progress} className="h-2 [&>div]:bg-emerald-500" />
              <p className="text-sm text-muted-foreground text-center animate-pulse font-medium">{stepText}</p>
            </div>
          )}

          {result && (
            <motion.div {...fadeIn} transition={{ duration: 0.4 }} className={`rounded-xl border-l-4 ${borderLeftColor(result.score)} p-5 space-y-5 ${bgColor(result.score)}`}>
              <div className="flex flex-col items-center">
                <div className={`relative h-36 w-36 rounded-full ring-4 ring-emerald-200/50 dark:ring-emerald-800/30 ${ringColor(result.score)} flex items-center justify-center bg-background`}>
                  <ScoreIcon score={result.score} />
                  <span className={`text-4xl font-bold tabular-nums ${scoreColor(result.score)}`}>{result.score}</span>
                </div>
                <p className={`text-lg font-semibold mt-3 ${scoreColor(result.score)}`}>{labelForScore(result.score)}</p>
                <p className="text-xs text-muted-foreground font-mono mt-1">{PRODUCTS.find(p => p.id === productId)?.batch}</p>
              </div>
              <div className="space-y-3">
                <p className="text-sm font-medium text-muted-foreground">Classification Breakdown</p>
                {[{ label: 'Texture Consistency', value: result.texture }, { label: 'Color Match', value: result.color }, { label: 'Size Uniformity', value: result.size }].map((row) => (
                  <div key={row.label} className="flex items-center gap-3">
                    <span className="text-sm text-muted-foreground w-40 shrink-0">{row.label}</span>
                    <Progress value={row.value} className={`flex-1 h-2 ${barCls(row.value)}`} />
                    <span className={`text-xs font-semibold w-10 text-right tabular-nums ${scoreColor(row.value)}`}>{row.value}%</span>
                  </div>
                ))}
              </div>
              <div className="flex gap-3">
                <Button onClick={reset} variant="outline" className="flex-1"><RotateCcw className="h-4 w-4 mr-2" /> Scan Another</Button>
                <Button onClick={() => { const p = PRODUCTS.find(x => x.id === productId); setReportProduct(p?.name ?? ''); setReportBatch(p?.batch ?? ''); setReportOpen(true); }} variant="outline" className="flex-1 border-red-200 text-red-600 hover:bg-red-50 dark:border-red-800 dark:text-red-400 dark:hover:bg-red-950/40"><AlertTriangle className="h-4 w-4 mr-2" />Report Issue</Button>
              </div>
            </motion.div>
          )}
        </CardContent>
      </Card>

      {/* Scan History */}
      <AnimatePresence>
        {history.length > 0 && (
          <motion.div {...fadeIn} initial={{ opacity: 0 }} transition={{ duration: 0.3 }}>
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2"><History className="h-4 w-4" /> Scan History</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {/* Stats row */}
                <div className="grid grid-cols-3 gap-3 mb-4">
                  <div className="text-center p-2 rounded-lg bg-muted/50"><p className="text-xl font-bold tabular-nums">{totalScans}</p><p className="text-[10px] text-muted-foreground">Total Scans</p></div>
                  <div className="text-center p-2 rounded-lg bg-muted/50"><p className={`text-xl font-bold tabular-nums ${passRate >= 70 ? scoreColor(80) : scoreColor(30)}`}>{passRate}%</p><p className="text-[10px] text-muted-foreground">Pass Rate</p></div>
                  <div className="text-center p-2 rounded-lg bg-muted/50"><p className={`text-xl font-bold tabular-nums ${avgScore >= 70 ? scoreColor(80) : scoreColor(30)}`}>{avgScore}</p><p className="text-[10px] text-muted-foreground">Avg Score</p></div>
                </div>
                <Separator />
                <div className="space-y-2 max-h-64 overflow-y-auto">
                  {history.map((h, i) => (
                    <div key={h.timestamp + i} className="flex items-center justify-between gap-3 p-2 rounded-lg hover:bg-muted/50 transition-colors">
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium truncate">{h.productName}</p>
                        <p className="text-[10px] text-muted-foreground font-mono">{h.batchCode}</p>
                      </div>
                      <Badge className={`shrink-0 text-[10px] ${h.score >= 70 ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-400' : h.score >= 40 ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-400' : 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-400'}`} variant="secondary">
                        {h.score >= 50 ? 'Pass' : 'Fail'}
                      </Badge>
                      <span className={`text-sm font-bold tabular-nums w-8 text-right ${scoreColor(h.score)}`}>{h.score}</span>
                      <span className="text-[10px] text-muted-foreground whitespace-nowrap w-16 text-right">{formatDistanceToNow(h.timestamp, { addSuffix: true })}</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      <ReportCounterfeitDialog open={reportOpen} onOpenChange={setReportOpen} prefillProduct={reportProduct} prefillBatch={reportBatch} />
      </div>
      )}
    </div>
  )
}
