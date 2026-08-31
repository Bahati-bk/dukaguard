'use client'

import { type ReactNode, useState, useEffect, useCallback, useMemo } from 'react'
import { useTheme } from 'next-themes'
import { ShieldCheck, Sprout, Moon, Sun, LayoutDashboard, Building2, Shield, Store, Package, FileText, Search, ScanLine, Menu, Keyboard, Phone, Globe, Cpu } from 'lucide-react'
import { AnimatePresence, motion } from 'framer-motion'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Tooltip, TooltipTrigger, TooltipContent } from '@/components/ui/tooltip'
import { Sheet, SheetContent, SheetTrigger, SheetTitle, SheetHeader } from '@/components/ui/sheet'
import { useDashboardStore } from '@/lib/store'
import { NotificationBell } from '@/components/dashboard/notification-bell'
import { SettingsPanel } from '@/components/dashboard/settings-panel'
import { LoginDialog } from '@/components/dashboard/login-dialog'
import { useTranslation, LANGS } from '@/lib/i18n'

type TabKey = 'overview' | 'brand' | 'regulator' | 'dealer' | 'products' | 'reports' | 'batch' | 'verify' | 'models'

const TAB_DEFS = [
  { key: 'overview' as TabKey, icon: LayoutDashboard, lk: 'overview', dk: 'overview_desc' },
  { key: 'brand' as TabKey, icon: Building2, lk: 'brand', dk: 'brand_desc' },
  { key: 'regulator' as TabKey, icon: Shield, lk: 'regulator', dk: 'regulator_desc' },
  { key: 'dealer' as TabKey, icon: Store, lk: 'dealer', dk: 'dealer_desc' },
  { key: 'products' as TabKey, icon: Package, lk: 'products', dk: 'products_desc' },
  { key: 'reports' as TabKey, icon: FileText, lk: 'reports', dk: 'reports_desc' },
  { key: 'batch' as TabKey, icon: Search, lk: 'lookup', dk: 'lookup_desc' },
  { key: 'verify' as TabKey, icon: ScanLine, lk: 'verify', dk: 'verify_desc' },
  { key: 'models' as TabKey, icon: Cpu, lk: 'models', dk: 'models_desc' },
] as const

const pageV = { initial: { opacity: 0, y: 8 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: -8 } }
const pageT = { type: 'tween' as const, ease: 'easeInOut', duration: 0.2 }
const menuV = { initial: { opacity: 0, x: -16 }, animate: { opacity: 1, x: 0 }, exit: { opacity: 0, x: -16 } }

interface TabItem { key: TabKey; label: string; icon: typeof LayoutDashboard; description: string }

function ThemeToggle() {
  const { setTheme, resolvedTheme } = useTheme()
  const isDark = resolvedTheme === 'dark'
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button variant="ghost" size="icon" className="rounded-lg hover:bg-white/10 text-white/80 hover:text-white" onClick={() => setTheme(isDark ? 'light' : 'dark')} aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'} suppressHydrationWarning>
          <AnimatePresence mode="wait" initial={false}>
            <motion.span key={isDark ? 'sun' : 'moon'} initial={{ rotate: -90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: 90, opacity: 0 }} transition={{ duration: 0.2 }} className="flex items-center justify-center">
              {isDark ? <Sun className="size-4 text-amber-300" /> : <Moon className="size-4 text-white/90" />}
            </motion.span>
          </AnimatePresence>
        </Button>
      </TooltipTrigger>
      <TooltipContent>{isDark ? 'Light mode' : 'Dark mode'}</TooltipContent>
    </Tooltip>
  )
}

