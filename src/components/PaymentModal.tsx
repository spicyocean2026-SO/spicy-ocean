"use client";

import React, { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { CreditCard, QrCode, Sparkles, CheckCircle2, Loader2, X, CircleDollarSign, Smartphone } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface PaymentModalProps {
  order: any;
  total: number;
  onClose: () => void;
  onComplete: (payload: { paymentMethod: "cash" | "upi"; cashReceived: number }) => Promise<void>;
  isProcessing?: boolean;
}

const PaymentModal: React.FC<PaymentModalProps> = ({ order, total, onClose, onComplete, isProcessing }) => {
  const [method, setMethod] = useState<"cash" | "upi">("cash");
  const [cashReceived, setCashReceived] = useState(total.toString());
  const [error, setError] = useState("");

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
      if (event.key === "Enter") {
        event.preventDefault();
        void handleSubmit();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [method, cashReceived, total]);

  const change = useMemo(() => {
    const received = Number(cashReceived || 0);
    return Math.max(0, received - total);
  }, [cashReceived, total]);

  const handleSubmit = async () => {
    setError("");
    const amount = Number(cashReceived || 0);
    if (!Number.isFinite(amount) || amount < total) {
      setError("Amount cannot be less than the total.");
      return;
    }
    await onComplete({ paymentMethod: method, cashReceived: amount });
  };

  const orderItems = order?.items ?? [];

  return (
    <AnimatePresence>
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-lg px-3 py-4">
        <motion.div initial={{ y: 24, opacity: 0, scale: 0.98 }} animate={{ y: 0, opacity: 1, scale: 1 }} exit={{ y: 16, opacity: 0, scale: 0.98 }} className="w-full max-w-4xl rounded-[28px] border border-white/20 bg-slate-950/80 shadow-2xl shadow-black/40 overflow-hidden">
          <div className="flex items-center justify-between border-b border-white/10 px-4 py-4 sm:px-6">
            <div>
              <div className="flex items-center gap-2 text-primary">
                <Sparkles className="h-5 w-5" />
                <span className="text-sm font-semibold uppercase tracking-[0.3em]">Premium Checkout</span>
              </div>
              <h2 className="text-xl font-semibold text-white">Generate Bill</h2>
            </div>
            <button onClick={onClose} className="rounded-full border border-white/15 p-2 text-slate-300 hover:bg-white/10">
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="grid gap-4 p-4 sm:p-6 lg:grid-cols-[1.05fr_0.95fr]">
            <div className="rounded-2xl border border-white/15 bg-white/8 p-4 sm:p-5">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-slate-300">Order ID</p>
                  <p className="text-lg font-semibold text-white">{order?.orderNo || order?.orderId}</p>
                </div>
                <Badge className="bg-emerald-400/15 text-emerald-200 border-emerald-400/20">{order?.type || "DINE_IN"}</Badge>
              </div>

              <div className="rounded-2xl border border-white/10 bg-slate-900/60 p-4">
                <div className="mb-3 flex items-center justify-between text-sm text-slate-400">
                  <span>Table Name</span>
                  <span className="font-medium text-slate-200">{order?.tableNumber ? `Table ${order.tableNumber}` : "Take Away"}</span>
                </div>
                <div className="space-y-2">
                  {orderItems.map((item: any, index: number) => (
                    <div key={`${item.menuItem?.id || index}`} className="flex items-center justify-between rounded-xl bg-white/5 px-3 py-2 text-sm">
                      <div>
                        <p className="font-medium text-white">{item.menuItem?.name}</p>
                        <p className="text-slate-400">x{item.quantity}</p>
                      </div>
                      <p className="font-semibold text-white">₹{((item.menuItem?.price || 0) * item.quantity).toFixed(0)}</p>
                    </div>
                  ))}
                </div>
                <div className="mt-4 border-t border-white/10 pt-3">
                  <div className="flex items-center justify-between text-lg font-semibold text-white">
                    <span>Grand Total</span>
                    <span>₹{total.toFixed(0)}</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-white/15 bg-gradient-to-br from-white/10 to-white/5 p-4 sm:p-5">
              <div className="mb-4">
                <p className="text-sm font-medium text-slate-300">Payment Method</p>
                <div className="mt-2 grid gap-2 sm:grid-cols-2">
                  <button onClick={() => setMethod("cash")} className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-3 text-sm font-medium transition ${method === "cash" ? "border-emerald-400/40 bg-emerald-400/15 text-emerald-200" : "border-white/10 bg-white/5 text-slate-200 hover:bg-white/10"}`}>
                    <CircleDollarSign className="h-4 w-4" /> Cash
                  </button>
                  <button onClick={() => setMethod("upi")} className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-3 text-sm font-medium transition ${method === "upi" ? "border-emerald-400/40 bg-emerald-400/15 text-emerald-200" : "border-white/10 bg-white/5 text-slate-200 hover:bg-white/10"}`}>
                    <Smartphone className="h-4 w-4" /> UPI
                  </button>
                </div>
              </div>

              {method === "cash" ? (
                <div className="space-y-4">
                  <div>
                    <label className="mb-2 block text-sm text-slate-300">Cash Received</label>
                    <Input value={cashReceived} onChange={(e) => setCashReceived(e.target.value)} className="bg-slate-900/70 border-white/10 text-white" placeholder="Enter amount" />
                  </div>
                  <div className="rounded-xl border border-white/10 bg-slate-900/50 p-3">
                    <div className="flex items-center justify-between text-sm text-slate-400">
                      <span>Change</span>
                      <span className="text-lg font-semibold text-emerald-300">₹{change.toFixed(0)}</span>
                    </div>
                  </div>
                  {error ? <p className="text-sm text-rose-300">{error}</p> : null}
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="rounded-2xl border border-white/10 bg-slate-900/70 p-4 text-center">
                    <div className="mb-3 flex items-center justify-center gap-2 text-emerald-300">
                      <QrCode className="h-5 w-5" />
                      <span className="text-sm font-medium uppercase tracking-[0.25em]">Scan to Pay</span>
                    </div>
                    <div className="flex min-h-[220px] flex-col items-center justify-center rounded-2xl border border-dashed border-white/15 bg-white/5 p-4">
                      <div className="mb-3 rounded-2xl border border-white/10 bg-white p-4 text-slate-950">
                        <img src="/QR.jpeg" alt="UPI QR" className="mx-auto h-40 w-40 object-contain" />
                      </div>
                      <p className="text-xs text-slate-400">Use the fixed QR code above to collect payment manually.</p>
                    </div>
                    <div className="mt-3 text-sm text-slate-400">Amount ₹{total.toFixed(0)}</div>
                  </div>
                  <div>
                    <label className="mb-2 block text-sm text-slate-300">Collected Amount</label>
                    <Input value={cashReceived} onChange={(e) => setCashReceived(e.target.value)} className="bg-slate-900/70 border-white/10 text-white" placeholder="Enter collected amount" />
                  </div>
                  {error ? <p className="text-sm text-rose-300">{error}</p> : null}
                </div>
              )}


              <div className="mt-5 flex flex-col gap-2 sm:flex-row">
                <Button variant="outline" onClick={onClose} className="flex-1 border-white/15 text-slate-200 hover:bg-white/10">Cancel</Button>
                <Button onClick={() => void handleSubmit()} disabled={isProcessing} className="flex-1 bg-gradient-to-r from-emerald-500 to-cyan-500 text-white hover:opacity-90">
                  {isProcessing ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                  Complete Payment
                </Button>
              </div>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

export default PaymentModal;
