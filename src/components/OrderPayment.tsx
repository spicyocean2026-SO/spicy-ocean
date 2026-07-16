"use client";

import React, { useMemo, useState } from "react";
import { CircleDollarSign, Smartphone, CheckCircle2, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { TableOrder } from "@/context/RestaurantContext";

const money = (n: number) => `₹${Math.round(n)}`;

// Compact inline "collect payment" controls shown on the Counter Dashboard,
// to the right of the bill button, once an order's receipt has been printed.
const OrderPayment: React.FC<{ order: TableOrder; onDone: () => void }> = ({ order, onDone }) => {
  const grandTotal =
    order.grandTotal ?? order.items.reduce((s, i) => s + i.menuItem.price * i.quantity, 0);
  const [method, setMethod] = useState<"cash" | "upi">("cash");
  const [cashReceived, setCashReceived] = useState("");
  const [transactionId, setTransactionId] = useState("");
  const [processing, setProcessing] = useState(false);

  const change = useMemo(
    () => Math.max(0, Number(cashReceived || 0) - grandTotal),
    [cashReceived, grandTotal],
  );

  const complete = async () => {
    if (!order.orderId) return;
    if (method === "cash" && Number(cashReceived || 0) < grandTotal) {
      toast.error("Cash received is less than the grand total.");
      return;
    }
    setProcessing(true);
    try {
      const res = await fetch(`/api/orders/${order.orderId}/payment`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          paymentMethod: method,
          cashReceived: method === "cash" ? Number(cashReceived || 0) : undefined,
          transactionId: method === "upi" ? transactionId : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Payment failed");
      toast.success("Payment completed 🎉");
      onDone();
    } catch (e: any) {
      toast.error(e.message || "Payment failed");
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      {/* Method toggle */}
      <div className="inline-flex overflow-hidden rounded-lg border border-border">
        <button onClick={() => setMethod("cash")}
          className={`flex items-center gap-1.5 px-3 py-2 text-sm font-medium transition-colors ${method === "cash" ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground hover:bg-muted/70"}`}>
          <CircleDollarSign className="w-4 h-4" /> Cash
        </button>
        <button onClick={() => setMethod("upi")}
          className={`flex items-center gap-1.5 border-l border-border px-3 py-2 text-sm font-medium transition-colors ${method === "upi" ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground hover:bg-muted/70"}`}>
          <Smartphone className="w-4 h-4" /> UPI
        </button>
      </div>

      {method === "cash" ? (
        <>
          <input value={cashReceived} onChange={(e) => setCashReceived(e.target.value.replace(/[^0-9.]/g, ""))}
            inputMode="decimal" placeholder="Cash received"
            className="w-32 px-3 py-2 rounded-lg bg-muted border-0 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30" />
          <span className="whitespace-nowrap text-sm text-muted-foreground">Change <span className="font-semibold text-foreground">{money(change)}</span></span>
        </>
      ) : (
        <>
          {/* <img src="/QR.jpeg" alt="UPI QR" className="h-16 w-16 rounded-md border border-border bg-white object-contain p-0.5" /> */}
          <input value={transactionId} onChange={(e) => setTransactionId(e.target.value)}
            placeholder="Txn ID (optional)"
            className="w-40 px-3 py-2 rounded-lg bg-muted border-0 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30" />
        </>
      )}

      <button onClick={complete} disabled={processing}
        className="flex items-center gap-2 rounded-lg bg-gradient-to-r from-emerald-500 to-emerald-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-60">
        {processing ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
        Complete Payment · {money(grandTotal)}
      </button>
    </div>
  );
};

export default OrderPayment;
