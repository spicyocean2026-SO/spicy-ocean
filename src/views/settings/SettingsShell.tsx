"use client";

import React from "react";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Settings, ArrowLeft } from "lucide-react";
import { useRestaurant } from "@/context/RestaurantContext";
import { NavLink } from "@/components/NavLink";
import { SETTINGS_NAV } from "@/components/settings/settingsNavConfig";

function SettingsSidebar({ pathname }: { pathname: string }) {
  return (
    <nav className="space-y-1">
      {SETTINGS_NAV.map((item) => {
        const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
        const Icon = item.icon;
        return (
          <NavLink
            key={item.key}
            to={item.href}
            className="flex items-center gap-3 rounded-2xl border-l-[3px] border-transparent px-3.5 py-2.5 transition-all duration-150 hover:bg-muted/70"
            activeClassName="border-l-primary bg-primary/10"
          >
            <span
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-colors ${
                active ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
              }`}
            >
              <Icon className="h-4 w-4" />
            </span>
            <span className="min-w-0">
              <span className={`block text-sm truncate ${active ? "font-semibold text-primary" : "font-medium text-foreground"}`}>
                {item.label}
              </span>
              <span className="block text-xs text-muted-foreground truncate">{item.description}</span>
            </span>
          </NavLink>
        );
      })}
    </nav>
  );
}

function MobileTabBar({ pathname }: { pathname: string }) {
  return (
    <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
      {SETTINGS_NAV.map((item) => {
        const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
        const Icon = item.icon;
        return (
          <NavLink
            key={item.key}
            to={item.href}
            className="flex items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-2 text-sm font-medium bg-muted text-muted-foreground transition-colors"
            activeClassName="gradient-primary text-primary-foreground"
          >
            <Icon className="h-3.5 w-3.5" />
            {item.label}
          </NavLink>
        );
      })}
    </div>
  );
}

const SettingsShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isCounterAuthenticated } = useRestaurant();
  const router = useRouter();
  const pathname = usePathname();

  if (!isCounterAuthenticated) {
    return (
      <div className="flex items-center justify-center min-h-[80vh] p-4">
        <div className="text-center">
          <p className="text-muted-foreground mb-4">Please login via Counter Dashboard first</p>
          <button onClick={() => router.push('/counter')} className="px-4 py-2 rounded-lg gradient-primary text-primary-foreground font-medium text-sm">
            Go to Counter
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-6">
      <div className="flex items-center gap-3 mb-6">
        <button onClick={() => router.push('/counter')} className="p-2 rounded-lg hover:bg-muted shrink-0">
          <ArrowLeft className="w-5 h-5 text-foreground" />
        </button>
        <div>
          <h2 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <Settings className="w-6 h-6 text-primary" /> Settings
          </h2>
          <p className="text-sm text-muted-foreground">Manage your restaurant, menu & preferences</p>
        </div>
      </div>

      <div className="md:hidden mb-5">
        <MobileTabBar pathname={pathname} />
      </div>

      <div className="flex gap-6 items-start max-w-[1400px] mx-auto">
        <aside className="hidden md:block w-[300px] shrink-0 sticky top-6">
          <SettingsSidebar pathname={pathname} />
        </aside>

        <main className="flex-1 min-w-0">
          <AnimatePresence mode="wait">
            <motion.div
              key={pathname}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.18, ease: "easeOut" }}
            >
              {children}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
};

export default SettingsShell;
