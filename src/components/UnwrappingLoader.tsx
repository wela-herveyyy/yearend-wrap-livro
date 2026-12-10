"use client";

import { PixelBackdrop } from "@/components/PixelBackdrop";
import { ThreeStoryScene } from "@/components/ThreeStoryScene";
import type {
  WrappedProgressEvent,
  WrappedStepId,
} from "@/lib/wrapped-types";

interface UnwrappingLoaderProps {
  year: number;
  mode: "session" | "unwrapping";
  steps: WrappedProgressEvent[];
}

function humanStatusForStep(
  step: WrappedStepId | undefined,
  year: number
): string {
  switch (step) {
    case "session":
      return "Checking your session";
    case "employee":
      return "Finding your profile";
    case "sprint_backlogs":
      return "Collecting active sprint tickets";
    case "sprint_archive":
      return "Rewinding archived sprints";
    case "livro_tasks":
      return "Gathering Livro tasks";
    case "comments":
      return "Reading your late-night threads";
    case "todos":
      return "Checking shared ToDos";
    case "pulong":
      return "Reviewing Pulong promises";
    case "timesheets":
      return "Counting official grind days";
    case "prev_year":
      return `Holding it beside ${year - 1}`;
    case "compile":
      return "Shaping your story";
    default:
      return "Reading your live records";
  }
}

export function UnwrappingLoader({
  year,
  mode,
  steps,
}: UnwrappingLoaderProps) {
  const finishedSteps = steps.filter(
    (s) => s.status === "done" || s.status === "skipped"
  );
  const pct =
    mode === "session"
      ? 8
      : Math.max(
          8,
          Math.round((finishedSteps.length / Math.max(1, steps.length)) * 100)
        );

  const totalRecords = steps.reduce((sum, s) => sum + (s.count || 0), 0);
  const activeStep = steps.find((s) => s.status === "loading");
  const latestDone = [...finishedSteps]
    .reverse()
    .find((s) => s.status === "done" && s.detail);

  const liveLine =
    mode === "session"
      ? "Connecting to erp.livro.systems"
      : humanStatusForStep(activeStep?.step, year);

  return (
    <main className="story-viewport relative flex items-center justify-center bg-[#08070A] p-0 md:p-2">
      <div className="story-frame relative flex flex-col justify-between overflow-hidden bg-[#08070A] text-[#F7F3EC] md:rounded-2xl md:border md:border-white/15">
        <ThreeStoryScene kind="compare" />
        <PixelBackdrop kind="compare" />

        <div
          aria-hidden="true"
          className="paper-grain pointer-events-none absolute inset-0 z-10 opacity-30"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-10 bg-gradient-to-b from-[#08070A]/65 via-transparent to-[#08070A]/85"
        />

        <div className="story-safe-insets relative z-20 h-full w-full">
          <div className="flex h-full flex-col justify-between px-6 py-8">
          <header className="flex items-center justify-between border-b border-white/15 pb-3 font-mono text-xs text-white/65">
            <span>Livro Wrapped</span>
            <span className="tabular">
              {year - 1} → {year}
            </span>
          </header>

          <section className="my-auto flex flex-col gap-6">
            <div>
              <h1 className="text-reveal font-editorial text-5xl leading-[1.03] tracking-tight text-[#F7F3EC]">
                {mode === "session"
                  ? "Opening your archive"
                  : `Gathering your ${year}`}
              </h1>
              <p className="mt-3 text-sm text-white/70">{liveLine}</p>
            </div>

            <div className="flex flex-col gap-3">
              <div className="flex items-baseline justify-between">
                <div className="flex items-baseline gap-2">
                  <span className="font-mono text-4xl font-medium text-[#F7F3EC] tabular">
                    {totalRecords}
                  </span>
                  <span className="text-xs text-white/60">
                    records gathered
                  </span>
                </div>
                <span className="font-mono text-xs text-white/70 tabular">
                  {pct}%
                </span>
              </div>

              <div className="h-[2px] w-full overflow-hidden rounded-full bg-white/15">
                <div
                  className="h-full rounded-full bg-[#EE7A5E] transition-[width] duration-300 ease-out"
                  style={{ width: `${pct}%` }}
                />
              </div>

              <div className="flex items-center justify-between gap-4 pt-1">
                <div className="flex items-center gap-1.5" aria-hidden="true">
                  {steps.map((s) => (
                    <span
                      key={s.step}
                      className={`h-1.5 w-1.5 rounded-full transition-colors duration-200 ${
                        s.status === "done"
                          ? "bg-[#7DB093]"
                          : s.status === "loading"
                          ? "bg-[#EE7A5E]"
                          : s.status === "skipped"
                          ? "bg-white/30"
                          : "bg-white/15"
                      }`}
                    />
                  ))}
                </div>

                <span className="truncate font-mono text-[11px] text-white/65 tabular">
                  {latestDone
                    ? `${latestDone.label} · ${latestDone.detail}`
                    : "Waiting for first stream"}
                </span>
              </div>
            </div>
          </section>

          <footer className="font-mono text-xs text-white/55">
            erp.livro.systems · live stream
          </footer>
          </div>
        </div>
      </div>
    </main>
  );
}
