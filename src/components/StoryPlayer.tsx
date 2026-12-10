"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { flushSync } from "react-dom";
import type { WrappedReport } from "@/lib/wrapped-types";
import { createLofiPlayer, type LofiPlayer } from "@/lib/lofi-audio";
import {
  ART_ERA_META,
  PixelBackdrop,
  getArtEra,
  type StorySlideKind,
} from "@/components/PixelBackdrop";
import { ThreeStoryScene } from "@/components/ThreeStoryScene";
import {
  ArchetypeSlide,
  AttendanceSlide,
  CommentsSlide,
  CompareSlide,
  GratitudeSlide,
  IntroSlide,
  PeopleSlide,
  ProjectsSlide,
  PulongSlide,
  SummarySlide,
  TicketsSlide,
} from "@/components/slides/StorySlides";

interface StoryPlayerProps {
  report: WrappedReport;
  onExit: () => void;
  onRefresh?: () => void;
}

const SLIDE_DURATION_MS = 7400;

export function StoryPlayer({ report, onExit, onRefresh }: StoryPlayerProps) {
  const slides = useMemo<StorySlideKind[]>(() => {
    const list: StorySlideKind[] = [
      "intro",
      "tickets",
      "projects",
      "comments",
    ];
    if (report.collaborators.length > 0) {
      list.push("people");
    }
    if (report.pulong) {
      list.push("pulong");
    }
    if (report.attendance) {
      list.push("attendance");
    }
    if (report.comparison?.hasPreviousData) {
      list.push("compare");
    }
    list.push("gratitude", "archetype", "summary");
    return list;
  }, [
    report.attendance,
    report.collaborators.length,
    report.comparison?.hasPreviousData,
    report.pulong,
  ]);

  const [index, setIndex] = useState(0);
  const [userPaused, setUserPaused] = useState(false);
  const [holdPaused, setHoldPaused] = useState(false);
  const [musicOn, setMusicOn] = useState(true);
  const [musicStarted, setMusicStarted] = useState(false);
  const [progress, setProgress] = useState(0);
  const [pointerOffset, setPointerOffset] = useState({ x: 0, y: 0 });

  const lofiRef = useRef<LofiPlayer | null>(null);

  const paused = userPaused || holdPaused;
  const currentKind = slides[index] ?? "intro";
  const currentEra = getArtEra(currentKind);
  const eraMeta = ART_ERA_META[currentEra];
  const isFinalSlide = index === slides.length - 1;

  const progressRef = useRef(0);
  const holdTimerRef = useRef<number | null>(null);
  const pointerDownRef = useRef<{ x: number; y: number; time: number } | null>(
    null
  );
  const didHoldRef = useRef(false);

  useEffect(() => {
    let mounted = true;
    const player = createLofiPlayer();
    lofiRef.current = player;
    void player.start().then((ok) => {
      if (ok && mounted) {
        setMusicStarted(true);
      }
    });
    return () => {
      mounted = false;
      player.stop();
      lofiRef.current = null;
    };
  }, []);

  useEffect(() => {
    const player = lofiRef.current;
    if (!player || !musicStarted) return;
    if (musicOn && !paused) {
      player.resume();
    } else {
      player.pause();
    }
  }, [musicOn, musicStarted, paused]);

  const ensureAudioOnGesture = useCallback(() => {
    if (!musicOn || musicStarted) return;
    void lofiRef.current?.start().then((ok) => {
      if (ok) {
        setMusicStarted(true);
      }
    });
  }, [musicOn, musicStarted]);

  const transitionTo = useCallback(
    (nextIndex: number) => {
      const clamped = Math.max(0, Math.min(slides.length - 1, nextIndex));
      if (clamped === index) return;

      const direction = clamped > index ? "forward" : "backward";
      const updateDOM = () => {
        flushSync(() => {
          progressRef.current = 0;
          setProgress(0);
          setIndex(clamped);
        });
      };

      const doc = document as Document & {
        startViewTransition?: (arg: {
          update: () => void;
          types?: string[];
        }) => unknown;
      };

      if (typeof doc.startViewTransition === "function") {
        try {
          doc.startViewTransition({
            update: updateDOM,
            types: [direction],
          });
          return;
        } catch {
          // Fallback if types option unsupported
        }
      }
      updateDOM();
    },
    [index, slides.length]
  );

  const goNext = useCallback(() => {
    if (index < slides.length - 1) {
      transitionTo(index + 1);
    }
  }, [index, slides.length, transitionTo]);

  const goPrev = useCallback(() => {
    if (index > 0) {
      transitionTo(index - 1);
    } else {
      progressRef.current = 0;
      setProgress(0);
    }
  }, [index, transitionTo]);

  useEffect(() => {
    if (paused || isFinalSlide) return;

    let rafId = 0;
    let last = performance.now();

    const tick = (now: number) => {
      const dt = now - last;
      last = now;
      progressRef.current += dt / SLIDE_DURATION_MS;
      if (progressRef.current >= 1) {
        progressRef.current = 0;
        setProgress(0);
        goNext();
        return;
      }
      setProgress(progressRef.current);
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [paused, isFinalSlide, index, goNext]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") {
        e.preventDefault();
        ensureAudioOnGesture();
        goNext();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        ensureAudioOnGesture();
        goPrev();
      } else if (e.key === " " || e.key === "Spacebar") {
        e.preventDefault();
        ensureAudioOnGesture();
        setUserPaused((p) => !p);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [ensureAudioOnGesture, goNext, goPrev]);

  const clearHoldTimer = () => {
    if (holdTimerRef.current !== null) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
  };

  const handlePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest("button")) return;
    didHoldRef.current = false;
    pointerDownRef.current = {
      x: e.clientX,
      y: e.clientY,
      time: performance.now(),
    };
    clearHoldTimer();
    holdTimerRef.current = window.setTimeout(() => {
      didHoldRef.current = true;
      setHoldPaused(true);
    }, 180);
  };

  const handlePointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    ensureAudioOnGesture();
    clearHoldTimer();
    if (holdPaused) {
      setHoldPaused(false);
    }
    const start = pointerDownRef.current;
    pointerDownRef.current = null;
    if (!start || didHoldRef.current) return;
    if ((e.target as HTMLElement).closest("button")) return;

    const dx = e.clientX - start.x;
    const dt = performance.now() - start.time;

    if (Math.abs(dx) > 45 && dt < 500) {
      if (dx < 0) goNext();
      else goPrev();
      return;
    }

    const rect = e.currentTarget.getBoundingClientRect();
    const relX = (e.clientX - rect.left) / rect.width;
    if (relX < 0.3) {
      goPrev();
    } else {
      goNext();
    }
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    setPointerOffset({ x: nx, y: ny });
  };

  const slideProps = {
    report,
    paused,
    chapterIndex: index,
    chapterTotal: slides.length,
  };

  return (
    <main className="story-viewport relative flex items-center justify-center bg-[#08070A] p-0 md:p-2">
      <div
        className="story-frame relative flex flex-col overflow-hidden bg-[#08070A] text-[#F7F3EC] select-none md:rounded-2xl md:border md:border-white/15"
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onPointerCancel={() => {
          clearHoldTimer();
          setHoldPaused(false);
        }}
        onPointerMove={handlePointerMove}
      >
        {/* Top Progress Bar & Controls */}
        <div className="story-safe-top pointer-events-auto relative z-30 flex flex-col gap-2.5 px-6">
          <div
            className="flex gap-1"
            role="progressbar"
            aria-label={`Story chapter ${index + 1} of ${slides.length}`}
            aria-valuenow={index + 1}
            aria-valuemin={1}
            aria-valuemax={slides.length}
          >
            {slides.map((s, i) => {
              const fill =
                i < index ? 1 : i > index ? 0 : isFinalSlide ? 1 : progress;
              return (
                <button
                  key={s}
                  type="button"
                  aria-label={`Go to chapter ${i + 1}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    ensureAudioOnGesture();
                    transitionTo(i);
                  }}
                  className="h-[2px] flex-1 overflow-hidden rounded-full bg-white/20 py-0"
                >
                  <span
                    className="block h-full w-full origin-left rounded-full bg-[#F7F3EC]"
                    style={{ transform: `scaleX(${fill})` }}
                  />
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between gap-2 text-[11px]">
            <span className="min-w-0 truncate whitespace-nowrap font-mono text-[11px] text-white/65">
              {report.year} · {eraMeta.label}
              {report.isDemo ? " · demo" : ""}
            </span>

            <div className="flex shrink-0 items-center gap-2 whitespace-nowrap">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  if (!musicStarted) {
                    void lofiRef.current?.start().then((ok) => {
                      if (ok) {
                        setMusicStarted(true);
                        setMusicOn(true);
                      }
                    });
                  } else {
                    setMusicOn((m) => !m);
                  }
                }}
                className="text-[11px] text-white/65 transition-colors hover:text-white"
              >
                {musicOn ? "Music" : "Muted"}
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setUserPaused((p) => !p);
                }}
                className="text-[11px] text-white/65 transition-colors hover:text-white"
              >
                {userPaused ? "Play" : "Pause"}
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  transitionTo(0);
                }}
                className="text-[11px] text-white/65 transition-colors hover:text-white"
              >
                Replay
              </button>
              {onRefresh && !report.isDemo && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onRefresh();
                  }}
                  className="text-[11px] text-white/65 transition-colors hover:text-white"
                >
                  Refresh
                </button>
              )}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onExit();
                }}
                className="text-[11px] text-white/65 transition-colors hover:text-white"
              >
                {report.isDemo ? "Exit" : "Sign out"}
              </button>
            </div>
          </div>
        </div>

        {/* Directional View-Transition Stage */}
        <div
          key={currentKind}
          style={{ viewTransitionName: "story-stage" }}
          className="absolute inset-0"
        >
          <ThreeStoryScene
            kind={currentKind}
            archetypeId={report.archetype.id}
            paused={paused}
            pointerOffset={pointerOffset}
          />
          <PixelBackdrop
            kind={currentKind}
            archetypeId={report.archetype.id}
            paused={paused}
          />

          {currentEra === "pixel" ? (
            <div
              aria-hidden="true"
              className="crt-scanlines pointer-events-none absolute inset-0 z-10 opacity-45"
            />
          ) : (
            <div
              aria-hidden="true"
              className={`paper-grain pointer-events-none absolute inset-0 z-10 ${
                currentEra === "paper" ? "opacity-50" : "opacity-20"
              }`}
            />
          )}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-10 bg-gradient-to-b from-[#08070A]/65 via-transparent to-[#08070A]/85"
          />

          <div className="story-safe-insets relative z-20 h-full w-full">
            {currentKind === "intro" && <IntroSlide {...slideProps} />}
            {currentKind === "tickets" && <TicketsSlide {...slideProps} />}
            {currentKind === "projects" && <ProjectsSlide {...slideProps} />}
            {currentKind === "comments" && <CommentsSlide {...slideProps} />}
            {currentKind === "people" && <PeopleSlide {...slideProps} />}
            {currentKind === "pulong" && <PulongSlide {...slideProps} />}
            {currentKind === "attendance" && (
              <AttendanceSlide {...slideProps} />
            )}
            {currentKind === "compare" && <CompareSlide {...slideProps} />}
            {currentKind === "gratitude" && <GratitudeSlide {...slideProps} />}
            {currentKind === "archetype" && <ArchetypeSlide {...slideProps} />}
            {currentKind === "summary" && <SummarySlide {...slideProps} />}
          </div>
        </div>
      </div>
    </main>
  );
}
