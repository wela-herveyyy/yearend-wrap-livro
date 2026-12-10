"use client";

import { useState } from "react";
import type { WrappedReport } from "@/lib/wrapped-types";
import { useCountUp } from "@/components/slides/useCountUp";
import { PixelGemSprite } from "@/components/slides/PixelGemSprite";
import { downloadStoryPng, shareStoryPng } from "@/lib/export-story-png";

export interface SlideProps {
  report: WrappedReport;
  paused: boolean;
  chapterIndex: number;
  chapterTotal: number;
}

function initialsFor(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

const failedAvatarUrls = new Set<string>();

function AvatarCircle({
  src,
  name,
  size = 44,
}: {
  src: string | null;
  name: string;
  size?: number;
}) {
  const [failed, setFailed] = useState(() =>
    src ? failedAvatarUrls.has(src) : false
  );

  if (src && !failed && !failedAvatarUrls.has(src)) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={src}
        alt={name}
        width={size}
        height={size}
        onError={() => {
          if (src) failedAvatarUrls.add(src);
          setFailed(true);
        }}
        style={{ width: size, height: size }}
        className="shrink-0 rounded-full border border-white/25 object-cover"
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      style={{ width: size, height: size }}
      className="flex shrink-0 items-center justify-center rounded-full border border-white/20 bg-white/10 font-mono text-xs text-[#F7F3EC] backdrop-blur-sm"
    >
      {initialsFor(name)}
    </span>
  );
}

function ChapterMeta({
  index,
  total,
  label,
}: {
  index: number;
  total: number;
  label: string;
}) {
  const num = String(index + 1).padStart(2, "0");
  const tot = String(total).padStart(2, "0");
  return (
    <div className="story-rise flex items-center justify-between border-b border-white/15 pb-2.5 font-mono text-[11px] text-white/65 tabular">
      <span>
        {num} — {tot}
      </span>
      <span>{label}</span>
    </div>
  );
}

function DeltaTag({
  delta,
  prevYear,
  suffix = "",
}: {
  delta: number;
  prevYear: number;
  suffix?: string;
}) {
  const sign = delta > 0 ? "+" : "";
  const tone =
    delta > 0
      ? "text-[#86C7A3]"
      : delta < 0
      ? "text-[#EE8E75]"
      : "text-white/60";
  return (
    <span className={`font-mono text-xs tabular ${tone}`}>
      {sign}
      {delta}
      {suffix} vs {prevYear}
    </span>
  );
}

/* 01. Flowing Silk Abstract Cover */
export function IntroSlide({
  report,
  chapterIndex,
  chapterTotal,
}: SlideProps) {
  const firstName = report.displayName.split(" ")[0] || report.displayName;
  const cmp = report.comparison;

  return (
    <div className="flex h-full flex-col justify-between px-6 pb-8 pt-16">
      <div>
        <ChapterMeta
          index={chapterIndex}
          total={chapterTotal}
          label={report.isDemo ? `${report.year} demo` : `${report.year} story`}
        />

        <h2 className="text-reveal font-editorial mt-7 text-[54px] leading-[0.98] tracking-tight text-[#F7F3EC]">
          A year in motion,{" "}
          <span className="italic text-[#EE7A5E]">{firstName}</span>
        </h2>
        <p
          className="story-rise mt-4 max-w-[30ch] text-sm leading-relaxed text-white/75"
          style={{ animationDelay: "140ms" }}
        >
          Every ticket carried, every quiet handoff, and every hour written
          into {report.year}
          {cmp?.hasPreviousData
            ? `, flowing beside ${cmp.previousYear}.`
            : "."}
        </p>
      </div>

      <div
        className="story-rise flex items-center justify-between border-t border-white/15 pt-5"
        style={{ animationDelay: "220ms" }}
      >
        <div className="flex min-w-0 items-center gap-3.5">
          <AvatarCircle
            src={report.avatarUrl}
            name={report.displayName}
            size={54}
          />
          <div className="min-w-0">
            <p className="font-editorial truncate text-2xl leading-tight text-[#F7F3EC]">
              {report.displayName}
            </p>
            <p className="mt-0.5 truncate text-xs text-white/65">
              {report.department || report.userEmail}
            </p>
          </div>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/pixel/badge-trophy.png"
          alt=""
          width={34}
          height={34}
          className="pixelated shrink-0 opacity-90"
        />
      </div>
    </div>
  );
}

