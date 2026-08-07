"use client";

import React, { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Sparkles, X, Loader2, ArrowLeft, ArrowRight, Printer, Percent, IndianRupee, Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { TableOrder } from "@/context/RestaurantContext";
import { computeBill, DiscountType, mergeBillItems } from "@/lib/bill";

interface CheckoutWizardProps {
  order: TableOrder;
  invoiceNumber: string;
  cashierName?: string;
  gstNumber?: string;
  onClose: () => void;
  // Called after the receipt is printed. The wizard then closes and payment
  // (Cash/UPI) is collected inline on the Counter Dashboard.
  onPrinted: () => void;
}

type Step = 1 | 2;

const STEPS: { id: Step; label: string }[] = [
  { id: 1, label: "Bill Details" },
  { id: 2, label: "Receipt Preview" },
];

const money = (n: number) => `₹${(Math.round((n + Number.EPSILON) * 100) / 100).toFixed(0)}`;
const labelFor = (o: TableOrder) =>
  o.type === "DINE_IN" ? `Table ${o.tableNumber}` : o.orderNo || o.orderId || "";

const CheckoutWizard: React.FC<CheckoutWizardProps> = ({
  order, invoiceNumber, cashierName = "Counter", gstNumber, onClose, onPrinted,
}) => {
  const [step, setStep] = useState<Step>(1);

  // Locally editable copy of the line items (cashier can remove lines in step 1).
  // The order may hold several lines for the same item across kitchen rounds
  // (see the KOT) — the invoice merges them into one line each with the total qty.
  const [items, setItems] = useState(() => mergeBillItems(order.items));
  const [removingId, setRemovingId] = useState<string | null>(null);

  const [discountType, setDiscountType] = useState<DiscountType>(order.discountType ?? "amount");
  const [discountValue, setDiscountValue] = useState<string>(
    order.discountValue ? String(order.discountValue) : "",
  );
  const [notes, setNotes] = useState<string>(order.notes ?? "");

  const [generating, setGenerating] = useState(false);
  const [printing, setPrinting] = useState(false);

  // Live client-side preview (server recomputes authoritatively on generate-bill).
  const totals = useMemo(
    () =>
      computeBill(
        items.map((i) => ({ price: i.menuItem.price, quantity: i.quantity })),
        discountType,
        Number(discountValue || 0),
      ),
    [items, discountType, discountValue],
  );

  const grandTotal = totals.grandTotal;
 const now = new Date();
const formattedDate = `${String(now.getDate()).padStart(2, "0")}-${String(
  now.getMonth() + 1
).padStart(2, "0")}-${now.getFullYear()}`;
  // ---- Step 1: remove a line from the order (persisted server-side) ----
  const handleRemove = async (menuItemId: string) => {
    if (!order.orderId) return;
    if (items.length <= 1) {
      toast.error("An order needs at least one item.");
      return;
    }
    setRemovingId(menuItemId);
    try {
      const res = await fetch(`/api/orders/${order.orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ itemQuantities: [{ menuItemId, quantity: 0 }] }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Could not remove item");
      setItems((prev) => prev.filter((i) => i.menuItem.id !== menuItemId));
      toast.success("Item removed");
    } catch (e: any) {
      toast.error(e.message || "Could not remove item");
    } finally {
      setRemovingId(null);
    }
  };

  // ---- Step 1 -> 2: persist the bill on the server ----
  const handleGenerateBill = async () => {
    if (!order.orderId) return;
    setGenerating(true);
    try {
      const res = await fetch(`/api/orders/${order.orderId}/generate-bill`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          discountType,
          discountValue: Number(discountValue || 0),
          notes,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Could not generate bill");
      setStep(2);
    } catch (e: any) {
      toast.error(e.message || "Could not generate bill");
    } finally {
      setGenerating(false);
    }
  };

  // ---- Step 2: print the thermal receipt (Pending status) ----
  const printReceipt = () => {
    const w = window.open("", "_blank", "width=350,height=640");
    if (!w) {
      toast.error("Enable pop-ups to print the receipt.");
      return false;
    }
    const logoUrl = new URL("/logo.png", window.location.origin).href;
    const rows = items
      .map(
        (i) =>
          `<tr><td>${i.menuItem.name}</td><td class="right">${i.quantity}</td><td class="right">${i.menuItem.price}</td><td class="right">${i.menuItem.price * i.quantity}</td></tr>`,
      )
      .join("");
    const discountRow =
      totals.discountAmount > 0
        ? `<tr><td>Discount${discountType === "percentage" ? ` (${totals.discountValue}%)` : ""}</td><td class="right">-₹${totals.discountAmount}</td></tr>`
        : "";
    w.document.write(`<!DOCTYPE html><html><head><meta charset="utf-8"><title>Receipt ${invoiceNumber}</title>
<style>
* { margin:0; padding:0; box-sizing:border-box; }
body { font-family:'Courier New', ui-monospace, monospace; font-size:12px; padding:10px; max-width:300px; margin:0 auto; color:#000; background:#fff; }
.center { text-align:center; } .right { text-align:right; } .bold { font-weight:bold; }
.line { border-top:1px dashed #000; margin:8px 0; }
.logo { width:70px; height:70px; object-fit:contain; margin:0 auto 6px; display:block; }
.tag { font-size:10px; margin-bottom:4px; }
table { width:100%; border-collapse:collapse; font-size:12px; }
td { padding:3px 0; vertical-align:top; }
.grand { font-size:15px; font-weight:bold; padding:6px 0; border-top:1px dashed #000; border-bottom:1px dashed #000; margin-top:4px; }
.footer { margin-top:12px; text-align:center; font-size:11px; line-height:1.5; }
.inv { display:inline-block; border:1px solid #000; padding:2px 8px; font-weight:bold; margin:4px 0; }
@media print { body { padding:0; } }
</style></head><body>
<div class="center">
  <img src="${logoUrl}" class="logo" alt="logo" />
  <h2>SPICY OCEAN</h2>
  <div class="tag">Address:Ramapuram Beach Road, Near CEC collage</div>
  <p class="tag">Chirala - 523155, Andhra Pradesh</p>
  ${gstNumber ? `<div class="tag">GST: ${gstNumber}</div>` : ""}
  
</div>
<div class="line"></div>
<table>
  <tr><td>Date</td><td class="right">${formattedDate}</td></tr>
  <tr><td>Time</td><td class="right">${now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</td></tr>
  <tr><td>Table</td><td class="right">${labelFor(order)}</td></tr>
  <tr><td>Cashier</td><td class="right">${cashierName}</td></tr>
  <tr><td>Invoice</td><td class="right"> #${invoiceNumber}</td></tr>
</table>
<div class="line"></div>
<table>
  <tr class="bold"><td>Item</td><td class="right">Qty</td><td class="right">Price</td><td class="right">Total</td></tr>
  ${rows}
</table>
<div class="line"></div>
<table>
  <tr><td>Subtotal</td><td class="right">₹${totals.subtotal}</td></tr>
  ${discountRow}
</table>
<div class="grand"><table><tr><td>GRAND TOTAL</td><td class="right">₹${grandTotal}</td></tr></table></div>
<div class="footer">
<div style="text-align:center;margin-top:15px;">
    <p style="font-weight:bold;font-size:12px;">
        Scan & Pay
    </p>

    <img
        src="/QR.jpeg"
        width="130"
        height="130"
        alt="UPI QR"
    />

    <div style="margin-top:5px;font-size:11px;">
        UPI Payments Accepted
    </div>
</div>
  <div>Thank You for Dining with Spicy Ocean 🌊</div>
  <div>Visit Again</div>
</div>
<script>window.onload=()=>{setTimeout(()=>window.print(),250);};</script>
</body></html>`);
    w.document.close();
    return true;
  };

  // Print, mark printed on the server, then hand back to the Counter Dashboard
  // where payment (Cash/UPI) is collected inline.
  const handlePrint = async () => {
    if (!order.orderId) return;
    const opened = printReceipt();
    if (!opened) return;
    setPrinting(true);
    try {
      const res = await fetch(`/api/orders/${order.orderId}/print`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ receiptNumber: invoiceNumber }),
      });
      if (!res.ok) throw new Error();
      toast.success("Receipt printed — collect payment");
      onPrinted();
    } catch {
      toast.error("Could not record the printed receipt.");
      setPrinting(false);
    }
  };

  const activeIndex = STEPS.findIndex((s) => s.id === step);

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-lg px-3 py-4"
      >
        <motion.div
          initial={{ y: 24, opacity: 0, scale: 0.98 }} animate={{ y: 0, opacity: 1, scale: 1 }} exit={{ y: 16, opacity: 0, scale: 0.98 }}
          className="w-full max-w-4xl max-h-[92vh] overflow-y-auto rounded-[28px] border border-white/15 bg-slate-950/85 shadow-2xl shadow-black/40"
        >
          {/* Header */}
          <div className="flex items-center justify-between border-b border-white/10 px-4 py-4 sm:px-6">
            <div>
              <div className="flex items-center gap-2 text-primary">
                <Sparkles className="h-5 w-5" />
                <span className="text-xs font-semibold uppercase tracking-[0.3em]">Premium Checkout</span>
              </div>
              <h2 className="text-xl font-semibold text-white">{labelFor(order)} · {money(grandTotal)}</h2>
            </div>
            <button onClick={onClose} className="rounded-full border border-white/15 p-2 text-slate-300 hover:bg-white/10">
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Progress bar */}
          <div className="flex items-center gap-2 px-4 pt-4 sm:px-6">
            {STEPS.map((s, idx) => {
              const done = idx < activeIndex;
              const active = idx === activeIndex;
              return (
                <div key={s.id} className="flex-1">
                  <div className="mb-1.5 flex items-center gap-2 text-xs font-medium">
                    <span
                      className={`flex h-5 w-5 items-center justify-center rounded-full text-[10px] ${
                        done ? "bg-emerald-500 text-white" : active ? "bg-primary text-primary-foreground" : "bg-white/10 text-slate-400"
                      }`}
                    >
                      {done ? "✓" : s.id}
                    </span>
                    <span className={active || done ? "text-white" : "text-slate-500"}>{s.label}</span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
                    <div className={`h-full rounded-full transition-all ${done ? "w-full bg-emerald-500" : active ? "w-1/2 bg-primary" : "w-0"}`} />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Body */}
          <div className="p-4 sm:p-6">
            <AnimatePresence mode="wait">
              {step === 1 && (
                <motion.div key="s1" initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -12 }}
                  className="grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
                  {/* Items */}
                  <div className="rounded-2xl border border-white/12 bg-white/5 p-4">
                    <div className="mb-3 flex items-center justify-between">
                      <p className="text-sm font-semibold text-white">Order Items</p>
                      <Badge className="border-emerald-400/20 bg-emerald-400/15 text-emerald-200">{order.type}</Badge>
                    </div>
                    <div className="space-y-2">
                      {items.map((i, idx) => (
                        <div key={`${i.menuItem.id || idx}`} className="flex items-center justify-between gap-2 rounded-xl bg-white/5 px-3 py-2 text-sm">
                          <div className="min-w-0">
                            <p className="truncate font-medium text-white">{i.menuItem.name}</p>
                            <p className="text-slate-400">x{i.quantity} · ₹{i.menuItem.price}</p>
                          </div>
                          <div className="flex flex-shrink-0 items-center gap-2">
                            <p className="font-semibold text-white">{money(i.menuItem.price * i.quantity)}</p>
                            <button
                              onClick={() => handleRemove(i.menuItem.id)}
                              disabled={items.length <= 1 || removingId === i.menuItem.id}
                              title={items.length <= 1 ? "An order needs at least one item" : "Remove item"}
                              className="rounded-lg border border-white/10 p-1.5 text-slate-400 transition hover:border-rose-400/40 hover:bg-rose-500/10 hover:text-rose-300 disabled:cursor-not-allowed disabled:opacity-40"
                            >
                              {removingId === i.menuItem.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Discount + totals */}
                  <div className="rounded-2xl border border-white/12 bg-gradient-to-br from-white/10 to-white/5 p-4">
                    <p className="mb-2 text-sm font-semibold text-white">Discount</p>
                    <div className="mb-3 grid grid-cols-2 gap-2">
                      <button onClick={() => setDiscountType("amount")}
                        className={`flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-sm font-medium transition ${discountType === "amount" ? "border-primary/50 bg-primary/15 text-white" : "border-white/10 bg-white/5 text-slate-300 hover:bg-white/10"}`}>
                        <IndianRupee className="h-3.5 w-3.5" /> Amount
                      </button>
                      <button onClick={() => setDiscountType("percentage")}
                        className={`flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-sm font-medium transition ${discountType === "percentage" ? "border-primary/50 bg-primary/15 text-white" : "border-white/10 bg-white/5 text-slate-300 hover:bg-white/10"}`}>
                        <Percent className="h-3.5 w-3.5" /> Percentage
                      </button>
                    </div>
                    <Input
                      value={discountValue}
                      onChange={(e) => setDiscountValue(e.target.value.replace(/[^0-9.]/g, ""))}
                      inputMode="decimal"
                      placeholder={discountType === "percentage" ? "e.g. 10 (%)" : "e.g. 50 (₹)"}
                      className="mb-3 border-white/10 bg-slate-900/70 text-white"
                    />
                    <label className="mb-1 block text-xs text-slate-400">Notes (optional)</label>
                    <Input
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="e.g. Regular customer"
                      className="mb-4 border-white/10 bg-slate-900/70 text-white"
                    />

                    <div className="space-y-1.5 rounded-xl border border-white/10 bg-slate-900/50 p-3 text-sm">
                      <div className="flex justify-between text-slate-300"><span>Subtotal</span><span>{money(totals.subtotal)}</span></div>
                      <div className="flex justify-between text-slate-300"><span>Discount</span><span className="text-rose-300">- {money(totals.discountAmount)}</span></div>
                      <div className="mt-1 flex justify-between border-t border-white/10 pt-2 text-lg font-semibold text-white">
                        <span>Grand Total</span><span>{money(totals.grandTotal)}</span>
                      </div>
                    </div>

                    <div className="mt-4 flex gap-2">
                      <Button variant="outline" onClick={onClose} className="flex-1 border-white/15 text-slate-200 hover:bg-white/10">Cancel</Button>
                      <Button onClick={handleGenerateBill} disabled={generating || items.length === 0}
                        className="flex-1 bg-gradient-to-r from-primary to-amber-500 text-white hover:opacity-90">
                        {generating ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <ArrowRight className="mr-2 h-4 w-4" />}
                        Preview Receipt
                      </Button>
                    </div>
                  </div>
                </motion.div>
              )}

              {step === 2 && (
                <motion.div key="s2" initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -12 }}
                  className="space-y-4">
                  <div className="mx-auto max-w-sm">
                    {/* Thermal receipt preview */}
                    <div className="rounded-2xl bg-white p-5 font-mono text-[12px] text-black shadow-inner">
                      <div className="text-center">
                        <img src="/logo.png" alt="Spicy Ocean" className="mx-auto mb-1 h-16 w-16 object-contain" />
                        <h2 className="text-lg font-bold tracking-wider">SPICY OCEAN</h2>
                        <p className="text-[10px]">Address: Ramapuram Beach Road, Near CEC collage</p>
                        <p>Chirala - 523155, Andhra Pradesh</p>
                        {gstNumber ? <p className="text-[10px]">GST: {gstNumber}</p> : null}
                       </div>
                      <div className="my-2 border-t border-dashed border-black" />
                      <div className="flex justify-between"><span>Date</span><span>{formattedDate}</span></div>
                      <div className="flex justify-between"><span>Time</span><span>{now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span></div>
                      <div className="flex justify-between"><span>Table</span><span>{labelFor(order)}</span></div>
                      <div className="flex justify-between"><span>Cashier</span><span>{cashierName}</span></div>
                      <div className="flex justify-between"><span>Invoice</span><span>#{invoiceNumber}</span></div>
                      <div className="my-2 border-t border-dashed border-black" />
                      <div className="grid grid-cols-12 gap-1 font-bold">
                        <span className="col-span-5">Item</span><span className="col-span-2 text-right">Qty</span>
                        <span className="col-span-2 text-right">Price</span><span className="col-span-3 text-right">Total</span>
                      </div>
                      {items.map((i, idx) => (
                        <div key={`${i.menuItem.id || idx}`} className="grid grid-cols-12 gap-1 py-0.5">
                          <span className="col-span-5 truncate">{i.menuItem.name}</span>
                          <span className="col-span-2 text-right">{i.quantity}</span>
                          <span className="col-span-2 text-right">{i.menuItem.price}</span>
                          <span className="col-span-3 text-right">{i.menuItem.price * i.quantity}</span>
                        </div>
                      ))}
                      <div className="my-2 border-t border-dashed border-black" />
                      <div className="flex justify-between"><span>Subtotal</span><span>₹{totals.subtotal}</span></div>
                      {totals.discountAmount > 0 && (
                        <div className="flex justify-between"><span>Discount{discountType === "percentage" ? ` (${totals.discountValue}%)` : ""}</span><span>-₹{totals.discountAmount}</span></div>
                      )}
                      <div className="my-2 flex justify-between border-y border-dashed border-black py-1.5 text-[15px] font-bold">
                        <span>GRAND TOTAL</span><span>₹{grandTotal}</span>
                      </div>
                      {/* <div className="flex justify-between"><span>Payment Status</span><span className="font-bold">PENDING</span></div> */}
                      <div className="mt-3 text-center text-[11px] leading-relaxed">
                        <p className="mb-1 font-bold">Scan &amp; Pay</p>
                        <img src="/QR.jpeg" alt="UPI QR" className="mx-auto mb-1 h-32 w-32 object-contain" />
                        <p className="mb-1">UPI Payments Accepted</p>
                      </div>
                      <div className="mt-3 text-center text-[11px] leading-relaxed">
                        <p className="mb-1 font-bold">Visit Again</p>
                         <div>Thank You for Dining with Spicy Ocean 🌊</div>
                      </div>
                    </div>
                  </div>

                  {/* Footer — print the receipt, then collect payment on the dashboard */}
                  <div className="mx-auto flex max-w-sm gap-2">
                    <Button variant="outline" onClick={() => setStep(1)} className="flex-1 border-white/15 text-slate-200 hover:bg-white/10">
                      <ArrowLeft className="mr-2 h-4 w-4" /> Back
                    </Button>
                    <Button onClick={handlePrint} disabled={printing} className="flex-1 bg-gradient-to-r from-primary to-amber-500 text-white hover:opacity-90">
                      {printing ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Printer className="mr-2 h-4 w-4" />}
                      Print &amp; Collect Payment
                    </Button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

export default CheckoutWizard;
