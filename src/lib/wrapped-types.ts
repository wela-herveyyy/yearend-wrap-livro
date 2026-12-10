export type ArchetypeId =
  | "ruby-slayer"
  | "emerald-shipper"
  | "sapphire-owl"
  | "gold-legend";

export interface ArchetypeInfo {
  id: ArchetypeId;
  title: string;
  tagline: string;
  badgeText: string;
  accentHex: string;
  gemSprite: string;
}

export interface TicketStats {
  totalTickets: number;
  sprintBacklogsCount: number;
  sprintArchiveCount: number;
  livroTasksCount: number;
  completedCount: number;
  releasedCount: number;
  bugCount: number;
  featureCount: number;
  otherCount: number;
  highPriorityCount: number;
  urgentCount: number;
  urgentCompletedCount: number;
  carryoverTotal: number;
  totalSprintPoints: number;
  busiestMonth: string;
  busiestMonthCount: number;
  devAssignedCount: number;
  handedOffCount: number;
  currentlyHoldingCount: number;
  qaAssignedCount: number;
  topHandoffPartner: string | null;
  topHandoffCount: number;
}

export interface ProjectInvolvement {
  name: string;
  count: number;
  completedCount: number;
  devCount: number;
  sharePct: number;
}

export interface ProjectStats {
  topProject: string;
  topProjectCount: number;
  topModule: string;
  topModuleCount: number;
  distinctProjects: number;
  topProjectsList: ProjectInvolvement[];
}

export interface CommentStats {
  totalComments: number;
  totalTodosAssigned: number;
  todosCompleted: number;
  topCollaborator: string | null;
  topCollaboratorCount: number;
  collaboratorsCount: number;
  peakHour: number; // 0..23
  peakHourLabel: string;
  nightOwlRatio: number; // 0..1 (20:00-05:00)
  sampleQuote: string | null;
}

export interface AttendanceStats {
  timesheetsCount: number;
  daysLogged: number;
  totalWorkingHours: number;
  longestSheetHours: number;
  avgHoursPerDay: number;
  leaveDaysTaken: number;
  topLeaveType: string | null;
}

export interface PulongStats {
  todosTotal: number;
  todosCompleted: number;
  todoCompletionRate: number;
  goalsTotal: number;
  goalsOnTrackOrDone: number;
  kpisOwned: number;
  topTeamName: string | null;
  topGoalTitle: string | null;
  quartersActive: string[];
}

export interface YearComparison {
  previousYear: number;
  hasPreviousData: boolean;
  ticketsPrev: number;
  ticketsDelta: number;
  ticketsDeltaPct: number | null;
  completedPrev: number;
  completedDelta: number;
  sprintPointsPrev: number;
  sprintPointsDelta: number;
  commentsPrev: number;
  commentsDelta: number;
  grindHoursPrev: number;
  grindHoursDelta: number;
  pulongTodosDonePrev: number;
  pulongTodosDelta: number;
  prevTopProject: string | null;
  prevArchetypeTitle: string | null;
}

export interface CollaboratorSummary {
  email: string;
  name: string;
  avatarUrl: string | null;
  interactions: number;
  roleHint: string;
}

export interface WrappedReport {
  year: number;
  isDemo: boolean;
  userEmail: string;
  displayName: string;
  avatarUrl: string | null;
  department: string | null;
  joinedDate: string | null;
  tickets: TicketStats;
  projects: ProjectStats;
  comments: CommentStats;
  collaborators: CollaboratorSummary[];
  attendance: AttendanceStats | null;
  pulong: PulongStats | null;
  comparison: YearComparison | null;
  archetype: ArchetypeInfo;
}

export type WrappedStepId =
  | "session"
  | "employee"
  | "sprint_backlogs"
  | "sprint_archive"
  | "livro_tasks"
  | "comments"
  | "todos"
  | "pulong"
  | "timesheets"
  | "prev_year"
  | "compile";

export type WrappedStepStatus = "pending" | "loading" | "done" | "skipped";

export interface WrappedProgressEvent {
  step: WrappedStepId;
  label: string;
  status: WrappedStepStatus;
  detail?: string;
  count?: number;
}
