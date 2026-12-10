"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type {
  WrappedProgressEvent,
  WrappedReport,
} from "@/lib/wrapped-types";
import { getDemoWrapped } from "@/lib/demo-data";
import { LoginGate } from "@/components/LoginGate";
import { StoryPlayer } from "@/components/StoryPlayer";
import { UnwrappingLoader } from "@/components/UnwrappingLoader";

const CLIENT_CACHE_PREFIX = "livro_wrapped_v1:";
const CLIENT_CACHE_TTL_MS = 60 * 60 * 1000; // 60 minutes

function cacheKey(userEmail: string, year: number): string {
  return `${CLIENT_CACHE_PREFIX}${userEmail.trim().toLowerCase()}:${year}`;
}

function readClientCache(userEmail: string, year: number): WrappedReport | null {
  try {
    const raw = window.localStorage.getItem(cacheKey(userEmail, year));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as {
      savedAt?: number;
      report?: WrappedReport;
    };
    if (
      !parsed.report ||
      !parsed.savedAt ||
      Date.now() - parsed.savedAt > CLIENT_CACHE_TTL_MS
    ) {
      window.localStorage.removeItem(cacheKey(userEmail, year));
      return null;
    }
    return parsed.report;
  } catch {
    return null;
  }
}

function writeClientCache(report: WrappedReport): void {
  if (report.isDemo) return;
  try {
    window.localStorage.setItem(
      cacheKey(report.userEmail, report.year),
      JSON.stringify({ savedAt: Date.now(), report })
    );
  } catch {
    // Ignore storage quota errors
  }
}

function clearClientCache(): void {
  try {
    const keys: string[] = [];
    for (let i = 0; i < window.localStorage.length; i++) {
      const k = window.localStorage.key(i);
      if (k && k.startsWith(CLIENT_CACHE_PREFIX)) {
        keys.push(k);
      }
    }
    for (const k of keys) window.localStorage.removeItem(k);
  } catch {
    // Ignore storage errors
  }
}

function createInitialSteps(targetYear = 2026): WrappedProgressEvent[] {
  return [
    { step: "session", label: "Frappe session", status: "loading" },
    { step: "employee", label: "Employee profile", status: "pending" },
    { step: "sprint_backlogs", label: "Sprint Backlogs", status: "pending" },
    { step: "sprint_archive", label: "Sprint Archive", status: "pending" },
    { step: "livro_tasks", label: "Livro Tasks", status: "pending" },
    { step: "comments", label: "Comments & mentions", status: "pending" },
    { step: "todos", label: "ToDos", status: "pending" },
    { step: "pulong", label: "Pulong goals & ToDos", status: "pending" },
    { step: "timesheets", label: "Timesheets & leaves", status: "pending" },
    { step: "prev_year", label: `${targetYear - 1} comparison`, status: "pending" },
    { step: "compile", label: "Archetype & story", status: "pending" },
  ];
}

export default function Home() {
  const [year, setYear] = useState(2026);
  const [report, setReport] = useState<WrappedReport | null>(null);
  const [checkingSession, setCheckingSession] = useState(true);
  const [loadingWrapped, setLoadingWrapped] = useState(false);
  const [progressSteps, setProgressSteps] = useState<WrappedProgressEvent[]>(
    () => createInitialSteps(2026)
  );
  const [loadError, setLoadError] = useState<string | null>(null);
  const eventSourceRef = useRef<EventSource | null>(null);

  const closeStream = useCallback(() => {
    if (eventSourceRef.current) {
      eventSourceRef.current.close();
      eventSourceRef.current = null;
    }
  }, []);

  const loadLiveWrapped = useCallback(
    (targetYear: number, forceRefresh = false) => {
      closeStream();
      setProgressSteps(createInitialSteps(targetYear));
      setLoadingWrapped(true);
      setLoadError(null);

      const qs = forceRefresh
        ? `year=${targetYear}&refresh=1`
        : `year=${targetYear}`;
      const es = new EventSource(`/api/wrapped/stream?${qs}`);
      eventSourceRef.current = es;

      es.addEventListener("progress", (event) => {
        const update = JSON.parse(
          (event as MessageEvent).data
        ) as WrappedProgressEvent;
        setProgressSteps((prev) =>
          prev.map((item) => (item.step === update.step ? update : item))
        );
      });

      es.addEventListener("complete", (event) => {
        const data = JSON.parse((event as MessageEvent).data) as WrappedReport;
        closeStream();
        writeClientCache(data);
        setReport(data);
        setLoadingWrapped(false);
      });

      es.addEventListener("fail", (event) => {
        const data = JSON.parse(
          (event as MessageEvent).data
        ) as { error?: string };
        closeStream();
        setLoadError(data.error || "Unable to fetch Wrapped data.");
        setReport(null);
        setLoadingWrapped(false);
      });

      es.onerror = () => {
        closeStream();
        setLoadError("Lost real-time connection to erp.livro.systems.");
        setLoadingWrapped(false);
      };
    },
    [closeStream]
  );

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch("/api/auth/me", { cache: "no-store" });
        const data = (await res.json()) as {
          authenticated?: boolean;
          user?: string;
        };
        if (active && data.authenticated) {
          const cached = data.user ? readClientCache(data.user, 2026) : null;
          if (cached) {
            setReport(cached);
          } else {
            loadLiveWrapped(2026);
          }
        }
      } catch {
        // Stay on login gate
      } finally {
        if (active) setCheckingSession(false);
      }
    })();

    return () => {
      active = false;
      closeStream();
    };
  }, [closeStream, loadLiveWrapped]);

  const handleExit = async () => {
    closeStream();
    clearClientCache();
    if (report && !report.isDemo) {
      await fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
    }
    setReport(null);
    setLoadError(null);
  };

  if (checkingSession || loadingWrapped) {
    return (
      <UnwrappingLoader
        year={year}
        mode={loadingWrapped ? "unwrapping" : "session"}
        steps={progressSteps}
      />
    );
  }

  if (report) {
    return (
      <StoryPlayer
        report={report}
        onExit={handleExit}
        onRefresh={() => {
          clearClientCache();
          loadLiveWrapped(report.year, true);
        }}
      />
    );
  }

  return (
    <>
      {loadError && (
        <div
          role="alert"
          className="fixed left-1/2 top-4 z-50 w-[90%] max-w-[400px] -translate-x-1/2 rounded-xl border border-rose-500/50 bg-rose-950/95 px-4 py-3 text-xs text-rose-100 shadow-xl"
        >
          {loadError}
        </div>
      )}
      <LoginGate
        year={year}
        onYearChange={setYear}
        onAuthenticated={() => loadLiveWrapped(year)}
        onDemoMode={() => setReport(getDemoWrapped(year))}
      />
    </>
  );
}
