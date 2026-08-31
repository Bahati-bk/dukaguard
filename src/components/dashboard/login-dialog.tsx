'use client'

import { useState, useRef, useCallback, useEffect } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Phone, ShieldCheck, ArrowRight, CheckCircle } from 'lucide-react'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'

const AUTH_KEY = 'dukaguard:auth'
const SETTINGS_KEY = 'dukaguard:settings'
const DAY_MS = 86400000

interface AuthData { phone: string; role: string; authenticated: boolean; timestamp: number }
type Step = 1 | 2 | 3

function loadAuth(): AuthData | null {
  try {
    const r = localStorage.getItem(AUTH_KEY)
    if (!r) return null
    const d: AuthData = JSON.parse(r)
    if (d.authenticated && Date.now() - d.timestamp < DAY_MS) return d
  } catch { /* */ }
  return null
}

function loadRole(): string {
  try {
    const r = localStorage.getItem(SETTINGS_KEY)
    return r ? (JSON.parse(r)?.role ?? 'farmer') : 'farmer'
  } catch { return 'farmer' }
}

function saveAuth(phone: string) {
  localStorage.setItem(AUTH_KEY, JSON.stringify({ phone, role: loadRole(), authenticated: true, timestamp: Date.now() } as AuthData))
}

const anim = { enter: { opacity: 0, x: 40 }, center: { opacity: 1, x: 0 }, exit: { opacity: 0, x: -40 } }

export function LoginDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const init = loadAuth()
  const [step, setStep] = useState<Step>(init ? 3 : 1)
  const [phone, setPhone] = useState(init?.phone ?? '')
  const [digits, setDigits] = useState(['', '', '', ''])
  const [countdown, setCountdown] = useState(30)
  const refs = useRef<(HTMLInputElement | null)[]>([])
  const timer = useRef<ReturnType<typeof setInterval> | null>(null)

  useEffect(() => () => { if (timer.current) clearInterval(timer.current) }, [])

  const startCountdown = useCallback(() => {
    setCountdown(30)
    if (timer.current) clearInterval(timer.current)
    timer.current = setInterval(() => {
      setCountdown(c => { if (c <= 1) { clearInterval(timer.current!); timer.current = null; return 0 }; return c - 1 })
    }, 1000)
  }, [])

  const send = useCallback(() => {
    if (phone.length < 7) return
    setStep(2); startCountdown()
    setTimeout(() => refs.current[0]?.focus(), 100)
  }, [phone, startCountdown])

  const digit = useCallback((i: number, val: string) => {
    const v = val.length > 1 ? val.slice(-1) : val
    if (v && !/\d/.test(v)) return
    setDigits(p => { const n = [...p]; n[i] = v; return n })
    if (v && i < 3) refs.current[i + 1]?.focus()
  }, [])

  const keyDown = useCallback((i: number, e: React.KeyboardEvent) => {
    if (e.key === 'Backspace' && refs.current[i]?.value === '' && i > 0) refs.current[i - 1]?.focus()
  }, [])

  const verify = useCallback(() => { saveAuth(`+256 ${phone}`); setStep(3) }, [phone])
  const close = useCallback(() => onOpenChange(false), [onOpenChange])

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <div className="rounded-lg bg-emerald-100 dark:bg-emerald-950 p-1.5"><ShieldCheck className="size-4 text-emerald-600 dark:text-emerald-400" /></div>
            {step === 1 && 'Login'}{step === 2 && 'Verify OTP'}{step === 3 && 'Success'}
          </DialogTitle>
          <DialogDescription>
            {step === 1 && 'Enter your Uganda phone number to receive an OTP.'}
            {step === 2 && `Enter the 4-digit code sent to +256 ${phone}.`}
            {step === 3 && 'You are now authenticated.'}
          </DialogDescription>
        </DialogHeader>
        <AnimatePresence mode="wait">
          {step === 1 && (
            <motion.div key="s1" variants={anim} initial="enter" animate="center" exit="exit" transition={{ duration: 0.2 }} className="space-y-4">
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1.5 text-sm text-muted-foreground shrink-0"><Phone className="size-4 text-emerald-500" /><span className="font-medium">+256</span></div>
                <Input value={phone} onChange={e => setPhone(e.target.value.replace(/\D/g, '').slice(0, 7))} placeholder="7XX XXX XXX" maxLength={7} className="tracking-wider font-mono" autoFocus onKeyDown={e => e.key === 'Enter' && send()} />
              </div>
            </motion.div>
          )}
          {step === 2 && (
            <motion.div key="s2" variants={anim} initial="enter" animate="center" exit="exit" transition={{ duration: 0.2 }} className="space-y-4">
              <div className="flex items-center justify-center gap-3">
                {digits.map((d, i) => (
                  <Input key={i} ref={el => { refs.current[i] = el }} type="text" inputMode="numeric" pattern="[0-9]" maxLength={1} value={d} onChange={e => digit(i, e.target.value)} onKeyDown={e => keyDown(i, e)} className="w-12 h-12 text-center text-lg font-mono tracking-widest" />
                ))}
              </div>
              <p className="text-xs text-center text-muted-foreground">
                {countdown > 0 ? `Resend OTP in ${countdown}s` : <button onClick={() => startCountdown()} className="text-emerald-600 dark:text-emerald-400 hover:underline">Resend OTP</button>}
              </p>
            </motion.div>
          )}
          {step === 3 && (
            <motion.div key="s3" variants={anim} initial="enter" animate="center" exit="exit" transition={{ duration: 0.2 }} className="flex flex-col items-center gap-3 py-4">
              <div className="rounded-full bg-emerald-100 dark:bg-emerald-950 p-3"><CheckCircle className="size-8 text-emerald-600 dark:text-emerald-400" /></div>
              <p className="text-lg font-semibold">Welcome back!</p>
              <p className="text-sm text-muted-foreground">Logged in as <span className="capitalize text-foreground">{loadRole()}</span></p>
            </motion.div>
          )}
        </AnimatePresence>
        <DialogFooter>
          {step === 1 && <Button onClick={send} disabled={phone.length < 7} className="w-full bg-emerald-600 hover:bg-emerald-700 text-white">Send OTP <ArrowRight className="size-4 ml-1" /></Button>}
          {step === 2 && <Button onClick={verify} disabled={digits.some(d => !d)} className="w-full bg-emerald-600 hover:bg-emerald-700 text-white">Verify <ArrowRight className="size-4 ml-1" /></Button>}
          {step === 3 && <Button onClick={close} className="w-full bg-emerald-600 hover:bg-emerald-700 text-white">Enter Dashboard <ArrowRight className="size-4 ml-1" /></Button>}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
