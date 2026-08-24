'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { HeartPulse, Activity, ArrowRight, Loader2 } from 'lucide-react';
import { useUIStore } from '@/stores/ui-store';
import { toast } from 'sonner';

export function LoginScreen() {
  const setAuthenticated = useUIStore((s) => s.setAuthenticated);
  const [email, setEmail] = useState('elena.reyes@metropolitan.health');
  const [password, setPassword] = useState('carebridge');
  const [loading, setLoading] = useState(false);

  const handleSignIn = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      toast.error('Please enter your credentials');
      return;
    }
    setLoading(true);
    setTimeout(() => {
      setAuthenticated(true);
      toast.success('Welcome back, Dr. Reyes', {
        description: 'Capacity recovery intelligence is live.',
      });
    }, 700);
  };

  return (
    <div className="flex min-h-screen w-full bg-white">
      {/* Left branding panel */}
      <div className="relative hidden flex-1 flex-col justify-between overflow-hidden bg-gradient-to-br from-slate-900 via-teal-900 to-emerald-900 p-12 text-white lg:flex">
        {/* Animated capacity-flow background */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="capacity-flow-bg" />
        </div>
        <div className="relative z-10 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/10 backdrop-blur">
            <HeartPulse className="h-6 w-6 text-teal-300" />
          </div>
          <div className="leading-tight">
            <div className="text-lg font-bold">CareBridge AI</div>
            <div className="text-xs font-medium text-teal-300">Capacity Recovery Intelligence</div>
          </div>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.2 }}
          className="relative z-10 max-w-md"
        >
          <h1 className="text-4xl font-bold leading-tight">
            Don&apos;t build more beds.
            <br />
            <span className="text-teal-300">Recover the beds you already have.</span>
          </h1>
          <p className="mt-4 text-base text-slate-300">
            CareBridge AI surfaces hidden capacity trapped behind unresolved discharge
            bottlenecks — and tells you exactly how to release it.
          </p>
          <div className="mt-8 grid grid-cols-3 gap-4">
            {[
              { value: '7', label: 'Checkpoints tracked' },
              { value: '<2min', label: 'To first insight' },
              { value: '100', label: 'Beds in real-time' },
            ].map((s) => (
              <div key={s.label} className="rounded-xl bg-white/5 p-3 backdrop-blur">
                <div className="text-2xl font-bold text-teal-300">{s.value}</div>
                <div className="text-[11px] uppercase tracking-wide text-slate-300">{s.label}</div>
              </div>
            ))}
          </div>
        </motion.div>

        <div className="relative z-10 flex items-center gap-2 text-xs text-slate-400">
          <Activity className="h-3.5 w-3.5" />
          <span>Live operational intelligence · Metropolitan General Hospital</span>
        </div>
      </div>

      {/* Right login form */}
      <div className="flex flex-1 items-center justify-center bg-slate-50 p-6">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="w-full max-w-sm"
        >
          <div className="mb-6 flex items-center gap-2 lg:hidden">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-teal-500 to-emerald-600 text-white">
              <HeartPulse className="h-5 w-5" />
            </div>
            <div>
              <div className="text-base font-bold text-slate-900">CareBridge AI</div>
              <div className="text-[10px] font-medium uppercase tracking-wider text-teal-600">
                Capacity Recovery Intelligence
              </div>
            </div>
          </div>

          <h2 className="text-2xl font-bold text-slate-900">Sign in</h2>
          <p className="mt-1 text-sm text-slate-500">
            Welcome back. Enter your credentials to continue.
          </p>

          <form onSubmit={handleSignIn} className="mt-6 space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none transition-all placeholder:text-slate-400 focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
                placeholder="you@hospital.health"
                autoComplete="email"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                Password
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none transition-all placeholder:text-slate-400 focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
                placeholder="••••••••"
                autoComplete="current-password"
              />
            </div>
            <div className="flex items-center justify-between text-xs">
              <label className="flex items-center gap-2 text-slate-600">
                <input type="checkbox" defaultChecked className="rounded border-slate-300 text-teal-600 focus:ring-teal-500" />
                Remember me
              </label>
              <button type="button" className="font-medium text-teal-700 hover:underline">
                Forgot password?
              </button>
            </div>
            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-gradient-to-br from-teal-600 to-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-all hover:from-teal-700 hover:to-emerald-700 disabled:opacity-70"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Signing in…
                </>
              ) : (
                <>
                  Sign In
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </form>

          <p className="mt-6 text-center text-xs text-slate-500">
            Demo environment · No real authentication required.
          </p>
        </motion.div>
      </div>

      <style jsx global>{`
        .capacity-flow-bg {
          position: absolute;
          inset: 0;
          background-image:
            radial-gradient(circle at 20% 30%, rgba(13, 148, 136, 0.35) 0%, transparent 35%),
            radial-gradient(circle at 70% 60%, rgba(16, 185, 129, 0.25) 0%, transparent 40%),
            radial-gradient(circle at 50% 90%, rgba(20, 184, 166, 0.2) 0%, transparent 35%);
          animation: flow-pulse 12s ease-in-out infinite alternate;
        }
        .capacity-flow-bg::before {
          content: '';
          position: absolute;
          inset: 0;
          background-image: linear-gradient(135deg, transparent 35%, rgba(13, 148, 136, 0.18) 50%, transparent 65%);
          background-size: 200% 200%;
          animation: flow-sweep 8s linear infinite;
          opacity: 0.7;
        }
        .capacity-flow-bg::after {
          content: '';
          position: absolute;
          inset: 0;
          background-image: repeating-linear-gradient(
            90deg,
            transparent 0,
            transparent 80px,
            rgba(255, 255, 255, 0.04) 80px,
            rgba(255, 255, 255, 0.04) 82px
          );
          animation: flow-stream 14s linear infinite;
        }
        @keyframes flow-pulse {
          0% { transform: scale(1); opacity: 0.85; }
          100% { transform: scale(1.15); opacity: 1; }
        }
        @keyframes flow-sweep {
          0% { background-position: 0% 0%; }
          100% { background-position: 100% 100%; }
        }
        @keyframes flow-stream {
          0% { transform: translateX(-100px); }
          100% { transform: translateX(100px); }
        }
      `}</style>
    </div>
  );
}
