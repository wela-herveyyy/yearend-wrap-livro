import assert from "node:assert/strict";
import {
  buildWrappedReport,
  buildYearComparison,
} from "../src/lib/wrapped-aggregator";

// Case 1: Full activity with @mentions, bugs, night-owl comments, and attendance
const fullReport = buildWrappedReport({
  year: 2026,
  userEmail: "hervey.geralph@livro.systems",
  employee: {
    name: "EMP/00259",
    employee_name: "Hervey Geralph Mapano",
    department: "Product Dev - LSI",
    date_of_joining: "2025-04-01",
    image: "/private/files/HERVEY MAPANO 01.JPG",
  },
  sprintBacklogs: [
    {
      name: "SPB-00916",
      creation: "2026-06-16 09:39:15",
      dev_assignee: "hervey.geralph@livro.systems",
      qa_assignee: "cllamis@livro.systems",
      current_assignee: "denesse@livro.systems",
      status: "Completed",
      priority: "Urgent",
      type: "Bugs/Issues",
      project_name: "Research & Development",
      module: "RND",
      sprint_points: "3 Medium",
      sprint_carryover_count: 1,
      custom_is_released: 1,
    },
    {
      name: "SPB-00920",
      creation: "2026-06-20 11:10:00",
      dev_assignee: "hervey.geralph@livro.systems",
      current_assignee: "denesse@livro.systems",
      status: "Closed",
      type: "Bugs/Issues",
      project_name: "Research & Development",
      module: "RND",
      sprint_points: "5 Heavy",
      sprint_carryover_count: 0,
      custom_is_released: 1,
    },
    {
      name: "SPB-00931",
      creation: "2026-09-04 14:20:00",
      dev_assignee: "hervey.geralph@livro.systems",
      current_assignee: "hervey.geralph@livro.systems",
      status: "Open",
      type: "Implementation",
      project_name: "Silid LMS v4",
      module: "Core",
      sprint_points: "2 Simple",
      sprint_carryover_count: 2,
      custom_is_released: 0,
    },
    {
      name: "SPB-00945",
      creation: "2026-09-10 15:00:00",
      dev_assignee: "hervey.geralph@livro.systems",
      current_assignee: "cllamis@livro.systems",
      status: "Completed",
      type: "Bugs/Issues",
      project_name: "Silid LMS v4",
      module: "RND",
      sprint_points: "5 Heavy",
      sprint_carryover_count: 0,
      custom_is_released: 1,
    },
  ],
  livroTasks: [
    {
      name: "LT-2026-00101",
      creation: "2026-09-12 09:00:00",
      qa_assignee: "hervey.geralph@livro.systems",
      current_assignee: "hervey.geralph@livro.systems",
      status: "Completed",
      type: "Implementation",
      project_name: "Silid LMS v4",
      module: "Core",
      sprint_points: "2 Simple",
    },
  ],
  sprintArchive: [
    {
      name: "SA00010",
      creation: "2026-09-14 10:00:00",
      dev_assignee: "hervey.geralph@livro.systems",
      qa_assignee: "cllamis@livro.systems",
      current_assignee: "denesse@livro.systems",
      status: "Completed",
      priority: "Urgent",
      type: "Bugs/Issues",
      project_name: "Silid LMS v4",
      module: "RND",
      sprint_points: "3",
    },
    {
      name: "SA00011",
      creation: "2026-09-13 10:00:00",
      dev_assignee: "hervey.geralph@livro.systems",
      current_assignee: "denesse@livro.systems",
      status: "Completed",
      type: "Implementation",
      project_name: "Silid LMS v4",
      related_doctype: "Livro Task",
      related_document: "LT-2026-00101",
      sprint_points: "2",
    },
  ],
  comments: [
    {
      name: "c1",
      creation: "2026-06-16 22:15:00",
      content:
        '<div class="ql-editor"><p>PR ready for review <span class="mention" data-id="gcailing@livro.systems">@Gwyneth</span></p></div>',
    },
    {
      name: "c2",
      creation: "2026-06-17 22:45:00",
      content:
        '<div class="ql-editor"><p>Updated staging <span class="mention" data-id="gcailing@livro.systems">@Gwyneth</span> and <span class="mention" data-id="hervey.geralph@livro.systems">@Self</span></p></div>',
    },
  ],
  todos: [
    { name: "t1", status: "Closed" },
    { name: "t2", status: "Open" },
  ],
  timesheets: [
    {
      name: "TS-00031",
      start_date: "2026-08-26",
      end_date: "2026-08-29",
      total_hours: 32,
      status: "Submitted",
      docstatus: 1,
    },
    {
      name: "TS-00032",
      start_date: "2026-09-01",
      end_date: "2026-09-01",
      total_hours: 8,
      status: "Draft",
      docstatus: 0,
    },
    {
      name: "TS-00033-CANCEL",
      start_date: "2026-09-02",
      end_date: "2026-09-02",
      total_hours: 8,
      status: "Cancelled",
      docstatus: 2,
    },
  ],
  leaves: [
    {
      name: "lv1",
      total_leave_days: 1,
      leave_type: "Vacation Leave",
      status: "Approved",
    },
  ],
  pulongTodos: [
    { name: "ptd1", team: "PT-00002", quarter: "Q1", is_complete: 1 },
    { name: "ptd2", team: "PT-00002", quarter: "Q2", is_complete: 1 },
    { name: "ptd3", team: "PT-00002", quarter: "Q3", is_complete: 0 },
  ],
  pulongGoals: [
    {
      name: "pg1",
      title: "Ship Silid Uploader",
      team: "PT-00002",
      quarter: "Q2",
      status: "On Track",
    },
  ],
  pulongKpis: [
    { name: "pk1", title: "Zero Sev-1 Bugs", team: "PT-00002", quarter: "Q3" },
  ],
  pulongTeams: [{ name: "PT-00002", team_name: "R&D x HR/Accounting" }],
  collaboratorEmployees: [
    {
      name: "EMP/00101",
      user_id: "denesse@livro.systems",
      employee_name: "Denesse Lead",
      image: "/files/denesse.jpg",
    },
  ],
});

