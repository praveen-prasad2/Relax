"use client";

import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { compareDateKeys } from "@/lib/attendance-calculator";
import { useSnackbar } from "@/components/Snackbar";

export interface AttendanceRow {
  _id?: string;
  date: string;
  dayName: string;
  punchIn: string | null;
  punchOut: string | null;
  punchInDisplay?: string | null;
  punchOutDisplay?: string | null;
  isLeave: string;
  isHoliday: boolean;
  isHalfDay: boolean;
  workingMinutes: number;
  differenceMinutes: number;
  totalDifferenceMinutes: number;
}

export type StatusKey =
  | "holiday"
  | "leave"
  | "wfh"
  | "halfday"
  | "present"
  | "inprogress"
  | "missingout"
  | "noentry"
  | "upcoming";

export const STATUS_META: Record<StatusKey, { label: string; badge: string; dot: string }> = {
  holiday: { label: "Holiday", badge: "bg-amber-50 text-amber-700 ring-amber-200/70", dot: "bg-amber-400" },
  leave: { label: "Leave", badge: "bg-orange-50 text-orange-700 ring-orange-200/70", dot: "bg-orange-500" },
  wfh: { label: "WFH", badge: "bg-violet-50 text-violet-700 ring-violet-200/70", dot: "bg-violet-500" },
  halfday: { label: "Half day", badge: "bg-sky-50 text-sky-700 ring-sky-200/70", dot: "bg-sky-500" },
  present: { label: "Present", badge: "bg-emerald-50 text-emerald-700 ring-emerald-200/70", dot: "bg-emerald-500" },
  inprogress: { label: "Working", badge: "bg-brand-soft text-brand ring-red-200/70", dot: "bg-brand" },
  missingout: { label: "No punch-out", badge: "bg-rose-50 text-rose-700 ring-rose-200/70", dot: "bg-rose-500" },
  noentry: { label: "No entry", badge: "bg-zinc-100 text-zinc-600 ring-zinc-200/70", dot: "bg-zinc-300" },
  upcoming: { label: "Upcoming", badge: "bg-white text-subtle ring-line", dot: "bg-zinc-200" },
};

export function getDayStatus(row: AttendanceRow, todayKey: string): StatusKey {
  const cmp = compareDateKeys(row.date, todayKey);
  if (row.isHoliday) return "holiday";
  if (row.isLeave === "Leave") return "leave";
  if (row.isLeave === "WFH") return "wfh";
  if (row.isHalfDay) return "halfday";
  if (row.punchIn && row.punchOut) return "present";
  if (row.punchIn && !row.punchOut) return cmp === 0 ? "inprogress" : "missingout";
  if (cmp > 0) return "upcoming";
  return "noentry";
}

export function StatusBadge({ status, className = "" }: { status: StatusKey; className?: string }) {
  const m = STATUS_META[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${m.badge} ${className}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${m.dot}`} />
      {m.label}
    </span>
  );
}

export function diffTone(minutes: number) {
  if (minutes > 0) return "text-emerald-600";
  if (minutes < 0) return "text-rose-600";
  return "text-muted";
}

/** Re-renders every `intervalMs` so live timers stay current. */
export function useNow(intervalMs = 30_000) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
  return now;
}

export interface SavePayload {
  date: string;
  punchIn?: string | null;
  punchOut?: string | null;
  isLeave?: string;
  isHoliday?: boolean;
}

export function useSaveAttendance(opts?: { successMessage?: string; onSuccess?: () => void }) {
  const queryClient = useQueryClient();
  const { showSnackbar } = useSnackbar();
  return useMutation({
    mutationFn: async (payload: SavePayload) => {
      const res = await fetch("/api/attendance", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string; ok?: boolean };
      if (!res.ok) throw new Error(data.error || `Save failed (${res.status})`);
      if (data.ok !== true) throw new Error(data.error || "Save failed");
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["attendance"] });
      queryClient.invalidateQueries({ queryKey: ["attendance-today"] });
      showSnackbar(opts?.successMessage ?? "Attendance saved", "success");
      opts?.onSuccess?.();
    },
    onError: (err: Error) => showSnackbar(err.message || "Failed to save", "error"),
  });
}

export function Skeleton({ className = "" }: { className?: string }) {
  return <div className={`animate-pulse rounded-2xl bg-zinc-200/70 ${className}`} />;
}

export function formatLongDate(dateKey: string) {
  const d = new Date(`${dateKey}T12:00:00+05:30`);
  return d.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", timeZone: "Asia/Kolkata" });
}

export function formatShortDate(dateKey: string) {
  const d = new Date(`${dateKey}T12:00:00+05:30`);
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" });
}
