"use client";

import React, { useMemo, useState } from 'react';
import { Loader2, Search } from 'lucide-react';
import { useOrderHistory } from '@/hooks/useOrderHistory';

const STATUS_OPTIONS = ['all', 'paid', 'pending'] as const;

function monthBounds(monthStr: string) {
  const [y, m] = monthStr.split('-').map(Number);
  const from = new Date(y, m - 1, 1);
  const to = new Date(y, m, 1);
  return { from: from.toISOString(), to: to.toISOString() };
}

const orderTotal = (items: { menuItem: { price: number }; quantity: number }[]) =>
  items.reduce((s, i) => s + i.menuItem.price * i.quantity, 0);

export default function ResortOrderHistory({ resortId }: { resortId: string }) {
  const [month, setMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const [statusFilter, setStatusFilter] = useState<typeof STATUS_OPTIONS[number]>('all');
  const [search, setSearch] = useState('');

  const { from, to } = useMemo(() => monthBounds(month), [month]);
  const { data: orders, isLoading, isError } = useOrderHistory({ type: 'RESORT_TAKE_AWAY', resortId, from, to });

  const filtered = (orders ?? []).filter((o) => {
    const matchStatus = statusFilter === 'all' || o.paymentStatus === statusFilter;
    const matchSearch = !search.trim() || o.orderNo.toLowerCase().includes(search.trim().toLowerCase());
    return matchStatus && matchSearch;
  });
  const monthTotal = filtered.reduce((s, o) => s + orderTotal(o.items), 0);

  return (
    <div className="bg-card rounded-xl border border-border shadow-sm overflow-hidden mt-6">
      <div className="p-4 border-b border-border flex flex-wrap items-end gap-3">
        <div>
          <h3 className="font-semibold text-foreground">Order History</h3>
          <p className="text-xs text-muted-foreground mt-0.5">{filtered.length} orders · ₹{monthTotal.toFixed(0)} total</p>
        </div>
        <div className="ml-auto flex flex-wrap items-center gap-2">
          <input
            type="month"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            className="px-3 py-2 rounded-lg bg-muted border-0 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
          />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as typeof STATUS_OPTIONS[number])}
            className="px-3 py-2 rounded-lg bg-muted border-0 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
          >
            <option value="all">All Payments</option>
            <option value="paid">Paid</option>
            <option value="pending">Pending</option>
          </select>
          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search order no."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-8 pr-3 py-2 rounded-lg bg-muted border-0 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 w-40"
            />
          </div>
        </div>
      </div>

      <div className="max-h-[28rem] overflow-y-auto">
        {isLoading ? (
          <div className="flex items-center justify-center py-16 text-muted-foreground">
            <Loader2 className="w-5 h-5 animate-spin mr-2" /> Loading…
          </div>
        ) : isError ? (
          <p className="text-center text-destructive py-10 text-sm">Could not load order history</p>
        ) : filtered.length === 0 ? (
          <p className="text-center text-muted-foreground py-10 text-sm">No orders for this period</p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-muted-foreground border-b border-border">
                <th className="px-4 py-2 font-medium">Order No</th>
                <th className="px-4 py-2 font-medium">Date</th>
                <th className="px-4 py-2 font-medium">Items</th>
                <th className="px-4 py-2 font-medium">Payment</th>
                <th className="px-4 py-2 font-medium text-right">Total</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((o) => (
                <tr key={o.orderId} className="border-b border-border last:border-0 hover:bg-muted/40">
                  <td className="px-4 py-2.5 font-medium text-foreground">{o.orderNo}</td>
                  <td className="px-4 py-2.5 text-muted-foreground whitespace-nowrap">
                    {new Date(o.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                  </td>
                  <td className="px-4 py-2.5 text-muted-foreground">{o.items.reduce((s, i) => s + i.quantity, 0)}</td>
                  <td className="px-4 py-2.5">
                    <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${o.paymentStatus === 'paid' ? 'bg-success/10 text-success' : 'bg-amber-500/10 text-amber-600'}`}>
                      {o.paymentStatus === 'paid' ? 'Paid' : 'Pending'}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 text-right font-semibold text-foreground">₹{orderTotal(o.items).toFixed(0)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
