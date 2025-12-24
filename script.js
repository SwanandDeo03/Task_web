// ============================================
// TaskFlow - Office Task Manager (Vanilla JS)
// ============================================
//
// Features:
// - Task creation (modal form) with validation
// - Auto-generated unique Task IDs
// - List view with modern task cards
// - Calendar view (month grid) with task indicators
// - Status toggle (Incomplete / Done)
// - Edit & delete tasks
// - Filters: status + date
// - LocalStorage persistence
// - Export to CSV and PDF
// - Optional bonus: dark/light theme toggle
//
// Data model for a single task:
// {
//   id: string,          // Auto-generated ID
//   title: string,
//   description: string,
//   steps: string,       // Multi-line
//   date: string,        // YYYY-MM-DD
//   status: "incomplete" | "completed",
//   createdAt: string    // ISO timestamp
// }

// ------------------------------
// DOM ELEMENTS
// ------------------------------

// Header / theme
const currentDateLabel = document.getElementById("currentDateLabel");

// Sidebar filters & stats
const statusFilterAllBtn = document.getElementById("statusFilterAll");
const statusFilterIncompleteBtn = document.getElementById("statusFilterIncomplete");
const statusFilterCompletedBtn = document.getElementById("statusFilterCompleted");
const listDateFilterInput = document.getElementById("listDateFilter");
const clearListDateFilterBtn = document.getElementById("clearListDateFilterBtn");
const totalTasksCountEl = document.getElementById("totalTasksCount");
const completedTasksCountEl = document.getElementById("completedTasksCount");
const incompleteTasksCountEl = document.getElementById("incompleteTasksCount");

// Export buttons
const exportCsvBtn = document.getElementById("exportCsvBtn");
const exportPdfBtn = document.getElementById("exportPdfBtn");

// View switch
const listViewTab = document.getElementById("listViewTab");
const calendarViewTab = document.getElementById("calendarViewTab");
const listViewSection = document.getElementById("listView");
const calendarViewSection = document.getElementById("calendarView");

// List view
const taskListContainer = document.getElementById("taskListContainer");
const listEmptyState = document.getElementById("listEmptyState");

// Calendar view
const calendarMonthLabel = document.getElementById("calendarMonthLabel");
const prevMonthBtn = document.getElementById("prevMonthBtn");
const nextMonthBtn = document.getElementById("nextMonthBtn");
const goToTodayBtn = document.getElementById("goToTodayBtn");
const calendarDaysContainer = document.getElementById("calendarDays");
const selectedDateLabel = document.getElementById("selectedDateLabel");
const selectedDateCountBadge = document.getElementById("selectedDateCountBadge");
const calendarTasksList = document.getElementById("calendarTasksList");
const calendarEmptyState = document.getElementById("calendarEmptyState");

// Modal & form
const taskModalOverlay = document.getElementById("taskModalOverlay");
const openTaskModalBtn = document.getElementById("openTaskModalBtn");
const closeTaskModalBtn = document.getElementById("closeTaskModalBtn");
const modalTitleEl = document.getElementById("modalTitle");
const taskForm = document.getElementById("taskForm");
const taskIdField = document.getElementById("taskIdField");
const taskTitleInput = document.getElementById("taskTitleInput");
const taskDescriptionInput = document.getElementById("taskDescriptionInput");
const taskStepsInput = document.getElementById("taskStepsInput");
const taskDateInput = document.getElementById("taskDateInput");
const cancelTaskBtn = document.getElementById("cancelTaskBtn");
const saveTaskBtn = document.getElementById("saveTaskBtn");
const saveTaskBtnText = document.getElementById("saveTaskBtnText");

// ------------------------------
// GLOBAL STATE
// ------------------------------

const STORAGE_KEY_TASKS = "taskflow_tasks_v1";

/** @type {Array<{id:string,title:string,description:string,steps:string,date:string,status:string,createdAt:string}>} */
let tasks = [];

// Filters
let currentStatusFilter = "all"; // "all" | "incomplete" | "completed"
let currentListDateFilter = ""; // YYYY-MM-DD or ""

// Calendar
let calendarYear;
let calendarMonth; // 0-11
let selectedCalendarDate = ""; // YYYY-MM-DD

// ------------------------------
// UTILITY FUNCTIONS
// ------------------------------

// Generate a unique Task ID
function generateTaskId() {
  const prefix = "TSK";
  const timePart = Date.now().toString(36).toUpperCase();
  const randomPart = Math.floor(Math.random() * 1e6)
    .toString(36)
    .toUpperCase();
  return `${prefix}-${timePart}-${randomPart}`;
}

