import { frappeGetList } from "@/lib/frappe";
import type {
  ArchetypeId,
  ArchetypeInfo,
  AttendanceStats,
  CollaboratorSummary,
  PulongStats,
  WrappedProgressEvent,
  WrappedReport,
  YearComparison,
} from "@/lib/wrapped-types";

export interface RawEmployee {
  name: string;
  employee_name?: string;
  first_name?: string;
  department?: string;
  date_of_joining?: string;
  image?: string | null;
  user_id?: string;
}

export interface RawTicket {
  name: string;
  owner?: string;
  creation?: string;
  modified?: string;
  dev_assignee?: string | null;
  qa_assignee?: string | null;
  tech_assignee?: string | null;
  current_assignee?: string | null;
  project_manager?: string | null;
  status?: string | null;
  priority?: string | null;
  type?: string | null;
  project?: string | null;
  project_name?: string | null;
  module?: string | null;
  sprint_points?: string | null;
  completed_on?: string | null;
  sprint_carryover_count?: number | null;
  custom_is_released?: number | null;
  related_doctype?: string | null;
  related_document?: string | null;
}

export interface RawComment {
  name: string;
  creation?: string;
  comment_email?: string;
  comment_by?: string;
  comment_type?: string;
  reference_doctype?: string;
  reference_name?: string;
  content?: string | null;
}

export interface RawToDo {
  name: string;
  creation?: string;
  status?: string | null;
  allocated_to?: string | null;
  assigned_by?: string | null;
}

export interface RawTimesheet {
  name: string;
  owner?: string;
  employee?: string | null;
  start_date?: string | null;
  end_date?: string | null;
  total_hours?: number | null;
  total_billable_hours?: number | null;
  parent_project?: string | null;
  status?: string | null;
  docstatus?: number | null;
}

export interface RawLeaveApplication {
  name: string;
  total_leave_days?: number | null;
  leave_type?: string | null;
  status?: string | null;
}

export interface RawPulongToDo {
  name: string;
  title?: string | null;
  team?: string | null;
  owner_user?: string | null;
  year?: number | null;
  quarter?: string | null;
  is_complete?: number | null;
}

export interface RawPulongGoal {
  name: string;
  title?: string | null;
  team?: string | null;
  owner_user?: string | null;
  year?: number | null;
  quarter?: string | null;
  status?: string | null;
}

export interface RawPulongKpi {
  name: string;
  title?: string | null;
  team?: string | null;
  owner_user?: string | null;
  year?: number | null;
  quarter?: string | null;
}

export interface RawPulongTeam {
  name: string;
  team_name?: string | null;
}

export interface AggregatorInput {
  year: number;
  isDemo?: boolean;
  userEmail: string;
  employee: RawEmployee | null;
  sprintBacklogs: RawTicket[];
  sprintArchive?: RawTicket[];
  livroTasks: RawTicket[];
  comments: RawComment[];
  todos: RawToDo[];
  timesheets: RawTimesheet[] | null;
  leaves: RawLeaveApplication[] | null;
  pulongTodos?: RawPulongToDo[];
  pulongGoals?: RawPulongGoal[];
  pulongKpis?: RawPulongKpi[];
  pulongTeams?: RawPulongTeam[];
  collaboratorEmployees?: RawEmployee[];
  previousReport?: WrappedReport | null;
}

const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const ARCHETYPES: Record<ArchetypeId, ArchetypeInfo> = {
  "ruby-slayer": {
    id: "ruby-slayer",
    title: "Ruby Bug-Slayer",
    tagline: "When production shook, you stepped into the fire and closed the issue.",
    badgeText: "BUG EXTERMINATOR",
    accentHex: "#ff3366",
    gemSprite: "/pixel/gem-ruby.png",
  },
  "sapphire-owl": {
    id: "sapphire-owl",
    title: "Sapphire Night-Owl",
    tagline: "Your sharpest commits and PR pings landed long after sundown.",
    badgeText: "MIDNIGHT ARCHITECT",
    accentHex: "#38bdf8",
    gemSprite: "/pixel/gem-sapphire.png",
  },
  "gold-legend": {
    id: "gold-legend",
    title: "Gold Sprint-Legend",
    tagline: "Relentless sprint velocity. Story points feared your keyboard.",
    badgeText: "SPRINT LEGEND",
    accentHex: "#fbbf24",
    gemSprite: "/pixel/gem-gold.png",
  },
  "emerald-shipper": {
    id: "emerald-shipper",
    title: "Emerald Shipper",
    tagline: "Steady, unblocked, and always moving tickets across the board.",
    badgeText: "RELENTLESS SHIPPER",
    accentHex: "#10e898",
    gemSprite: "/pixel/gem-emerald.png",
  },
};

function parsePoints(raw?: string | null): number {
  if (!raw) return 0;
  const match = String(raw).match(/^\s*(\d+(?:\.\d+)?)/);
  return match ? Number(match[1]) : 0;
}

function formatHour(hour: number): string {
  const h = ((hour % 24) + 24) % 24;
  if (h === 0) return "12:00 AM";
  if (h < 12) return `${h}:00 AM`;
  if (h === 12) return "12:00 PM";
  return `${h - 12}:00 PM`;
}

