"use client";

import { signOut } from "next-auth/react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { motion } from "framer-motion";
import {
  HiOutlinePencilSquare,
  HiOutlineArrowRightOnRectangle,
  HiOutlineEnvelope,
  HiOutlineClock,
  HiOutlineCalendarDays,
  HiOutlineAdjustmentsHorizontal,
  HiOutlineSun,
} from "react-icons/hi2";
import { useSnackbar } from "@/components/Snackbar";
import { Avatar, useDisplayName, useProfile } from "@/components/Avatar";
import { Skeleton } from "@/components/attendance/shared";

const RULES = [
  { Icon: HiOutlineClock, title: "9 hours a day", body: "Each working day is measured against a 9h target." },
  { Icon: HiOutlineCalendarDays, title: "24th → 23rd cycle", body: "A month's balance runs from the 24th to the 23rd." },
  { Icon: HiOutlineAdjustmentsHorizontal, title: "Half days", body: "In at or after 10:30 and out by 16:30 counts as a 4.5h day." },
  { Icon: HiOutlineSun, title: "Holidays, leave & WFH", body: "These days don't affect your balance. Sundays are holidays by default." },
];

export default function ProfilePage() {
  const queryClient = useQueryClient();
  const { showSnackbar } = useSnackbar();
  const [editing, setEditing] = useState(false);
  const [customName, setCustomName] = useState("");
  const { data: profile, isLoading } = useProfile();
  const displayName = useDisplayName();

  const update = useMutation({
    mutationFn: async (name: string) => {
      const res = await fetch("/api/users/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ customName: name }),
      });
      if (!res.ok) throw new Error();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["profile"] });
      setEditing(false);
      showSnackbar("Profile updated", "success");
    },
    onError: () => showSnackbar("Failed to update profile", "error"),
  });

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
        <p className="text-sm font-medium text-muted">Account</p>
        <h1 className="mt-0.5 text-2xl font-bold tracking-tight text-ink md:text-3xl">Profile</h1>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.05 }}
        className="overflow-hidden rounded-3xl bg-card shadow-card ring-1 ring-line/60"
      >
        <div className="h-24 bg-gradient-to-br from-brand via-rose-500 to-orange-400" />
        <div className="-mt-10 px-6 pb-6">
          <Avatar name={displayName} src={profile?.profileImage || undefined} size={80} />
          {isLoading ? (
            <Skeleton className="mt-4 h-12 w-48" />
          ) : editing ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                update.mutate(customName.trim());
              }}
              className="mt-4 flex flex-col gap-2 sm:flex-row"
            >
              <input
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                placeholder="Display name"
                maxLength={100}
                autoFocus
                className="flex-1 rounded-xl border border-line bg-surface px-4 py-2.5 text-ink outline-none focus:border-brand/50 focus:ring-4 focus:ring-brand/10"
              />
              <div className="flex gap-2">
                <button
                  type="submit"
                  disabled={update.isPending}
                  className="flex-1 rounded-xl bg-brand px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-hover disabled:opacity-60"
                >
                  {update.isPending ? "Saving…" : "Save"}
                </button>
                <button type="button" onClick={() => setEditing(false)} className="flex-1 rounded-xl border border-line px-5 py-2.5 text-sm font-semibold">
                  Cancel
                </button>
              </div>
            </form>
          ) : (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold text-ink">{displayName}</h2>
                {profile?.email && (
                  <p className="mt-0.5 inline-flex items-center gap-1.5 text-sm text-muted">
                    <HiOutlineEnvelope className="h-4 w-4" /> {profile.email}
                  </p>
                )}
              </div>
              <button
                onClick={() => {
                  setCustomName(profile?.customName || profile?.name || "");
                  setEditing(true);
                }}
                className="inline-flex items-center gap-2 rounded-full bg-surface px-4 py-2 text-sm font-semibold text-ink hover:bg-zinc-200/60"
              >
                <HiOutlinePencilSquare className="h-4 w-4" /> Edit name
              </button>
            </div>
          )}
        </div>
      </motion.div>

      <motion.section initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
        <h2 className="mb-3 text-base font-bold text-ink">How your time is counted</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {RULES.map(({ Icon, title, body }) => (
            <div key={title} className="flex gap-3 rounded-3xl bg-card p-4 shadow-card ring-1 ring-line/60">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-brand-soft text-brand">
                <Icon className="h-5 w-5" />
              </span>
              <div>
                <p className="text-sm font-bold text-ink">{title}</p>
                <p className="mt-0.5 text-sm text-muted">{body}</p>
              </div>
            </div>
          ))}
        </div>
      </motion.section>

      <motion.button
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.15 }}
        whileTap={{ scale: 0.99 }}
        onClick={() => signOut({ callbackUrl: "/login" })}
        className="flex w-full items-center justify-center gap-2 rounded-2xl bg-card py-4 font-semibold text-brand shadow-card ring-1 ring-line/60 hover:bg-brand-soft"
      >
        <HiOutlineArrowRightOnRectangle className="h-5 w-5" />
        Log out
      </motion.button>
    </div>
  );
}
