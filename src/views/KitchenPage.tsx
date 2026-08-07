"use client";

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { Printer, ChefHat, PackageOpen, Coffee, Palmtree, CheckCheck, LayoutGrid, ListChecks } from 'lucide-react';
import { toast } from 'sonner';
import { useRestaurant, TableOrder } from '@/context/RestaurantContext';
import OrderCard from '@/components/OrderCard';
import { Badge } from '@/components/ui/badge';

// The kitchen only cares about items still waiting to be prepared.
const isPending = (status: string) => status === 'added' || status === 'cooking';

const labelFor = (o: TableOrder) =>
  o.type === 'DINE_IN' ? `Table ${o.tableNumber}` : (o.orderNo || o.orderId || '');

const KitchenPage: React.FC = () => {
  const { activeOrders, updateItemStatus, markItemsPrinted } = useRestaurant();
  const [view, setView] = useState<'tables' | 'items'>('tables');
  const router = useRouter();

  // Only orders that still have items to cook.
  const orders = activeOrders.filter((o) => o.items.some((i) => isPending(i.status)));

  // Aggregate pending items across all tables/orders for batch cooking.
  const aggregated = (() => {
    const map = new Map<string, {
      menuItemId: string; name: string; totalQty: number;
      sources: { orderId: string; label: string; qty: number; note?: string }[];
    }>();
    orders.forEach((o) => {
      o.items.filter((i) => isPending(i.status)).forEach((i) => {
        const key = i.menuItem.id;
        const entry = map.get(key) ?? { menuItemId: key, name: i.menuItem.name, totalQty: 0, sources: [] };
        entry.totalQty += i.quantity;
        if (o.orderId) entry.sources.push({ orderId: o.orderId, label: labelFor(o), qty: i.quantity, note: i.note });
        map.set(key, entry);
      });
    });
    return Array.from(map.values()).sort((a, b) => b.totalQty - a.totalQty);
  })();

  const handlePrint = (order: TableOrder, items: TableOrder['items'], ticketLabel?: string) => {
    // Print the full quantity of this batch every time — the button can be
    // clicked again (e.g. paper jam, needs a duplicate ticket) without being
    // blocked by what was already sent to the printer.
    const toPrint = items.filter((i) => isPending(i.status));

    if (toPrint.length === 0) {
      toast.info('No items to print.');
      return;
    }

    const printContent = toPrint
      .map((i) => `${i.menuItem.name} x${i.quantity} - ₹${i.menuItem.price * i.quantity}${i.note ? `\n  ** ${i.note} **` : ''}`)
      .join('\n');
    const label = labelFor(order);
    const w = window.open('', '_blank');
    if (w) {
      w.document.write(`<pre style="font-family:monospace;font-size:14px;">
<strong>Spicy Ocean - Kitchen Order</strong>
${label} ${order.type === 'TAKE_AWAY' ? '🥡 Take Away' : order.type === 'RESORT_TAKE_AWAY' ? '🏖️ Resort Take Away' : order.type === 'TEA_SNACKS' ? '☕ Tea & Snacks' : '🍽 Dine-In'}${ticketLabel ? `\n${ticketLabel}` : ''}
${'─'.repeat(30)}
${printContent}
${'─'.repeat(30)}
</pre>`);
      w.print();
      w.close();
    }

    if (order.orderId) {
      markItemsPrinted(order.orderId, toPrint.map((i) => ({ menuItemId: i.menuItem.id, batch: i.batch })));
    }
  };

  const markAllReady = (order: TableOrder) => {
    if (!order.orderId) return;
    order.items.forEach((i) => {
      if (isPending(i.status)) updateItemStatus(order.orderId!, i.menuItem.id, 'ready', i.batch);
    });
  };

  const markItemReadyEverywhere = (entry: { menuItemId: string; sources: { orderId: string }[] }) => {
    entry.sources.forEach((s) => updateItemStatus(s.orderId, entry.menuItemId, 'ready'));
  };

  const getTypeInfo = (type: string) => {
    if (type === 'TAKE_AWAY') return { icon: <PackageOpen className="w-4 h-4" />, label: '🥡 Take Away', badgeClass: 'bg-highlight text-highlight-foreground' };
    if (type === 'RESORT_TAKE_AWAY') return { icon: <Palmtree className="w-4 h-4" />, label: '🏖️ Resort Take Away', badgeClass: 'bg-highlight text-highlight-foreground' };
    if (type === 'TEA_SNACKS') return { icon: <Coffee className="w-4 h-4" />, label: '☕ Tea & Snacks', badgeClass: 'bg-accent text-accent-foreground' };
    return { icon: null, label: '🍽 Dine-In', badgeClass: 'bg-primary-foreground/20 text-primary-foreground' };
  };

  return (
    <div className="p-4 md:p-6 max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <div>
          <h2 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <ChefHat className="w-7 h-7 text-primary" /> Kitchen Dashboard
          </h2>
          <p className="text-sm text-muted-foreground mt-1">Live incoming orders · updates every few seconds</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => setView('tables')}
            className={`px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2 transition-colors ${view === 'tables' ? 'gradient-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`}>
            <LayoutGrid className="w-4 h-4" /> By Table
          </button>
          <button onClick={() => setView('items')}
            className={`px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2 transition-colors ${view === 'items' ? 'gradient-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`}>
            <ListChecks className="w-4 h-4" /> By Item
          </button>
        </div>
      </div>

      {orders.length === 0 ? (
        <div className="text-center py-20">
          <ChefHat className="w-16 h-16 text-muted-foreground/30 mx-auto mb-4" />
          <p className="text-muted-foreground">No active orders</p>
        </div>
      ) : view === 'items' ? (
        // ---- Aggregated prep list ----
        <div className="bg-card rounded-xl border border-border shadow-sm overflow-hidden max-w-2xl">
          <div className="px-4 py-3 border-b border-border bg-muted/40">
            <h3 className="font-semibold text-foreground">Prep List · {aggregated.length} dishes</h3>
            <p className="text-xs text-muted-foreground mt-0.5">Total quantity to cook across all tables</p>
          </div>
          <AnimatePresence>
            {aggregated.map((entry) => (
              <motion.div key={entry.menuItemId} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                className="flex items-center justify-between gap-3 px-4 py-3 border-b border-border last:border-0">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="w-8 h-8 rounded-lg gradient-primary text-primary-foreground text-sm font-bold flex items-center justify-center flex-shrink-0">
                      {entry.totalQty}
                    </span>
                    <p className="font-medium text-foreground truncate">{entry.name}</p>
                  </div>
                  <div className="flex flex-wrap gap-1 mt-1.5 pl-10">
                    {entry.sources.map((s, idx) => (
                      <Badge key={idx} className="text-[10px] bg-muted text-muted-foreground font-normal">{s.label} ×{s.qty}{s.note ? ` (${s.note})` : ''}</Badge>
                    ))}
                  </div>
                </div>
                <button onClick={() => markItemReadyEverywhere(entry)}
                  className="px-3 py-2 rounded-lg bg-success/10 text-success text-xs font-medium flex items-center gap-1.5 hover:bg-success/20 transition-colors flex-shrink-0">
                  <CheckCheck className="w-4 h-4" /> Ready
                </button>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      ) : (
        // ---- Per-table cards ----
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 items-start">
          <AnimatePresence>
            {orders.map((order) => {
              const typeInfo = getTypeInfo(order.type);
              const pending = order.items.filter((i) => isPending(i.status));
              // Each ordering round is its own batch — show them as columns.
              const batches = Array.from(new Set(pending.map((i) => i.batch ?? 1))).sort((a, b) => a - b);
              const maxBatch = batches[batches.length - 1] ?? 1;
              const renderItem = (item: typeof pending[number]) => (
                <OrderCard key={item.menuItem.id} item={item} showStatusButtons
                  onStatusChange={(itemId, status, batch) => order.orderId && updateItemStatus(order.orderId, itemId, status, batch)} />
              );
              const goToTable = order.type === 'DINE_IN' ? () => router.push(`/?table=${order.tableNumber}`) : undefined;
              return (
                <motion.div key={order.orderId} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95 }}
                  className="bg-card rounded-xl border border-border shadow-sm overflow-hidden">
                  <div
                    onClick={goToTable}
                    className={`flex items-center justify-between px-4 py-3 gradient-primary text-primary-foreground ${goToTable ? 'cursor-pointer hover:opacity-90' : ''}`}
                    title={goToTable ? 'Open this table in Dine-In' : undefined}
                  >
                    <div className="flex items-center gap-2">
                      {typeInfo.icon}
                      <h3 className="font-semibold">{labelFor(order)}</h3>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge className={`text-xs ${typeInfo.badgeClass}`}>{typeInfo.label}</Badge>
                    </div>
                  </div>
                  {batches.length <= 1 ? (
                    <div className="px-4 py-2">
                      <div className="flex items-center justify-end mb-1">
                        <button onClick={() => handlePrint(order, pending)}
                          className="p-1.5 rounded-md hover:bg-muted transition-colors" title="Print this list">
                          <Printer className="w-3.5 h-3.5 text-muted-foreground" />
                        </button>
                      </div>
                      {pending.map(renderItem)}
                    </div>
                  ) : (
                    <div className="flex flex-wrap gap-3 p-4">
                      {batches.map((b) => {
                        const itemsInBatch = pending.filter((i) => (i.batch ?? 1) === b);
                        const isLatest = b === maxBatch;
                        return (
                          <div key={b}
                            className={`flex-1 min-w-[220px] rounded-xl border p-2 ${isLatest ? 'border-primary/50 bg-primary/5' : 'border-border bg-muted/30'}`}>
                            <div className="mb-2 flex items-center justify-between px-1">
                              <span className={`text-xs font-bold uppercase tracking-wide ${isLatest ? 'text-primary' : 'text-muted-foreground'}`}>
                                {isLatest ? '🔔 New Order' : b === 1 ? 'Initial Order' : `Round ${b}`}
                              </span>
                              <div className="flex items-center gap-1.5">
                                <span className="text-[11px] text-muted-foreground">{itemsInBatch.length} item{itemsInBatch.length !== 1 ? 's' : ''}</span>
                                <button
                                  onClick={() => handlePrint(order, itemsInBatch, isLatest ? 'New Order' : b === 1 ? 'Initial Order' : `Round ${b}`)}
                                  className="p-1 rounded-md hover:bg-background/60 transition-colors" title="Print this list">
                                  <Printer className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                            {itemsInBatch.map(renderItem)}
                          </div>
                        );
                      })}
                    </div>
                  )}
                  <div className="px-4 pb-3">
                    <button onClick={() => markAllReady(order)}
                      className="w-full py-2 rounded-lg bg-success/10 text-success text-sm font-medium flex items-center justify-center gap-2 hover:bg-success/20 transition-colors">
                      <CheckCheck className="w-4 h-4" /> Mark all ready
                    </button>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
};

export default KitchenPage;
