"use client";

import React, { useState, useCallback, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Scale, ShoppingCart, ReceiptText, Users, TrendingUp, TrendingDown, Calendar, Loader2, FileText, FileSpreadsheet } from 'lucide-react';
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

// Fetches the app logo and returns it as a data URL for embedding in exports.
async function loadLogoDataUrl(): Promise<string | null> {
  try {
    const res = await fetch('/logo.png');
    const blob = await res.blob();
    return await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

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

  const plRows = (fmt: (n: number) => string = inr): [string, string][] => [
    ['Total Orders', String(data?.totalOrders ?? 0)],
    ['Total Orders Revenue', fmt(data?.totalRevenue ?? 0)],
    ['Total Expenses', fmt(data?.totalExpenses ?? 0)],
    ['Employee Salary (per month)', fmt(data?.totalMonthlySalary ?? 0)],
    [isProfit ? 'Net Profit' : 'Net Loss', fmt(Math.abs(data?.netProfit ?? 0))],
  ];

  // jsPDF's built-in fonts use WinAnsi encoding and can't render ₹ — it corrupts
  // the whole string. Use a plain "Rs." prefix for PDF only; Excel handles ₹ fine.
  const inrPdf = (n: number) => `Rs. ${n.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;

  const handleExportPDF = async () => {
    if (!data) return;
    const [{ default: jsPDF }, { default: autoTable }, logo] = await Promise.all([
      import('jspdf'),
      import('jspdf-autotable'),
      loadLogoDataUrl(),
    ]);
    const doc = new jsPDF();
    const textX = logo ? 40 : 14;
    if (logo) doc.addImage(logo, 'PNG', 14, 10, 20, 20);
    doc.setFontSize(16);
    doc.text('Spicy Ocean', textX, 20);
    doc.setFontSize(10);
    doc.text(`Profit & Loss — ${activeLabel}`, textX, 27);
    autoTable(doc, {
      startY: 38,
      head: [['Metric', 'Value']],
      body: plRows(inrPdf),
    });
    doc.save(`spicy-ocean-profit-loss-${period}.pdf`);
  };

  const handleExportExcel = async () => {
    if (!data) return;
    const [{ default: ExcelJS }, logo] = await Promise.all([import('exceljs'), loadLogoDataUrl()]);
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet('Profit & Loss');
    ws.getColumn(1).width = 28;
    ws.getColumn(2).width = 18;

    if (logo) {
      const base64 = logo.split(',')[1];
      const imageId = wb.addImage({ base64, extension: 'png' });
      ws.addImage(imageId, { tl: { col: 0, row: 0 }, ext: { width: 60, height: 60 } });
    }
    ws.mergeCells('C1:D1');
    ws.getCell('C1').value = 'Spicy Ocean';
    ws.getCell('C1').font = { bold: true, size: 16 };
    ws.mergeCells('C2:D2');
    ws.getCell('C2').value = `Profit & Loss — ${activeLabel}`;
    ws.getCell('C2').font = { italic: true, size: 11 };

    ws.getRow(5).values = ['Metric', 'Value'];
    ws.getRow(5).font = { bold: true };
    plRows().forEach((row, i) => { ws.getRow(6 + i).values = row; });

    const buffer = await wb.xlsx.writeBuffer();
    const blob = new Blob([buffer], { type: 'application/octet-stream' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `spicy-ocean-profit-loss-${period}.xlsx`;
    a.click();
    URL.revokeObjectURL(url);
  };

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
          <button onClick={handleExportPDF} disabled={!data}
            className="px-4 py-2 rounded-lg text-sm font-medium bg-card border border-border text-foreground flex items-center gap-2 hover:bg-muted disabled:opacity-50 disabled:cursor-not-allowed">
            <FileText className="w-4 h-4" /> PDF
          </button>
          <button onClick={handleExportExcel} disabled={!data}
            className="px-4 py-2 rounded-lg text-sm font-medium bg-card border border-border text-foreground flex items-center gap-2 hover:bg-muted disabled:opacity-50 disabled:cursor-not-allowed">
            <FileSpreadsheet className="w-4 h-4" /> Excel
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
              <p className="text-3xl font-bold text-foreground">{inr(data.totalMonthlySalary)}</p>
              <p className="text-xs text-muted-foreground mt-1">Per month</p>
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
              {inr(data.totalRevenue)} revenue − {inr(data.totalExpenses)} expenses − {inr(data.totalMonthlySalary)} salary
            </p>
          </motion.div>
        </>
      ) : null}
    </div>
    </PinGate>
  );
};

export default ProfitLossPage;
