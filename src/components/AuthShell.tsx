"use client";

import Link from "next/link";
import { ArrowRight, CheckCircle2, ShieldCheck, Sparkles } from "lucide-react";
import { motion } from "framer-motion";

interface AuthShellProps {
  mode: "login" | "signup";
  eyebrow: string;
  title: string;
  subtitle: string;
  children: React.ReactNode;
  footerText: string;
  footerHref: string;
  footerLabel: string;
}

const highlights = ["Live order flow", "Role-based access", "Kitchen-ready alerts"];

export function AuthShell({
  mode,
  eyebrow,
  title,
  subtitle,
  children,
  footerText,
  footerHref,
  footerLabel,
}: AuthShellProps) {
  return (
    <main className="min-h-screen bg-[#fffaf5] text-foreground">
      <div className="grid min-h-screen lg:grid-cols-[46%_54%]">
        <section className="relative overflow-hidden bg-[linear-gradient(135deg,#fff7ed_0%,#f8efe4_46%,#fffdf9_100%)] px-6 py-8 sm:px-10 lg:px-14 lg:py-12">
          <div className="absolute inset-0 opacity-70 [background-image:linear-gradient(rgba(234,88,12,0.08)_1px,transparent_1px),linear-gradient(90deg,rgba(234,88,12,0.08)_1px,transparent_1px)] [background-size:42px_42px]" />
          <div className="absolute -right-24 top-16 h-56 w-56 rotate-12 rounded-[2rem] border border-orange-200/80 bg-white/35 shadow-2xl shadow-orange-900/5" />
          <div className="absolute bottom-12 left-10 h-40 w-72 -rotate-6 rounded-[1.5rem] border border-amber-200/80 bg-white/40 shadow-xl shadow-orange-900/5" />

          <div className="relative z-10 flex min-h-full flex-col justify-between gap-10">
            <div className="flex items-center gap-3">
              <div className="grid h-16 w-16 place-items-center rounded-2xl bg-white shadow-lg shadow-orange-900/10 ring-1 ring-orange-100">
                <img src="/logo.png" alt="Spicy Ocean" className="h-12 w-12 rounded-xl object-contain drop-shadow-sm" />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.28em] text-primary">Restaurant POS</p>
                <h1 className="text-xl font-bold text-[#21140b]">Spicy Ocean</h1>
              </div>
            </div>

            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45 }}
              className="max-w-xl"
            >
              <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-orange-200 bg-white/70 px-4 py-2 text-sm font-medium text-orange-700 shadow-sm">
                <Sparkles className="h-4 w-4" />
                Premium open-kitchen operations
              </div>
              <h2 className="text-4xl font-extrabold leading-tight text-[#21140b] sm:text-5xl lg:text-6xl">
                Command the floor with calm precision.
              </h2>
              <p className="mt-5 max-w-lg text-base leading-7 text-[#7a5a41] sm:text-lg">
                A refined workspace for dine-in, takeaway, kitchen status, billing, and daily restaurant control.
              </p>
            </motion.div>

            <div className="relative grid gap-3 sm:grid-cols-3">
              {highlights.map((item) => (
                <div key={item} className="rounded-2xl border border-white/80 bg-white/65 p-4 shadow-sm backdrop-blur">
                  <CheckCircle2 className="mb-3 h-5 w-5 text-primary" />
                  <p className="text-sm font-semibold text-[#322116]">{item}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="flex items-center justify-center px-5 py-10 sm:px-8 lg:px-12">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: 0.05 }}
            className="w-full max-w-md"
          >
            <div className="mb-6 flex items-center justify-center gap-3 lg:hidden">
              <img src="/logo.png" alt="Spicy Ocean" className="h-14 w-14 rounded-2xl object-contain shadow-md" />
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.24em] text-primary">Spicy Ocean</p>
                <p className="text-sm text-muted-foreground">Restaurant dashboard</p>
              </div>
            </div>

            <div className="rounded-[2rem] border border-orange-100 bg-white p-6 shadow-[0_24px_80px_rgba(120,53,15,0.12)] sm:p-8">
              <div className="mb-7">
                <div className="mb-4 inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-orange-50 text-primary ring-1 ring-orange-100">
                  <ShieldCheck className="h-5 w-5" />
                </div>
                <p className="text-xs font-semibold uppercase tracking-[0.25em] text-primary">{eyebrow}</p>
                <h2 className="mt-2 text-2xl font-bold text-[#21140b] sm:text-3xl">{title}</h2>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">{subtitle}</p>
              </div>

              {children}

              <div className="mt-7 flex flex-wrap items-center justify-center gap-2 text-sm text-muted-foreground">
                <span>{footerText}</span>
                <Link href={footerHref} className="inline-flex items-center gap-1 font-semibold text-primary transition-colors hover:text-orange-700">
                  {footerLabel}
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>

            <p className="mt-5 text-center text-xs text-muted-foreground">
              {mode === "login" ? "Secure access for authorized restaurant teams." : "New accounts require the restaurant creation password."}
            </p>
          </motion.div>
        </section>
      </div>
    </main>
  );
}
