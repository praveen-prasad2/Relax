"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  HiOutlineEye,
  HiOutlineEyeSlash,
  HiOutlineExclamationCircle,
  HiCheckCircle,
  HiOutlineEnvelopeOpen,
  HiOutlineArrowLeft,
} from "react-icons/hi2";
import { useSnackbar } from "@/components/Snackbar";
import { AuthShell, Field, inputClass, primaryButtonClass } from "@/components/AuthShell";

const PASSWORD_RULES = [
  { label: "8+ characters", test: (p: string) => p.length >= 8 },
  { label: "1 uppercase", test: (p: string) => /[A-Z]/.test(p) },
  { label: "1 number", test: (p: string) => /\d/.test(p) },
  { label: "1 special", test: (p: string) => /[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(p) },
];

export default function SignupPage() {
  const router = useRouter();
  const [step, setStep] = useState<"form" | "otp">("form");
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [otp, setOtp] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const { showSnackbar } = useSnackbar();

  const parseJson = async (res: Response): Promise<{ error?: string; success?: boolean }> => {
    const text = await res.text();
    if (!text?.trim()) return {};
    try {
      return JSON.parse(text);
    } catch {
      return { error: res.ok ? "Invalid response" : "Verification failed. Please try again." };
    }
  };

  const passwordOk = PASSWORD_RULES.every((r) => r.test(password));

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!passwordOk) {
      setError("Password doesn't meet all requirements yet");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/auth/send-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, username, password }),
      });
      const data = await parseJson(res);
      if (!res.ok) {
        setError(data.error || "Failed to send OTP");
        return;
      }
      showSnackbar("Verification code sent", "success");
      setStep("otp");
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, otp }),
      });
      const data = await parseJson(res);
      if (!res.ok) {
        setError(data.error || "Verification failed");
        return;
      }
      showSnackbar("Account created successfully", "success");
      router.push("/login?registered=1");
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const errorBox = error && (
    <p className="flex items-center gap-2 rounded-xl bg-rose-50 px-3 py-2.5 text-sm font-medium text-rose-700">
      <HiOutlineExclamationCircle className="h-5 w-5 shrink-0" />
      {error}
    </p>
  );

  return (
    <AuthShell
      title={step === "form" ? "Create your account" : "Check your inbox"}
      subtitle={step === "form" ? "It takes less than a minute." : "Enter the 6-digit code we just sent."}
    >
      <AnimatePresence mode="wait" initial={false}>
        {step === "form" ? (
          <motion.form
            key="form"
            initial={{ opacity: 0, x: -12 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -12 }}
            onSubmit={handleSendOtp}
            className="space-y-4"
          >
            <Field label="Email">
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" className={inputClass} placeholder="you@example.com" />
            </Field>
            <Field label="Username" hint="Letters, numbers and underscores">
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
                minLength={3}
                maxLength={30}
                pattern="[a-zA-Z0-9_]+"
                autoComplete="username"
                className={inputClass}
                placeholder="johndoe"
              />
            </Field>
            <Field
              label="Password"
              hint={
                <div className="flex flex-wrap gap-x-3 gap-y-1">
                  {PASSWORD_RULES.map((r) => {
                    const ok = r.test(password);
                    return (
                      <span key={r.label} className={`inline-flex items-center gap-1 font-medium transition-colors ${ok ? "text-emerald-600" : "text-subtle"}`}>
                        <HiCheckCircle className="h-3.5 w-3.5" />
                        {r.label}
                      </span>
                    );
                  })}
                </div>
              }
            >
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value.replace(/\s/g, ""))}
                  required
                  minLength={8}
                  autoComplete="new-password"
                  className={`${inputClass} pr-12`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((p) => !p)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1 text-muted hover:text-ink"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <HiOutlineEyeSlash className="h-5 w-5" /> : <HiOutlineEye className="h-5 w-5" />}
                </button>
              </div>
            </Field>
            {errorBox}
            <button type="submit" disabled={loading} className={primaryButtonClass}>
              {loading ? "Sending code…" : "Continue"}
            </button>
          </motion.form>
        ) : (
          <motion.form
            key="otp"
            initial={{ opacity: 0, x: 12 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 12 }}
            onSubmit={handleVerifyOtp}
            className="space-y-4"
          >
            <div className="flex items-center gap-3 rounded-2xl bg-card p-4 ring-1 ring-line">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand">
                <HiOutlineEnvelopeOpen className="h-5 w-5" />
              </span>
              <p className="min-w-0 text-sm text-muted">
                Sent to <b className="block truncate font-semibold text-ink">{email}</b>
              </p>
            </div>
            <Field label="Verification code">
              <input
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                required
                maxLength={6}
                autoFocus
                className={`${inputClass} text-center text-2xl font-bold tracking-[0.5em] tabular`}
                placeholder="••••••"
              />
            </Field>
            {errorBox}
            <button type="submit" disabled={loading || otp.length !== 6} className={primaryButtonClass}>
              {loading ? "Verifying…" : "Verify & create account"}
            </button>
            <button
              type="button"
              onClick={() => {
                setStep("form");
                setError("");
                setOtp("");
              }}
              className="inline-flex w-full items-center justify-center gap-1.5 text-sm font-semibold text-muted hover:text-ink"
            >
              <HiOutlineArrowLeft className="h-4 w-4" /> Use a different email
            </button>
          </motion.form>
        )}
      </AnimatePresence>
      <p className="mt-8 text-center text-sm text-muted lg:text-left">
        Already have an account?{" "}
        <Link href="/login" className="font-semibold text-brand hover:underline">
          Sign in
        </Link>
      </p>
    </AuthShell>
  );
}
