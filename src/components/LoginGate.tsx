"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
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
  const [authorizeUrl, setAuthorizeUrl] = useState<string | null>(null);
  const [step, setStep] = useState<"start" | "paste">("start");
  const [refreshingLink, setRefreshingLink] = useState(false);
  const [callbackUrl, setCallbackUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const submittingRef = useRef(false);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch("/api/auth/login", { cache: "no-store" });
        const data = (await res.json()) as { authorizeUrl?: string };
        if (active && data.authorizeUrl) {
          setAuthorizeUrl(data.authorizeUrl);
        }
      } catch {
        if (active) {
          setError("Could not prepare ERPNext sign-in link.");
        }
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const refreshLink = useCallback(async () => {
    setRefreshingLink(true);
    setError(null);
    setCallbackUrl("");
    try {
      const res = await fetch("/api/auth/login", { cache: "no-store" });
      const data = (await res.json()) as { authorizeUrl?: string };
      if (data.authorizeUrl) {
        setAuthorizeUrl(data.authorizeUrl);
      } else {
        setError("Could not generate a fresh ERPNext sign-in link.");
      }
    } catch {
      setError("Network error generating ERPNext sign-in link.");
    } finally {
      setRefreshingLink(false);
    }
  }, []);

  const submitCallbackUrl = useCallback(
    async (rawUrl: string) => {
      const trimmed = rawUrl.trim();
      if (!trimmed || submittingRef.current) return;
      submittingRef.current = true;
      setError(null);
      setLoading(true);
      try {
        const res = await fetch("/api/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ callbackUrl: trimmed }),
        });
        const data = (await res.json()) as { error?: string };

        if (!res.ok) {
          setError(data.error || "Sign-in could not be verified.");
          return;
        }

        onAuthenticated();
      } catch {
        setError("Network error contacting erp.livro.systems.");
      } finally {
        submittingRef.current = false;
        setLoading(false);
      }
    },
    [onAuthenticated]
  );

  const handlePasteButton = async () => {
    setError(null);
    try {
      const text = (await navigator.clipboard.readText()).trim();
      if (text) {
        setCallbackUrl(text);
        await submitCallbackUrl(text);
        return;
      }
    } catch {
      // Mobile Safari or browser denied clipboard read; fall back to manual paste
    }
    inputRef.current?.focus();
    setError("Paste the copied URL into the box below.");
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    await submitCallbackUrl(callbackUrl);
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
              {step === "start" ? (
                <div className="flex flex-col gap-3.5">
                  <div className="border-b border-white/10 pb-2.5">
                    <h2 className="text-sm font-medium text-[#F7F3EC]">
                      Sign in via Pocket ID
                    </h2>
                    <p className="mt-0.5 text-xs text-white/60">
                      Stateless OAuth session. Nothing is stored in a database.
                    </p>
                  </div>

                  {error && (
                    <p
                      role="alert"
                      className="rounded-lg border border-[#EE7A5E]/40 bg-[#EE7A5E]/15 px-3 py-2 text-xs text-[#FAD2C7]"
                    >
                      {error}
                    </p>
                  )}

                  <a
                    href={authorizeUrl || "#"}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-disabled={!authorizeUrl}
                    onClick={(e) => {
                      if (!authorizeUrl) {
                        e.preventDefault();
                        return;
                      }
                      setError(null);
                      setStep("paste");
                    }}
                    className={`block w-full rounded-lg bg-[#F7F3EC] px-4 py-2.5 text-center text-sm font-medium text-[#08070A] transition-colors ${
                      authorizeUrl
                        ? "hover:bg-white"
                        : "pointer-events-none opacity-50"
                    }`}
                  >
                    {authorizeUrl
                      ? "Sign in with Pocket ID ↗"
                      : "Preparing sign-in..."}
                  </a>

                  <button
                    type="button"
                    onClick={() => {
                      setError(null);
                      setStep("paste");
                    }}
                    className="text-center text-xs text-white/60 underline-offset-4 transition-colors hover:text-white/90 hover:underline"
                  >
                    Already copied the link? Paste it
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="flex flex-col gap-3">
                  <div className="border-b border-white/10 pb-2.5">
                    <h2 className="text-sm font-medium text-[#F7F3EC]">
                      Finish Pocket ID sign-in
                    </h2>
                    <p className="mt-0.5 text-xs leading-relaxed text-white/65">
                      Copy the full URL from the address bar after signing in,
                      then paste it below.
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={loading}
                    onClick={handlePasteButton}
                    className="w-full rounded-lg bg-[#F7F3EC] px-4 py-2.5 text-sm font-medium text-[#08070A] transition-colors hover:bg-white disabled:opacity-60"
                  >
                    {loading
                      ? "Verifying sign-in..."
                      : `Paste URL & Open ${year} story`}
                  </button>

                  <input
                    ref={inputRef}
                    id="livro-callback-url"
                    name="callbackUrl"
                    type="url"
                    autoComplete="off"
                    spellCheck={false}
                    enterKeyHint="done"
                    required
                    disabled={loading}
                    value={callbackUrl}
                    onChange={(e) => {
                      const nextValue = e.target.value;
                      setCallbackUrl(nextValue);
                      if (
                        nextValue.includes("code=") &&
                        nextValue.includes("state=") &&
                        !submittingRef.current
                      ) {
                        void submitCallbackUrl(nextValue);
                      }
                    }}
                    placeholder="Or paste https://erp.livro.systems/erp-link-complete?code=..."
                    className="w-full rounded-lg border border-white/15 bg-black/45 px-3.5 py-2.5 font-mono text-xs text-[#F7F3EC] placeholder:text-white/35 focus:border-[#EE7A5E] focus:outline-none disabled:opacity-60"
                  />

                  {error && (
                    <p
                      role="alert"
                      className="rounded-lg border border-[#EE7A5E]/40 bg-[#EE7A5E]/15 px-3 py-2 text-xs text-[#FAD2C7]"
                    >
                      {error}
                    </p>
                  )}

                  <div className="flex items-center justify-between pt-0.5 text-xs text-white/60">
                    <button
                      type="button"
                      disabled={loading}
                      onClick={() => {
                        setError(null);
                        setStep("start");
                      }}
                      className="transition-colors hover:text-white disabled:opacity-50"
                    >
                      ← Back
                    </button>
                    <div className="flex items-center gap-3">
                      {authorizeUrl && (
                        <a
                          href={authorizeUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="transition-colors hover:text-white"
                        >
                          Open sign-in again ↗
                        </a>
                      )}
                      <button
                        type="button"
                        disabled={refreshingLink || loading}
                        onClick={refreshLink}
                        className="transition-colors hover:text-white disabled:opacity-50"
                      >
                        {refreshingLink ? "Refreshing..." : "New link"}
                      </button>
                    </div>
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