function stripHtml(html: string): string {
  return html
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/\s+/g, " ")
    .trim();
}

function extractMentions(html: string, selfEmail: string): string[] {
  const results: string[] = [];
  const regex = /data-id=["']([^"']+)["']/gi;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(html)) !== null) {
    const id = match[1].trim().toLowerCase();
    if (id && id !== selfEmail.toLowerCase()) {
      results.push(id);
    }
  }
  return results;
}

function formatCollaboratorName(emailOrId: string): string {
  const local = emailOrId.split("@")[0] || emailOrId;
  return local
    .split(/[._-]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function deriveDisplayName(email: string, employee: RawEmployee | null): string {
  if (employee?.employee_name) return employee.employee_name;
  if (employee?.first_name) return employee.first_name;
  return formatCollaboratorName(email);
}

function sameEmail(a?: string | null, b?: string | null): boolean {
  if (!a || !b) return false;
  return a.trim().toLowerCase() === b.trim().toLowerCase();
}

export function toAvatarUrl(image?: string | null): string | null {
  if (!image) return null;
  const trimmed = image.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith("/files/") || trimmed.startsWith("/private/files/")) {
    return `/api/avatar?path=${encodeURIComponent(trimmed)}`;
  }
  if (trimmed.startsWith("https://")) {
    return trimmed;
  }
  return null;
}

export function buildYearComparison(
  current: WrappedReport,
  previous: WrappedReport
): YearComparison {
  const ticketsPrev = previous.tickets.totalTickets;
  const ticketsDelta = current.tickets.totalTickets - ticketsPrev;
  const ticketsDeltaPct =
    ticketsPrev > 0 ? Math.round((ticketsDelta / ticketsPrev) * 100) : null;

  const completedPrev = previous.tickets.completedCount;
  const completedDelta = current.tickets.completedCount - completedPrev;

  const sprintPointsPrev = previous.tickets.totalSprintPoints;
  const sprintPointsDelta =
    current.tickets.totalSprintPoints - sprintPointsPrev;

  const commentsPrev = previous.comments.totalComments;
  const commentsDelta = current.comments.totalComments - commentsPrev;

  const grindHoursPrev = previous.attendance?.totalWorkingHours ?? 0;
  const grindHoursDelta =
    (current.attendance?.totalWorkingHours ?? 0) - grindHoursPrev;

  const pulongTodosDonePrev = previous.pulong?.todosCompleted ?? 0;
  const pulongTodosDelta =
    (current.pulong?.todosCompleted ?? 0) - pulongTodosDonePrev;

  const hasPreviousData =
    ticketsPrev > 0 ||
    commentsPrev > 0 ||
    grindHoursPrev > 0 ||
    (previous.pulong?.todosTotal ?? 0) > 0;

  return {
    previousYear: previous.year,
    hasPreviousData,
    ticketsPrev,
    ticketsDelta,
    ticketsDeltaPct,
    completedPrev,
    completedDelta,
    sprintPointsPrev,
    sprintPointsDelta,
    commentsPrev,
    commentsDelta,
    grindHoursPrev,
    grindHoursDelta,
    pulongTodosDonePrev,
    pulongTodosDelta,
    prevTopProject: ticketsPrev > 0 ? previous.projects.topProject : null,
    prevArchetypeTitle: hasPreviousData ? previous.archetype.title : null,
  };
}

export function buildWrappedReport(input: AggregatorInput): WrappedReport {
  const seenDocs = new Set<string>([
    ...input.sprintBacklogs.map((t) => t.name),
    ...input.livroTasks.map((t) => t.name),
  ]);
  const uniqueArchived = (input.sprintArchive || []).filter(
    (t) =>
      !seenDocs.has(t.name) &&
      !(t.related_document && seenDocs.has(t.related_document))
  );

  const allTickets: RawTicket[] = [
    ...input.sprintBacklogs,
    ...input.livroTasks,
    ...uniqueArchived,
  ];

  const monthCounts = new Array<number>(12).fill(0);
  const projectMap = new Map<
    string,
    { count: number; completedCount: number; devCount: number }
  >();
  const moduleCounts = new Map<string, number>();

  let completedCount = 0;
  let releasedCount = 0;
  let bugCount = 0;
  let featureCount = 0;
  let otherCount = 0;
  let highPriorityCount = 0;
  let urgentCount = 0;
  let urgentCompletedCount = 0;
  let carryoverTotal = 0;
  let totalSprintPoints = 0;
  let devAssignedCount = 0;
  let handedOffCount = 0;
  let currentlyHoldingCount = 0;
  let qaAssignedCount = 0;
  const handoffCounts = new Map<string, number>();
  const collabStats = new Map<
    string,
    { interactions: number; qa: number; lead: number; dev: number; mention: number }
  >();

  const bumpCollab = (
    rawEmail: string | null | undefined,
    kind: "qa" | "lead" | "dev" | "mention"
  ) => {
    if (!rawEmail) return;
    const email = rawEmail.trim().toLowerCase();
    if (!email || !email.includes("@") || sameEmail(email, input.userEmail)) {
      return;
    }
    const cur = collabStats.get(email) || {
      interactions: 0,
      qa: 0,
      lead: 0,
      dev: 0,
      mention: 0,
    };
    cur.interactions++;
    cur[kind]++;
    collabStats.set(email, cur);
  };

  for (const t of allTickets) {
    const isDev = sameEmail(t.dev_assignee, input.userEmail);
    const isQa = sameEmail(t.qa_assignee, input.userEmail);
    const isCurrent = sameEmail(t.current_assignee, input.userEmail);

    if (isDev) {
      devAssignedCount++;
      const holder = (t.current_assignee || "").trim().toLowerCase();
      if (holder && !isCurrent) {
        handedOffCount++;
        handoffCounts.set(holder, (handoffCounts.get(holder) || 0) + 1);
      }
    }
    if (isQa) {
      qaAssignedCount++;
    }
    if (isCurrent) {
      currentlyHoldingCount++;
    }

    const seenInTicket = new Set<string>();
    const bumpTicketCollab = (
      rawEmail: string | null | undefined,
      kind: "qa" | "lead" | "dev"
    ) => {
      if (!rawEmail) return;
      const email = rawEmail.trim().toLowerCase();
      if (seenInTicket.has(email)) return;
      seenInTicket.add(email);
      bumpCollab(email, kind);
    };
    bumpTicketCollab(t.qa_assignee, "qa");
    bumpTicketCollab(t.project_manager, "lead");
    bumpTicketCollab(t.dev_assignee, "dev");
    bumpTicketCollab(t.tech_assignee, "dev");
    bumpTicketCollab(t.current_assignee, "lead");
    const status = (t.status || "").toLowerCase();
    const isCompleted =
      status === "completed" ||
      status === "closed" ||
      status === "done" ||
      Boolean(t.completed_on);
    if (isCompleted) {
      completedCount++;
    }
    if (t.custom_is_released === 1) {
      releasedCount++;
    }

    const type = (t.type || "").toLowerCase();
    if (type.includes("bug") || type.includes("issue") || type.includes("fix")) {
      bugCount++;
    } else if (
      type.includes("impl") ||
      type.includes("feat") ||
      type.includes("enhanc")
    ) {
      featureCount++;
    } else {
      otherCount++;
    }

    const priority = (t.priority || "").toLowerCase();
    if (priority === "urgent") {
      urgentCount++;
      if (isCompleted) urgentCompletedCount++;
    } else if (priority === "high") {
      highPriorityCount++;
      if (isCompleted) urgentCompletedCount++;
    }

    carryoverTotal += Number(t.sprint_carryover_count || 0);
    totalSprintPoints += parsePoints(t.sprint_points);

    if (t.creation) {
      const m = new Date(t.creation.replace(" ", "T")).getMonth();
      if (!Number.isNaN(m) && m >= 0 && m < 12) {
        monthCounts[m]++;
      }
    }

    const projLabel = (t.project_name || t.project || "").trim();
    if (projLabel) {
      const entry = projectMap.get(projLabel) || {
        count: 0,
        completedCount: 0,
        devCount: 0,
      };
      entry.count++;
      if (isCompleted) entry.completedCount++;
      if (isDev) entry.devCount++;
      projectMap.set(projLabel, entry);
    }

    const modLabel = (t.module || "").trim();
    if (modLabel) {
      moduleCounts.set(modLabel, (moduleCounts.get(modLabel) || 0) + 1);
    }
  }

  let busiestMonthIdx = 0;
  let busiestMonthCount = 0;
  for (let i = 0; i < 12; i++) {
    if (monthCounts[i] > busiestMonthCount) {
      busiestMonthCount = monthCounts[i];
      busiestMonthIdx = i;
    }
  }

  const totalProjectTickets = [...projectMap.values()].reduce(
    (sum, p) => sum + p.count,
    0
  );

  const topProjectsList = [...projectMap.entries()]
    .sort((a, b) => b[1].count - a[1].count)
    .slice(0, 5)
    .map(([name, entry]) => ({
      name,
      count: entry.count,
      completedCount: entry.completedCount,
      devCount: entry.devCount,
      sharePct:
        totalProjectTickets > 0
          ? Math.round((entry.count / totalProjectTickets) * 100)
          : 0,
    }));

  const topModuleEntry = [...moduleCounts.entries()].sort(
    (a, b) => b[1] - a[1]
  )[0];

  // Comments + ToDos + @mentions
  const hourCounts = new Array<number>(24).fill(0);
  const mentionCounts = new Map<string, number>();
  let nightOwlComments = 0;
  let sampleQuote: string | null = null;

  for (const c of input.comments) {
    if (c.creation) {
      const dt = new Date(c.creation.replace(" ", "T"));
      const h = dt.getHours();
      if (!Number.isNaN(h)) {
        hourCounts[h]++;
        if (h >= 20 || h < 5) {
          nightOwlComments++;
        }
      }
    }

    if (c.content) {
      const mentions = extractMentions(c.content, input.userEmail);
      for (const m of mentions) {
        mentionCounts.set(m, (mentionCounts.get(m) || 0) + 1);
        bumpCollab(m, "mention");
      }
      if (!sampleQuote) {
        const plain = stripHtml(c.content);
        if (plain.length >= 12 && plain.length <= 140 && !plain.startsWith("http")) {
          sampleQuote = plain;
        }
      }
    }
  }

  let peakHour = 14;
  let peakHourMax = -1;
  for (let h = 0; h < 24; h++) {
    if (hourCounts[h] > peakHourMax) {
      peakHourMax = hourCounts[h];
      peakHour = h;
    }
  }

  const topMention = [...mentionCounts.entries()].sort((a, b) => b[1] - a[1])[0];
  const nightOwlRatio =
    input.comments.length > 0 ? nightOwlComments / input.comments.length : 0;

  const todosCompleted = input.todos.filter(
    (td) => (td.status || "").toLowerCase() === "closed"
  ).length;

  // Official Timesheet & Leaves grind metrics
  let attendanceStats: AttendanceStats | null = null;
  if (input.timesheets !== null) {
    let timesheetsCount = 0;
    let totalWorkingHours = 0;
    let longestSheetHours = 0;
    const activeDates = new Set<string>();
    let fallbackDays = 0;

    for (const ts of input.timesheets) {
      if (
        ts.docstatus === 2 ||
        (ts.status || "").toLowerCase() === "cancelled"
      ) {
        continue;
      }
      timesheetsCount++;
      const hrs = Number(ts.total_hours || 0);
      totalWorkingHours += hrs;
      if (hrs > longestSheetHours) {
        longestSheetHours = hrs;
      }

      if (ts.start_date) {
        const startMs = Date.parse(`${ts.start_date}T00:00:00Z`);
        const endMs = ts.end_date
          ? Date.parse(`${ts.end_date}T00:00:00Z`)
          : startMs;
        if (!Number.isNaN(startMs)) {
          const safeEnd = Number.isNaN(endMs) || endMs < startMs ? startMs : endMs;
          const spanDays = Math.min(
            31,
            Math.floor((safeEnd - startMs) / 86_400_000) + 1
          );
          for (let d = 0; d < spanDays; d++) {
            const iso = new Date(startMs + d * 86_400_000)
              .toISOString()
              .slice(0, 10);
            activeDates.add(iso);
          }
        } else {
          fallbackDays++;
        }
      } else {
        fallbackDays++;
      }
    }

    const daysLogged = activeDates.size + fallbackDays;
    const roundedHours = Math.round(totalWorkingHours * 10) / 10;
    const avgHoursPerDay =
      daysLogged > 0 ? Math.round((roundedHours / daysLogged) * 10) / 10 : 0;

    let leaveDaysTaken = 0;
    const leaveTypes = new Map<string, number>();
    for (const l of input.leaves || []) {
      if ((l.status || "").toLowerCase() === "approved") {
        const days = Number(l.total_leave_days || 0);
        leaveDaysTaken += days;
        if (l.leave_type) {
          leaveTypes.set(
            l.leave_type,
            (leaveTypes.get(l.leave_type) || 0) + days
          );
        }
      }
    }
    const topLeave = [...leaveTypes.entries()].sort((a, b) => b[1] - a[1])[0];

    if (timesheetsCount > 0 || leaveDaysTaken > 0) {
      attendanceStats = {
        timesheetsCount,
        daysLogged,
        totalWorkingHours: Math.round(roundedHours),
        longestSheetHours: Math.round(longestSheetHours * 10) / 10,
        avgHoursPerDay,
        leaveDaysTaken,
        topLeaveType: topLeave ? topLeave[0] : null,
      };
    }
  }

  // Pulong (Goals, KPIs, ToDos & Teams)
  const pTodos = input.pulongTodos || [];
  const pGoals = input.pulongGoals || [];
  const pKpis = input.pulongKpis || [];
  const teamNames = new Map<string, string>();
  for (const tm of input.pulongTeams || []) {
    if (tm.name && tm.team_name) {
      teamNames.set(tm.name, tm.team_name);
    }
  }

  let pulongStats: PulongStats | null = null;
  if (pTodos.length + pGoals.length + pKpis.length > 0) {
    const todosCompletedCount = pTodos.filter((t) => t.is_complete === 1).length;
    const todoCompletionRate =
      pTodos.length > 0
        ? Math.round((todosCompletedCount / pTodos.length) * 100)
        : 0;

    const goalsOnTrackOrDone = pGoals.filter((g) => {
      const s = (g.status || "").toLowerCase();
      return (
        s.includes("on track") ||
        s.includes("complete") ||
        s.includes("done") ||
        s.includes("achiev")
      );
    }).length;

    const teamCounts = new Map<string, number>();
    const quartersSet = new Set<string>();
    const recordMeta = (team?: string | null, quarter?: string | null) => {
      if (team) {
        teamCounts.set(team, (teamCounts.get(team) || 0) + 1);
      }
      if (quarter && /^Q[1-4]$/i.test(quarter.trim())) {
        quartersSet.add(quarter.trim().toUpperCase());
      }
    };

    for (const t of pTodos) recordMeta(t.team, t.quarter);
    for (const g of pGoals) recordMeta(g.team, g.quarter);
    for (const k of pKpis) recordMeta(k.team, k.quarter);

    const topTeamId = [...teamCounts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
    const topTeamName = topTeamId
      ? teamNames.get(topTeamId) || topTeamId
      : null;

    pulongStats = {
      todosTotal: pTodos.length,
      todosCompleted: todosCompletedCount,
      todoCompletionRate,
      goalsTotal: pGoals.length,
      goalsOnTrackOrDone,
      kpisOwned: pKpis.length,
      topTeamName,
      topGoalTitle: pGoals[0]?.title?.trim() || null,
      quartersActive: [...quartersSet].sort(),
    };
  }

  // Determine Archetype
  const totalTickets = allTickets.length;
  const bugRatio = totalTickets > 0 ? bugCount / totalTickets : 0;
  let archetypeId: ArchetypeId = "emerald-shipper";

  if (totalTickets >= 4 && bugRatio >= 0.45) {
    archetypeId = "ruby-slayer";
  } else if (nightOwlRatio >= 0.3) {
    archetypeId = "sapphire-owl";
  } else if (totalSprintPoints >= 40 || completedCount >= 25) {
    archetypeId = "gold-legend";
  }

  const empByEmail = new Map<string, RawEmployee>();
  for (const emp of input.collaboratorEmployees || []) {
    if (emp.user_id) {
      empByEmail.set(emp.user_id.trim().toLowerCase(), emp);
    }
  }

  for (const td of input.todos) {
    bumpCollab(td.allocated_to, "mention");
    bumpCollab(td.assigned_by, "lead");
  }

  const collaborators: CollaboratorSummary[] = [...collabStats.entries()]
    .sort((a, b) => b[1].interactions - a[1].interactions)
    .slice(0, 5)
    .map(([email, stat]) => {
      const emp = empByEmail.get(email);
      const roleHint =
        stat.qa >= stat.lead && stat.qa >= stat.dev && stat.qa > 0
          ? "QA & reviews"
          : stat.lead >= stat.dev && stat.lead > 0
          ? "Project lead"
          : stat.dev > 0
          ? "Dev partner"
          : "Collaborator";
      return {
        email,
        name: emp?.employee_name || formatCollaboratorName(email),
        avatarUrl: toAvatarUrl(emp?.image),
        interactions: stat.interactions,
        roleHint,
      };
    });

  const topHandoff = [...handoffCounts.entries()].sort((a, b) => b[1] - a[1])[0];

  const reportBase: WrappedReport = {
    year: input.year,
    isDemo: Boolean(input.isDemo),
    userEmail: input.userEmail,
    displayName: deriveDisplayName(input.userEmail, input.employee),
    avatarUrl: toAvatarUrl(input.employee?.image),
    department: input.employee?.department || null,
    joinedDate: input.employee?.date_of_joining || null,
    tickets: {
      totalTickets,
      sprintBacklogsCount: input.sprintBacklogs.length,
      sprintArchiveCount: uniqueArchived.length,
      livroTasksCount: input.livroTasks.length,
      completedCount,
      releasedCount,
      bugCount,
      featureCount,
      otherCount,
      highPriorityCount,
      urgentCount,
      urgentCompletedCount,
      carryoverTotal,
      totalSprintPoints: Math.round(totalSprintPoints),
      busiestMonth: MONTH_NAMES[busiestMonthIdx],
      busiestMonthCount,
      devAssignedCount,
      handedOffCount,
      currentlyHoldingCount,
      qaAssignedCount,
      topHandoffPartner: topHandoff
        ? formatCollaboratorName(topHandoff[0])
        : null,
      topHandoffCount: topHandoff ? topHandoff[1] : 0,
    },
    projects: {
      topProject: topProjectsList[0]?.name || "Research & Development",
      topProjectCount: topProjectsList[0]?.count || 0,
      topModule: topModuleEntry?.[0] || "Core Platform",
      topModuleCount: topModuleEntry?.[1] || 0,
      distinctProjects: projectMap.size,
      topProjectsList,
    },
    comments: {
      totalComments: input.comments.length,
      totalTodosAssigned: input.todos.length,
      todosCompleted,
      topCollaborator: topMention ? formatCollaboratorName(topMention[0]) : null,
      topCollaboratorCount: topMention ? topMention[1] : 0,
      collaboratorsCount: mentionCounts.size,
      peakHour,
      peakHourLabel: formatHour(peakHour),
      nightOwlRatio,
      sampleQuote,
    },
    collaborators,
    attendance: attendanceStats,
    pulong: pulongStats,
    comparison: null,
    archetype: ARCHETYPES[archetypeId],
  };

  if (input.previousReport) {
    reportBase.comparison = buildYearComparison(reportBase, input.previousReport);
  }

  return reportBase;
}

export async function fetchAndBuildWrapped(
  sid: string,
  userEmail: string,
  year: number,
  onProgress?: (event: WrappedProgressEvent) => void
): Promise<WrappedReport> {
  const start = `${year}-01-01 00:00:00`;
  const end = `${year}-12-31 23:59:59`;

  const track = async <T>(
    step: WrappedProgressEvent["step"],
    label: string,
    promise: Promise<T[]>,
    formatDone?: (rows: T[]) => { detail: string; count?: number }
  ): Promise<T[]> => {
    onProgress?.({ step, label, status: "loading", detail: "Querying erp.livro.systems..." });
    try {
      const rows = await promise;
      const done = formatDone
        ? formatDone(rows)
        : { detail: `${rows.length} found`, count: rows.length };
      onProgress?.({
        step,
        label,
        status: "done",
        detail: done.detail,
        count: done.count,
      });
      return rows;
    } catch {
      onProgress?.({
        step,
        label,
        status: "skipped",
        detail: "Restricted or unavailable",
      });
      return [];
    }
  };

  const [
    employeeList,
    sprintBacklogs,
    sprintArchive,
    livroTasks,
    comments,
    todos,
  ] = await Promise.all([
      track(
        "employee",
        "Employee Profile",
        frappeGetList<RawEmployee>(
          "Employee",
          {
            fields: [
              "name",
              "employee_name",
              "first_name",
              "department",
              "date_of_joining",
              "image",
              "user_id",
            ],
            filters: [["user_id", "=", userEmail]],
            limit_page_length: 1,
          },
          sid
        ),
        (rows) => ({
          detail: rows[0]?.employee_name || userEmail,
          count: rows.length,
        })
      ),

      track(
        "sprint_backlogs",
        "Sprint Backlogs",
        frappeGetList<RawTicket>(
          "Sprint Backlogs",
          {
            fields: [
              "name",
              "owner",
              "creation",
              "modified",
              "dev_assignee",
              "qa_assignee",
              "tech_assignee",
              "current_assignee",
              "project_manager",
              "status",
              "priority",
              "type",
              "project",
              "project_name",
              "module",
              "sprint_points",
              "completed_on",
              "sprint_carryover_count",
              "custom_is_released",
            ],
            filters: [["creation", "between", [start, end]]],
            or_filters: [
              ["dev_assignee", "=", userEmail],
              ["qa_assignee", "=", userEmail],
              ["tech_assignee", "=", userEmail],
              ["current_assignee", "=", userEmail],
            ],
            limit_page_length: 500,
            order_by: "creation desc",
          },
          sid
        )
      ),

      track(
        "sprint_archive",
        "Sprint Archive",
        frappeGetList<RawTicket>(
          "Sprint Archive",
          {
            fields: [
              "name",
              "owner",
              "creation",
              "modified",
              "dev_assignee",
              "qa_assignee",
              "tech_assignee",
              "current_assignee",
              "project_manager",
              "status",
              "priority",
              "type",
              "project",
              "project_name",
              "module",
              "sprint_points",
              "completed_on",
              "related_doctype",
              "related_document",
            ],
            filters: [["creation", "between", [start, end]]],
            or_filters: [
              ["dev_assignee", "=", userEmail],
              ["qa_assignee", "=", userEmail],
              ["tech_assignee", "=", userEmail],
              ["current_assignee", "=", userEmail],
            ],
            limit_page_length: 500,
            order_by: "creation desc",
          },
          sid
        )
      ),

      track(
        "livro_tasks",
        "Livro Tasks",
        frappeGetList<RawTicket>(
          "Livro Task",
          {
            fields: [
              "name",
              "owner",
              "creation",
              "modified",
              "dev_assignee",
              "qa_assignee",
              "current_assignee",
              "project_manager",
              "status",
              "priority",
              "type",
              "project",
              "project_name",
              "module",
              "sprint_points",
              "completed_on",
            ],
            filters: [["creation", "between", [start, end]]],
            or_filters: [
              ["dev_assignee", "=", userEmail],
              ["qa_assignee", "=", userEmail],
              ["current_assignee", "=", userEmail],
            ],
            limit_page_length: 500,
            order_by: "creation desc",
          },
          sid
        )
      ),

      track(
        "comments",
        "Comments & @Mentions",
        frappeGetList<RawComment>(
          "Comment",
          {
            fields: [
              "name",
              "creation",
              "comment_email",
              "comment_by",
              "comment_type",
              "reference_doctype",
              "reference_name",
              "content",
            ],
            filters: [
              ["comment_email", "=", userEmail],
              ["comment_type", "=", "Comment"],
              ["creation", "between", [start, end]],
            ],
            limit_page_length: 500,
            order_by: "creation desc",
          },
          sid
        )
      ),

      track(
        "todos",
        "ToDos",
        frappeGetList<RawToDo>(
          "ToDo",
          {
            fields: ["name", "creation", "status", "allocated_to", "assigned_by"],
            filters: [["creation", "between", [start, end]]],
            or_filters: [
              ["allocated_to", "=", userEmail],
              ["assigned_by", "=", userEmail],
            ],
            limit_page_length: 500,
          },
          sid
        )
      ),
    ]);

  onProgress?.({
    step: "pulong",
    label: "Pulong Goals & ToDos",
    status: "loading",
    detail: "Fetching Pulong ToDos, Goals & KPIs...",
  });

  const [pulongTodos, pulongGoals, pulongKpis, pulongTeams] = await Promise.all([
    frappeGetList<RawPulongToDo>(
      "Pulong ToDo",
      {
        fields: [
          "name",
          "title",
          "team",
          "owner_user",
          "year",
          "quarter",
          "is_complete",
        ],
        filters: [
          ["owner_user", "=", userEmail],
          ["year", "=", year],
        ],
        limit_page_length: 500,
      },
      sid
    ).catch(() => [] as RawPulongToDo[]),
    frappeGetList<RawPulongGoal>(
      "Pulong Goal",
      {
        fields: ["name", "title", "team", "owner_user", "year", "quarter", "status"],
        filters: [
          ["owner_user", "=", userEmail],
          ["year", "=", year],
        ],
        limit_page_length: 200,
      },
      sid
    ).catch(() => [] as RawPulongGoal[]),
    frappeGetList<RawPulongKpi>(
      "Pulong KPI",
      {
        fields: ["name", "title", "team", "owner_user", "year", "quarter"],
        filters: [
          ["owner_user", "=", userEmail],
          ["year", "=", year],
        ],
        limit_page_length: 200,
      },
      sid
    ).catch(() => [] as RawPulongKpi[]),
    frappeGetList<RawPulongTeam>(
      "Pulong Team",
      {
        fields: ["name", "team_name"],
        limit_page_length: 100,
      },
      sid
    ).catch(() => [] as RawPulongTeam[]),
  ]);

  const pulongCount =
    pulongTodos.length + pulongGoals.length + pulongKpis.length;
  onProgress?.({
    step: "pulong",
    label: "Pulong Goals & ToDos",
    status: pulongCount > 0 ? "done" : "skipped",
    detail:
      pulongCount > 0
        ? `${pulongTodos.length} ToDos, ${pulongGoals.length} Goals, ${pulongKpis.length} KPIs`
        : "No Pulong records",
    count: pulongCount,
  });

  const employee = employeeList[0] ?? null;
  let timesheets: RawTimesheet[] | null = null;
  let leaves: RawLeaveApplication[] | null = null;

  onProgress?.({
    step: "timesheets",
    label: "Timesheets & Leaves",
    status: "loading",
    detail: "Fetching official grind logs...",
  });

  try {
    const tsFilters: unknown[] = [
      ["start_date", "between", [`${year}-01-01`, `${year}-12-31`]],
      ["docstatus", "!=", 2],
    ];
    if (!employee?.name) {
      tsFilters.push(["owner", "=", userEmail]);
    }

    const [ts, lv] = await Promise.all([
      frappeGetList<RawTimesheet>(
        "Timesheet",
        {
          fields: [
            "name",
            "owner",
            "employee",
            "start_date",
            "end_date",
            "total_hours",
            "total_billable_hours",
            "parent_project",
            "status",
            "docstatus",
          ],
          filters: tsFilters,
          ...(employee?.name
            ? {
                or_filters: [
                  ["employee", "=", employee.name],
                  ["owner", "=", userEmail],
                ],
              }
            : {}),
          limit_page_length: 500,
          order_by: "start_date desc",
        },
        sid
      ),
      employee?.name
        ? frappeGetList<RawLeaveApplication>(
            "Leave Application",
            {
              fields: ["name", "total_leave_days", "leave_type", "status"],
              filters: [
                ["employee", "=", employee.name],
                ["from_date", "between", [`${year}-01-01`, `${year}-12-31`]],
                ["docstatus", "=", 1],
              ],
              limit_page_length: 200,
            },
            sid
          ).catch(() => [] as RawLeaveApplication[])
        : Promise.resolve([] as RawLeaveApplication[]),
    ]);

    timesheets = ts;
    leaves = lv;
    const totalHrs = Math.round(
      ts.reduce((sum, row) => sum + Number(row.total_hours || 0), 0)
    );
    onProgress?.({
      step: "timesheets",
      label: "Timesheets & Leaves",
      status: "done",
      detail: `${ts.length} sheets, ${totalHrs}h`,
      count: ts.length,
    });
  } catch {
    timesheets = null;
    leaves = null;
    onProgress?.({
      step: "timesheets",
      label: "Timesheets & Leaves",
      status: "skipped",
      detail: "Timesheet access restricted",
    });
  }

  const prevYear = year - 1;
  const prevStart = `${prevYear}-01-01 00:00:00`;
  const prevEnd = `${prevYear}-12-31 23:59:59`;

  onProgress?.({
    step: "prev_year",
    label: `${prevYear} Comparison`,
    status: "loading",
    detail: `Fetching ${prevYear} baseline...`,
  });

  const [
    prevBacklogs,
    prevArchive,
    prevTasks,
    prevComments,
    prevTimesheets,
    prevPulongTodos,
  ] = await Promise.all([
    frappeGetList<RawTicket>(
      "Sprint Backlogs",
      {
        fields: [
          "name",
          "dev_assignee",
          "qa_assignee",
          "tech_assignee",
          "current_assignee",
          "status",
          "type",
          "project",
          "project_name",
          "sprint_points",
          "completed_on",
        ],
        filters: [["creation", "between", [prevStart, prevEnd]]],
        or_filters: [
          ["dev_assignee", "=", userEmail],
          ["qa_assignee", "=", userEmail],
          ["tech_assignee", "=", userEmail],
          ["current_assignee", "=", userEmail],
        ],
        limit_page_length: 500,
      },
      sid
    ).catch(() => [] as RawTicket[]),
    frappeGetList<RawTicket>(
      "Sprint Archive",
      {
        fields: [
          "name",
          "dev_assignee",
          "qa_assignee",
          "tech_assignee",
          "current_assignee",
          "status",
          "type",
          "project",
          "project_name",
          "sprint_points",
          "completed_on",
          "related_document",
        ],
        filters: [["creation", "between", [prevStart, prevEnd]]],
        or_filters: [
          ["dev_assignee", "=", userEmail],
          ["qa_assignee", "=", userEmail],
          ["tech_assignee", "=", userEmail],
          ["current_assignee", "=", userEmail],
        ],
        limit_page_length: 500,
      },
      sid
    ).catch(() => [] as RawTicket[]),
    frappeGetList<RawTicket>(
      "Livro Task",
      {
        fields: [
          "name",
          "dev_assignee",
          "qa_assignee",
          "current_assignee",
          "status",
          "type",
          "project",
          "project_name",
          "sprint_points",
          "completed_on",
        ],
        filters: [["creation", "between", [prevStart, prevEnd]]],
        or_filters: [
          ["dev_assignee", "=", userEmail],
          ["qa_assignee", "=", userEmail],
          ["current_assignee", "=", userEmail],
        ],
        limit_page_length: 500,
      },
      sid
    ).catch(() => [] as RawTicket[]),
    frappeGetList<RawComment>(
      "Comment",
      {
        fields: ["name", "creation"],
        filters: [
          ["comment_email", "=", userEmail],
          ["comment_type", "=", "Comment"],
          ["creation", "between", [prevStart, prevEnd]],
        ],
        limit_page_length: 500,
      },
      sid
    ).catch(() => [] as RawComment[]),
    frappeGetList<RawTimesheet>(
      "Timesheet",
      {
        fields: ["name", "start_date", "end_date", "total_hours", "status", "docstatus"],
        filters: [
          ["start_date", "between", [`${prevYear}-01-01`, `${prevYear}-12-31`]],
          ["docstatus", "!=", 2],
          ...(employee?.name ? [] : [["owner", "=", userEmail]]),
        ],
        ...(employee?.name
          ? {
              or_filters: [
                ["employee", "=", employee.name],
                ["owner", "=", userEmail],
              ],
            }
          : {}),
        limit_page_length: 500,
      },
      sid
    ).catch(() => [] as RawTimesheet[]),
    frappeGetList<RawPulongToDo>(
      "Pulong ToDo",
      {
        fields: ["name", "is_complete", "team", "quarter"],
        filters: [
          ["owner_user", "=", userEmail],
          ["year", "=", prevYear],
        ],
        limit_page_length: 500,
      },
      sid
    ).catch(() => [] as RawPulongToDo[]),
  ]);

  const previousReport = buildWrappedReport({
    year: prevYear,
    isDemo: false,
    userEmail,
    employee,
    sprintBacklogs: prevBacklogs,
    sprintArchive: prevArchive,
    livroTasks: prevTasks,
    comments: prevComments,
    todos: [],
    timesheets: prevTimesheets,
    leaves: [],
    pulongTodos: prevPulongTodos,
    pulongTeams,
  });

  const prevTotal =
    previousReport.tickets.totalTickets +
    previousReport.comments.totalComments +
    (previousReport.pulong?.todosTotal ?? 0);

  onProgress?.({
    step: "prev_year",
    label: `${prevYear} Comparison`,
    status: prevTotal > 0 ? "done" : "skipped",
    detail: prevTotal > 0 ? `${previousReport.tickets.totalTickets} tickets` : `No ${prevYear} records`,
    count: prevTotal,
  });

  onProgress?.({
    step: "compile",
    label: "Archetype & Story",
    status: "loading",
    detail: "Computing stats & 3D gem...",
  });

  // Resolve collaborator Employee profiles (avatars & full names)
  const collaboratorEmailCounts = new Map<string, number>();
  const addEmailCandidate = (raw?: string | null) => {
    if (!raw) return;
    const email = raw.trim().toLowerCase();
    if (email && email.includes("@") && !sameEmail(email, userEmail)) {
      collaboratorEmailCounts.set(
        email,
        (collaboratorEmailCounts.get(email) || 0) + 1
      );
    }
  };
  for (const t of [...sprintBacklogs, ...sprintArchive, ...livroTasks]) {
    addEmailCandidate(t.qa_assignee);
    addEmailCandidate(t.project_manager);
    addEmailCandidate(t.dev_assignee);
    addEmailCandidate(t.tech_assignee);
    addEmailCandidate(t.current_assignee);
  }
  for (const c of comments) {
    if (c.content) {
      for (const m of extractMentions(c.content, userEmail)) {
        addEmailCandidate(m);
      }
    }
  }
  for (const td of todos) {
    addEmailCandidate(td.allocated_to);
    addEmailCandidate(td.assigned_by);
  }
  const topCollabEmails = [...collaboratorEmailCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([e]) => e);

  const collaboratorEmployees =
    topCollabEmails.length > 0
      ? await frappeGetList<RawEmployee>(
          "Employee",
          {
            fields: ["name", "user_id", "employee_name", "image"],
            filters: [["user_id", "in", topCollabEmails]],
            limit_page_length: 20,
          },
          sid
        ).catch(() => [] as RawEmployee[])
      : [];

  const report = buildWrappedReport({
    year,
    isDemo: false,
    userEmail,
    employee,
    sprintBacklogs,
    sprintArchive,
    livroTasks,
    comments,
    todos,
    timesheets,
    leaves,
    pulongTodos,
    pulongGoals,
    pulongKpis,
    pulongTeams,
    collaboratorEmployees,
    previousReport,
  });

  onProgress?.({
    step: "compile",
    label: "Archetype & Story",
    status: "done",
    detail: report.archetype.title,
  });

  return report;
}
