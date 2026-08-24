'use client';

import { motion } from 'framer-motion';
import {
  BrainCircuit,
  Sparkles,
  TrendingUp,
  Loader2,
  AlertTriangle,
  Send,
} from 'lucide-react';
import { useState, useEffect, useRef } from 'react';
import ReactMarkdown from 'react-markdown';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Input } from '@/components/ui/input';
import { useApi } from '@/hooks/use-count-up';
import type { AIRecommendation, AIAnalysisResult, CapacityMetrics, BottleneckDistributionEntry } from '@/types';

interface DashboardData {
  capacity: CapacityMetrics;
  bottlenecks: BottleneckDistributionEntry[];
}

const SUGGESTED_QUESTIONS = [
  'Which checkpoint is causing the most delay?',
  'Which beds can we recover fastest?',
  'Why is our capacity risk high?',
  'What happens if I add 2 insurance staff?',
  'Which department has the highest recovery opportunity?',
];

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  source?: 'ai' | 'fallback';
}

export function AiInsightsView() {
  const { data, loading } = useApi<DashboardData>('/api/dashboard');
  const [ai, setAi] = useState<AIAnalysisResult | null>(null);
  const [aiLoading, setAiLoading] = useState(true);
  const [recs, setRecs] = useState<AIRecommendation[]>([]);
  const [recsLoading, setRecsLoading] = useState(true);

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [question, setQuestion] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    setAiLoading(true);
    fetch('/api/ai/analyze', { method: 'POST' })
      .then((r) => r.json())
      .then((j) => { if (!cancelled) setAi(j?.data ?? null); })
      .catch(() => { if (!cancelled) setAi(null); })
      .finally(() => { if (!cancelled) setAiLoading(false); });
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    setRecsLoading(true);
    fetch('/api/ai/recommend', { method: 'POST' })
      .then((r) => r.json())
      .then((j) => setRecs(j?.data?.recommendations ?? []))
      .catch(() => setRecs([]))
      .finally(() => setRecsLoading(false));
  }, []);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const ask = async (q: string) => {
    if (!q.trim() || chatLoading) return;
    setMessages((m) => [...m, { role: 'user', content: q }]);
    setQuestion('');
    setChatLoading(true);
    try {
      const res = await fetch('/api/ai/query', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: q }),
      });
      const json = await res.json();
      const answer = json?.data?.answer ?? 'Sorry, I could not process that question.';
      setMessages((m) => [...m, { role: 'assistant', content: answer, source: json?.data?.source }]);
    } catch (e) {
      setMessages((m) => [...m, { role: 'assistant', content: 'Network error. Please retry.' }]);
    } finally {
      setChatLoading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="space-y-5"
    >
      <div>
        <div className="flex items-center gap-2">
          <BrainCircuit className="h-5 w-5 text-teal-600" />
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">AI Insights</h1>
        </div>
        <p className="mt-1 text-sm text-slate-500">
          Root-cause analysis, prioritized action plan, and natural-language Q&amp;A powered by Z.ai.
        </p>
      </div>

      {/* AI Root Cause (full) */}
      <Card className="overflow-hidden border-teal-200">
        <div className="flex items-center justify-between bg-gradient-to-r from-teal-50 to-emerald-50 px-5 py-3">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-teal-500 to-emerald-600 text-white">
              <BrainCircuit className="h-4 w-4" />
            </div>
            <div>
              <div className="text-sm font-bold text-slate-900">AI Root-Cause Analysis</div>
              <div className="text-[10px] text-slate-500">Based on real-time capacity & bottleneck data</div>
            </div>
          </div>
          {ai && (
            <Badge className="bg-teal-600 text-white text-[10px]">
              <Sparkles className="mr-1 h-2.5 w-2.5" />
              {ai.source === 'ai' ? 'Z.ai' : 'Heuristic'}
            </Badge>
          )}
        </div>
        <div className="grid grid-cols-1 gap-4 p-5 md:grid-cols-2">
          {loading || aiLoading || !data || !ai ? (
            <>
              <Skeleton className="h-32 rounded-xl" />
              <Skeleton className="h-32 rounded-xl" />
              <Skeleton className="h-32 rounded-xl" />
              <Skeleton className="h-32 rounded-xl" />
            </>
          ) : (
            <>
              <div className="rounded-xl border border-slate-200 p-4">
                <div className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-500">Root Cause</div>
                <p className="text-sm leading-relaxed text-slate-700">{ai.rootCause}</p>
              </div>
              <div className="rounded-xl border border-slate-200 p-4">
                <div className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-500">Operational Impact</div>
                <p className="text-sm leading-relaxed text-slate-700">{ai.operationalImpact}</p>
              </div>
              <div className="rounded-xl border border-teal-200 bg-teal-50/40 p-4">
                <div className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-teal-700">Recommended Action</div>
                <p className="text-sm leading-relaxed text-slate-800">{ai.recommendedAction}</p>
              </div>
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-4">
                <div className="mb-1 flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-emerald-700">
                  <TrendingUp className="h-3 w-3" /> Expected Benefit
                </div>
                <p className="text-sm leading-relaxed text-slate-800">{ai.expectedBenefit}</p>
              </div>
            </>
          )}
        </div>
      </Card>

      {/* Action plan */}
      <Card className="p-5">
        <div className="mb-3 flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-teal-600" />
          <h2 className="text-sm font-bold text-slate-900">AI Action Plan · 3 priorities</h2>
        </div>
        {recsLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-24 w-full rounded-xl" />)}
          </div>
        ) : (
          <div className="space-y-3">
            {recs.map((rec) => (
              <div key={rec.priority} className="rounded-xl border border-slate-200 p-3">
                <div className="flex items-start gap-3">
                  <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white ${
                    rec.priority === 1 ? 'bg-red-500' : rec.priority === 2 ? 'bg-orange-500' : 'bg-amber-500'
                  }`}>
                    {rec.priority}
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between">
                      <div className="text-sm font-bold text-slate-900">{rec.title}</div>
                      {rec.source && (
                        <Badge className={`text-[9px] ${rec.source === 'ai' ? 'bg-teal-50 text-teal-700' : 'bg-slate-100 text-slate-600'}`}>
                          {rec.source === 'ai' ? 'Z.ai' : 'Heuristic'}
                        </Badge>
                      )}
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600">{rec.body}</p>
                    <div className="mt-2 flex items-center gap-1.5 rounded-md bg-emerald-50 px-2 py-1 text-xs font-medium text-emerald-700">
                      <TrendingUp className="h-3 w-3" /> {rec.expectedImpact}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Chat */}
      <Card className="flex h-[460px] flex-col overflow-hidden p-0">
        <div className="flex items-center gap-2 border-b border-slate-200 px-5 py-3">
          <BrainCircuit className="h-4 w-4 text-teal-600" />
          <div>
            <div className="text-sm font-bold text-slate-900">Ask CareBridge AI</div>
            <div className="text-[10px] text-slate-500">Natural-language questions about your operations</div>
          </div>
        </div>

        {/* Chat history */}
        <div className="flex-1 space-y-3 overflow-y-auto p-4">
          {messages.length === 0 && (
            <div className="space-y-3">
              <div className="rounded-xl bg-slate-50 p-4 text-center">
                <BrainCircuit className="mx-auto h-8 w-8 text-teal-500" />
                <p className="mt-2 text-sm font-medium text-slate-700">Ask me anything about your hospital operations</p>
                <p className="text-xs text-slate-500">I&apos;ll analyze real-time data and respond in seconds.</p>
              </div>
              <div className="flex flex-wrap gap-2">
                {SUGGESTED_QUESTIONS.map((q) => (
                  <button
                    key={q}
                    onClick={() => ask(q)}
                    className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-teal-300 hover:bg-teal-50 hover:text-teal-700"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          )}
          {messages.map((m, i) => (
            <div
              key={i}
              className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[85%] rounded-2xl px-3 py-2 text-sm ${
                  m.role === 'user'
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-50 text-slate-800'
                }`}
              >
                {m.role === 'assistant' ? (
                  <div className="prose prose-sm max-w-none">
                    <ReactMarkdown>{m.content}</ReactMarkdown>
                  </div>
                ) : (
                  m.content
                )}
                {m.source && m.role === 'assistant' && (
                  <div className="mt-1 text-[9px] text-slate-400">
                    via {m.source === 'ai' ? 'Z.ai' : 'heuristic'}
                  </div>
                )}
              </div>
            </div>
          ))}
          {chatLoading && (
            <div className="flex justify-start">
              <div className="flex items-center gap-2 rounded-2xl bg-slate-50 px-3 py-2 text-xs text-slate-500">
                <Loader2 className="h-3.5 w-3.5 animate-spin" /> Analyzing…
              </div>
            </div>
          )}
          <div ref={chatEndRef} />
        </div>

        {/* Input */}
        <div className="border-t border-slate-200 p-3">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              ask(question);
            }}
            className="flex items-center gap-2"
          >
            <Input
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Ask about capacity, delays, recommendations…"
              className="h-10 text-sm"
              disabled={chatLoading}
            />
            <Button
              type="submit"
              size="icon"
              className="h-10 w-10 bg-gradient-to-br from-teal-600 to-emerald-600 hover:from-teal-700 hover:to-emerald-700"
              disabled={chatLoading || !question.trim()}
            >
              <Send className="h-4 w-4" />
            </Button>
          </form>
        </div>
      </Card>
    </motion.div>
  );
}
