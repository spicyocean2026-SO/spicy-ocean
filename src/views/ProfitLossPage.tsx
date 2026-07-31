"use client";

import React, { useState, useCallback, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Scale, ShoppingCart, ReceiptText, Users, TrendingUp, TrendingDown, Calendar, Loader2 } from 'lucide-react';
import { useRestaurant } from '@/context/RestaurantContext';
import PinGate from '@/components/PinGate';

type FilterPeriod = 'today' | 'week' | 'month' | 'custom';

interface ProfitLoss {
  totalOrders: number;
  totalRevenue: number;
  totalExpenses: number;
  totalSalary: number;
  totalMonthlySalary: number;
  netProfit: number;
}

const periodLabel: Record<FilterPeriod, string> = { today: 'Today', week: 'This Week', month: 'This Month', custom: 'Custom Range' };

const inr = (n: number) => `₹${n.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
const toDateInput = (d: Date) => d.toISOString().slice(0, 10);

function startFor(period: FilterPeriod): Date {
  const now = new Date();
  const startToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (period === 'today') return startToday;
  if (period === 'week') { const d = new Date(startToday); d.setDate(d.getDate() - d.getDay()); return d; }
  return new Date(now.getFullYear(), now.getMonth(), 1);
}

const ProfitLossPage: React.FC = () => {
  const { isCounterAuthenticated } = useRestaurant();
  const [period, setPeriod] = useState<FilterPeriod>('month');
  const [data, setData] = useState<ProfitLoss | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [customFrom, setCustomFrom] = useState(() => toDateInput(new Date()));
  const [customTo, setCustomTo] = useState(() => toDateInput(new Date()));

  const load = useCallback(async (p: FilterPeriod, range?: { from: string; to: string }) => {
    setLoading(true);
    setError(null);
    try {
      const from = p === 'custom' && range ? new Date(range.from) : startFor(p);
      const to = p === 'custom' && range ? new Date(range.to) : new Date();
      if (p === 'custom' && range) to.setHours(23, 59, 59, 999);
      const qs = new URLSearchParams({ from: from.toISOString(), to: to.toISOString() });
      const res = await fetch(`/api/stats/profit-loss?${qs.toString()}`, { cache: 'no-store' });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error || 'Failed to load profit & loss');
      setData(json);
    } catch (e: any) {
      setError(e.message || 'Failed to load profit & loss');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { if (isCounterAuthenticated && period !== 'custom') load(period); }, [period, isCounterAuthenticated, load]);

  const selectPreset = (p: 'today' | 'week' | 'month') => { setCustomFrom(''); setCustomTo(''); setPeriod(p); };

  const applyCustomRange = () => {
    if (!customFrom || !customTo) return;
    setPeriod('custom');
    load('custom', { from: customFrom, to: customTo });
  };

  const activeLabel = period === 'custom' ? `${customFrom} to ${customTo}` : periodLabel[period];

  const isProfit = (data?.netProfit ?? 0) >= 0;

  return (
    <PinGate>
    <div className="p-4 md:p-6 max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <div>
          <h2 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <Scale className="w-7 h-7 text-primary" /> Profit &amp; Loss
          </h2>
          <p className="text-sm text-muted-foreground mt-1">Revenue vs. expenses &amp; staff salary</p>
        </div>
        <div className="flex gap-2 items-center flex-wrap">
          {(['today', 'week', 'month'] as const).map((p) => (
            <button key={p} onClick={() => selectPreset(p)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${period === p ? 'gradient-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`}>
              {periodLabel[p]}
            </button>
          ))}
          <button onClick={() => setPeriod('custom')}
            className={`px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2 transition-colors ${period === 'custom' ? 'gradient-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`}>
            <Calendar className="w-4 h-4" /> Custom Range
          </button>
        </div>
      </div>

      {period === 'custom' && (
        <div className="flex items-end gap-3 flex-wrap mb-6 bg-card rounded-xl border border-border p-4">
          <div>
            <label className="block text-xs text-muted-foreground mb-1">From</label>
            <input type="date" value={customFrom} max={customTo || undefined} onChange={(e) => setCustomFrom(e.target.value)}
              className="px-3 py-2 rounded-lg bg-muted border-0 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30" />
          </div>
          <div>
            <label className="block text-xs text-muted-foreground mb-1">To</label>
            <input type="date" value={customTo} min={customFrom || undefined} onChange={(e) => setCustomTo(e.target.value)}
              className="px-3 py-2 rounded-lg bg-muted border-0 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30" />
          </div>
          <button onClick={applyCustomRange} disabled={!customFrom || !customTo}
            className="px-4 py-2 rounded-lg gradient-primary text-primary-foreground text-sm font-medium disabled:opacity-50">
            Apply
          </button>
        </div>
      )}

      {error ? (
        <div className="text-center py-16 bg-card rounded-xl border border-border">
          <p className="text-destructive font-medium mb-1">{error}</p>
          <button onClick={() => load(period)} className="mt-3 px-4 py-2 rounded-lg gradient-primary text-primary-foreground text-sm font-medium">Retry</button>
        </div>
      ) : loading ? (
        <div className="flex items-center justify-center py-24 text-muted-foreground"><Loader2 className="w-5 h-5 animate-spin mr-2" /> Loading…</div>
      ) : data ? (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-4">
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="bg-card rounded-xl border border-border p-6 shadow-sm">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-10 h-10 rounded-lg gradient-primary flex items-center justify-center"><ShoppingCart className="w-5 h-5 text-primary-foreground" /></div>
                <p className="text-sm text-muted-foreground">Total Orders Revenue</p>
              </div>
              <p className="text-3xl font-bold text-foreground">{inr(data.totalRevenue)}</p>
              <p className="text-xs text-muted-foreground mt-1">{data.totalOrders} paid orders</p>
            </motion.div>
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }} className="bg-card rounded-xl border border-border p-6 shadow-sm">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-10 h-10 rounded-lg gradient-accent flex items-center justify-center"><ReceiptText className="w-5 h-5 text-accent-foreground" /></div>
                <p className="text-sm text-muted-foreground">Total Expenses</p>
              </div>
              <p className="text-3xl font-bold text-foreground">{inr(data.totalExpenses)}</p>
            </motion.div>
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="bg-card rounded-xl border border-border p-6 shadow-sm">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-10 h-10 rounded-lg bg-highlight flex items-center justify-center"><Users className="w-5 h-5 text-highlight-foreground" /></div>
                <p className="text-sm text-muted-foreground">Employee Salary</p>
              </div>
              <p className="text-3xl font-bold text-foreground">{inr(data.totalSalary)}</p>
              <p className="text-xs text-muted-foreground mt-1">Prorated from {inr(data.totalMonthlySalary)}/month</p>
            </motion.div>
          </div>

          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}
            className={`rounded-xl border p-6 shadow-sm flex items-center justify-between flex-wrap gap-4 ${isProfit ? 'bg-green-500/10 border-green-500/30' : 'bg-destructive/10 border-destructive/30'}`}>
            <div className="flex items-center gap-3">
              <div className={`w-12 h-12 rounded-lg flex items-center justify-center ${isProfit ? 'bg-green-500/20' : 'bg-destructive/20'}`}>
                {isProfit ? <TrendingUp className="w-6 h-6 text-green-600" /> : <TrendingDown className="w-6 h-6 text-destructive" />}
              </div>
              <div>
                <p className="text-sm text-muted-foreground">{isProfit ? 'Net Profit' : 'Net Loss'} — {activeLabel}</p>
                <p className={`text-3xl font-bold ${isProfit ? 'text-green-600' : 'text-destructive'}`}>{inr(Math.abs(data.netProfit))}</p>
              </div>
            </div>
            <p className="text-xs text-muted-foreground max-w-xs text-right">
              {inr(data.totalRevenue)} revenue − {inr(data.totalExpenses)} expenses − {inr(data.totalSalary)} salary
            </p>
          </motion.div>
        </>
      ) : null}
    </div>
    </PinGate>
  );
};

export default ProfitLossPage;
