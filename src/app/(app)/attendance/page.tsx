"use client";

import { useState, useMemo, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { HiOutlineChevronLeft, HiOutlineChevronRight } from "react-icons/hi2";
import {
  compareDateKeys,
  formatMinutesToDisplay,
  getAttendanceMonthFromDate,
  summarizeCycleStats,
  toDateKey,
} from "@/lib/attendance-calculator";
import { AttendanceList } from "@/components/attendance/AttendanceList";
import { AttendanceRow, Skeleton, diffTone, formatShortDate } from "@/components/attendance/shared";

export default function AttendancePage() {
  const current = getAttendanceMonthFromDate(new Date());
  const [year, setYear] = useState(current.year);
  const [month, setMonth] = useState(current.month);
  const todayStr = toDateKey(new Date());
  const isCurrentCycle = year === current.year && month === current.month;

  const { data, isLoading } = useQuery<{ rows: AttendanceRow[] }>({
    queryKey: ["attendance", year, month],
    queryFn: () =>
      fetch(`/api/attendance?year=${year}&month=${month}&today=${toDateKey(new Date())}`, {
        credentials: "include",
      }).then((r) => r.json()),
    refetchOnWindowFocus: true,
  });

  useEffect(() => {
    const onMidnight = () => {
      const cur = getAttendanceMonthFromDate(new Date());
      setYear(cur.year);
      setMonth(cur.month);
    };
    window.addEventListener("midnight", onMidnight);
    return () => window.removeEventListener("midnight", onMidnight);
  }, []);

  const rows = useMemo(() => data?.rows ?? [], [data?.rows]);
  const monthLabel = new Date(year, month - 1, 1).toLocaleString("en-IN", { month: "long", year: "numeric" });

  const summary = useMemo(() => {
    const upToToday = rows.filter((r) => compareDateKeys(r.date, todayStr) <= 0);
    const last = upToToday[upToToday.length - 1] ?? rows[rows.length - 1];
    const worked = upToToday.reduce((s, r) => s + (r.workingMinutes || 0), 0);
    const daysWorked = upToToday.filter((r) => r.workingMinutes > 0).length;
    return {
      balance: last?.totalDifferenceMinutes ?? 0,
      worked,
      avg: daysWorked ? Math.round(worked / daysWorked) : 0,
      daysWorked,
      ...summarizeCycleStats(rows),
    };
  }, [rows, todayStr]);

  const shift = (delta: number) => {
    const d = new Date(year, month - 1 + delta, 1);
    setYear(d.getFullYear());
    setMonth(d.getMonth() + 1);
  };

  const hours = (m: number) => `${Math.floor(m / 60)}h ${m % 60}m`;

  return (
    <div className="space-y-6">
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="flex items-end justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-muted">
            {rows.length ? `${formatShortDate(rows[0].date)} – ${formatShortDate(rows[rows.length - 1].date)}` : "Attendance cycle"}
          </p>
          <h1 className="mt-0.5 text-2xl font-bold tracking-tight text-ink md:text-3xl">{monthLabel}</h1>
        </div>
        <div className="flex items-center gap-2">
          {!isCurrentCycle && (
            <button
              onClick={() => {
                setYear(current.year);
                setMonth(current.month);
              }}
              className="hidden rounded-full bg-card px-3.5 py-2 text-sm font-semibold text-brand ring-1 ring-line sm:block"
            >
              Today
            </button>
          )}
          <div className="flex rounded-full bg-card p-1 shadow-card ring-1 ring-line/60">
            <button onClick={() => shift(-1)} aria-label="Previous cycle" className="flex h-9 w-9 items-center justify-center rounded-full text-muted hover:bg-surface hover:text-ink">
              <HiOutlineChevronLeft className="h-4.5 w-4.5" />
            </button>
            <button onClick={() => shift(1)} aria-label="Next cycle" className="flex h-9 w-9 items-center justify-center rounded-full text-muted hover:bg-surface hover:text-ink">
              <HiOutlineChevronRight className="h-4.5 w-4.5" />
            </button>
          </div>
        </div>
      </motion.div>

      {isLoading ? (
        <>
          <Skeleton className="h-28" />
          <Skeleton className="h-96" />
        </>
      ) : (
        <motion.div key={`${year}-${month}`} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <SummaryTile label="Cycle balance" value={formatMinutesToDisplay(summary.balance)} tone={diffTone(summary.balance)} big />
            <SummaryTile label="Hours worked" value={hours(summary.worked)} sub={`${summary.daysWorked} days`} />
            <SummaryTile label="Daily average" value={summary.avg ? hours(summary.avg) : "—"} sub="Target 9h 0m" />
            <SummaryTile
              label="Time off"
              value={`${summary.leaves + summary.wfh}`}
              sub={`${summary.leaves} leave · ${summary.wfh} WFH · ${summary.halfDays} half`}
            />
          </div>
          <AttendanceList rows={rows} />
        </motion.div>
      )}
    </div>
  );
}

function SummaryTile({ label, value, sub, tone = "text-ink", big }: { label: string; value: string; sub?: string; tone?: string; big?: boolean }) {
  return (
    <div className={`rounded-3xl p-4 shadow-card ring-1 ring-line/60 ${big ? "bg-ink text-white" : "bg-card"}`}>
      <p className={`text-xs font-semibold ${big ? "text-white/60" : "text-muted"}`}>{label}</p>
      <p className={`mt-1.5 text-xl font-bold tracking-tight tabular md:text-2xl ${big ? (tone === "text-rose-600" ? "text-rose-300" : tone === "text-emerald-600" ? "text-emerald-300" : "text-white") : tone}`}>
        {value}
      </p>
      {sub && <p className="mt-0.5 truncate text-xs text-muted">{sub}</p>}
      {big && <p className="mt-0.5 text-xs text-white/50">vs 9h/day target</p>}
    </div>
  );
}
