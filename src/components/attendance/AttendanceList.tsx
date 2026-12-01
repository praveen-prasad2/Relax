"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { HiOutlineChevronRight, HiOutlineArrowRight } from "react-icons/hi2";
import {
  compareDateKeys,
  formatClockTimeIST,
  formatMinutesToDisplay,
  formatWorkingTime,
  toDateKey,
} from "@/lib/attendance-calculator";
import { AttendanceRow, STATUS_META, StatusBadge, StatusKey, diffTone, getDayStatus } from "./shared";
import { EditDaySheet } from "./EditDaySheet";

type Filter = "all" | StatusKey;

const FILTERS: Filter[] = ["all", "present", "halfday", "wfh", "leave", "holiday", "noentry"];

export function AttendanceList({ rows }: { rows: AttendanceRow[] }) {
  const todayKey = toDateKey(new Date());
  const [filter, setFilter] = useState<Filter>("all");
  const [editing, setEditing] = useState<AttendanceRow | null>(null);
  const todayRef = useRef<HTMLButtonElement | null>(null);

  const withStatus = useMemo(
    () => rows.map((r) => ({ row: r, status: getDayStatus(r, todayKey) })),
    [rows, todayKey]
  );

  const counts = useMemo(() => {
    const c: Partial<Record<Filter, number>> = { all: rows.length };
    for (const { status } of withStatus) c[status] = (c[status] ?? 0) + 1;
    return c;
  }, [withStatus, rows.length]);

  const visible = filter === "all" ? withStatus : withStatus.filter((x) => x.status === filter);

  useEffect(() => {
    todayRef.current?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, []);

  return (
    <div className="space-y-4">
      <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 md:mx-0 md:flex-wrap md:px-0">
        {FILTERS.filter((f) => f === "all" || counts[f]).map((f) => {
          const active = filter === f;
          return (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-semibold transition-all ${
                active ? "bg-ink text-white shadow-card" : "bg-card text-muted ring-1 ring-inset ring-line hover:text-ink"
              }`}
            >
              {f !== "all" && <span className={`h-1.5 w-1.5 rounded-full ${STATUS_META[f].dot}`} />}
              {f === "all" ? "All days" : STATUS_META[f].label}
              <span className={`tabular text-xs ${active ? "text-white/60" : "text-subtle"}`}>{counts[f] ?? 0}</span>
            </button>
          );
        })}
      </div>

      <div className="overflow-hidden rounded-3xl bg-card shadow-card ring-1 ring-line/60">
        <div className="hidden grid-cols-[1.4fr_1fr_1.5fr_0.9fr_0.9fr_0.9fr_24px] gap-4 border-b border-line px-5 py-3 text-xs font-semibold uppercase tracking-wider text-subtle md:grid">
          <span>Date</span>
          <span>Status</span>
          <span>In → Out</span>
          <span className="text-right">Worked</span>
          <span className="text-right">Day</span>
          <span className="text-right">Balance</span>
          <span />
        </div>

        {visible.length === 0 && (
          <p className="px-5 py-12 text-center text-sm text-muted">No days match this filter.</p>
        )}

        <ul className="divide-y divide-line">
          {visible.map(({ row, status }) => {
            const cmp = compareDateKeys(row.date, todayKey);
            const isToday = cmp === 0;
            const isFuture = cmp > 0;
            const isSunday = row.dayName === "Sunday";
            const inT = row.punchInDisplay ?? formatClockTimeIST(row.punchIn);
            const outT = row.punchOutDisplay ?? formatClockTimeIST(row.punchOut);
            const dayNum = Number(row.date.split("-")[2]);
            const counted = !isFuture && !(isToday && !row.punchOut);
            const offDay = status === "holiday" || status === "leave" || status === "wfh";

            return (
              <li key={row.date}>
                <button
                  ref={isToday ? todayRef : undefined}
                  disabled={isFuture}
                  onClick={() => setEditing(row)}
                  className={`group relative grid w-full grid-cols-[auto_1fr_auto] items-center gap-x-4 px-4 py-3.5 text-left transition-colors md:grid-cols-[1.4fr_1fr_1.5fr_0.9fr_0.9fr_0.9fr_24px] md:px-5 ${
                    isFuture ? "cursor-default opacity-55" : "hover:bg-zinc-50 active:bg-zinc-100"
                  } ${isToday ? "bg-brand-soft/50" : ""}`}
                >
                  {isToday && <span className="absolute inset-y-2 left-0 w-1 rounded-r-full bg-brand" />}

                  {/* Date */}
                  <div className="flex items-center gap-3">
                    <div
                      className={`flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-xl leading-none ${
                        isToday ? "bg-brand text-white" : isSunday ? "bg-amber-50 text-amber-700" : "bg-surface text-ink"
                      }`}
                    >
                      <span className="text-[15px] font-bold tabular">{dayNum}</span>
                      <span className={`mt-0.5 text-[9px] font-semibold uppercase ${isToday ? "text-white/80" : "text-muted"}`}>
                        {row.dayName.slice(0, 3)}
                      </span>
                    </div>
                    <div className="hidden md:block">
                      <p className="text-sm font-semibold text-ink">{row.dayName}</p>
                      {isToday && <p className="text-xs font-semibold text-brand">Today</p>}
                    </div>
                  </div>

                  {/* Mobile: status + times on the middle column */}
                  <div className="min-w-0 md:contents">
                    <div className="flex items-center gap-2 md:block">
                      <StatusBadge status={status} />
                      {isToday && <span className="text-xs font-semibold text-brand md:hidden">Today</span>}
                    </div>
                    <p className="mt-1 flex items-center gap-1.5 text-sm text-muted tabular md:mt-0">
                      {offDay ? (
                        <span className="text-subtle">—</span>
                      ) : (
                        <>
                          <span className={inT ? "font-medium text-ink" : "text-subtle"}>{inT || "--:--"}</span>
                          <HiOutlineArrowRight className="h-3 w-3 text-subtle" />
                          <span className={outT ? "font-medium text-ink" : "text-subtle"}>{outT || "--:--"}</span>
                          <span className="ml-1 text-xs md:hidden">· {formatWorkingTime(row.workingMinutes)}</span>
                        </>
                      )}
                    </p>
                  </div>

                  <span className="hidden text-right text-sm font-medium text-ink tabular md:block">
                    {formatWorkingTime(row.workingMinutes)}
                  </span>

                  {/* Day diff (mobile: right column) */}
                  <div className="text-right">
                    <p className={`text-sm font-bold tabular ${counted && !offDay ? diffTone(row.differenceMinutes) : "text-subtle"}`}>
                      {counted && !offDay ? formatMinutesToDisplay(row.differenceMinutes) : "—"}
                    </p>
                    <p className={`mt-0.5 text-[11px] font-medium tabular md:hidden ${counted ? diffTone(row.totalDifferenceMinutes) : "text-subtle"}`}>
                      {counted ? `Bal ${formatMinutesToDisplay(row.totalDifferenceMinutes)}` : ""}
                    </p>
                  </div>

                  <span className={`hidden text-right text-sm font-semibold tabular md:block ${counted ? diffTone(row.totalDifferenceMinutes) : "text-subtle"}`}>
                    {counted ? formatMinutesToDisplay(row.totalDifferenceMinutes) : "—"}
                  </span>

                  <HiOutlineChevronRight
                    className={`hidden h-4 w-4 text-subtle transition-transform group-hover:translate-x-0.5 md:block ${isFuture ? "invisible" : ""}`}
                  />
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      <EditDaySheet row={editing} onClose={() => setEditing(null)} />
    </div>
  );
}