assert.equal(
  fullReport.avatarUrl,
  "/api/avatar?path=%2Fprivate%2Ffiles%2FHERVEY%20MAPANO%2001.JPG"
);
assert.equal(fullReport.tickets.urgentCount, 2);
assert.equal(fullReport.tickets.urgentCompletedCount, 2);
assert.ok(fullReport.collaborators.length >= 2);
const denesseCollab = fullReport.collaborators.find(
  (c) => c.email === "denesse@livro.systems"
);
assert.equal(denesseCollab?.name, "Denesse Lead");
assert.equal(
  denesseCollab?.avatarUrl,
  "/api/avatar?path=%2Ffiles%2Fdenesse.jpg"
);
assert.equal(fullReport.tickets.totalTickets, 6);
assert.equal(fullReport.tickets.sprintArchiveCount, 1);
assert.equal(fullReport.tickets.completedCount, 5);
assert.equal(fullReport.tickets.releasedCount, 3);
assert.equal(fullReport.tickets.bugCount, 4);
assert.equal(fullReport.tickets.featureCount, 2);
assert.equal(fullReport.tickets.totalSprintPoints, 20);
assert.equal(fullReport.tickets.carryoverTotal, 3);
assert.equal(fullReport.tickets.busiestMonth, "September");
assert.equal(fullReport.tickets.devAssignedCount, 5);
assert.equal(fullReport.tickets.handedOffCount, 4);
assert.equal(fullReport.tickets.currentlyHoldingCount, 2);
assert.equal(fullReport.tickets.qaAssignedCount, 1);
assert.equal(fullReport.tickets.topHandoffPartner, "Denesse");
assert.equal(fullReport.tickets.topHandoffCount, 3);
assert.equal(fullReport.projects.topProject, "Silid LMS v4");
assert.equal(fullReport.projects.topProjectsList.length, 2);
assert.deepEqual(fullReport.projects.topProjectsList[0], {
  name: "Silid LMS v4",
  count: 4,
  completedCount: 3,
  devCount: 3,
  sharePct: 67,
});
assert.deepEqual(fullReport.projects.topProjectsList[1], {
  name: "Research & Development",
  count: 2,
  completedCount: 2,
  devCount: 2,
  sharePct: 33,
});
assert.equal(fullReport.comments.topCollaborator, "Gcailing");
assert.equal(fullReport.comments.topCollaboratorCount, 2);
assert.equal(fullReport.comments.peakHour, 22);
assert.equal(fullReport.comments.peakHourLabel, "10:00 PM");
assert.equal(fullReport.attendance?.timesheetsCount, 2);
assert.equal(fullReport.attendance?.daysLogged, 5);
assert.equal(fullReport.attendance?.totalWorkingHours, 40);
assert.equal(fullReport.attendance?.longestSheetHours, 32);
assert.equal(fullReport.attendance?.avgHoursPerDay, 8);
assert.equal(fullReport.attendance?.leaveDaysTaken, 1);
assert.deepEqual(fullReport.pulong, {
  todosTotal: 3,
  todosCompleted: 2,
  todoCompletionRate: 67,
  goalsTotal: 1,
  goalsOnTrackOrDone: 1,
  kpisOwned: 1,
  topTeamName: "R&D x HR/Accounting",
  topGoalTitle: "Ship Silid Uploader",
  quartersActive: ["Q1", "Q2", "Q3"],
});
assert.equal(fullReport.archetype.id, "ruby-slayer");

