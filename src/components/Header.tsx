"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import { motion } from "framer-motion";
import { HiOutlineArrowRightOnRectangle } from "react-icons/hi2";
import { NAV_ITEMS, isActive } from "./nav";
import { Avatar, useDisplayName } from "./Avatar";

function Brand() {
  return (
    <Link href="/dashboard" className="flex items-center gap-2.5">
      <Image src="/logoo.png" alt="" width={32} height={32} className="h-8 w-8 object-contain" priority />
      <span className="text-[17px] font-extrabold tracking-tight text-ink">
        Time<span className="text-brand">Forge</span>
      </span>
    </Link>
  );
}

/** Mobile top bar. */
export function Header() {
  const name = useDisplayName();
  return (
    <header className="sticky top-0 z-40 border-b border-line/70 bg-surface/80 backdrop-blur-xl md:hidden safe-area-top">
      <div className="flex h-14 items-center justify-between px-4">
        <Brand />
        <Link href="/profile" aria-label="Profile">
          <Avatar name={name} size={34} />
        </Link>
      </div>
    </header>
  );
}

/** Desktop sidebar. */
export function Sidebar() {
  const pathname = usePathname();
  const name = useDisplayName();
  return (
    <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-line bg-card px-4 py-6 md:flex">
      <div className="px-2">
        <Brand />
      </div>
      <nav className="mt-8 space-y-1">
        {NAV_ITEMS.map(({ href, label, Icon }) => {
          const active = isActive(pathname, href);
          return (
            <Link
              key={href}
              href={href}
              className={`relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors ${
                active ? "text-ink" : "text-muted hover:bg-surface hover:text-ink"
              }`}
            >
              {active && (
                <motion.span
                  layoutId="side-nav-pill"
                  className="absolute inset-0 rounded-xl bg-surface"
                  transition={{ type: "spring", stiffness: 380, damping: 32 }}
                />
              )}
              <Icon className={`relative h-5 w-5 ${active ? "text-brand" : ""}`} />
              <span className="relative">{label}</span>
            </Link>
          );
        })}
      </nav>
      <div className="mt-auto flex items-center gap-3 rounded-2xl bg-surface p-3">
        <Avatar name={name} size={36} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-ink">{name}</p>
          <Link href="/profile" className="text-xs text-muted hover:text-ink">
            View profile
          </Link>
        </div>
        <button
          onClick={() => signOut({ callbackUrl: "/login" })}
          aria-label="Log out"
          title="Log out"
          className="flex h-8 w-8 items-center justify-center rounded-lg text-muted hover:bg-card hover:text-brand"
        >
          <HiOutlineArrowRightOnRectangle className="h-4.5 w-4.5" />
        </button>
      </div>
    </aside>
  );
}