// Format date (YYYY-MM-DD) into readable string (e.g. "Apr 21, 2025")
function formatDateReadable(yyyyMmDd) {
  if (!yyyyMmDd) return "";
  const date = new Date(yyyyMmDd + "T00:00:00");
  if (isNaN(date.getTime())) return yyyyMmDd;
  return date.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

// Format timestamp to readable date/time
function formatDateTimeReadable(isoString) {
  const date = new Date(isoString);
  if (isNaN(date.getTime())) return "";
  return date.toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

// Get today's date in YYYY-MM-DD format
function getTodayDateString() {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

// ------------------------------
// LOCAL STORAGE
// ------------------------------

function loadTasksFromStorage() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_TASKS);
    if (!raw) {
      tasks = [];
      return;
    }
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      tasks = parsed;
    } else {
      tasks = [];
    }
  } catch (e) {
    console.error("Failed to load tasks from LocalStorage", e);
    tasks = [];
  }
}

function saveTasksToStorage() {
  localStorage.setItem(STORAGE_KEY_TASKS, JSON.stringify(tasks));
}

// ------------------------------
// MODAL / FORM HANDLERS
// ------------------------------

function openTaskModal(taskToEdit) {
  // If a task object is provided, we are in "edit" mode
  if (taskToEdit) {
    modalTitleEl.textContent = "Edit Task";
    saveTaskBtnText.textContent = "Update Task";
    taskIdField.value = taskToEdit.id;
    taskTitleInput.value = taskToEdit.title;
    taskDescriptionInput.value = taskToEdit.description;
    taskStepsInput.value = taskToEdit.steps || "";
    taskDateInput.value = taskToEdit.date;
  } else {
    modalTitleEl.textContent = "New Task";
    saveTaskBtnText.textContent = "Create Task";
    taskIdField.value = "";
    taskTitleInput.value = "";
    taskDescriptionInput.value = "";
    taskStepsInput.value = "";
    taskDateInput.value = selectedCalendarDate || getTodayDateString();
  }

  taskModalOverlay.classList.add("visible");
  taskTitleInput.focus();
}

function closeTaskModal() {
  taskModalOverlay.classList.remove("visible");
}

function handleTaskFormSubmit(event) {
  event.preventDefault();

  const title = taskTitleInput.value.trim();
  const description = taskDescriptionInput.value.trim();
  const steps = taskStepsInput.value.trim();
  const date = taskDateInput.value;
  const existingId = taskIdField.value;

  if (!title || !description || !date) {
    alert("Please fill in Task Title, Task Description, and Task Date.");
    return;
  }

  if (existingId) {
    // Edit mode
    const idx = tasks.findIndex((t) => t.id === existingId);
    if (idx === -1) {
      alert("The task you are trying to edit no longer exists.");
    } else {
      tasks[idx] = {
        ...tasks[idx],
        title,
        description,
        steps,
        date,
      };
    }
  } else {
    // Create mode
    const newTask = {
      id: generateTaskId(),
      title,
      description,
      steps,
      date,
      status: "incomplete",
      createdAt: new Date().toISOString(),
    };
    tasks.push(newTask);
  }

  saveTasksToStorage();
  refreshAllViews();
  closeTaskModal();
}

// ------------------------------
// FILTERS
// ------------------------------

function setStatusFilter(filter) {
  currentStatusFilter = filter;

  // Update chip active states
  [statusFilterAllBtn, statusFilterIncompleteBtn, statusFilterCompletedBtn].forEach((btn) =>
    btn.classList.remove("chip-active")
  );

  if (filter === "all") {
    statusFilterAllBtn.classList.add("chip-active");
  } else if (filter === "incomplete") {
    statusFilterIncompleteBtn.classList.add("chip-active");
  } else if (filter === "completed") {
    statusFilterCompletedBtn.classList.add("chip-active");
  }

  refreshAllViews();
}

function setListDateFilter(dateStr) {
  currentListDateFilter = dateStr || "";
  listDateFilterInput.value = currentListDateFilter;
  refreshListView();
}

// Apply current filters to tasks and return the subset
function getFilteredTasks(forDate) {
  return tasks.filter((task) => {
    // Status filter
    if (currentStatusFilter === "completed" && task.status !== "completed") return false;
    if (currentStatusFilter === "incomplete" && task.status !== "incomplete") return false;

    // If specific date requested (used by calendar view)
    if (forDate && task.date !== forDate) return false;

    // If we are filtering the list by date
    if (!forDate && currentListDateFilter && task.date !== currentListDateFilter) return false;

    return true;
  });
}

