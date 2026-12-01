"use client";

import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { HiOutlineXMark, HiOutlineClock } from "react-icons/hi2";
import {
  buildAttendanceDateTimeISO,
  resolvePunchOutIso,
  calculateWorkingMinutes,
  detectHalfDay,
  calculateDifferenceMinutes,
  formatClockTimeIST,
  formatMinutesToDisplay,
  formatWorkingTime,
} from "@/lib/attendance-calculator";
import { AttendanceRow, diffTone, formatLongDate, useSaveAttendance } from "./shared";

type Mode = "None" | "WFH" | "Leave";

const MODES: { value: Mode; label: string; hint: string }[] = [
  { value: "None", label: "Office", hint: "Track punch times" },
  { value: "WFH", label: "WFH", hint: "Counts as full day" },
  { value: "Leave", label: "Leave", hint: "No hours needed" },
];

export function EditDaySheet({ row, onClose }: { row: AttendanceRow | null; onClose: () => void }) {
  return (
    <AnimatePresence>
      {row && <SheetBody key={row.date} row={row} onClose={onClose} />}
    </AnimatePresence>
  );
}

function nowHHmm() {
  return formatClockTimeIST(new Date().toISOString());
}

function SheetBody({ row, onClose }: { row: AttendanceRow; onClose: () => void }) {
  const [mode, setMode] = useState<Mode>((row.isLeave as Mode) ?? "None");
  const [holiday, setHoliday] = useState(row.isHoliday);
  const [inTime, setInTime] = useState(row.punchInDisplay ?? formatClockTimeIST(row.punchIn));
  const [outTime, setOutTime] = useState(row.punchOutDisplay ?? formatClockTimeIST(row.punchOut));
  const save = useSaveAttendance({ onSuccess: onClose });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  const punchInIso = inTime ? buildAttendanceDateTimeISO(row.date, inTime) : null;
  const punchOutIso = outTime ? resolvePunchOutIso(row.date, punchInIso, outTime) : null;
  const overnight = !!(punchOutIso && !punchOutIso.startsWith(row.date));

  const preview = useMemo(() => {
    const pin = punchInIso ? new Date(punchInIso) : null;
    const pout = punchOutIso ? new Date(punchOutIso) : null;
    const off = holiday || mode !== "None";
    const worked = off ? 0 : calculateWorkingMinutes(pin, pout);
    const half = detectHalfDay(pin, pout, holiday, mode);
    const diff = calculateDifferenceMinutes(worked, holiday, mode, half);
    return { worked, half, diff, off, complete: !!(pin && pout) };
  }, [punchInIso, punchOutIso, holiday, mode]);

  const submit = () =>
    save.mutate({ date: row.date, punchIn: punchInIso, punchOut: punchOutIso, isLeave: mode, isHoliday: holiday });

  const showTimes = mode === "None" && !holiday;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center md:items-center md:p-6">
      <motion.div
        className="absolute inset-0 bg-zinc-950/40 backdrop-blur-[2px]"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
      />
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-label={`Edit ${formatLongDate(row.date)}`}
        initial={{ y: "100%", opacity: 0.6 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: "100%", opacity: 0 }}
        transition={{ type: "spring", stiffness: 380, damping: 36 }}
        className="relative w-full max-w-md rounded-t-3xl bg-card shadow-lift md:rounded-3xl safe-area-bottom"
      >
        <div className="mx-auto mt-2.5 h-1 w-10 rounded-full bg-zinc-200 md:hidden" />
        <div className="flex items-start justify-between px-6 pt-4 md:pt-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-subtle">Edit day</p>
            <h2 className="mt-0.5 text-lg font-bold text-ink">{formatLongDate(row.date)}</h2>
          </div>
          <button
            onClick={onClose}
            aria-label="Close"
            className="-mr-2 flex h-9 w-9 items-center justify-center rounded-full text-muted hover:bg-zinc-100"
          >
            <HiOutlineXMark className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-5 px-6 pb-6 pt-5">
          <div className="grid grid-cols-3 gap-1 rounded-2xl bg-surface p-1">
            {MODES.map((m) => (
              <button
                key={m.value}
                onClick={() => setMode(m.value)}
                className={`relative rounded-xl py-2.5 text-sm font-semibold transition-colors ${
                  mode === m.value ? "text-ink" : "text-muted hover:text-ink"
                }`}
              >
                {mode === m.value && (
                  <motion.span
                    layoutId="mode-pill"
                    className="absolute inset-0 rounded-xl bg-card shadow-card"
                    transition={{ type: "spring", stiffness: 400, damping: 34 }}
                  />
                )}
                <span className="relative">{m.label}</span>
              </button>
            ))}
          </div>

          <label className="flex cursor-pointer items-center justify-between rounded-2xl border border-line px-4 py-3">
            <span>
              <span className="block text-sm font-semibold text-ink">Holiday</span>
              <span className="block text-xs text-muted">Sundays are holidays by default</span>
            </span>
            <span className="relative inline-flex">
              <input
                type="checkbox"
                className="peer sr-only"
                checked={holiday}
                onChange={(e) => setHoliday(e.target.checked)}
              />
              <span className="h-6 w-11 rounded-full bg-zinc-200 transition-colors peer-checked:bg-amber-400" />
              <span className="absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform peer-checked:translate-x-5" />
            </span>
          </label>

          <AnimatePresence initial={false}>
            {showTimes && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="overflow-hidden"
              >
                <div className="grid grid-cols-2 gap-3">
                  <TimeField label="Punch in" value={inTime} onChange={setInTime} />
                  <TimeField label="Punch out" value={outTime} onChange={setOutTime} hint={overnight ? "Next day" : undefined} />
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="flex items-center justify-between rounded-2xl bg-surface px-4 py-3 text-sm">
            {preview.off ? (
              <span className="text-muted">
                {holiday ? "Holiday" : mode === "WFH" ? "Work from home" : "Leave"} — no hours counted against balance
              </span>
            ) : preview.complete ? (
              <>
                <span className="text-muted">
                  Worked <b className="font-semibold text-ink">{formatWorkingTime(preview.worked)}</b>
                  {preview.half && <span className="ml-1.5 text-sky-700">· half day</span>}
                </span>
                <span className={`font-bold tabular ${diffTone(preview.diff)}`}>{formatMinutesToDisplay(preview.diff)}</span>
              </>
            ) : (
              <span className="text-muted">Add both times to see the day&apos;s balance</span>
            )}
          </div>

          <div className="flex gap-3 pt-1">
            <button
              onClick={onClose}
              className="flex-1 rounded-2xl border border-line py-3.5 text-sm font-semibold text-ink hover:bg-zinc-50"
            >
              Cancel
            </button>
            <button
              onClick={submit}
              disabled={save.isPending}
              className="flex-[2] rounded-2xl bg-brand py-3.5 text-sm font-semibold text-white shadow-[0_6px_16px_-6px_rgb(204_22_28/0.6)] hover:bg-brand-hover disabled:opacity-60"
            >
              {save.isPending ? "Saving…" : "Save changes"}
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

function TimeField({
  label,
  value,
  onChange,
  hint,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  hint?: string;
}) {
  return (
    <div className="rounded-2xl border border-line p-3 focus-within:border-brand/50 focus-within:ring-4 focus-within:ring-brand/10">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-muted">{label}</span>
        {hint && <span className="text-[10px] font-semibold uppercase text-brand">{hint}</span>}
      </div>
      <input
        type="time"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1 w-full bg-transparent text-xl font-bold text-ink tabular outline-none"
      />
      <div className="mt-1.5 flex gap-3 text-xs font-semibold">
        <button type="button" onClick={() => onChange(nowHHmm())} className="inline-flex items-center gap-1 text-brand">
          <HiOutlineClock className="h-3.5 w-3.5" /> Now
        </button>
        {value && (
          <button type="button" onClick={() => onChange("")} className="text-subtle hover:text-muted">
            Clear
          </button>
        )}
      </div>
    </div>
  );
}
