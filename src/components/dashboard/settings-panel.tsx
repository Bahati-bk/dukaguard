'use client'

import { useState, useEffect } from 'react'
import { useTheme } from 'next-themes'
import { Settings, Phone, User, MapPin, ShieldCheck } from 'lucide-react'
import { useTranslation } from '@/lib/i18n'
import {
  Dialog, DialogTrigger, DialogContent, DialogHeader,
  DialogTitle, DialogDescription,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Switch } from '@/components/ui/switch'
import { Input } from '@/components/ui/input'
import { Separator } from '@/components/ui/separator'
import { Tooltip, TooltipTrigger, TooltipContent } from '@/components/ui/tooltip'

const STORAGE_KEY = 'dukaguard:settings'
const ROLES = ['farmer', 'dealer', 'brand', 'regulator'] as const
const REFRESH = [
  { label: 'Off', value: 0 },
  { label: '30s', value: 30000 },
  { label: '1m', value: 60000 },
  { label: '5m', value: 300000 },
] as const

interface SettingsState {
  role: string
  district: string
  compact: boolean
  autoRefresh: number
}

const DEFAULTS: SettingsState = { role: 'farmer', district: '', compact: false, autoRefresh: 0 }

function load(): SettingsState {
  if (typeof window === 'undefined') return DEFAULTS
  try {
    const r = localStorage.getItem(STORAGE_KEY)
    return r ? { ...DEFAULTS, ...JSON.parse(r) } : DEFAULTS
  } catch { return DEFAULTS }
}

function save(s: SettingsState) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(s))
}

const pill = (active: boolean) =>
  `px-2.5 py-1 text-xs rounded-md transition-colors ${
    active ? 'bg-emerald-600 text-white' : 'bg-muted text-muted-foreground hover:text-foreground'
  }`

export function SettingsPanel() {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const [s, setS] = useState<SettingsState>(() => load())
  const { theme, setTheme } = useTheme()
  useEffect(() => { document.body.classList.toggle('compact-mode', s.compact) }, [s.compact])

  const upd = <K extends keyof SettingsState>(k: K, v: SettingsState[K]) => {
    const n = { ...s, [k]: v }
    setS(n)
    save(n)
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <Tooltip>
        <TooltipTrigger asChild>
          <DialogTrigger asChild>
            <Button variant="ghost" size="icon" className="rounded-lg hover:bg-white/10 text-white/80 hover:text-white" aria-label="Settings">
              <Settings className="size-4" />
            </Button>
          </DialogTrigger>
        </TooltipTrigger>
        <TooltipContent>Settings</TooltipContent>
      </Tooltip>
      <DialogContent className="sm:max-w-md max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <div className="rounded-lg bg-emerald-100 dark:bg-emerald-950 p-1.5">
              <Settings className="size-4 text-emerald-600 dark:text-emerald-400" />
            </div>
            {t('settings_title')}
          </DialogTitle>
          <DialogDescription>{t('about_text')}</DialogDescription>
        </DialogHeader>
        <div className="space-y-5">
          {/* User Identity */}
          <section className="space-y-3">
            <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">{t('role')} ({t('login')})</h4>
            <div className="flex items-center gap-2 text-sm">
              <Phone className="size-3.5 text-emerald-500 shrink-0" />
              <span className="text-muted-foreground">+256 77X XXX XXX</span>
            </div>
            <div className="flex items-center gap-2">
              <User className="size-3.5 text-emerald-500 shrink-0 mt-0.5" />
              <div className="flex gap-1 flex-wrap">
                {ROLES.map(r => (
                  <button key={r} onClick={() => upd('role', r)} className={pill(s.role === r)}>
                    {r}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <MapPin className="size-3.5 text-emerald-500 shrink-0 mt-0.5" />
              <Input value={s.district} onChange={e => upd('district', e.target.value)} placeholder="e.g. Kampala" className="h-8 text-sm" />
            </div>
          </section>
          <Separator />
          {/* Appearance */}
          <section className="space-y-3">
            <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">{t('theme')}</h4>
            <div className="space-y-1.5">
              <span className="text-sm">{t('theme')}</span>
              <div className="flex gap-1">
                {(['light', 'dark', 'system'] as const).map(tv => (
                  <button key={tv} onClick={() => setTheme(tv)} className={pill(theme === tv)}>
                    {t(tv === 'light' ? 'light_mode' : tv === 'dark' ? 'dark_mode' : 'system_mode')}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm">{t('compact_mode')}</span>
              <Switch checked={s.compact} onCheckedChange={v => upd('compact', v)} />
            </div>
          </section>
          <Separator />
          {/* Data */}
          <section className="space-y-3">
            <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">{t('filter')}</h4>
            <div className="space-y-1.5">
              <span className="text-sm">{t('auto_refresh')}</span>
              <div className="flex gap-1">
                {REFRESH.map(o => (
                  <button key={o.label} onClick={() => upd('autoRefresh', o.value)} className={pill(s.autoRefresh === o.value)}>
                    {o.label}
                  </button>
                ))}
              </div>
            </div>
            <Button variant="outline" size="sm" className="w-full text-amber-600 border-amber-300 hover:bg-amber-50 dark:text-amber-400 dark:border-amber-700/50 dark:hover:bg-amber-950/20" onClick={() => window.dispatchEvent(new CustomEvent('dukaguard:clear-filters'))}>
              Clear all filters
            </Button>
          </section>
          <Separator />
          {/* About */}
          <section className="space-y-2 text-center">
            <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">{t('about')}</h4>
            <div className="flex items-center justify-center gap-1.5">
              <ShieldCheck className="size-4 text-emerald-500" />
              <p className="text-sm font-semibold">DukaGuard</p>
            </div>
            <p className="text-xs text-muted-foreground">{t('about_text')}</p>
            <p className="text-xs text-muted-foreground">Next.js 16 · Prisma · shadcn/ui · Tailwind CSS 4</p>
            <Badge variant="outline" className="text-[10px] border-emerald-300 text-emerald-600 dark:border-emerald-700 dark:text-emerald-400">v1.3.0</Badge>
          </section>
        </div>
      </DialogContent>
    </Dialog>
  )
}
