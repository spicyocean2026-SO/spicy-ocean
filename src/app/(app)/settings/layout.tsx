"use client";

import React from 'react';
import { Settings, UtensilsCrossed, Tag, Palmtree } from 'lucide-react';
import { NavLink } from '@/components/NavLink';
import PinGate from '@/components/PinGate';

const settingsNav = [
  { path: '/settings', label: 'Account Settings', icon: Settings },
  { path: '/settings/menu-items', label: 'Menu Items', icon: UtensilsCrossed },
  { path: '/settings/expense-categories', label: 'Expense Categories', icon: Tag },
  { path: '/settings/resorts', label: 'Resorts', icon: Palmtree },
];

export default function SettingsLayout({ children }: { children: React.ReactNode }) {
  return (
    <PinGate>
      <div className="flex flex-col md:flex-row gap-4 md:gap-6 p-4 md:p-6 max-w-6xl mx-auto">
        <nav className="shrink-0 md:w-64">
          <div className="bg-card rounded-xl border border-border shadow-sm p-3 md:sticky md:top-6">
            <p className="px-3 pt-1 pb-2 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Settings</p>
            <div className="flex md:flex-col gap-1 overflow-x-auto no-scrollbar">
              {settingsNav.map(({ path, label, icon: Icon }) => (
                <NavLink key={path} to={path} end
                  className="flex items-center gap-3 px-3 py-2.5 rounded-full text-sm font-medium whitespace-nowrap text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
                  activeClassName="bg-primary/10 text-primary hover:bg-primary/10 hover:text-primary">
                  <Icon className="w-4 h-4 shrink-0" />
                  {label}
                </NavLink>
              ))}
            </div>
          </div>
        </nav>
        <div className="flex-1 min-w-0">
          {children}
        </div>
      </div>
    </PinGate>
  );
}