// ------------------------------
// LIST VIEW RENDERING
// ------------------------------

function renderStats() {
  const total = tasks.length;
  const completed = tasks.filter((t) => t.status === "completed").length;
  const incomplete = total - completed;

  totalTasksCountEl.textContent = String(total);
  completedTasksCountEl.textContent = String(completed);
  incompleteTasksCountEl.textContent = String(incomplete);
}

function renderListView() {
  const visibleTasks = getFilteredTasks();

  taskListContainer.innerHTML = "";

  if (visibleTasks.length === 0) {
    listEmptyState.style.display = "block";
    return;
  }
  listEmptyState.style.display = "none";

  // Sort by date (newest first), then createdAt
  visibleTasks
    .slice()
    .sort((a, b) => {
      if (a.date === b.date) {
        return a.createdAt < b.createdAt ? 1 : -1;
      }
      return a.date < b.date ? 1 : -1;
    })
    .forEach((task) => {
      const card = document.createElement("article");
      card.className = "task-card";
      if (task.status === "completed") {
        card.classList.add("completed");
      }

      // Left: main
      const main = document.createElement("div");
      main.className = "task-main";

      const titleRow = document.createElement("div");
      titleRow.className = "task-title-row";

      const titleEl = document.createElement("h3");
      titleEl.className = "task-title";
      titleEl.textContent = task.title;

      const idEl = document.createElement("span");
      idEl.className = "task-id";
      idEl.textContent = task.id;

      titleRow.appendChild(titleEl);
      titleRow.appendChild(idEl);

      const descEl = document.createElement("p");
      descEl.className = "task-description";
      descEl.textContent = task.description;

      const stepsEl = document.createElement("p");
      stepsEl.className = "task-steps";
      stepsEl.textContent = task.steps || "No detailed steps provided.";

      main.appendChild(titleRow);
      main.appendChild(descEl);
      main.appendChild(stepsEl);

      // Middle: meta
      const meta = document.createElement("div");
      meta.className = "task-meta";

      const dateRow = document.createElement("div");
      dateRow.className = "meta-row";
      const dateLabel = document.createElement("span");
      dateLabel.className = "meta-label";
      dateLabel.textContent = "Task date";
      const dateValue = document.createElement("span");
      dateValue.className = "meta-value";
      dateValue.textContent = formatDateReadable(task.date);
      dateRow.appendChild(dateLabel);
      dateRow.appendChild(dateValue);

      const createdRow = document.createElement("div");
      createdRow.className = "meta-row";
      const createdLabel = document.createElement("span");
      createdLabel.className = "meta-label";
      createdLabel.textContent = "Created";
      const createdValue = document.createElement("span");
      createdValue.className = "meta-value";
      createdValue.textContent = formatDateTimeReadable(task.createdAt);
      createdRow.appendChild(createdLabel);
      createdRow.appendChild(createdValue);

      const statusRow = document.createElement("div");
      statusRow.className = "meta-row";
      const statusLabel = document.createElement("span");
      statusLabel.className = "meta-label";
      statusLabel.textContent = "Status";

      const statusPill = document.createElement("span");
      statusPill.className =
        "status-pill " + (task.status === "completed" ? "completed" : "incomplete");
      const statusDot = document.createElement("span");
      statusDot.className = "status-pill-dot";
      const statusText = document.createElement("span");
      statusText.textContent = task.status === "completed" ? "Done" : "Incomplete";
      statusPill.appendChild(statusDot);
      statusPill.appendChild(statusText);

      statusRow.appendChild(statusLabel);
      statusRow.appendChild(statusPill);

      meta.appendChild(dateRow);
      meta.appendChild(createdRow);
      meta.appendChild(statusRow);

      // Right: actions
      const actions = document.createElement("div");
      actions.className = "task-actions";

      const actionsTop = document.createElement("div");
      actionsTop.className = "task-actions-top";

      const toggleBtn = document.createElement("button");
      toggleBtn.className = "action-icon";
      toggleBtn.title =
        task.status === "completed" ? "Mark as Incomplete" : "Mark as Done";
      toggleBtn.textContent = task.status === "completed" ? "↺" : "✔";
      toggleBtn.addEventListener("click", () => toggleTaskStatus(task.id));

      const editBtn = document.createElement("button");
      editBtn.className = "action-icon";
      editBtn.title = "Edit task";
      editBtn.textContent = "✎";
      editBtn.addEventListener("click", () => {
        openTaskModal(task);
      });

      const deleteBtn = document.createElement("button");
      deleteBtn.className = "action-icon danger";
      deleteBtn.title = "Delete task";
      deleteBtn.textContent = "🗑";
      deleteBtn.addEventListener("click", () => {
        deleteTask(task.id);
      });

      actionsTop.appendChild(toggleBtn);
      actionsTop.appendChild(editBtn);
      actionsTop.appendChild(deleteBtn);

      const actionsBottom = document.createElement("div");
      actionsBottom.className = "task-actions-bottom";
      actionsBottom.textContent =
        task.status === "completed" ? "Completed task" : "Not completed yet";

      actions.appendChild(actionsTop);
      actions.appendChild(actionsBottom);

      card.appendChild(main);
      card.appendChild(meta);
      card.appendChild(actions);

      taskListContainer.appendChild(card);
    });
}

