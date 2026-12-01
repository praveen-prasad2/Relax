"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { NAV_ITEMS, isActive } from "./nav";

export function BottomNavbar() {
  const pathname = usePathname();

  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 px-4 pb-3 md:hidden safe-area-bottom">
      <div className="mx-auto flex max-w-sm items-center justify-around rounded-[22px] bg-ink/95 p-1.5 shadow-lift backdrop-blur-xl">
        {NAV_ITEMS.map(({ href, label, Icon }) => {
          const active = isActive(pathname, href);
          return (
            <Link
              key={href}
              href={href}
              className="relative flex flex-1 flex-col items-center justify-center gap-0.5 rounded-2xl py-2 active:scale-95 transition-transform"
            >
              {active && (
                <motion.span
                  layoutId="bottom-nav-pill"
                  className="absolute inset-0 rounded-2xl bg-white/12"
                  transition={{ type: "spring", stiffness: 380, damping: 32 }}
                />
              )}
              <Icon className={`relative h-[22px] w-[22px] ${active ? "text-white" : "text-white/50"}`} />
              <span className={`relative text-[11px] font-semibold ${active ? "text-white" : "text-white/50"}`}>{label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
