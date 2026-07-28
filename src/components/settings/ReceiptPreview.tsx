"use client";

import React from "react";
import { useRestaurant } from "@/context/RestaurantContext";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

const SAMPLE_ITEMS = [
  { name: "Chicken Dum Biriyani", qty: 1, price: 280 },
  { name: "Paneer Tikka", qty: 2, price: 220 },
  { name: "Mango Lassi", qty: 1, price: 100 },
];

export function ReceiptPreview({
  open, onOpenChange, showTestPrint = false,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  showTestPrint?: boolean;
}) {
  const { settings } = useRestaurant();
  const subtotal = SAMPLE_ITEMS.reduce((s, i) => s + i.qty * i.price, 0);
  const cgst = settings.taxEnabled ? (subtotal * (settings.cgstPercent ?? 0)) / 100 : 0;
  const sgst = settings.taxEnabled ? (subtotal * (settings.sgstPercent ?? 0)) / 100 : 0;
  const total = subtotal + cgst + sgst;
  const width = settings.receiptWidth === "58mm" ? "max-w-[220px]" : "max-w-[280px]";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>Receipt Preview</DialogTitle>
          <DialogDescription>Sample receipt using your current settings</DialogDescription>
        </DialogHeader>

        <div className="flex justify-center">
          <div className={`receipt-print-area ${width} w-full bg-white text-black rounded-md border border-border p-4 font-mono text-xs space-y-1.5 shadow-sm`}>
            {settings.printLogo && settings.logoUrl && (
              <div className="flex justify-center pb-1">
                <img src={settings.logoUrl} alt="" className="h-10 w-10 object-cover rounded" />
              </div>
            )}
            <p className="text-center font-bold text-sm">{settings.restaurantName || "Restaurant"}</p>
            {settings.receiptHeader && <p className="text-center">{settings.receiptHeader}</p>}
            {settings.address && <p className="text-center text-[10px]">{settings.address}</p>}
            {settings.phone && <p className="text-center text-[10px]">Ph: {settings.phone}</p>}
            {settings.showGstOnReceipt && settings.gstNumber && <p className="text-center text-[10px]">GSTIN: {settings.gstNumber}</p>}

            <div className="border-t border-dashed border-black/30 my-1.5" />
            {SAMPLE_ITEMS.map((i) => (
              <div key={i.name} className="flex justify-between gap-2">
                <span className="truncate">{i.name} x{i.qty}</span>
                <span className="shrink-0">{(i.qty * i.price).toFixed(2)}</span>
              </div>
            ))}
            <div className="border-t border-dashed border-black/30 my-1.5" />
            <div className="flex justify-between"><span>Subtotal</span><span>{subtotal.toFixed(2)}</span></div>
            {settings.taxEnabled && (
              <>
                <div className="flex justify-between"><span>CGST ({settings.cgstPercent ?? 0}%)</span><span>{cgst.toFixed(2)}</span></div>
                <div className="flex justify-between"><span>SGST ({settings.sgstPercent ?? 0}%)</span><span>{sgst.toFixed(2)}</span></div>
              </>
            )}
            <div className="border-t border-dashed border-black/30 my-1.5" />
            <div className="flex justify-between font-bold text-sm"><span>Total</span><span>₹{total.toFixed(2)}</span></div>

            {settings.showQrOnReceipt && (
              <div className="flex justify-center pt-2">
                <div className="w-14 h-14 border border-black/30 flex items-center justify-center text-[8px] text-center">QR Code</div>
              </div>
            )}
            {settings.showBarcode && (
              <div className="flex justify-center pt-1 text-[8px] tracking-widest">|| ||| | |||| || |</div>
            )}
            {settings.receiptTerms && <p className="text-center text-[9px] pt-1 text-black/70">{settings.receiptTerms}</p>}
            <p className="text-center pt-1">{settings.receiptFooter || "Thank you!"}</p>
          </div>
        </div>

        {showTestPrint && (
          <DialogFooter>
            <Button onClick={() => window.print()} className="gradient-primary text-primary-foreground">Test Print</Button>
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  );
}