/* 02. Kinetic 3D Wave (Tickets & Handoffs) */
export function TicketsSlide({
  report,
  chapterIndex,
  chapterTotal,
}: SlideProps) {
  const total = useCountUp(report.tickets.totalTickets);
  const completed = useCountUp(report.tickets.completedCount);
  const {
    bugCount,
    featureCount,
    totalTickets,
    devAssignedCount,
    handedOffCount,
    currentlyHoldingCount,
    topHandoffPartner,
    topHandoffCount,
    busiestMonth,
    busiestMonthCount,
    sprintBacklogsCount,
    sprintArchiveCount,
    livroTasksCount,
  } = report.tickets;

  const bugPct =
    totalTickets > 0 ? Math.round((bugCount / totalTickets) * 100) : 0;
  const featPct =
    totalTickets > 0 ? Math.round((featureCount / totalTickets) * 100) : 0;
  const cmp = report.comparison;

  return (
    <div className="flex h-full flex-col justify-between px-6 pb-8 pt-16">
      <div>
        <ChapterMeta
          index={chapterIndex}
          total={chapterTotal}
          label="Tickets & handoffs"
        />
        <h2 className="text-reveal font-editorial mt-5 text-4xl leading-[1.02] text-[#F7F3EC]">
          Showing up when the queue moved
        </h2>
      </div>

      <div className="story-rise my-auto flex flex-col gap-6">
        <div>
          <div className="flex items-baseline justify-between">
            <span className="font-editorial text-[96px] leading-[0.88] tracking-tight text-[#F7F3EC] tabular">
              {total}
            </span>
            {cmp?.hasPreviousData && (
              <DeltaTag delta={cmp.ticketsDelta} prevYear={cmp.previousYear} />
            )}
          </div>
          <p className="mt-2 text-sm leading-relaxed text-white/75">
            Tickets touched—<span className="text-white tabular">{completed}</span>{" "}
            carried to completion, cresting in{" "}
            <span className="italic text-white">{busiestMonth}</span> (
            <span className="font-mono tabular">{busiestMonthCount}</span>).
          </p>

          <div className="mt-4">
            <div className="flex justify-between font-mono text-[11px] text-white/65 tabular">
              <span>Bugs {bugPct}%</span>
              <span>Features {featPct}%</span>
            </div>
            <div className="mt-1.5 flex h-[3px] w-full overflow-hidden bg-white/15">
              <div
                className="bar-grow bg-[#EE7A5E]"
                style={{ width: `${bugPct}%` }}
              />
              <div
                className="bar-grow bg-[#86C7A3]"
                style={{ width: `${featPct}%`, animationDelay: "160ms" }}
              />
            </div>
          </div>
        </div>

        <div className="border-t border-white/15 pt-4">
          <div className="grid grid-cols-3 divide-x divide-white/15">
            <div className="pr-3">
              <p className="text-[11px] text-white/60">As dev</p>
              <p className="mt-1 font-mono text-2xl text-[#F7F3EC] tabular">
                {devAssignedCount}
              </p>
            </div>
            <div className="px-3">
              <p className="text-[11px] text-white/60">Handed off</p>
              <p className="mt-1 font-mono text-2xl text-[#F7F3EC] tabular">
                {handedOffCount}
              </p>
            </div>
            <div className="pl-3">
              <p className="text-[11px] text-white/60">On plate</p>
              <p className="mt-1 font-mono text-2xl text-[#F7F3EC] tabular">
                {currentlyHoldingCount}
              </p>
            </div>
          </div>
          {topHandoffPartner && (
            <p className="mt-4 font-editorial text-lg italic text-white/80">
              Most batons passed to {topHandoffPartner} ({topHandoffCount} times)
            </p>
          )}
        </div>
      </div>

      <p className="font-mono text-[11px] text-white/60 tabular">
        {sprintBacklogsCount} backlogs · {sprintArchiveCount} archived ·{" "}
        {livroTasksCount} tasks
      </p>
    </div>
  );
}