// ------------------------------
// LIST VIEW OPERATIONS
// ------------------------------

function toggleTaskStatus(taskId) {
  const idx = tasks.findIndex((t) => t.id === taskId);
  if (idx === -1) return;
  const current = tasks[idx];
  const newStatus = current.status === "completed" ? "incomplete" : "completed";
  tasks[idx] = { ...current, status: newStatus };
  saveTasksToStorage();
  refreshAllViews();
}

function deleteTask(taskId) {
  const task = tasks.find((t) => t.id === taskId);
  if (!task) return;
  const confirmDelete = confirm(
    `Delete task "${task.title}"?\nThis action cannot be undone.`
  );
  if (!confirmDelete) return;
  tasks = tasks.filter((t) => t.id !== taskId);
  saveTasksToStorage();
  refreshAllViews();
}

// ------------------------------
// CALENDAR VIEW RENDERING
// ------------------------------

function setCalendarToToday() {
  const today = new Date();
  calendarYear = today.getFullYear();
  calendarMonth = today.getMonth();
  selectedCalendarDate = getTodayDateString();
}

// Determine how many tasks exist on a date, and how many are completed
function getTaskCountsForDate(dateStr) {
  const list = tasks.filter((t) => t.date === dateStr);
  const total = list.length;
  const completed = list.filter((t) => t.status === "completed").length;
  return { total, completed };
}

function renderCalendarGrid() {
  const firstDay = new Date(calendarYear, calendarMonth, 1);
  const lastDay = new Date(calendarYear, calendarMonth + 1, 0);

  const firstWeekday = firstDay.getDay(); // 0=Sun..6=Sat
  const daysInMonth = lastDay.getDate();

  // Update header label
  const monthName = firstDay.toLocaleDateString(undefined, {
    month: "long",
    year: "numeric",
  });
  calendarMonthLabel.textContent = monthName;

  // Build calendar cells
  calendarDaysContainer.innerHTML = "";

  // Number of cells: 42 (6 weeks x 7 days) is a common pattern
  const totalCells = 42;

  for (let cellIndex = 0; cellIndex < totalCells; cellIndex++) {
    const dayCell = document.createElement("button");
    dayCell.type = "button";
    dayCell.className = "calendar-day";

    const dateNumber = cellIndex - firstWeekday + 1;

    if (dateNumber < 1 || dateNumber > daysInMonth) {
      // Cell is outside the current month
      dayCell.classList.add("disabled");
      calendarDaysContainer.appendChild(dayCell);
      continue;
    }

    const yyyy = calendarYear;
    const mm = String(calendarMonth + 1).padStart(2, "0");
    const dd = String(dateNumber).padStart(2, "0");
    const dateStr = `${yyyy}-${mm}-${dd}`;

    // Header: day number + optional "today" highlight
    const header = document.createElement("div");
    header.className = "calendar-day-header";

    const numberSpan = document.createElement("span");
    numberSpan.className = "calendar-day-number";
    numberSpan.textContent = String(dateNumber);

    if (dateStr === getTodayDateString()) {
      numberSpan.classList.add("calendar-today");
    }

    header.appendChild(numberSpan);

    dayCell.appendChild(header);

    // Indicators for tasks on this date
    const indicators = document.createElement("div");
    indicators.className = "calendar-task-indicators";
    const { total, completed } = getTaskCountsForDate(dateStr);

    if (total > 0) {
      const dot = document.createElement("span");
      dot.className = "task-dot";
      indicators.appendChild(dot);

      const countBadge = document.createElement("span");
      countBadge.className = "task-count-badge";
      countBadge.textContent = `${total}`;
      indicators.appendChild(countBadge);
    }

    dayCell.appendChild(indicators);

    // Selected state
    if (selectedCalendarDate === dateStr) {
      dayCell.classList.add("calendar-selected");
    }

    // Click handler: change selected date and show tasks
    dayCell.addEventListener("click", () => {
      selectedCalendarDate = dateStr;
      renderCalendarGrid();
      renderCalendarTasksForSelectedDate();
    });

    calendarDaysContainer.appendChild(dayCell);
  }
}

