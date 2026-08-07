"use client";

import React, { useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Printer } from 'lucide-react';
import { useRestaurant, TableOrder } from '@/context/RestaurantContext';
import { mergeBillItems } from '@/lib/bill';

interface BillModalProps {
  order: TableOrder;
  invoiceNumber: string;
  onClose: () => void;
  autoPrint?: boolean;
  onPrinted?: () => void;
}

const formatINR = (n: number) => n.toLocaleString('en-IN');

const BillModal: React.FC<BillModalProps> = ({ order, invoiceNumber, onClose, autoPrint, onPrinted }) => {
  const { settings } = useRestaurant();
  const billRef = useRef<HTMLDivElement>(null);
  const printedRef = React.useRef(false);

  // The order can hold several lines for the same item across kitchen rounds
  // (see the KOT) — the customer invoice merges them into one line each.
  const billItems = mergeBillItems(order.items);
  const computedSubtotal = order.items.reduce((s, i) => s + i.menuItem.price * i.quantity, 0);
  const subtotal = order.billGenerated && order.subtotal ? order.subtotal : computedSubtotal;
  const discountAmount = order.discountAmount || 0;
  const grandTotal = order.billGenerated && order.grandTotal ? order.grandTotal : subtotal - discountAmount;
  const itemCount = order.items.reduce((s, i) => s + i.quantity, 0);
  const now = new Date();
  const logoUrl = new URL('/logo.png', window.location.origin).href;

  const handlePrint = () => {
    const w = window.open('', '_blank', 'width=350,height=600');
    if (!w) return;
    w.document.write(`<!DOCTYPE html><html><head><meta charset="utf-8"><title>Receipt ${invoiceNumber}</title>
<style>
* { margin:0; padding:0; box-sizing:border-box; }
body { font-family: 'Courier New', ui-monospace, monospace; font-size:12px; padding:12px; max-width:300px; margin:0 auto; color:#000; background:#fff; line-height:1.5; }
.center { text-align:center; }
.right { text-align:right; }
.bold { font-weight:bold; }
.line { border-top:1px dashed #000; margin:10px 0; }
.logo { width:80px; height:80px; object-fit:contain; margin:0 auto 6px; display:block; }
.tag { font-size:10px; margin-bottom:4px; }
table { width:100%; border-collapse:collapse; font-size:12px; }
td { padding:3px 0; vertical-align:top; }
.inv { display:inline-block; border:1px solid #000; padding:2px 8px; font-weight:bold; margin:4px 0; }
.summary-title { font-size:10px; font-weight:bold; letter-spacing:0.5px; color:#444; margin-bottom:4px; }
.srow { display:flex; justify-content:space-between; padding:2px 0; }
.discount { color:#16a34a; font-weight:bold; }
.grand-row { display:flex; justify-content:space-between; align-items:center; font-weight:bold; font-size:16px; padding:8px 0; border-top:2px solid #000; border-bottom:2px solid #000; margin-top:6px; }
.footer { margin-top:14px; text-align:center; font-size:11px; line-height:1.6; }
@media print { body { padding:0; } }
</style></head><body>
<div class="center">
  <img src="${logoUrl}" class="logo" alt="logo" />
  <h1>SPICY OCEAN</h1>
  <div class="tag">Address:Ramapuram Beach Road, Near CEC collage</div>
  <p class="tag">Chirala - 523155, Andhra Pradesh</p>
  ${settings.gstNumber ? `<div class="tag">GST: ${settings.gstNumber}</div>` : ''}
  <div class="inv">Receipt #${invoiceNumber}</div>
</div>
<div class="line"></div>
<table>
  <tr><td>Date</td><td class="right">${now.toLocaleDateString()}</td></tr>
  <tr><td>Time</td><td class="right">${now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</td></tr>
  <tr><td>Table</td><td class="right">${order.tableNumber ? `Table ${order.tableNumber}` : 'Take Away'}</td></tr>
  <tr><td>Cashier</td><td class="right">Counter</td></tr>
</table>
<div class="line"></div>
<table>
  <tr class="bold"><td>Item</td><td class="right">Qty</td><td class="right">Price</td><td class="right">Total</td></tr>
  ${billItems.map(i => `<tr><td>${i.menuItem.name}</td><td class="right">${i.quantity}</td><td class="right">${i.menuItem.price}</td><td class="right">${i.menuItem.price * i.quantity}</td></tr>`).join('')}
</table>
<div class="line"></div>
<div class="srow"><span>Total Items</span><span>${itemCount}</span></div>
<div class="line"></div>
<div class="summary-title">BILLING SUMMARY</div>
<div class="srow"><span>Subtotal</span><span>₹${formatINR(subtotal)}</span></div>
${discountAmount > 0 ? `<div class="srow discount"><span>Discount${order.discountType === 'percentage' ? ` (${order.discountValue}%)` : ''}</span><span>-₹${formatINR(discountAmount)}</span></div>` : ''}
<div class="grand-row"><span>GRAND TOTAL</span><span>₹${formatINR(grandTotal)}</span></div>
<div class="footer">
  <div>Thank You for Dining with Spicy Ocean</div>
  <div>Visit Again for Fresh Seafood &amp; Tea</div>
</div>
<script>
  window.onload = () => {
    window.print();
  };
  window.onafterprint = () => {
    if (window.opener && window.opener.postMessage) {
      window.opener.postMessage({ type: 'receipt-printed', receiptNumber: '${invoiceNumber}' }, '*');
    }
    window.close();
  };
</script>
</body></html>`);
    w.document.close();
  };

  React.useEffect(() => {
    if (!autoPrint || printedRef.current) return;
    printedRef.current = true;
    handlePrint();
  }, [autoPrint]);

  React.useEffect(() => {
    const listener = (event: MessageEvent) => {
      if (event.data?.type !== 'receipt-printed' || event.data?.receiptNumber !== invoiceNumber) return;
      if (onPrinted) onPrinted();
    };
    window.addEventListener('message', listener);
    return () => window.removeEventListener('message', listener);
  }, [invoiceNumber, onPrinted]);

  return (
    <AnimatePresence>
      <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={onClose}>
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.9, opacity: 0 }}
          className="bg-white rounded-2xl shadow-xl w-full max-w-sm max-h-[90vh] overflow-y-auto"
          onClick={e => e.stopPropagation()}
        >
          <div className="flex items-center justify-between p-3 border-b border-neutral-200 bg-neutral-50">
            <h3 className="font-bold text-neutral-900 text-sm">Receipt Preview</h3>
            <button onClick={onClose} className="p-1 rounded-lg hover:bg-neutral-200">
              <X className="w-4 h-4 text-neutral-700" />
            </button>
          </div>

          <div ref={billRef} className="p-5 font-mono text-[12px] text-black bg-white">
            <div className="text-center">
              <img src="/logo.png" alt="Spicy Ocean" className="w-20 h-20 object-contain mx-auto mb-1" />
              <h2 className="text-xl font-bold tracking-wider">SPICY OCEAN</h2>
              <p className="text-[10px]">Address: Ramapuram Beach Road, Near CEC collage</p>
              <p className="text-[10px]">Chirala - 523155, Andhra Pradesh</p>
              {settings.gstNumber && <p className="text-[10px]">GST: {settings.gstNumber}</p>}
              <div className="inline-block border border-black px-2 py-0.5 mt-2 font-bold text-[11px]">
                Invoice #{invoiceNumber}
              </div>
            </div>

            <div className="border-t border-dashed border-black my-2" />

            <div className="flex justify-between"><span>Date</span><span>{now.toLocaleDateString()}</span></div>
            <div className="flex justify-between"><span>Time</span><span>{now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span></div>

            <div className="border-t border-dashed border-black my-2" />

            <div className="grid grid-cols-12 gap-1 font-bold">
              <span className="col-span-5">Item</span>
              <span className="col-span-2 text-right">Qty</span>
              <span className="col-span-2 text-right">Price</span>
              <span className="col-span-3 text-right">Total</span>
            </div>
            {billItems.map(item => (
              <div key={item.menuItem.id} className="grid grid-cols-12 gap-1 py-1 border-b border-neutral-100 last:border-0">
                <span className="col-span-5 truncate">{item.menuItem.name}</span>
                <span className="col-span-2 text-right">{item.quantity}</span>
                <span className="col-span-2 text-right">{item.menuItem.price}</span>
                <span className="col-span-3 text-right">{item.menuItem.price * item.quantity}</span>
              </div>
            ))}

            <div className="border-t border-dashed border-black my-2" />

            <div className="flex justify-between text-neutral-500"><span>Total Items</span><span>{itemCount}</span></div>

            <div className="mt-3 pt-2 border-t border-dashed border-black">
              <p className="text-[10px] font-bold tracking-wide text-neutral-500 mb-1.5">BILLING SUMMARY</p>
              <div className="flex justify-between text-neutral-500"><span>Subtotal</span><span>₹{formatINR(subtotal)}</span></div>
              {discountAmount > 0 && (
                <div className="flex justify-between text-green-600 font-semibold mt-1">
                  <span>Discount{order.discountType === 'percentage' ? ` (${order.discountValue}%)` : ''}</span>
                  <span>-₹{formatINR(discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between items-center mt-2 py-2 border-y-2 border-black">
                <span className="font-bold text-[13px] tracking-wide">GRAND TOTAL</span>
                <span className="font-extrabold text-[17px]">₹{formatINR(grandTotal)}</span>
              </div>
            </div>

            <div className="text-center text-[11px] mt-4 leading-relaxed text-neutral-600">
              <div>Thank You for Dining with Spicy Ocean 🌊</div>
              <div>Visit Again for Fresh Seafood & Tea</div>
            </div>
          </div>

          <div className="flex gap-2 p-3 border-t border-neutral-200 bg-neutral-50 sticky bottom-0">
            <button onClick={onClose} className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-neutral-200 text-neutral-800 font-semibold text-sm hover:bg-neutral-300">
              <X className="w-4 h-4" /> Close
            </button>
            <button onClick={handlePrint} className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl bg-black text-white font-semibold text-sm hover:bg-neutral-800">
              <Printer className="w-4 h-4" /> Print Bill
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};

export default BillModal;
