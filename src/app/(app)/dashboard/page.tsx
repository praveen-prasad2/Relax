"use client";

import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useSession } from "next-auth/react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  HiOutlineArrowRightOnRectangle,
  HiOutlineArrowLeftOnRectangle,
  HiOutlinePencilSquare,
  HiOutlineArrowRight,
  HiOutlineSun,
  HiOutlineHome,
  HiOutlineSparkles,
} from "react-icons/hi2";
import {
  buildAttendanceDateTimeISO,
  compareDateKeys,
  formatClockTimeIST,
  formatMinutesToDisplay,
  formatWorkingTime,
  getAttendanceMonthFromDate,
  resolvePunchOutIso,
  summarizeCycleStats,
  toDateKey,
} from "@/lib/attendance-calculator";
import {
  AttendanceRow,
  Skeleton,
  StatusBadge,
  diffTone,
  formatLongDate,
  formatShortDate,
  getDayStatus,
  useNow,
  useSaveAttendance,
} from "@/components/attendance/shared";
import { EditDaySheet } from "@/components/attendance/EditDaySheet";

const TARGET = 9 * 60;

function greeting(now: Date) {
  const h = Number(formatClockTimeIST(now.toISOString()).slice(0, 2));
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}

export default function DashboardPage() {
  const now = useNow();
  const { data: session } = useSession();
  const { year, month } = getAttendanceMonthFromDate(now);
  const todayKey = toDateKey(now);
  const [editing, setEditing] = useState<AttendanceRow | null>(null);

  const { data: profile } = useQuery({
    queryKey: ["profile"],
    queryFn: () => fetch("/api/users/profile").then((r) => r.json()),
  });

  const { data, isLoading } = useQuery<{ rows: AttendanceRow[] }>({
    queryKey: ["attendance", year, month],
    queryFn: () =>
      fetch(`/api/attendance?year=${year}&month=${month}&today=${todayKey}`, { credentials: "include" }).then((r) =>
        r.json()
      ),
    refetchOnWindowFocus: true,
  });

  const rows = useMemo(() => data?.rows ?? [], [data?.rows]);
  const today = rows.find((r) => r.date === todayKey) ?? null;
  const stats = useMemo(() => summarizeCycleStats(rows), [rows]);
  const recent = useMemo(
    () => rows.filter((r) => compareDateKeys(r.date, todayKey) < 0).slice(-5).reverse(),
    [rows, todayKey]
  );
  const balance = useMemo(() => {
    const upTo = rows.filter((r) => compareDateKeys(r.date, todayKey) <= 0);
    return upTo[upTo.length - 1]?.totalDifferenceMinutes ?? 0;
  }, [rows, todayKey]);

  const firstName = (profile?.displayName || (session?.user as { name?: string })?.name || "").split(" ")[0];
  const cycleLabel = new Date(year, month - 1, 1).toLocaleString("en-IN", { month: "long" });

  return (
    <div className="space-y-6">
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
        <p className="text-sm font-medium text-muted">{formatLongDate(todayKey)}</p>
        <h1 className="mt-0.5 text-2xl font-bold tracking-tight text-ink md:text-3xl">
          {greeting(now)}
          {firstName && <span className="text-muted">, {firstName}</span>}
        </h1>
      </motion.div>

      <div className="grid gap-4 lg:grid-cols-[1.35fr_1fr]">
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}>
          {isLoading || !today ? (
            <Skeleton className="h-[300px] rounded-3xl" />
          ) : (
            <TodayCard row={today} todayKey={todayKey} now={now} onEdit={() => setEditing(today)} />
          )}
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="grid gap-4"
        >
          {isLoading ? (
            <Skeleton className="h-[140px] rounded-3xl" />
          ) : (
            <Link
              href="/attendance"
              className="group relative overflow-hidden rounded-3xl bg-ink p-5 text-white shadow-card"
            >
              <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-brand/30 blur-2xl" />
              <div className="relative flex items-start justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-white/50">{cycleLabel} cycle balance</p>
                  <p
                    className={`mt-2 text-4xl font-extrabold tracking-tight tabular ${
                      balance > 0 ? "text-emerald-300" : balance < 0 ? "text-rose-300" : "text-white"
                    }`}
                  >
                    {formatMinutesToDisplay(balance)}
                  </p>
                  <p className="mt-1 text-sm text-white/60">
                    {balance >= 0 ? "Ahead of your 9h/day target" : "Behind your 9h/day target"}
                  </p>
                </div>
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 transition-transform group-hover:translate-x-0.5">
                  <HiOutlineArrowRight className="h-4 w-4" />
                </span>
              </div>
              {rows.length > 0 && (
                <p className="relative mt-4 text-xs text-white/40">
                  {formatShortDate(rows[0].date)} – {formatShortDate(rows[rows.length - 1].date)}
                </p>
              )}
            </Link>
          )}

          <div className="grid grid-cols-4 gap-2 rounded-3xl bg-card p-3 shadow-card ring-1 ring-line/60">
            {[
              { label: "Leave", value: stats.leaves, dot: "bg-orange-500" },
              { label: "WFH", value: stats.wfh, dot: "bg-violet-500" },
              { label: "Half", value: stats.halfDays, dot: "bg-sky-500" },
              { label: "Holiday", value: stats.holidays, dot: "bg-amber-400" },
            ].map((s) => (
              <div key={s.label} className="rounded-2xl bg-surface px-2 py-3 text-center">
                <p className="text-xl font-bold text-ink tabular">{isLoading ? "–" : s.value}</p>
                <p className="mt-0.5 inline-flex items-center gap-1 text-[11px] font-semibold text-muted">
                  <span className={`h-1.5 w-1.5 rounded-full ${s.dot}`} />
                  {s.label}
                </p>
              </div>
            ))}
          </div>
        </motion.div>
      </div>

      <motion.section initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-base font-bold text-ink">Recent days</h2>
          <Link href="/attendance" className="text-sm font-semibold text-brand hover:underline">
            View all
          </Link>
        </div>
        <div className="overflow-hidden rounded-3xl bg-card shadow-card ring-1 ring-line/60">
          {isLoading ? (
            <div className="space-y-2 p-3">
              {[0, 1, 2].map((i) => (
                <Skeleton key={i} className="h-14" />
              ))}
            </div>
          ) : recent.length === 0 ? (
            <p className="px-5 py-10 text-center text-sm text-muted">No earlier days in this cycle yet.</p>
          ) : (
            <ul className="divide-y divide-line">
              {recent.map((r) => {
                const status = getDayStatus(r, todayKey);
                const off = status === "holiday" || status === "leave" || status === "wfh";
                return (
                  <li key={r.date}>
                    <button
                      onClick={() => setEditing(r)}
                      className="flex w-full items-center gap-4 px-4 py-3.5 text-left hover:bg-zinc-50 md:px-5"
                    >
                      <div className="w-24 shrink-0">
                        <p className="text-sm font-semibold text-ink">{formatShortDate(r.date)}</p>
                        <p className="text-xs text-muted">{r.dayName}</p>
                      </div>
                      <StatusBadge status={status} />
                      <span className="ml-auto hidden text-sm text-muted tabular sm:block">
                        {off ? "" : formatWorkingTime(r.workingMinutes)}
                      </span>
                      <span className={`w-16 text-right text-sm font-bold tabular ${off ? "text-subtle" : diffTone(r.differenceMinutes)}`}>
                        {off ? "—" : formatMinutesToDisplay(r.differenceMinutes)}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </motion.section>

      <EditDaySheet row={editing} onClose={() => setEditing(null)} />
    </div>
  );
}

function TodayCard({ row, todayKey, now, onEdit }: { row: AttendanceRow; todayKey: string; now: Date; onEdit: () => void }) {
  const save = useSaveAttendance({
    successMessage: row.punchIn ? "Punched out — nice work!" : "Punched in. Have a great day!",
  });
  const status = getDayStatus(row, todayKey);
  const inT = row.punchInDisplay ?? formatClockTimeIST(row.punchIn);
  const outT = row.punchOutDisplay ?? formatClockTimeIST(row.punchOut);

  const liveMinutes = row.punchIn
    ? row.punchOut
      ? row.workingMinutes
      : Math.max(0, Math.floor((now.getTime() - new Date(row.punchIn).getTime()) / 60000))
    : 0;
  const progress = Math.min(1, liveMinutes / TARGET);
  const leaveAt = row.punchIn ? formatClockTimeIST(new Date(new Date(row.punchIn).getTime() + TARGET * 60000).toISOString()) : null;
  const remaining = TARGET - liveMinutes;

  const punch = () => {
    const hhmm = formatClockTimeIST(new Date().toISOString());
    if (!row.punchIn) {
      save.mutate({ date: todayKey, punchIn: buildAttendanceDateTimeISO(todayKey, hhmm) });
    } else {
      save.mutate({ date: todayKey, punchOut: resolvePunchOutIso(todayKey, row.punchIn, hhmm) });
    }
  };

  const offState =
    status === "holiday"
      ? { Icon: HiOutlineSun, title: "Enjoy your holiday", body: "No hours are expected today.", tint: "from-amber-50" }
      : status === "leave"
        ? { Icon: HiOutlineSparkles, title: "You're on leave", body: "Rest up — today doesn't count against your balance.", tint: "from-orange-50" }
        : status === "wfh"
          ? { Icon: HiOutlineHome, title: "Working from home", body: "Today is marked as a full WFH day.", tint: "from-violet-50" }
          : null;

  return (
    <div className="relative h-full overflow-hidden rounded-3xl bg-card p-5 shadow-card ring-1 ring-line/60 md:p-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <h2 className="text-base font-bold text-ink">Today</h2>
          <StatusBadge status={status} />
        </div>
        <button onClick={onEdit} className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-semibold text-muted hover:bg-surface hover:text-ink">
          <HiOutlinePencilSquare className="h-4 w-4" /> Edit
        </button>
      </div>

      {offState ? (
        <div className={`mt-5 flex flex-col items-center rounded-2xl bg-gradient-to-b ${offState.tint} to-transparent px-6 py-10 text-center`}>
          <offState.Icon className="h-10 w-10 text-ink/70" />
          <p className="mt-3 text-lg font-bold text-ink">{offState.title}</p>
          <p className="mt-1 max-w-xs text-sm text-muted">{offState.body}</p>
        </div>
      ) : (
        <div className="mt-5 flex flex-col items-center gap-6 sm:flex-row sm:items-center">
          <ProgressRing progress={progress} done={!!row.punchOut}>
            <p className="text-[28px] font-extrabold leading-none tracking-tight text-ink tabular">
              {liveMinutes > 0 ? formatWorkingTime(liveMinutes) : "0h"}
            </p>
            <p className="mt-1.5 text-xs font-semibold text-muted">
              {row.punchOut ? "worked today" : row.punchIn ? "and counting" : "of 9h target"}
            </p>
          </ProgressRing>

          <div className="w-full flex-1 space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <TimeStat label="Punched in" value={inT} />
              <TimeStat label={row.punchOut ? "Punched out" : "Leave at"} value={row.punchOut ? outT : leaveAt} muted={!row.punchOut} />
            </div>

            {row.punchIn && !row.punchOut && (
              <p className="text-sm text-muted">
                {remaining > 0 ? (
                  <>
                    <b className="font-semibold text-ink">{formatWorkingTime(remaining)}</b> left to hit 9 hours
                  </>
                ) : (
                  <span className="font-semibold text-emerald-600">Target reached · +{formatWorkingTime(-remaining)} extra</span>
                )}
              </p>
            )}
            {row.punchOut && (
              <p className="text-sm text-muted">
                Day balance{" "}
                <b className={`font-bold tabular ${diffTone(row.differenceMinutes)}`}>{formatMinutesToDisplay(row.differenceMinutes)}</b>
                {row.isHalfDay && <span className="text-sky-700"> · counted as half day</span>}
              </p>
            )}

            {!row.punchOut ? (
              <motion.button
                whileTap={{ scale: 0.98 }}
                onClick={punch}
                disabled={save.isPending}
                className={`flex w-full items-center justify-center gap-2 rounded-2xl py-4 text-base font-bold text-white transition-colors disabled:opacity-60 ${
                  row.punchIn
                    ? "bg-ink hover:bg-zinc-800"
                    : "bg-brand shadow-[0_10px_24px_-10px_rgb(204_22_28/0.7)] hover:bg-brand-hover"
                }`}
              >
                {row.punchIn ? (
                  <>
                    <HiOutlineArrowRightOnRectangle className="h-5 w-5" /> {save.isPending ? "Saving…" : "Punch out now"}
                  </>
                ) : (
                  <>
                    <HiOutlineArrowLeftOnRectangle className="h-5 w-5" /> {save.isPending ? "Saving…" : "Punch in now"}
                  </>
                )}
              </motion.button>
            ) : (
              <button onClick={onEdit} className="w-full rounded-2xl bg-surface py-3.5 text-sm font-semibold text-ink hover:bg-zinc-200/60">
                Adjust times
              </button>
            )}
            {!row.punchIn && (
              <button onClick={onEdit} className="w-full text-center text-sm font-semibold text-muted hover:text-ink">
                Forgot to punch? Enter time manually
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function TimeStat({ label, value, muted }: { label: string; value: string | null; muted?: boolean }) {
  return (
    <div className="rounded-2xl bg-surface px-4 py-3">
      <p className="text-xs font-semibold text-muted">{label}</p>
      <p className={`mt-0.5 text-xl font-bold tabular ${value ? (muted ? "text-muted" : "text-ink") : "text-subtle"}`}>{value || "--:--"}</p>
    </div>
  );
}

function ProgressRing({ progress, done, children }: { progress: number; done: boolean; children: React.ReactNode }) {
  const size = 176;
  const stroke = 12;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--surface)" strokeWidth={stroke} />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={progress >= 1 ? "#10b981" : done ? "var(--ink)" : "var(--brand)"}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          initial={{ strokeDashoffset: c }}
          animate={{ strokeDashoffset: c * (1 - progress) }}
          transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">{children}</div>
    </div>
  );
}