function renderCalendarTasksForSelectedDate() {
  const dateStr = selectedCalendarDate || getTodayDateString();
  const visible = getFilteredTasks(dateStr);

  selectedDateLabel.textContent = `Tasks for ${formatDateReadable(dateStr)}`;
  selectedDateCountBadge.textContent = String(visible.length);

  calendarTasksList.innerHTML = "";

  if (visible.length === 0) {
    calendarEmptyState.style.display = "block";
    return;
  }

  calendarEmptyState.style.display = "none";

  visible
    .slice()
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
    .forEach((task) => {
      const item = document.createElement("div");
      item.className = "calendar-task-item";

      const left = document.createElement("div");
      const title = document.createElement("div");
      title.className = "calendar-task-title";
      title.textContent = task.title;
      const id = document.createElement("div");
      id.className = "calendar-task-id";
      id.textContent = task.id;
      id.style.fontSize = "0.7rem";
      id.style.color = "#6b7280";

      left.appendChild(title);
      left.appendChild(id);

      const right = document.createElement("div");
      right.className = "calendar-task-status";
      right.textContent = task.status === "completed" ? "Done" : "Incomplete";

      item.appendChild(left);
      item.appendChild(right);

      calendarTasksList.appendChild(item);
    });
}

// ------------------------------
// VIEW SWITCHING
// ------------------------------

function setActiveView(viewName) {
  // viewName: "list" | "calendar"
  if (viewName === "list") {
    listViewTab.classList.add("view-tab-active");
    calendarViewTab.classList.remove("view-tab-active");
    listViewSection.classList.add("view-active");
    calendarViewSection.classList.remove("view-active");
  } else {
    calendarViewTab.classList.add("view-tab-active");
    listViewTab.classList.remove("view-tab-active");
    calendarViewSection.classList.add("view-active");
    listViewSection.classList.remove("view-active");
  }
}

// ------------------------------
// EXPORTS
// ------------------------------

