'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Phone, RotateCcw, Send, Loader2 } from 'lucide-react';
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

interface UssdMessage {
  id: number;
  text: string;
  isUser: boolean;
}

interface UssdApiResponse {
  success: boolean;
  data?: { text: string; type: 'CON' | 'END'; sessionId: string };
  error?: { code: string; message: string };
}

const DEFAULT_PHONE = '+256700000000';

export function UssdSimulator() {
  const [messages, setMessages] = useState<UssdMessage[]>([]);
  const [input, setInput] = useState('');
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [ended, setEnded] = useState(false);
  const [msgCounter, setMsgCounter] = useState(0);
  const screenRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const scrollToBottom = useCallback(() => {
    if (screenRef.current) {
      screenRef.current.scrollTop = screenRef.current.scrollHeight;
    }
  }, []);

  const startSession = useCallback(async () => {
    setLoading(true);
    setEnded(false);
    setMessages([]);
    setSessionId(null);
    setInput('');
    try {
      const res = await fetch('/api/v1/ussd', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });
      const data: UssdApiResponse = await res.json();
      if (data.success && data.data) {
        setSessionId(data.data.sessionId);
        setMsgCounter((c) => c + 1);
        setMessages([{ id: Date.now(), text: data.data!.text, isUser: false }]);
        if (data.data.type === 'END') setEnded(true);
        setTimeout(scrollToBottom, 50);
      }
    } catch {
      setMessages([
        { id: Date.now(), text: 'Connection error. Try again.', isUser: false },
      ]);
    } finally {
      setLoading(false);
      inputRef.current?.focus();
    }
  }, [scrollToBottom]);

  useEffect(() => {
    startSession();
  }, [startSession]);

  useEffect(() => {
    scrollToBottom();
  }, [messages, scrollToBottom]);

  const sendInput = async () => {
    const trimmed = input.trim();
    if (!trimmed || loading || ended || !sessionId) return;
    setLoading(true);
    const userMsg: UssdMessage = { id: Date.now(), text: trimmed, isUser: true };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    try {
      const res = await fetch('/api/v1/ussd', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId, input: trimmed, phone: DEFAULT_PHONE }),
      });
      const data: UssdApiResponse = await res.json();
      if (data.success && data.data) {
        setSessionId(data.data.sessionId);
        setMessages((prev) => [
          ...prev,
          { id: Date.now() + 1, text: data.data!.text, isUser: false },
        ]);
        if (data.data.type === 'END') setEnded(true);
      } else {
        setMessages((prev) => [
          ...prev,
          {
            id: Date.now() + 1,
            text: data.error?.message ?? 'Unknown error',
            isUser: false,
          },
        ]);
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        { id: Date.now() + 1, text: 'Network error. Try again.', isUser: false },
      ]);
    } finally {
      setLoading(false);
      inputRef.current?.focus();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') sendInput();
  };

  return (
    <Card className="w-full max-w-sm mx-auto">
      <CardHeader className="pb-3 gap-1">
        <CardTitle className="flex items-center gap-2 text-base">
          <Phone className="h-4 w-4 text-emerald-500" />
          USSD Simulator
        </CardTitle>
        <CardDescription>Test the DukaGuard *384# flow</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {/* Feature phone frame */}
        <div className="mx-auto w-64 rounded-[2rem] border-2 border-gray-700 dark:border-gray-500 bg-gray-800 dark:bg-gray-900 p-3 shadow-lg">
          {/* Top notch / speaker */}
          <div className="flex justify-center mb-2">
            <div className="h-2 w-12 rounded-full bg-gray-600 dark:bg-gray-700" />
          </div>

          {/* LCD Screen */}
          <div className="relative rounded-lg overflow-hidden border-2 border-gray-600 dark:border-gray-700">
            <div
              ref={screenRef}
              className="h-56 w-full overflow-y-auto bg-emerald-950 dark:bg-emerald-950 p-2.5 scrollbar-thin"
              style={{
                scrollbarWidth: 'thin',
                scrollbarColor: '#065f46 #022c22',
              }}
            >
              {loading && messages.length === 0 && (
                <div className="flex items-center justify-center h-full text-emerald-400/60 font-mono text-xs">
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  Connecting...
                </div>
              )}

              <AnimatePresence initial={false}>
                {messages.map((msg) => (
                  <motion.div
                    key={msg.id}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.2 }}
                    className={`font-mono text-xs leading-relaxed whitespace-pre-wrap mb-1.5 ${
                      msg.isUser
                        ? 'text-amber-300/90 text-right'
                        : 'text-emerald-300'
                    }`}
                  >
                    {msg.isUser && (
                      <span className="text-amber-500/60 mr-1">{'>'}</span>
                    )}
                    {msg.text}
                  </motion.div>
                ))}
              </AnimatePresence>

              {/* Blinking cursor */}
              {!ended && messages.length > 0 && (
                <span className="inline-block w-1.5 h-3.5 bg-emerald-400 animate-pulse align-middle" />
              )}

              {/* Session ended overlay */}
              {ended && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="mt-3 pt-2 border-t border-emerald-800/60 font-mono text-xs text-emerald-400/80"
                >
                  Session ended
                </motion.div>
              )}
            </div>
          </div>

          {/* Phone physical buttons decoration */}
          <div className="flex justify-center gap-4 mt-3">
            <div className="h-7 w-7 rounded-full bg-gray-600 dark:bg-gray-700 flex items-center justify-center">
              <span className="text-[10px] text-gray-400 font-bold">◀</span>
            </div>
            <div className="h-8 w-8 rounded-full bg-emerald-700 dark:bg-emerald-800 flex items-center justify-center ring-1 ring-emerald-600/50">
              <span className="text-[10px] text-emerald-200 font-bold">OK</span>
            </div>
            <div className="h-7 w-7 rounded-full bg-gray-600 dark:bg-gray-700 flex items-center justify-center">
              <span className="text-[10px] text-gray-400 font-bold">▶</span>
            </div>
          </div>
        </div>

        {/* Input area */}
        <div className="flex gap-2">
          <Input
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={ended ? 'Session ended' : 'Type your response...'}
            disabled={loading || ended}
            className="font-mono text-sm"
          />
          <Button
            onClick={sendInput}
            disabled={loading || ended || !input.trim()}
            size="icon"
            className="shrink-0 bg-emerald-600 hover:bg-emerald-700 text-white"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
          </Button>
        </div>

        {/* New Session button */}
        <Button
          onClick={startSession}
          variant="outline"
          className="w-full gap-2 border-emerald-600/40 text-emerald-600 hover:bg-emerald-600/10 hover:text-emerald-500"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          New Session
        </Button>
      </CardContent>
    </Card>
  );
}