// Case 2: Restricted HR permissions (timesheets = null) & empty activity
const restrictedReport = buildWrappedReport({
  year: 2026,
  userEmail: "new.dev@livro.systems",
  employee: null,
  sprintBacklogs: [],
  livroTasks: [],
  comments: [],
  todos: [],
  timesheets: null,
  leaves: null,
});

assert.equal(restrictedReport.displayName, "New Dev");
assert.equal(restrictedReport.attendance, null);
assert.equal(restrictedReport.pulong, null);
assert.equal(restrictedReport.comparison, null);
assert.equal(restrictedReport.tickets.totalTickets, 0);
assert.equal(restrictedReport.archetype.id, "emerald-shipper");

// Case 3: Year-over-Year comparison (2025 vs 2026)
const prev2025 = buildWrappedReport({
  year: 2025,
  userEmail: "hervey.geralph@livro.systems",
  employee: fullReport.department
    ? { name: "EMP/00259", department: fullReport.department }
    : null,
  sprintBacklogs: [
    {
      name: "SPB-00500",
      creation: "2025-07-10 10:00:00",
      dev_assignee: "hervey.geralph@livro.systems",
      status: "Completed",
      type: "Implementation",
      project_name: "Core Frappe 15",
      sprint_points: "8",
    },
  ],
  livroTasks: [],
  comments: [{ name: "c2025", creation: "2025-07-10 15:00:00" }],
  todos: [],
  timesheets: [
    {
      name: "TS-2025-1",
      start_date: "2025-07-10",
      end_date: "2025-07-11",
      total_hours: 16,
      docstatus: 1,
    },
  ],
  leaves: [],
  pulongTodos: [{ name: "ptd-25", is_complete: 1 }],
});

const cmp = buildYearComparison(fullReport, prev2025);
assert.equal(cmp.previousYear, 2025);
assert.equal(cmp.hasPreviousData, true);
assert.equal(cmp.ticketsPrev, 1);
assert.equal(cmp.ticketsDelta, 5);
assert.equal(cmp.ticketsDeltaPct, 500);
assert.equal(cmp.grindHoursPrev, 16);
assert.equal(cmp.grindHoursDelta, 24);
assert.equal(cmp.pulongTodosDonePrev, 1);
assert.equal(cmp.pulongTodosDelta, 1);
assert.equal(cmp.prevTopProject, "Core Frappe 15");

const emptyCmp = buildYearComparison(fullReport, restrictedReport);
assert.equal(emptyCmp.hasPreviousData, false);

console.log("All Livro Wrapped aggregator assertions passed!");