// Export all tasks as CSV
function exportTasksAsCsv() {
  if (tasks.length === 0) {
    alert("There are no tasks to export.");
    return;
  }

  const header = ["Task ID", "Title", "Description", "Steps", "Date", "Status", "Created At"];

  const rows = tasks.map((t) => [
    t.id,
    t.title,
    t.description,
    t.steps,
    t.date,
    t.status === "completed" ? "Done" : "Incomplete",
    formatDateTimeReadable(t.createdAt),
  ]);

  const csvLines = [header, ...rows].map((row) =>
    row
      .map((value) => {
        const safe = (value || "").toString().replace(/"/g, '""');
        return `"${safe}"`;
      })
      .join(",")
  );

  const csvContent = csvLines.join("\r\n");
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");
  link.href = url;
  const now = new Date();
  const fileDate = now.toISOString().slice(0, 10);
  link.download = `taskflow_tasks_${fileDate}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

// Export all tasks as PDF using jsPDF
function exportTasksAsPdf() {
  if (tasks.length === 0) {
    alert("There are no tasks to export.");
    return;
  }

  // jsPDF is loaded from CDN and available via window.jspdf.jsPDF
  const jsPDF = window.jspdf && window.jspdf.jsPDF;
  if (!jsPDF) {
    alert("PDF export library not loaded.");
    return;
  }

  const doc = new jsPDF({ orientation: "landscape", unit: "pt", format: "a4" });

  const marginLeft = 36;
  let cursorY = 40;

  // Header
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.text("TaskFlow – Task Export", marginLeft, cursorY);

  cursorY += 18;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);

  const exportedAt = `Exported: ${new Date().toLocaleString()}`;
  doc.text(exportedAt, marginLeft, cursorY);
  cursorY += 20;

  // Simple table header
  const headers = [
    "Task ID",
    "Title",
    "Description",
    "Steps",
    "Date",
    "Status",
    "Created",
  ];

  const colWidths = [90, 110, 150, 150, 60, 60, 110];

  const drawRow = (rowValues, startY, isHeader) => {
    let x = marginLeft;
    rowValues.forEach((val, index) => {
      const width = colWidths[index];
      const text = (val || "").toString();
      // Basic text clipping: if too long, cut and add "…"
      const maxChars = Math.floor(width / 5.5);
      let displayText = text;
      if (text.length > maxChars) {
        displayText = text.slice(0, maxChars - 1) + "…";
      }
      if (isHeader) {
        doc.setFont("helvetica", "bold");
      } else {
        doc.setFont("helvetica", "normal");
      }
      doc.text(displayText, x + 2, startY);
      x += width;
    });
  };

  doc.setFontSize(9);
  drawRow(headers, cursorY, true);
  cursorY += 14;

  // Draw each task row
  tasks.forEach((t) => {
    if (cursorY > 560) {
      doc.addPage();
      cursorY = 40;
    }

    const row = [
      t.id,
      t.title,
      t.description,
      t.steps,
      t.date,
      t.status === "completed" ? "Done" : "Incomplete",
      formatDateTimeReadable(t.createdAt),
    ];
    drawRow(row, cursorY, false);
    cursorY += 12;
  });

  const now = new Date();
  const fileDate = now.toISOString().slice(0, 10);
  doc.save(`taskflow_tasks_${fileDate}.pdf`);
}

// ------------------------------
// REFRESH HELPERS
// ------------------------------

function refreshListView() {
  renderListView();
}

function refreshCalendarView() {
  renderCalendarGrid();
  renderCalendarTasksForSelectedDate();
}

function refreshAllViews() {
  renderStats();
  refreshListView();
  refreshCalendarView();
}

// ------------------------------
// INITIALIZATION
// ------------------------------

function initHeaderDate() {
  const today = new Date();
  currentDateLabel.textContent = today.toLocaleDateString(undefined, {
    weekday: "long",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function initEventListeners() {
  // Modal open/close
  openTaskModalBtn.addEventListener("click", () => openTaskModal());
  closeTaskModalBtn.addEventListener("click", closeTaskModal);
  cancelTaskBtn.addEventListener("click", closeTaskModal);

  // Close modal when clicking outside the dialog
  taskModalOverlay.addEventListener("click", (event) => {
    if (event.target === taskModalOverlay) {
      closeTaskModal();
    }
  });

  // Form submit
  taskForm.addEventListener("submit", handleTaskFormSubmit);

  // Filters
  statusFilterAllBtn.addEventListener("click", () => setStatusFilter("all"));
  statusFilterIncompleteBtn.addEventListener("click", () => setStatusFilter("incomplete"));
  statusFilterCompletedBtn.addEventListener("click", () => setStatusFilter("completed"));

  listDateFilterInput.addEventListener("change", (event) => {
    setListDateFilter(event.target.value || "");
  });
  clearListDateFilterBtn.addEventListener("click", () => {
    setListDateFilter("");
  });

  // View tabs
  listViewTab.addEventListener("click", () => setActiveView("list"));
  calendarViewTab.addEventListener("click", () => setActiveView("calendar"));

  // Calendar controls
  prevMonthBtn.addEventListener("click", () => {
    if (calendarMonth === 0) {
      calendarMonth = 11;
      calendarYear -= 1;
    } else {
      calendarMonth -= 1;
    }
    renderCalendarGrid();
    renderCalendarTasksForSelectedDate();
  });

  nextMonthBtn.addEventListener("click", () => {
    if (calendarMonth === 11) {
      calendarMonth = 0;
      calendarYear += 1;
    } else {
      calendarMonth += 1;
    }
    renderCalendarGrid();
    renderCalendarTasksForSelectedDate();
  });

  goToTodayBtn.addEventListener("click", () => {
    setCalendarToToday();
    renderCalendarGrid();
    renderCalendarTasksForSelectedDate();
  });

  // Export buttons
  exportCsvBtn.addEventListener("click", exportTasksAsCsv);
  exportPdfBtn.addEventListener("click", exportTasksAsPdf);
}

function init() {
  initHeaderDate();

  loadTasksFromStorage();

  // Default filters
  currentStatusFilter = "all";
  currentListDateFilter = "";

  // Initialize calendar to current month & today's date
  setCalendarToToday();

  initEventListeners();
  refreshAllViews();
}

document.addEventListener("DOMContentLoaded", init);


