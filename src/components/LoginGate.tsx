"use client";

import { useState, type FormEvent } from "react";
import { PixelBackdrop } from "@/components/PixelBackdrop";
import { ThreeStoryScene } from "@/components/ThreeStoryScene";

interface LoginGateProps {
  year: number;
  onYearChange: (year: number) => void;
  onAuthenticated: () => void;
  onDemoMode: () => void;
}

export function LoginGate({
  year,
  onYearChange,
  onAuthenticated,
  onDemoMode,
}: LoginGateProps) {
  const [usr, setUsr] = useState("");
  const [pwd, setPwd] = useState("");
  const [showPwd, setShowPwd] = useState(false);

  const [otpStep, setOtpStep] = useState<{
    tmpId: string;
    prompt: string;
  } | null>(null);
  const [otp, setOtp] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLoginSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ usr, pwd }),
      });
      const data = (await res.json()) as {
        requiresOtp?: boolean;
        tmp_id?: string;
        prompt?: string;
        error?: string;
      };

      if (!res.ok) {
        setError(data.error || "Sign in failed. Check your ERPNext credentials.");
        return;
      }

      if (data.requiresOtp && data.tmp_id) {
        setOtpStep({
          tmpId: data.tmp_id,
          prompt:
            data.prompt ||
            "Enter the 6-digit verification code for your account.",
        });
        return;
      }

      onAuthenticated();
    } catch {
      setError("Network error contacting erp.livro.systems.");
    } finally {
      setLoading(false);
    }
  };

  const handleOtpSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!otpStep) return;
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tmp_id: otpStep.tmpId, otp }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || "Invalid verification code.");
        return;
      }
      onAuthenticated();
    } catch {
      setError("Network error verifying OTP.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="story-viewport relative flex items-center justify-center bg-[#08070A] p-0 md:p-2">
      <div className="story-frame relative flex flex-col justify-between overflow-hidden bg-[#08070A] text-[#F7F3EC] md:rounded-2xl md:border md:border-white/15">
        <ThreeStoryScene kind="intro" />
        <PixelBackdrop kind="intro" />

        <div
          aria-hidden="true"
          className="paper-grain pointer-events-none absolute inset-0 z-10 opacity-30"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-10 bg-gradient-to-b from-[#08070A]/60 via-transparent to-[#08070A]/85"
        />

        <div className="story-safe-insets relative z-20 h-full w-full">
          <div className="flex h-full flex-col justify-between px-6 py-7">
          <header className="flex flex-col gap-4">
            <div className="flex items-center justify-between border-b border-white/15 pb-3">
              <span className="font-mono text-xs text-white/70">
                erp.livro.systems
              </span>
              <div className="flex items-center gap-1 rounded-lg border border-white/15 bg-black/40 p-0.5 backdrop-blur-sm">
                {[2026, 2025].map((y) => (
                  <button
                    key={y}
                    type="button"
                    onClick={() => onYearChange(y)}
                    className={`rounded-md px-2.5 py-1 font-mono text-xs tabular transition-colors ${
                      year === y
                        ? "bg-[#F7F3EC] font-medium text-[#08070A]"
                        : "text-white/65 hover:text-white"
                    }`}
                  >
                    {y}
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-2">
              <h1 className="text-reveal font-editorial text-5xl leading-[0.98] tracking-tight text-[#F7F3EC]">
                Livro{" "}
                <span className="italic text-[#EE7A5E]">Wrapped</span>
              </h1>
              <p
                className="story-rise mt-3 max-w-[32ch] text-sm leading-relaxed text-white/75"
                style={{ animationDelay: "120ms" }}
              >
                Your {year} sprints, timesheets, Pulong promises, and the
                people beside you—shaped into a living story.
              </p>
            </div>
          </header>

          <section
            className="story-rise rounded-2xl border border-white/15 bg-[#0D0B10]/75 p-5 backdrop-blur-md"
            style={{ animationDelay: "180ms" }}
          >
            {!otpStep ? (
              <form onSubmit={handleLoginSubmit} className="flex flex-col gap-3.5">
                <div className="border-b border-white/10 pb-2.5">
                  <h2 className="text-sm font-medium text-[#F7F3EC]">
                    Sign in with ERPNext
                  </h2>
                  <p className="mt-0.5 text-xs text-white/60">
                    Stateless session only. Nothing is written to a database.
                  </p>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="livro-email"
                    className="text-xs font-medium text-white/85"
                  >
                    Work email
                  </label>
                  <input
                    id="livro-email"
                    name="email"
                    type="email"
                    autoComplete="username"
                    spellCheck={false}
                    enterKeyHint="next"
                    required
                    value={usr}
                    onChange={(e) => setUsr(e.target.value)}
                    placeholder="you@livro.systems"
                    className="w-full rounded-lg border border-white/15 bg-black/45 px-3.5 py-2.5 text-sm text-[#F7F3EC] placeholder:text-white/35 focus:border-[#EE7A5E] focus:outline-none"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="livro-password"
                      className="text-xs font-medium text-white/85"
                    >
                      Password
                    </label>
                    <button
                      type="button"
                      onClick={() => setShowPwd((v) => !v)}
                      className="text-xs text-white/60 underline-offset-2 transition-colors hover:text-white hover:underline"
                    >
                      {showPwd ? "Hide password" : "Show password"}
                    </button>
                  </div>
                  <input
                    id="livro-password"
                    name="password"
                    type={showPwd ? "text" : "password"}
                    autoComplete="current-password"
                    enterKeyHint="done"
                    required
                    value={pwd}
                    onChange={(e) => setPwd(e.target.value)}
                    placeholder="••••••••••••"
                    className="w-full rounded-lg border border-white/15 bg-black/45 px-3.5 py-2.5 text-sm text-[#F7F3EC] placeholder:text-white/35 focus:border-[#EE7A5E] focus:outline-none"
                  />
                </div>

                {error && (
                  <p
                    role="alert"
                    className="rounded-lg border border-[#EE7A5E]/40 bg-[#EE7A5E]/15 px-3 py-2 text-xs text-[#FAD2C7]"
                  >
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="mt-1 w-full rounded-lg bg-[#F7F3EC] px-4 py-2.5 text-sm font-medium text-[#08070A] transition-colors hover:bg-white disabled:opacity-60"
                >
                  {loading ? "Signing in..." : `Open ${year} story`}
                </button>
              </form>
            ) : (
              <form onSubmit={handleOtpSubmit} className="flex flex-col gap-4">
                <div>
                  <h2 className="text-sm font-medium text-[#F7F3EC]">
                    Two-factor verification
                  </h2>
                  <p id="otp-hint" className="mt-1 text-xs text-white/65">
                    {otpStep.prompt}
                  </p>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="otp-input"
                    className="text-xs font-medium text-white/85"
                  >
                    Verification code
                  </label>
                  <input
                    id="otp-input"
                    name="otp"
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    pattern="\d{6}"
                    maxLength={6}
                    aria-describedby="otp-hint"
                    enterKeyHint="done"
                    required
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                    placeholder="000000"
                    className="w-full rounded-lg border border-white/20 bg-black/45 px-4 py-3 text-center font-mono text-xl tracking-[0.4em] text-[#F7F3EC] placeholder:text-white/30 focus:border-[#EE7A5E] focus:outline-none"
                  />
                </div>

                {error && (
                  <p
                    role="alert"
                    className="rounded-lg border border-[#EE7A5E]/40 bg-[#EE7A5E]/15 px-3 py-2 text-xs text-[#FAD2C7]"
                  >
                    {error}
                  </p>
                )}

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setOtpStep(null);
                      setOtp("");
                      setError(null);
                    }}
                    className="rounded-lg border border-white/15 px-3.5 py-2.5 text-xs text-white/70 transition-colors hover:text-white"
                  >
                    Back
                  </button>
                  <button
                    type="submit"
                    disabled={loading}
                    className="flex-1 rounded-lg bg-[#F7F3EC] px-4 py-2.5 text-sm font-medium text-[#08070A] transition-colors hover:bg-white disabled:opacity-60"
                  >
                    {loading ? "Verifying..." : "Verify code"}
                  </button>
                </div>
              </form>
            )}

            <div className="mt-3.5 border-t border-white/10 pt-3 text-center">
              <button
                type="button"
                onClick={onDemoMode}
                className="text-xs font-medium text-white/70 underline-offset-4 transition-colors hover:text-white hover:underline"
              >
                Preview {year} demo story
              </button>
            </div>
          </section>

          <footer className="flex items-center justify-between font-mono text-[11px] text-white/55">
            <span>{year - 1} → {year}</span>
            <span>GLSL · Three.js · Codixel</span>
          </footer>
          </div>
        </div>
      </div>
    </main>
  );
}