function MobileNavMenu({ tabs }: { tabs: TabItem[] }) {
  const { activeView, setActiveView } = useDashboardStore()
  const [open, setOpen] = useState(false)
  const emA = 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400'
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" className="md:hidden rounded-lg hover:bg-white/10 text-white/80 hover:text-white" aria-label="Open navigation menu"><Menu className="size-5" /></Button>
      </SheetTrigger>
      <SheetContent side="left" className="w-72 p-0">
        <SheetHeader className="p-4 pb-3 border-b">
          <SheetTitle className="flex items-center gap-2.5">
            <div className="rounded-lg bg-emerald-600 p-1.5">
              <div className="flex items-center gap-0.5"><Sprout className="size-3.5 text-white" /><ShieldCheck className="size-3.5 text-emerald-200" /></div>
            </div>
            <div>
              <span className="font-bold text-emerald-800 dark:text-emerald-300">DukaGuard</span>
              <p className="text-[10px] text-muted-foreground font-normal">Agricultural Input Authentication</p>
            </div>
          </SheetTitle>
        </SheetHeader>
        <nav className="flex flex-col p-2 gap-0.5">
          {tabs.map((tab, i) => {
            const I = tab.icon
            const a = activeView === tab.key
            return (
              <motion.button key={tab.key} variants={menuV} initial="initial" animate="animate" transition={{ delay: i * 0.04 }} onClick={() => { setActiveView(tab.key); setOpen(false) }} className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150 ${a ? emA : 'text-muted-foreground hover:bg-muted hover:text-foreground'}`}>
                <I className={`size-4 ${a ? 'text-emerald-600 dark:text-emerald-400' : ''}`} />
                <div className="flex flex-col items-start"><span>{tab.label}</span><span className="text-[10px] font-normal text-muted-foreground leading-tight">{tab.description}</span></div>
                {a && <div className="ml-auto w-1.5 h-1.5 rounded-full bg-emerald-500" />}
              </motion.button>
            )
          })}
        </nav>
        <div className="absolute bottom-0 left-0 right-0 p-4 border-t">
          <Badge variant="outline" className="text-xs border-emerald-300 text-emerald-700 dark:border-emerald-700 dark:text-emerald-400"><span className="size-1.5 rounded-full bg-emerald-500 animate-pulse mr-1.5" />Demo Mode</Badge>
        </div>
      </SheetContent>
    </Sheet>
  )
}

function LiveSyncIndicator() {
  const [lastSync, setLastSync] = useState<Date>(new Date())
  useEffect(() => { const id = setInterval(() => setLastSync(new Date()), 30000); return () => clearInterval(id) }, [])
  const handleSync = useCallback(() => { setLastSync(new Date()); window.dispatchEvent(new CustomEvent('dukapuard:sync')) }, [])
  const s = Math.floor((Date.now() - lastSync.getTime()) / 1000)
  const label = s < 5 ? 'Just now' : s < 60 ? `${s}s ago` : `${Math.floor(s / 60)}m ago`
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button onClick={handleSync} className="hidden lg:flex items-center gap-1.5 text-[11px] text-emerald-100/80 hover:text-white transition-colors px-2 py-1 rounded-md hover:bg-white/10" aria-label="Sync now">
          <span className="status-dot status-dot-success ring-pulse" /><span>Synced {label}</span>
        </button>
      </TooltipTrigger>
      <TooltipContent>Click to refresh data</TooltipContent>
    </Tooltip>
  )
}

export function DashboardLayout({ children }: { children: ReactNode }) {
  const { activeView, setActiveView } = useDashboardStore()
  const { t, lang, setLang } = useTranslation()
  const [loginOpen, setLoginOpen] = useState(false)
  const VIEW_TABS = useMemo<TabItem[]>(() => TAB_DEFS.map(d => ({ key: d.key, label: t(d.lk), icon: d.icon, description: t(d.dk) })), [t])
  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    if (e.altKey && e.key >= '1' && e.key <= '9') { e.preventDefault(); const i = parseInt(e.key) - 1; if (i < VIEW_TABS.length) setActiveView(VIEW_TABS[i].key) }
  }, [setActiveView, VIEW_TABS])
  useEffect(() => { window.addEventListener('keydown', handleKeyDown); return () => window.removeEventListener('keydown', handleKeyDown) }, [handleKeyDown])
  const [showShortcuts, setShowShortcuts] = useState(false)
  const tabIndex = useMemo(() => VIEW_TABS.findIndex(tab => tab.key === activeView), [activeView, VIEW_TABS])

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <header className="sticky top-0 z-40 h-14 md:h-16 bg-emerald-700 dark:bg-emerald-900 shadow-md flex items-center px-3 md:px-6 shrink-0">
        <MobileNavMenu tabs={VIEW_TABS} />
        <div className="flex items-center gap-2 md:gap-2.5 mr-3 md:mr-4 shrink-0">
          <div className="rounded-xl bg-white/15 dark:bg-white/10 p-1.5 md:p-2 shadow-sm backdrop-blur-sm">
            <div className="flex items-center gap-0.5"><Sprout className="size-3.5 md:size-4 text-white" /><ShieldCheck className="size-3.5 md:size-4 text-emerald-200" /></div>
          </div>
          <div className="hidden sm:flex flex-col leading-tight">
            <span className="font-bold text-base md:text-lg text-white tracking-tight">DukaGuard</span>
            <span className="text-[10px] text-emerald-200/80 tracking-wide hidden md:block">{t('subtitle')}</span>
          </div>
        </div>
        <nav className="hidden md:flex flex-1 items-center justify-center overflow-x-auto">
          <div className="flex items-center gap-0.5 bg-white/10 dark:bg-white/5 backdrop-blur border border-white/10 rounded-xl p-1">
            {VIEW_TABS.map((tab) => {
              const I = tab.icon
              const a = activeView === tab.key
              return (
                <Tooltip key={tab.key}>
                  <TooltipTrigger asChild>
                    <button onClick={() => setActiveView(tab.key)} className={`relative flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium rounded-lg whitespace-nowrap transition-all duration-200 ${a ? 'bg-white text-emerald-800 shadow-sm' : 'text-emerald-100/80 hover:text-white hover:bg-white/10'}`} aria-selected={a} role="tab">
                      <I className={`size-3.5 transition-colors duration-200 ${a ? 'text-emerald-700' : ''}`} />
                      <span className="hidden xl:inline">{tab.label}</span>
                    </button>
                  </TooltipTrigger>
                  <TooltipContent>{tab.description}</TooltipContent>
                </Tooltip>
              )
            })}
          </div>
        </nav>
        <div className="flex items-center gap-2 md:gap-3 ml-auto shrink-0">
          <LiveSyncIndicator />
          <SettingsPanel />
          <Badge variant="outline" className="hidden lg:flex items-center gap-1.5 text-xs border-white/20 text-white/90 bg-white/10"><span className="size-1.5 rounded-full bg-amber-400 animate-pulse" />Demo</Badge>
          <LoginDialog open={loginOpen} onOpenChange={setLoginOpen} />
          <Button variant='ghost' size='icon' className='rounded-lg hover:bg-white/10 text-white/80 hover:text-white hidden sm:flex' onClick={() => setLoginOpen(true)} aria-label='Login'><Phone className='size-4' /></Button>
          <NotificationBell />
          <ThemeToggle />
        </div>
      </header>
      <main className="flex-1 overflow-auto p-4 md:p-6 lg:p-8">
        <AnimatePresence mode="wait">
          <motion.div key={activeView} variants={pageV} initial="initial" animate="animate" exit="exit" transition={pageT}>{children}</motion.div>
        </AnimatePresence>
      </main>
      <footer className="mt-8 shrink-0 border-t border-border/60 bg-card/50 backdrop-blur-sm">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-2 py-3 px-4 md:px-6 lg:px-8">
          <div className="flex items-center gap-2 text-xs text-muted-foreground"><Sprout className="size-3 text-emerald-500" /><span className="font-medium">© 2024 DukaGuard</span></div>
          <div className="hidden sm:flex items-center gap-3 text-xs text-muted-foreground">
            <span>{t('protecting_farmers')}</span>
            <span className="text-border">|</span>
            <button onClick={() => setLang(lang === 'en' ? 'lg' : 'en')} className="inline-flex items-center gap-1 hover:text-foreground transition-colors" aria-label="Toggle language"><Globe className="size-3" /><span className="text-[10px]">{LANGS[lang]}</span></button>
            <span className="text-border">|</span>
            <button onClick={() => setShowShortcuts(!showShortcuts)} className="inline-flex items-center gap-1 hover:text-foreground transition-colors" aria-label="Toggle keyboard shortcuts"><Keyboard className="size-3" /><span className="text-[10px]">Alt+{tabIndex + 1} for tabs</span></button>
          </div>
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Badge variant="outline" className="text-[10px] px-1.5 py-0 h-4 font-normal">v1.3.0</Badge>
            <Badge variant="outline" className="text-[10px] px-1.5 py-0 h-4 font-normal border-emerald-300 text-emerald-600 dark:border-emerald-700 dark:text-emerald-400">Demo</Badge>
          </div>
        </div>
        {showShortcuts && (
          <div className="border-t px-4 md:px-6 lg:px-8 py-2.5 bg-muted/30">
            <div className="flex flex-wrap gap-x-4 gap-y-1 justify-center">
              {VIEW_TABS.map((tab, i) => (
                <span key={tab.key} className="text-[10px] text-muted-foreground"><kbd className="px-1 py-0.5 rounded bg-muted border text-[10px] font-mono">Alt+{i + 1}</kbd>{' '}{tab.label}</span>
              ))}
            </div>
          </div>
        )}
      </footer>
    </div>
  )
}
