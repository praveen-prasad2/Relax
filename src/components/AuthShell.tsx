"use client";

import Image from "next/image";
import { motion } from "framer-motion";
import { HiOutlineBolt, HiOutlineChartBar, HiOutlineDevicePhoneMobile } from "react-icons/hi2";

const POINTS = [
  { Icon: HiOutlineBolt, text: "One-tap punch in and punch out" },
  { Icon: HiOutlineChartBar, text: "Live balance against your 9h/day target" },
  { Icon: HiOutlineDevicePhoneMobile, text: "Built for your phone, great on desktop" },
];

export function AuthShell({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh bg-surface lg:grid-cols-2">
      <div className="relative hidden overflow-hidden bg-ink p-12 text-white lg:flex lg:flex-col">
        <div className="absolute -left-24 -top-24 h-96 w-96 rounded-full bg-brand/40 blur-3xl" />
        <div className="absolute -bottom-32 right-0 h-96 w-96 rounded-full bg-rose-500/20 blur-3xl" />
        <div className="relative flex items-center gap-3">
          <Image src="/logoo.png" alt="" width={40} height={40} className="h-10 w-10 object-contain" />
          <span className="text-xl font-extrabold tracking-tight">
            Time<span className="text-rose-400">Forge</span>
          </span>
        </div>
        <div className="relative mt-auto max-w-md">
          <h2 className="text-4xl font-extrabold leading-tight tracking-tight">
            Your hours,
            <br />
            beautifully tracked.
          </h2>
          <ul className="mt-8 space-y-4">
            {POINTS.map(({ Icon, text }) => (
              <li key={text} className="flex items-center gap-3 text-white/80">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10">
                  <Icon className="h-5 w-5" />
                </span>
                {text}
              </li>
            ))}
          </ul>
        </div>
        <p className="relative mt-12 text-sm text-white/40">TimeForge by Praveen</p>
      </div>

      <div className="flex items-center justify-center px-5 py-10">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
          className="w-full max-w-sm"
        >
          <div className="mb-8 flex flex-col items-center text-center lg:items-start lg:text-left">
            <Image src="/logoo.png" alt="TimeForge" width={64} height={64} className="mb-4 h-16 w-16 object-contain lg:hidden" />
            <h1 className="text-3xl font-extrabold tracking-tight text-ink">{title}</h1>
            <p className="mt-1.5 text-muted">{subtitle}</p>
          </div>
          {children}
        </motion.div>
      </div>
    </div>
  );
}

export const inputClass =
  "w-full rounded-xl border border-line bg-card px-4 py-3 text-ink placeholder:text-subtle outline-none transition focus:border-brand/50 focus:ring-4 focus:ring-brand/10";

export const primaryButtonClass =
  "w-full rounded-xl bg-brand py-3.5 px-4 font-semibold text-white shadow-[0_10px_24px_-12px_rgb(204_22_28/0.7)] transition-colors hover:bg-brand-hover disabled:opacity-60";

export function Field({ label, hint, children }: { label: string; hint?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div>
      <label className="mb-1.5 block text-sm font-semibold text-ink">{label}</label>
      {children}
      {hint && <div className="mt-1.5 text-xs text-muted">{hint}</div>}
    </div>
  );
}