/* 03. Orbital Loom (Top Projects) */
export function ProjectsSlide({
  report,
  chapterIndex,
  chapterTotal,
}: SlideProps) {
  const points = useCountUp(report.tickets.totalSprintPoints);
  const topList = report.projects.topProjectsList;
  const maxCount = topList[0]?.count || 1;
  const cmp = report.comparison;

  return (
    <div className="flex h-full flex-col justify-between px-6 pb-8 pt-16">
      <div>
        <ChapterMeta
          index={chapterIndex}
          total={chapterTotal}
          label="Projects & velocity"
        />
        <h2 className="text-reveal font-editorial mt-5 text-4xl leading-[1.03] text-[#F7F3EC]">
          Where your energy settled
        </h2>
        <p
          className="story-rise mt-2 font-editorial text-2xl italic text-[#8CC8FF]"
          style={{ animationDelay: "100ms" }}
        >
          {report.projects.topProject}
        </p>
      </div>

      <div className="story-rise my-auto flex flex-col gap-5">
        {topList.length > 0 && (
          <ul className="flex flex-col gap-3.5">
            {topList.map((p, idx) => {
              const barWidth = Math.max(
                10,
                Math.round((p.count / maxCount) * 100)
              );
              return (
                <li key={p.name} className="flex flex-col gap-1.5">
                  <div className="flex items-baseline justify-between gap-2 text-xs">
                    <span className="flex min-w-0 items-baseline gap-2.5 text-[#F7F3EC]">
                      <span className="font-mono text-[11px] text-[#8CC8FF] tabular">
                        0{idx + 1}
                      </span>
                      <span className="truncate font-medium">{p.name}</span>
                    </span>
                    <span className="shrink-0 font-mono text-[11px] text-white/65 tabular">
                      {p.count} · {p.sharePct}%
                    </span>
                  </div>
                  <div className="h-[2px] w-full bg-white/15">
                    <div
                      className={`bar-grow h-full ${
                        idx === 0 ? "bg-[#F7F3EC]" : "bg-[#8CC8FF]/70"
                      }`}
                      style={{
                        width: `${barWidth}%`,
                        animationDelay: `${idx * 90}ms`,
                      }}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        <div className="flex items-end justify-between border-t border-white/15 pt-4">
          <div>
            <p className="text-xs text-white/60">Sprint points carried</p>
            <p className="mt-0.5 font-mono text-3xl text-[#F7F3EC] tabular">
              {points}
            </p>
          </div>
          <div className="flex flex-col items-end gap-1">
            {cmp?.hasPreviousData && (
              <DeltaTag
                delta={cmp.sprintPointsDelta}
                prevYear={cmp.previousYear}
                suffix=" pts"
              />
            )}
            <span className="font-mono text-[11px] text-white/60 tabular">
              {report.tickets.carryoverTotal} carryovers ·{" "}
              {report.projects.topModule}
            </span>
          </div>
        </div>
      </div>

      <p className="font-mono text-[11px] text-white/60 tabular">
        Across {Math.max(1, report.projects.distinctProjects)} arenas in{" "}
        {report.year}
      </p>
    </div>
  );
}

/* 04. Acoustic Ripple (Comments & Circadian Dial) */
export function CommentsSlide({
  report,
  chapterIndex,
  chapterTotal,
}: SlideProps) {
  const commentsCount = useCountUp(report.comments.totalComments);
  const cmp = report.comparison;
  const isNight =
    report.comments.peakHour >= 20 || report.comments.peakHour < 5;

  const angleRad =
    ((report.comments.peakHour / 24) * 360 - 90) * (Math.PI / 180);
  const dotX = 44 + Math.cos(angleRad) * 30;
  const dotY = 44 + Math.sin(angleRad) * 30;

  return (
    <div className="flex h-full flex-col justify-between px-6 pb-8 pt-16">
      <div>
        <ChapterMeta
          index={chapterIndex}
          total={chapterTotal}
          label="Threads & voice"
        />
        <h2 className="text-reveal font-editorial mt-5 text-4xl leading-[1.03] text-[#F7F3EC]">
          Echoes left in the threads
        </h2>
      </div>

      <div className="story-rise my-auto flex flex-col gap-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="font-editorial text-[76px] leading-[0.88] text-[#F7F3EC] tabular">
              {commentsCount}
            </p>
            <p className="mt-1.5 text-xs text-white/70">
              comments written{" "}
              {cmp?.hasPreviousData && (
                <span className="ml-1">
                  (
                  <DeltaTag
                    delta={cmp.commentsDelta}
                    prevYear={cmp.previousYear}
                  />
                  )
                </span>
              )}
            </p>
            <p className="mt-2 text-xs text-white/90">
              Sharpest around{" "}
              <span className="font-mono tabular">
                {report.comments.peakHourLabel}
              </span>
              {isNight ? " — long after sundown" : ""}
            </p>
          </div>

          <svg
            width="88"
            height="88"
            viewBox="0 0 88 88"
            aria-hidden="true"
            className="shrink-0"
          >
            <circle
              cx="44"
              cy="44"
              r="30"
              fill="none"
              stroke="rgba(255,255,255,0.2)"
              strokeWidth="1.2"
            />
            <line
              x1="44"
              y1="44"
              x2={dotX}
              y2={dotY}
              stroke="rgba(238,122,94,0.8)"
              strokeWidth="1.2"
            />
            <circle cx={dotX} cy={dotY} r="4" fill="#EE7A5E" />
            <text
              x="44"
              y="9"
              textAnchor="middle"
              fill="rgba(255,255,255,0.6)"
              fontSize="8"
              fontFamily="monospace"
            >
              12a
            </text>
            <text
              x="81"
              y="47"
              textAnchor="middle"
              fill="rgba(255,255,255,0.6)"
              fontSize="8"
              fontFamily="monospace"
            >
              6a
            </text>
            <text
              x="44"
              y="84"
              textAnchor="middle"
              fill="rgba(255,255,255,0.6)"
              fontSize="8"
              fontFamily="monospace"
            >
              12p
            </text>
            <text
              x="8"
              y="47"
              textAnchor="middle"
              fill="rgba(255,255,255,0.6)"
              fontSize="8"
              fontFamily="monospace"
            >
              6p
            </text>
          </svg>
        </div>

        <div className="border-t border-white/15 pt-5">
          {report.comments.sampleQuote ? (
            <blockquote className="font-editorial text-2xl italic leading-snug text-[#F7F3EC]">
              “{report.comments.sampleQuote}”
            </blockquote>
          ) : (
            <p className="font-editorial text-2xl italic leading-snug text-white/85">
              “Clear updates, steady reviews, and zero guesswork left in the
              thread.”
            </p>
          )}
          <p className="mt-3 text-xs text-white/65">
            Most tagged:{" "}
            <span className="text-white">
              {report.comments.topCollaborator || "Quiet solo streak"}
            </span>
            {report.comments.topCollaborator
              ? ` (${report.comments.topCollaboratorCount} mentions)`
              : ""}
          </p>
        </div>
      </div>

      <p className="font-mono text-[11px] text-white/60 tabular">
        {report.comments.todosCompleted} of {report.comments.totalTodosAssigned}{" "}
        ToDos closed
      </p>
    </div>
  );
}

/* 05. Gravity Constellation (People Alongside You) */
export function PeopleSlide({
  report,
  chapterIndex,
  chapterTotal,
}: SlideProps) {
  const list = report.collaborators;
  if (list.length === 0) return null;

  return (
    <div className="flex h-full flex-col justify-between px-6 pb-8 pt-16">
      <div>
        <ChapterMeta
          index={chapterIndex}
          total={chapterTotal}
          label="People alongside you"
        />
        <h2 className="text-reveal font-editorial mt-5 text-4xl leading-[1.02] text-[#F7F3EC]">
          No one carries a year{" "}
          <span className="italic text-[#EE7A5E]">alone</span>
        </h2>
        <p
          className="story-rise mt-2 text-xs leading-relaxed text-white/70"
          style={{ animationDelay: "100ms" }}
        >
          The orbits that kept crossing yours across reviews, handoffs, and
          late threads.
        </p>
      </div>

      <ul
        className="story-rise my-auto flex flex-col divide-y divide-white/10"
        style={{ animationDelay: "150ms" }}
      >
        {list.map((person, idx) => (
          <li
            key={person.email}
            className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
          >
            <div className="flex min-w-0 items-center gap-3.5">
              <AvatarCircle
                src={person.avatarUrl}
                name={person.name}
                size={idx === 0 ? 50 : 40}
              />
              <div className="min-w-0">
                <p
                  className={`truncate font-medium text-[#F7F3EC] ${
                    idx === 0 ? "text-base" : "text-sm"
                  }`}
                >
                  {person.name}
                </p>
                <p className="truncate text-[11px] text-white/60">
                  {person.roleHint}
                </p>
              </div>
            </div>
            <span className="shrink-0 font-mono text-xs text-white/65 tabular">
              {person.interactions} touches
            </span>
          </li>
        ))}
      </ul>

      <p className="font-mono text-[11px] text-white/60">
        Shared across Sprint Backlogs, Archive, Tasks &amp; @mentions
      </p>
    </div>
  );
}

/* 06. Morphing Fresnel Knot (Pulong) */
export function PulongSlide({
  report,
  chapterIndex,
  chapterTotal,
}: SlideProps) {
  const pulong = report.pulong;
  const completed = useCountUp(pulong?.todosCompleted ?? 0);
  const total = useCountUp(pulong?.todosTotal ?? 0);
  if (!pulong) return null;
  const cmp = report.comparison;

  const radius = 38;
  const circ = 2 * Math.PI * radius;
  const dashOffset = circ * (1 - pulong.todoCompletionRate / 100);

  return (
    <div className="flex h-full flex-col justify-between px-6 pb-8 pt-16">
      <div>
        <ChapterMeta
          index={chapterIndex}
          total={chapterTotal}
          label="Pulong rhythm"
        />
        <h2 className="text-reveal font-editorial mt-5 text-4xl leading-[1.03] text-[#F7F3EC]">
          Promises kept week by week
        </h2>
      </div>

      <div className="story-rise my-auto flex flex-col gap-6">
        <div className="flex items-center justify-between gap-4">
          <div className="relative flex h-24 w-24 shrink-0 items-center justify-center">
            <svg width="96" height="96" viewBox="0 0 96 96" aria-hidden="true">
              <circle
                cx="48"
                cy="48"
                r={radius}
                fill="none"
                stroke="rgba(134,199,163,0.22)"
                strokeWidth="3"
              />
              <circle
                cx="48"
                cy="48"
                r={radius}
                fill="none"
                stroke="#86C7A3"
                strokeWidth="3"
                strokeLinecap="round"
                strokeDasharray={circ}
                strokeDashoffset={dashOffset}
                transform="rotate(-90 48 48)"
                className="ring-draw"
              />
            </svg>
            <span className="absolute font-mono text-lg font-medium text-[#F7F3EC] tabular">
              {pulong.todoCompletionRate}%
            </span>
          </div>

          <div className="flex-1">
            <p className="text-xs text-white/65">Pulong ToDos closed</p>
            <p className="mt-0.5 font-mono text-4xl text-[#F7F3EC] tabular">
              {completed}
              <span className="text-xl text-white/55">/{total}</span>
            </p>
            {cmp?.hasPreviousData && (
              <DeltaTag
                delta={cmp.pulongTodosDelta}
                prevYear={cmp.previousYear}
              />
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 border-t border-white/15 pt-4">
          <div>
            <p className="text-xs text-white/60">Goals</p>
            <p className="mt-1 font-mono text-2xl text-[#F7F3EC] tabular">
              {pulong.goalsTotal}
            </p>
            <p className="text-[11px] text-white/60">
              {pulong.goalsOnTrackOrDone} on track
            </p>
          </div>
          <div>
            <p className="text-xs text-white/60">KPIs owned</p>
            <p className="mt-1 font-mono text-2xl text-[#F7F3EC] tabular">
              {pulong.kpisOwned}
            </p>
            <p className="text-[11px] text-white/60">
              {pulong.quartersActive.length > 0
                ? pulong.quartersActive.join(" · ")
                : String(report.year)}
            </p>
          </div>
        </div>

        {(pulong.topTeamName || pulong.topGoalTitle) && (
          <div className="border-t border-white/15 pt-4">
            {pulong.topTeamName && (
              <p className="text-xs text-white/65">
                Pod: <span className="text-white">{pulong.topTeamName}</span>
              </p>
            )}
            {pulong.topGoalTitle && (
              <p className="mt-1.5 font-editorial text-xl italic leading-snug text-[#F7F3EC]">
                “{pulong.topGoalTitle}”
              </p>
            )}
          </div>
        )}
      </div>

      <p className="font-mono text-[11px] text-white/60">
        Pulong ToDo, Goal, KPI &amp; Team
      </p>
    </div>
  );
}

/* 07. Solar Eclipse (Official Timesheets) */
export function AttendanceSlide({
  report,
  chapterIndex,
  chapterTotal,
}: SlideProps) {
  const att = report.attendance;
  const hours = useCountUp(att?.totalWorkingHours ?? 0);
  const days = useCountUp(att?.daysLogged ?? 0);
  if (!att) return null;
  const cmp = report.comparison;

  return (
    <div className="flex h-full flex-col justify-between px-6 pb-8 pt-16">
      <div>
        <ChapterMeta
          index={chapterIndex}
          total={chapterTotal}
          label="Official timesheets"
        />
        <h2 className="text-reveal font-editorial mt-5 text-4xl leading-[1.03] text-[#F7F3EC]">
          The quiet weight of steady days
        </h2>
      </div>

      <div className="story-rise my-auto flex flex-col gap-6">
        <div>
          <div className="flex items-baseline justify-between">
            <p className="font-editorial text-[84px] leading-[0.88] text-[#F7F3EC] tabular">
              {hours}
              <span className="ml-1 text-4xl text-[#F5B963]">h</span>
            </p>
            {cmp?.hasPreviousData && cmp.grindHoursPrev > 0 && (
              <DeltaTag
                delta={cmp.grindHoursDelta}
                prevYear={cmp.previousYear}
                suffix="h"
              />
            )}
          </div>

          <p className="mt-2 text-sm text-white/75">
            Logged across{" "}
            <span className="font-mono text-white tabular">{days}</span>{" "}
            official grind days.
          </p>
        </div>

        <div className="grid grid-cols-3 divide-x divide-white/15 border-t border-white/15 pt-4">
          <div className="pr-3">
            <p className="text-[11px] text-white/60">Timesheets</p>
            <p className="mt-1 font-mono text-2xl text-[#F7F3EC] tabular">
              {att.timesheetsCount}
            </p>
          </div>
          <div className="px-3">
            <p className="text-[11px] text-white/60">Peak sheet</p>
            <p className="mt-1 font-mono text-2xl text-[#F7F3EC] tabular">
              {att.longestSheetHours}h
            </p>
          </div>
          <div className="pl-3">
            <p className="text-[11px] text-white/60">Avg / day</p>
            <p className="mt-1 font-mono text-2xl text-[#F7F3EC] tabular">
              {att.avgHoursPerDay}h
            </p>
          </div>
        </div>
      </div>

      <p className="font-mono text-[11px] text-white/60 tabular">
        {att.leaveDaysTaken > 0
          ? `${att.leaveDaysTaken} days stepped back to rest (${att.topLeaveType || "Leave"})`
          : "Official Timesheet ledger"}
      </p>
    </div>
  );
}

/* 08. Double-Helix Comparison (2025 vs 2026) */
export function CompareSlide({
  report,
  chapterIndex,
  chapterTotal,
}: SlideProps) {
  const cmp = report.comparison;
  if (!cmp || !cmp.hasPreviousData) return null;

  const rows = [
    {
      label: "Tickets",
      prev: cmp.ticketsPrev,
      curr: report.tickets.totalTickets,
      delta: cmp.ticketsDelta,
      unit: "",
    },
    {
      label: "Completed",
      prev: cmp.completedPrev,
      curr: report.tickets.completedCount,
      delta: cmp.completedDelta,
      unit: "",
    },
    {
      label: "Sprint pts",
      prev: cmp.sprintPointsPrev,
      curr: report.tickets.totalSprintPoints,
      delta: cmp.sprintPointsDelta,
      unit: "",
    },
    {
      label: "Comments",
      prev: cmp.commentsPrev,
      curr: report.comments.totalComments,
      delta: cmp.commentsDelta,
      unit: "",
    },
    ...(report.attendance || cmp.grindHoursPrev > 0
      ? [
          {
            label: "Grind hrs",
            prev: cmp.grindHoursPrev,
            curr: report.attendance?.totalWorkingHours ?? 0,
            delta: cmp.grindHoursDelta,
            unit: "h",
          },
        ]
      : []),
    ...(report.pulong || cmp.pulongTodosDonePrev > 0
      ? [
          {
            label: "Pulong",
            prev: cmp.pulongTodosDonePrev,
            curr: report.pulong?.todosCompleted ?? 0,
            delta: cmp.pulongTodosDelta,
            unit: "",
          },
        ]
      : []),
  ];

  return (
    <div className="flex h-full flex-col justify-between px-6 pb-8 pt-16">
      <div>
        <ChapterMeta
          index={chapterIndex}
          total={chapterTotal}
          label={`${cmp.previousYear} vs ${report.year}`}
        />
        <h2 className="text-reveal font-editorial mt-5 text-4xl leading-[1.03] text-[#F7F3EC]">
          How the year shifted
        </h2>
        <div className="mt-2 flex items-center gap-4 font-mono text-[11px] text-white/65">
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-1.5 w-3 bg-white/40" />
            {cmp.previousYear}
          </span>
          <span className="flex items-center gap-1.5 text-white">
            <span className="inline-block h-1.5 w-3 bg-[#EE7A5E]" />
            {report.year}
          </span>
        </div>
      </div>

      <ul className="story-rise my-auto flex flex-col gap-3.5">
        {rows.map((r, idx) => {
          const maxVal = Math.max(1, r.prev, r.curr);
          const prevW = Math.max(4, Math.round((r.prev / maxVal) * 100));
          const currW = Math.max(4, Math.round((r.curr / maxVal) * 100));
          const sign = r.delta > 0 ? "+" : "";
          const tone =
            r.delta > 0
              ? "text-[#86C7A3]"
              : r.delta < 0
              ? "text-[#EE8E75]"
              : "text-white/60";
          return (
            <li key={r.label} className="flex flex-col gap-1">
              <div className="flex items-baseline justify-between text-xs">
                <span className="text-white/80">{r.label}</span>
                <span className="font-mono text-[11px] tabular">
                  <span className="text-white/55">
                    {r.prev}
                    {r.unit}
                  </span>{" "}
                  <span className="text-white/40">→</span>{" "}
                  <span className="text-white">
                    {r.curr}
                    {r.unit}
                  </span>{" "}
                  <span className={`ml-1 ${tone}`}>
                    ({sign}
                    {r.delta}
                    {r.unit})
                  </span>
                </span>
              </div>
              <div className="flex flex-col gap-[3px]">
                <div
                  className="bar-grow h-[3px] rounded-full bg-white/35"
                  style={{
                    width: `${prevW}%`,
                    animationDelay: `${idx * 70}ms`,
                  }}
                />
                <div
                  className="bar-grow h-[4px] rounded-full bg-[#EE7A5E]"
                  style={{
                    width: `${currW}%`,
                    animationDelay: `${idx * 70 + 100}ms`,
                  }}
                />
              </div>
            </li>
          );
        })}
      </ul>

      <p className="font-mono text-[11px] text-white/60">
        {cmp.prevTopProject && cmp.prevTopProject !== report.projects.topProject
          ? `Lead arena: ${cmp.prevTopProject} → ${report.projects.topProject}`
          : `Lead arena remained ${report.projects.topProject}`}
      </p>
    </div>
  );
}

/* 09. Hearth Lanterns (Urgents & Gratitude) */
export function GratitudeSlide({
  report,
  chapterIndex,
  chapterTotal,
}: SlideProps) {
  const firstName = report.displayName.split(" ")[0] || report.displayName;
  const urgentTotal = report.tickets.urgentCount;
  const highTotal = report.tickets.highPriorityCount;
  const resolved = report.tickets.urgentCompletedCount;
  const pressureTotal = urgentTotal + highTotal;

  return (
    <div className="flex h-full flex-col justify-between px-6 pb-8 pt-16">
      <div>
        <ChapterMeta
          index={chapterIndex}
          total={chapterTotal}
          label="Urgents & gratitude"
        />
        <div className="mt-5 flex items-start justify-between gap-3">
          <h2 className="text-reveal font-editorial text-4xl leading-[1.03] text-[#F7F3EC]">
            Thank you for carrying the hard calls
          </h2>
          <svg
            width="40"
            height="40"
            viewBox="0 0 42 42"
            aria-hidden="true"
            className="shrink-0"
          >
            <circle
              cx="21"
              cy="21"
              r="18"
              fill="none"
              stroke="#EE7A5E"
              strokeWidth="1.2"
            />
            <path
              d="M21 11 L23.5 18.5 L31 21 L23.5 23.5 L21 31 L18.5 23.5 L11 21 L18.5 18.5 Z"
              fill="#F7F3EC"
              opacity="0.9"
            />
          </svg>
        </div>
      </div>

      <div className="story-rise my-auto flex flex-col gap-5">
        <div className="flex items-baseline gap-6 border-b border-white/15 pb-4 font-mono tabular">
          <div>
            <p className="text-[11px] text-white/60">Urgent</p>
            <p className="mt-0.5 text-3xl text-[#EE7A5E]">{urgentTotal}</p>
          </div>
          <div>
            <p className="text-[11px] text-white/60">High priority</p>
            <p className="mt-0.5 text-3xl text-[#F7F3EC]">{highTotal}</p>
          </div>
          <div>
            <p className="text-[11px] text-white/60">Resolved</p>
            <p className="mt-0.5 text-3xl text-[#86C7A3]">{resolved}</p>
          </div>
        </div>

        <p className="font-editorial text-2xl italic leading-snug text-[#F7F3EC]">
          {pressureTotal > 0
            ? `“${firstName}, when ${pressureTotal} urgent and high-priority fires landed on the board, you stayed steady and saw ${resolved} through.”`
            : `“${firstName}, thank you for the quiet steadiness you brought to every sprint and handoff.”`}
        </p>

        <p className="text-sm leading-relaxed text-white/75">
          {report.collaborators.length > 0
            ? `And thank you to ${report.collaborators
                .slice(0, 3)
                .map((c) => c.name.split(" ")[0])
                .join(", ")}—and everyone who answered late pings and stood beside you.`
            : "Thank you for every unglamorous fix, careful review, and quiet hour behind the scenes."}
        </p>
      </div>

      <p className="font-mono text-[11px] text-white/60">
        With gratitude · Livro {report.year}
      </p>
    </div>
  );
}

/* 10. Iridescent Dispersion Prism (Archetype) */
export function ArchetypeSlide({
  report,
  paused,
  chapterIndex,
  chapterTotal,
}: SlideProps) {
  const { archetype } = report;
  const cmp = report.comparison;

  return (
    <div className="flex h-full flex-col justify-between px-6 pb-8 pt-16">
      <div>
        <ChapterMeta
          index={chapterIndex}
          total={chapterTotal}
          label="Chapter closing"
        />
        <p className="story-rise mt-4 text-xs text-white/65">
          What this year shaped
        </p>
      </div>

      <div className="story-rise mt-auto pb-4">
        <div className="mb-4 flex items-center gap-3">
          <PixelGemSprite
            src={archetype.gemSprite}
            size={56}
            paused={paused}
          />
          <span className="font-mono text-xs text-white/65">
            {report.year} mark
          </span>
        </div>

        <h2 className="text-reveal font-editorial text-5xl leading-[0.98] text-[#F7F3EC]">
          {archetype.title}
        </h2>
        <p className="mt-3 max-w-[34ch] text-sm leading-relaxed text-white/75">
          {archetype.tagline}
        </p>

        {cmp?.hasPreviousData && cmp.prevArchetypeTitle && (
          <p className="mt-4 border-t border-white/15 pt-3 font-mono text-[11px] text-white/65">
            {cmp.prevArchetypeTitle === archetype.title
              ? `Carried forward from ${cmp.previousYear}`
              : `${cmp.previousYear}: ${cmp.prevArchetypeTitle} → ${archetype.title}`}
          </p>
        )}
      </div>

      <p className="font-mono text-[11px] text-white/60">
        Next: shareable 9:16 keepsake
      </p>
    </div>
  );
}

/* 11. Flowing Silk Summary Finale */
export function SummarySlide({
  report,
  paused,
  chapterIndex,
  chapterTotal,
}: SlideProps) {
  const [exportState, setExportState] = useState<
    "idle" | "saving" | "saved" | "shared"
  >("idle");

  const handleDownload = async (e: React.MouseEvent) => {
    e.stopPropagation();
    setExportState("saving");
    try {
      await downloadStoryPng(report);
      setExportState("saved");
      setTimeout(() => setExportState("idle"), 2400);
    } catch {
      setExportState("idle");
    }
  };

  const handleShare = async (e: React.MouseEvent) => {
    e.stopPropagation();
    setExportState("saving");
    try {
      const ok = await shareStoryPng(report);
      setExportState(ok ? "shared" : "saved");
      setTimeout(() => setExportState("idle"), 2400);
    } catch {
      setExportState("idle");
    }
  };

  const cmp = report.comparison;
  const mosaicStrip =
    report.archetype.id === "ruby-slayer"
      ? ["#6E1D1B", "#B83B35", "#EE7A5E", "#FBBF98", "#B83B35", "#6E1D1B", "#EE7A5E", "#F7F3EC"]
      : report.archetype.id === "sapphire-owl"
        ? ["#1D3F72", "#3B7AD6", "#7DD3FC", "#BAE6FD", "#3B7AD6", "#1D3F72", "#7DD3FC", "#F7F3EC"]
        : report.archetype.id === "gold-legend"
          ? ["#784D12", "#C98521", "#F5B963", "#FDE68A", "#C98521", "#784D12", "#F5B963", "#F7F3EC"]
          : ["#154D3A", "#2C8C68", "#5EC99F", "#A7F3D0", "#2C8C68", "#154D3A", "#5EC99F", "#F7F3EC"];

  return (
    <div className="flex h-full flex-col justify-between px-6 pb-8 pt-16">
      <div>
        <ChapterMeta
          index={chapterIndex}
          total={chapterTotal}
          label={`Livro ${report.year}`}
        />

        <div className="mt-4 flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <AvatarCircle
              src={report.avatarUrl}
              name={report.displayName}
              size={50}
            />
            <div className="min-w-0">
              <h2 className="text-reveal font-editorial truncate text-3xl leading-tight text-[#F7F3EC]">
                {report.displayName}
              </h2>
              <p className="font-editorial text-sm italic text-[#EE7A5E]">
                {report.archetype.title}
              </p>
            </div>
          </div>
          <PixelGemSprite
            src={report.archetype.gemSprite}
            size={48}
            paused={paused}
          />
        </div>
      </div>

      <div className="story-rise my-auto overflow-hidden rounded-2xl border border-white/20 bg-[#08070A]/78 shadow-2xl backdrop-blur-xl">
        {/* Pixelated mosaic swatch bar */}
        <div className="grid h-2 w-full grid-cols-8 gap-0.5 bg-[#08070A] p-0.5" aria-hidden="true">
          {mosaicStrip.map((hex, i) => (
            <span key={i} className="block h-full w-full" style={{ backgroundColor: hex }} />
          ))}
        </div>

        <div className="p-5">
          <div className="grid grid-cols-2 gap-x-6 gap-y-4">
            <div>
              <p className="text-[11px] text-white/60">Tickets</p>
              <p className="mt-0.5 font-mono text-3xl text-[#F7F3EC] tabular">
                {report.tickets.totalTickets}
              </p>
              {cmp?.hasPreviousData && (
                <DeltaTag delta={cmp.ticketsDelta} prevYear={cmp.previousYear} />
              )}
            </div>
            <div>
              <p className="text-[11px] text-white/60">Completed</p>
              <p className="mt-0.5 font-mono text-3xl text-[#F7F3EC] tabular">
                {report.tickets.completedCount}
              </p>
              {cmp?.hasPreviousData && (
                <DeltaTag
                  delta={cmp.completedDelta}
                  prevYear={cmp.previousYear}
                />
              )}
            </div>
            <div>
              <p className="text-[11px] text-white/60">Sprint points</p>
              <p className="mt-0.5 font-mono text-3xl text-[#F7F3EC] tabular">
                {report.tickets.totalSprintPoints}
              </p>
              {cmp?.hasPreviousData && (
                <DeltaTag
                  delta={cmp.sprintPointsDelta}
                  prevYear={cmp.previousYear}
                />
              )}
            </div>
            <div>
              <p className="text-[11px] text-white/60">Grind hours</p>
              <p className="mt-0.5 font-mono text-3xl text-[#F7F3EC] tabular">
                {report.attendance?.totalWorkingHours ?? 0}h
              </p>
              {cmp?.hasPreviousData && cmp.grindHoursPrev > 0 && (
                <DeltaTag
                  delta={cmp.grindHoursDelta}
                  prevYear={cmp.previousYear}
                  suffix="h"
                />
              )}
            </div>
          </div>

          <div className="mt-4 flex flex-col gap-1.5 border-t border-white/15 pt-3 text-xs">
            <div className="flex justify-between gap-2">
              <span className="text-white/60">Lead arena</span>
              <span className="truncate font-medium text-[#F7F3EC]">
                {report.projects.topProject}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-white/60">Closest teammate</span>
              <span className="truncate font-medium text-[#F7F3EC]">
                {report.collaborators[0]?.name ||
                  report.comments.topCollaborator ||
                  "Quiet solo streak"}
              </span>
            </div>
            {report.tickets.urgentCompletedCount > 0 && (
              <div className="flex justify-between gap-2">
                <span className="text-white/60">Urgent calls</span>
                <span className="font-mono text-[#EE7A5E] tabular">
                  {report.tickets.urgentCompletedCount} seen through
                </span>
              </div>
            )}
          </div>

          <div className="mt-3.5 flex items-center justify-between border-t border-white/10 pt-2.5 font-mono text-[10px] text-white/45">
            <span>erp.livro.systems</span>
            <span className="tabular">
              {report.year - 1} → {report.year}
            </span>
          </div>
        </div>
      </div>

      <div
        className="relative z-30 flex items-center gap-3"
        onClick={(e) => e.stopPropagation()}
        onPointerDown={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={handleDownload}
          disabled={exportState === "saving"}
          className="flex-1 rounded-lg bg-[#F7F3EC] px-4 py-2.5 text-sm font-medium text-[#08070A] transition-colors hover:bg-white disabled:opacity-60"
        >
          {exportState === "saving"
            ? "Rendering 1080×1920..."
            : exportState === "saved"
            ? "Saved 9:16 story"
            : "Save 9:16 Insta Story"}
        </button>
        <button
          type="button"
          onClick={handleShare}
          disabled={exportState === "saving"}
          className="rounded-lg border border-white/20 px-4 py-2.5 text-sm font-medium text-[#F7F3EC] transition-colors hover:bg-white/10"
        >
          {exportState === "shared" ? "Shared" : "Share"}
        </button>
      </div>
    </div>
  );
}
