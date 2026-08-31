'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { Bell, ExternalLink } from 'lucide-react'
import { formatDistanceToNow } from 'date-fns'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { useDashboardStore } from '@/lib/store'
import { useTranslation } from '@/lib/i18n'

interface Report {
  id: string
  failureType: string
  district: string
  createdAt: string
  status: string
}

const failureColor = (t: string) => {
  const lower = t.toLowerCase()
  if (lower.includes('crop failure') || lower.includes('no germination') || lower.includes('livestock')) return 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-400'
  if (lower.includes('ineffective')) return 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-400'
  return 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300'
}

export function NotificationBell() {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const [reports, setReports] = useState<Report[]>([])
  const [count, setCount] = useState(0)
  const ref = useRef<HTMLDivElement>(null)
  const { setActiveView } = useDashboardStore()

  const handleClickOutside = useCallback((e: MouseEvent) => {
    if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
  }, [])

  useEffect(() => {
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [handleClickOutside])

  useEffect(() => {
    (async () => {
      try {
        const rRes = await fetch('/api/v1/reports?limit=5')
        if (rRes.ok) {
          const json = await rRes.json()
          const list = Array.isArray(json) ? json : Array.isArray(json.reports) ? json.reports : []
          setReports(list.slice(0, 5))
          const allRes = await fetch('/api/v1/reports?status=open')
          if (allRes.ok) {
            const allJson = await allRes.json()
            const allList = Array.isArray(allJson) ? allJson : []
            setCount(allList.length)
          }
        }
      } catch { /* silent */ }
    })()
  }, [])

  const handleViewAll = () => { setOpen(false); setActiveView('reports') }

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen(!open)}
        className="relative p-2 rounded-lg hover:bg-white/10 transition-colors"
        aria-label={t('reports')}
      >
        <Bell className="h-5 w-5 text-white/90" />
        {count > 0 && (
          <span className={`absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white shadow-sm px-1 ${count > 0 ? 'ring-pulse' : ''}`}>
            {count > 9 ? '9+' : count}
          </span>
        )}
      </button>

      {open && (
        <Card className="absolute right-0 top-full mt-2 w-80 z-50 py-0 gap-0 shadow-xl border-border/80">
          <div className="px-4 py-3 border-b bg-muted/40">
            <h3 className="text-sm font-semibold">{t('active_alerts')}</h3>
            {count > 0 && <p className="text-[11px] text-muted-foreground mt-0.5">{count} {t('open').toLowerCase()} {t('reports').toLowerCase()} pending</p>}
          </div>
          <div className="max-h-72 overflow-y-auto">
            {!reports.length ? (
              <div className="flex flex-col items-center py-8 text-muted-foreground">
                <Bell className="h-8 w-8 mb-2 opacity-30" />
                <p className="text-sm">{t('no_alerts')}</p>
              </div>
            ) : (
              reports.map((r) => (
                <div key={r.id} className="px-4 py-3 border-b last:border-b-0 hover:bg-muted/50 transition-colors cursor-pointer">
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <Badge className={`text-[10px] shrink-0 ${failureColor(r.failureType)}`} variant="secondary">
                      {r.failureType.replace(/_/g, ' ')}
                    </Badge>
                    <span className="text-[10px] text-muted-foreground whitespace-nowrap">
                      {formatDistanceToNow(new Date(r.createdAt), { addSuffix: true })}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed">📍 {r.district}</p>
                </div>
              ))
            )}
          </div>
          <div className="px-4 py-2.5 border-t bg-muted/20">
            <button onClick={handleViewAll} className="flex items-center gap-1.5 text-xs text-emerald-600 dark:text-emerald-400 font-medium hover:underline w-full">
              <ExternalLink className="h-3 w-3" />
              {t('recent_reports')}
            </button>
          </div>
        </Card>
      )}
    </div>
  )
}
