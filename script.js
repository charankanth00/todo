(() => {
  const USERS_KEY = "todolist.users.v1";
  const SESSION_KEY = "todolist.session.v1";
  const THEME_KEY = "todolist.theme.v1";
  const TASKS_PREFIX = "todolist.tasks.user.";
  const LEGACY_TASKS_KEY = "todolist.tasks.v1";
  const OLDER_TASKS_KEY = "focusflow.tasks.v1";
  const TEAMS_KEY = "todolist.teams.v1";
  const INVITES_KEY = "todolist.invites.v1";
  const TEAM_TASKS_PREFIX = "todolist.teamtasks.";

  // --- DOM helpers ---
  const $ = (id) => document.getElementById(id);
  const icon = (name) => `<svg class="icon" aria-hidden="true"><use href="#i-${name}"/></svg>`;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  function scrollToElement(element) { element.scrollIntoView({ behavior: reducedMotion.matches ? "instant" : "smooth", block: "center" }); }
  function toast(message, actionLabel, action) {
    $("toast-region").querySelectorAll('.toast:not([data-undo="true"])').forEach((previous) => {
      if (!previous.contains(document.activeElement)) previous.remove();
    });
    const item = document.createElement("div"); item.className = "toast";
    if (actionLabel === "Undo") item.dataset.undo = "true";
    item.innerHTML = icon("check");
    const text = document.createElement("p"); text.setAttribute("role", "status"); text.textContent = message; item.appendChild(text);
    if (action) {
      const button = document.createElement("button"); button.type = "button"; button.textContent = actionLabel;
      button.addEventListener("click", () => { action(); item.remove(); }); item.appendChild(button);
    }
    const close = document.createElement("button"); close.type = "button"; close.className = "toast-close"; close.textContent = "×"; close.setAttribute("aria-label", "Dismiss notification"); close.onclick = () => item.remove(); item.appendChild(close);
    $("toast-region").appendChild(item);
    const duration = actionLabel === "Undo" ? 10000 : 5000;
    setTimeout(() => { if (!item.contains(document.activeElement) && item.isConnected) item.remove(); }, duration);
  }
  const authSection = $("auth-section");
  const appContent = $("app-content");
  const userArea = $("user-area");
  const userEmailEl = $("user-email");
  const logoutBtn = $("logout-btn");
  const themeToggle = $("theme-toggle");

  const tabSignin = $("tab-signin");
  const tabSignup = $("tab-signup");
  const signinForm = $("signin-form");
  const signupForm = $("signup-form");
  const signinEmail = $("signin-email");
  const signinPassword = $("signin-password");
  const signinError = $("signin-error");
  const signupUsername = $("signup-username");
  const signupEmail = $("signup-email");
  const signupPassword = $("signup-password");
  const signupConfirm = $("signup-confirm");
  const signupError = $("signup-error");

  // Workspace navigation
  const navPersonal = $("nav-personal");
  const navTeam = $("nav-team");
  const personalView = $("personal-view");
  const teamView = $("team-view");

  // Personal
  const form = $("task-form");
  const titleInput = $("title");
  const deadlineInput = $("deadline");
  const progressInput = $("progress");
  const progressOutput = $("progress-output");
  const notesInput = $("notes");
  const categories = [
    "Other",
    "Software Engineering",
    "Data Engineering & AI",
    "DevOps & Infrastructure",
    "Quality Assurance",
    "Product Design",
    "Operations",
    "Finance & Compliance",
    "Marketing & Content",
    "Work",
    "Personal",
    "Studies",
    "Exercise",
    "Health",
    "Home",
    "Shopping",
    "Hobbies",
    "Social"
  ];
  const taskCategory = $("task-category");
  const categoryFilter = $("category-filter");
  const teamTaskCategory = $("team-task-category");
  const teamCategoryFilter = $("team-category-filter");
  [taskCategory, categoryFilter, teamTaskCategory, teamCategoryFilter].forEach((select) => {
    if (select === categoryFilter || select === teamCategoryFilter) select.add(new Option("All categories", "all"));
    categories.forEach((name) => select.add(new Option(name, name)));
  });
  function categoryOf(task) { return categories.includes(task.category) ? task.category : "Other"; }
  function categoryBadge(task) {
    const badge = document.createElement("span");
    badge.className = "badge category-badge";
    badge.dataset.category = categoryOf(task).toLowerCase();
    badge.textContent = categoryOf(task);
    return badge;
  }
  categoryFilter.addEventListener("change", renderPersonal);
  teamCategoryFilter.addEventListener("change", () => {
    const team = getTeams().find((item) => item.id === selectedTeamId);
    if (team) renderTeamTasks(team);
  });
  const repeatInput = $("repeat");
  const repeatDays = $("repeat-days");
  const repeatUntil = $("repeat-until");
  const repeatUntilField = $("repeat-until-field");
  const weekdayInputs = Array.from(document.querySelectorAll('[name="repeat-day"]'));
  const submitBtn = $("submit-btn");
  const cancelEditBtn = $("cancel-edit-btn");
  const formError = $("form-error");
  const taskList = $("task-list");
  const emptyState = $("empty-state");
  const personalStats = $("personal-stats");
  const template = $("task-template");
  const taskSearch = $("task-search");
  const taskSort = $("task-sort");
  const editor = $("task-editor");
  function showEditor() {
    editor.showModal();
    editor.scrollTop = 0;
    titleInput.focus({ preventScroll: true });
  }
  $("close-editor").addEventListener("click", () => editor.close());
  editor.addEventListener("close", resetForm);
  function setTaskLayout(layout) {
    taskList.dataset.layout = layout;
    document.querySelectorAll(".display-mode button").forEach((button) => {
      button.setAttribute("aria-pressed", String(button.dataset.layout === layout));
    });
  }
  setTaskLayout(localStorage.getItem("todolist.layout.v1") === "cards" ? "cards" : "list");
  document.querySelector(".display-mode").addEventListener("click", (event) => {
    const button = event.target.closest("button");
    if (!button) return;
    setTaskLayout(button.dataset.layout);
    localStorage.setItem("todolist.layout.v1", button.dataset.layout);
  });
  const planDate = $("plan-date");

  function tomorrowDate() { const date = todayAtMidnight(); date.setDate(date.getDate() + 1); return toISODate(date); }
  planDate.value = toISODate(todayAtMidnight());
  planDate.addEventListener("change", renderPersonal);
  $("choose-date").addEventListener("click", () => {
    const field = $("date-entry");
    field.hidden = !field.hidden;
    $("choose-date").setAttribute("aria-expanded", String(!field.hidden));
    if (!field.hidden) planDate.focus();
  });
  document.querySelectorAll("[data-plan-date]").forEach((button) => button.addEventListener("click", () => {
    planDate.value = button.dataset.planDate === "all" ? "" : (button.dataset.planDate === "today" ? toISODate(todayAtMidnight()) : tomorrowDate());
    renderPersonal();
  }));
  function focusComposer() {
    setView("personal"); resetForm();
    const today = toISODate(todayAtMidnight());
    deadlineInput.value = planDate.value >= today ? planDate.value : today;
    showEditor();
  }
  $("empty-new-task").addEventListener("click", focusComposer);
  function focusSearch() {
    setView("personal");
    taskSearch.focus();
  }
  document.addEventListener("keydown", event => {
    if (event.key === "Escape") {
      const field = $("date-entry");
      if (field && !field.hidden) {
        field.hidden = true;
        $("choose-date").setAttribute("aria-expanded", "false");
        $("choose-date").focus();
        return;
      }
    }
    if (event.key !== "/" || !currentUser || event.ctrlKey || event.metaKey || event.altKey ||
        document.querySelector("dialog[open]") || event.target.closest("input, select, textarea, [contenteditable=true]")) return;
    event.preventDefault();
    focusSearch();
  });
  taskSearch.addEventListener("keydown", event => {
    if (event.key === "Escape") {
      if (taskSearch.value) {
        taskSearch.value = "";
        renderPersonal();
      }
      taskSearch.blur();
    }
  });
  $("focus-task-btn").addEventListener("click", focusComposer);
  const listOptions = $("list-options");
  document.addEventListener("pointerdown", event => {
    if (listOptions.open && !listOptions.contains(event.target)) listOptions.open = false;
  });
  listOptions.addEventListener("keydown", event => {
    if (listOptions.open && event.key === "Escape") {
      listOptions.open = false;
      listOptions.querySelector("summary").focus();
    }
  });
  $("clear-filters").addEventListener("click", () => {
    planDate.value = ""; activeFilter = "all"; categoryFilter.value = "all"; taskSearch.value = ""; renderPersonal();
  });
  taskSearch.addEventListener("input", renderPersonal);
  taskSort.addEventListener("change", renderPersonal);

  // Team
  const teamCreateForm = $("team-create-form");
  const teamNameInput = $("team-name");
  const teamDescInput = $("team-desc");
  const teamCreateError = $("team-create-error");
  const inviteList = $("invite-list");
  const inviteEmpty = $("invite-empty");
  const teamsContainer = $("teams-container");
  const teamsEmpty = $("teams-empty");
  const teamListView = $("team-list-view");
  const teamDetailView = $("team-detail-view");
  const backToTeams = $("back-to-teams");
  const detailTeamName = $("detail-team-name");
  const detailTeamDesc = $("detail-team-desc");
  const detailTeamMeta = $("detail-team-meta");
  const memberList = $("member-list");
  const inviteForm = $("invite-form");
  const inviteEmail = $("invite-email");
  const inviteError = $("invite-error");
  const teamTaskForm = $("team-task-form");
  const teamTaskTitle = $("team-task-title");
  const teamTaskDeadline = $("team-task-deadline");
  const teamTaskNotes = $("team-task-notes");
  const teamTaskError = $("team-task-error");
  const teamTaskList = $("team-task-list");
  const teamTaskEmpty = $("team-task-empty");

  // --- State ---
  let currentUser = null;
  let tasks = [];
  let activeFilter = "pending";
  let editingId = null;
  let editingSessionDate = null;
  let activeView = "personal";
  let selectedTeamId = null;

  // --- Utils ---
  function readJSON(key, fallback) { try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : fallback; } catch { return fallback; } }
  function writeJSON(key, value) { localStorage.setItem(key, JSON.stringify(value)); }
  function normalizeEmail(email) { return String(email || "").trim().toLowerCase(); }
  function isValidEmail(email) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email); }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
  function todayAtMidnight() { const now = new Date(); return new Date(now.getFullYear(), now.getMonth(), now.getDate()); }
  function toISODate(date) { const y = date.getFullYear(); const m = String(date.getMonth() + 1).padStart(2, "0"); const d = String(date.getDate()).padStart(2, "0"); return `${y}-${m}-${d}`; }
  function parseDeadline(dateStr) { const [y, m, d] = String(dateStr || "").split("-").map(Number); return new Date(y, (m || 1) - 1, d || 1); }
  function daysUntil(dateStr) { return Math.round((parseDeadline(dateStr) - todayAtMidnight()) / 86400000); }
  function formatDate(dateStr) { const d = parseDeadline(dateStr); return isNaN(d.getTime()) ? (dateStr || "") : d.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" }); }
  function esc(s) { return String(s ?? "").replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char])); }

  function getUsers() { const u = readJSON(USERS_KEY, []); return Array.isArray(u) ? u : []; }
  function saveUsers(u) { writeJSON(USERS_KEY, u); }
  function findUserByEmail(email) { const n = normalizeEmail(email); return getUsers().find((u) => normalizeEmail(u.email) === n) || null; }
  function displayName(email) { const u = findUserByEmail(email); return (u && u.username ? `${u.username} (${normalizeEmail(email)})` : normalizeEmail(email)); }
  function shortName(email) { const u = findUserByEmail(email); return (u && u.username) ? u.username : normalizeEmail(email); }

  function getSession() { return readJSON(SESSION_KEY, null); }
  function setSession(s) { if (s) writeJSON(SESSION_KEY, s); else localStorage.removeItem(SESSION_KEY); }

  // --- Personal tasks ---
  function taskKey(email) { return TASKS_PREFIX + normalizeEmail(email); }
  function loadTasksForUser(email) {
    const key = taskKey(email);
    let stored = readJSON(key, null);
    if (Array.isArray(stored)) return stored;
    const legacy = readJSON(LEGACY_TASKS_KEY, null) || readJSON(OLDER_TASKS_KEY, null);
    if (Array.isArray(legacy) && legacy.length) {
      writeJSON(key, legacy); localStorage.removeItem(LEGACY_TASKS_KEY); localStorage.removeItem(OLDER_TASKS_KEY); return legacy;
    }
    return [];
  }
  function savePersonalTasks() { if (currentUser) writeJSON(taskKey(currentUser.email), tasks); }

  // --- Teams & invites ---
  function getTeams() { const t = readJSON(TEAMS_KEY, []); return Array.isArray(t) ? t : []; }
  function saveTeams(t) { writeJSON(TEAMS_KEY, t); }
  function getInvites() { const i = readJSON(INVITES_KEY, []); return Array.isArray(i) ? i : []; }
  function saveInvites(i) { writeJSON(INVITES_KEY, i); }
  function teamTasksKey(teamId) { return TEAM_TASKS_PREFIX + teamId; }
  function getTeamTasks(teamId) { const t = readJSON(teamTasksKey(teamId), []); return Array.isArray(t) ? t : []; }
  function saveTeamTasks(teamId, t) { writeJSON(teamTasksKey(teamId), t); }

  function myTeams() { if (!currentUser) return []; const me = currentUser.email; return getTeams().filter((t) => Array.isArray(t.memberEmails) && t.memberEmails.map(normalizeEmail).includes(me)); }
  function myPendingInvites() { if (!currentUser) return []; const me = currentUser.email; return getInvites().filter((i) => normalizeEmail(i.toEmail) === me && i.status === "pending"); }

  // --- Theme ---
  function applyTheme(theme) {
    const isDark = theme === "dark";
    document.documentElement.setAttribute("data-theme", theme);
    themeToggle.setAttribute("aria-checked", String(isDark));
    themeToggle.innerHTML = `${icon(isDark ? "moon" : "sun")} ${isDark ? "Dark mode" : "Light mode"} <span class="switch-track" aria-hidden="true"></span>`;
  }
  function initTheme() { applyTheme(localStorage.getItem(THEME_KEY) === "light" ? "light" : "dark"); }
  themeToggle.addEventListener("click", () => { const next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark"; localStorage.setItem(THEME_KEY, next); applyTheme(next); });
  document.querySelectorAll("[data-close-dialog]").forEach(button => {
    button.addEventListener("click", () => button.closest("dialog").close());
  });
  $("open-settings").onclick = () => {
    $("account-settings").hidden = !currentUser;
    $("reset-password").reset();
    $("password-settings").open = false;
    $("reset-status").textContent = "";
    if (currentUser) {
      $("profile-name").textContent = currentUser.username;
      $("profile-email").textContent = currentUser.email;
    }
    $("settings").showModal();
  };
  $("reset-password").onsubmit = event => {
    event.preventDefault();
    const users = getUsers();
    const user = users.find(item => normalizeEmail(item.email) === currentUser.email);
    if (user.password !== $("old-password").value) {
      $("reset-status").textContent = "Current password is incorrect.";
      return;
    }
    const newPass = $("new-password").value;
    if (!newPass || newPass.length < 6) {
      $("reset-status").textContent = "New password must be at least 6 characters.";
      return;
    }
    user.password = newPass;
    saveUsers(users);
    event.target.reset();
    $("reset-status").textContent = "Password updated.";
  };
  $("forgot").onclick = () => {
    $("recover-status").textContent = "";
    $("recover-heading").textContent = "Recover your account";
    $("recover-form").classList.remove("hidden");
    $("recover-passwords").classList.add("hidden");
    $("recover-email").value = signinEmail.value;
    $("recover").showModal();
    $("recover-email").focus();
  };
  $("recover-form").onsubmit = event => {
    event.preventDefault();
    const user = findUserByEmail(normalizeEmail($("recover-email").value));
    if (!user) {
      $("recover-status").textContent = "No account with this email is saved on this browser.";
      return;
    }
    $("recover-status").textContent = "";
    $("recover-account").textContent = user.email;
    $("recover-heading").textContent = "Reset password";
    $("recover-form").classList.add("hidden");
    $("recover-passwords").classList.remove("hidden");
    $("recover-new").focus();
  };
  $("recover").addEventListener("close", () => $("recover-passwords").reset());
  $("recover-passwords").onsubmit = event => {
    event.preventDefault();
    const users = getUsers();
    const user = users.find(item => normalizeEmail(item.email) === normalizeEmail($("recover-email").value));
    if (!user) {
      $("recover-status").textContent = "No account with this email is saved on this browser.";
      return;
    }
    if ($("recover-new").value.length < 6) {
      $("recover-status").textContent = "New password must be at least 6 characters.";
      $("recover-new").focus();
      return;
    }
    if ($("recover-new").value !== $("recover-confirm").value) {
      $("recover-status").textContent = "The two new passwords must match.";
      $("recover-confirm").focus();
      return;
    }
    user.password = $("recover-new").value;
    saveUsers(users);
    $("recover").close();
    loginUser(user.email);
    toast("Password updated.");
  };

  // Account views
  function showAuth(show) {
    authSection.classList.toggle("hidden", !show);
    appContent.classList.toggle("hidden", show);
    $("workspace-nav").classList.toggle("hidden", show);
    userArea.classList.toggle("hidden", show || !currentUser);
    if (show) document.title = "ToDoList · Sign in";
  }
  function switchAuthTab(target) {
    const isSignin = target === "signin-form";
    tabSignin.classList.toggle("active", isSignin); tabSignup.classList.toggle("active", !isSignin);
    tabSignin.setAttribute("aria-selected", String(isSignin)); tabSignup.setAttribute("aria-selected", String(!isSignin));
    tabSignin.tabIndex = isSignin ? 0 : -1;
    tabSignup.tabIndex = isSignin ? -1 : 0;
    document.title = isSignin ? "ToDoList · Sign in" : "ToDoList · Create account";
    signinForm.classList.toggle("hidden", !isSignin); signupForm.classList.toggle("hidden", isSignin);
    signinError.textContent = ""; signupError.textContent = "";
  }
  tabSignin.addEventListener("click", () => switchAuthTab("signin-form"));
  tabSignup.addEventListener("click", () => switchAuthTab("signup-form"));

  document.querySelector(".auth-tabs").addEventListener("keydown", event => {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    let next = event.target === tabSignin ? tabSignup : tabSignin;
    if (event.key === "Home") next = tabSignin;
    if (event.key === "End") next = tabSignup;
    next.click();
    next.focus();
  });

  function updateTodayLabels() {
    const today = todayAtMidnight();
    document.querySelectorAll("[data-today]").forEach(element => {
      element.dateTime = toISODate(today);
      element.textContent = today.toLocaleDateString(undefined, {weekday: "long", month: "long", day: "numeric"});
    });
  }

  function loginUser(email) {
    const normalized = normalizeEmail(email);
    const userRecord = findUserByEmail(normalized);
    if (!userRecord) return;
    const username = userRecord.username ? String(userRecord.username).trim() : "";
    currentUser = { email: normalized, username };
    $("user-avatar").textContent = (username || normalized).slice(0, 1).toUpperCase();
    $("welcome-heading").textContent = username ? `${username}’s planner` : "Personal planner";
    updateTodayLabels();
    taskSearch.value = ""; taskSort.value = "deadline";
    categoryFilter.value = "all"; teamCategoryFilter.value = "all";
    planDate.value = toISODate(todayAtMidnight());
    setSession({ email: normalized });
    userEmailEl.textContent = username ? `${username} (${normalized})` : normalized;
    tasks = migrateRoutines(loadTasksForUser(normalized));
    savePersonalTasks();
    activeFilter = "pending"; $("team-pending").checked = true; editingId = null; selectedTeamId = null; activeView = "personal";
    showAuth(false); userArea.classList.remove("hidden");
    syncDeadlineMin(); syncTeamDeadlineMin(); resetForm(); setView("personal");
    renderPersonal();
    $("welcome-heading").focus({preventScroll: true});
  }

  function logoutUser() {
    $("settings").close();
    currentUser = null; tasks = []; selectedTeamId = null; setSession(null);
    userEmailEl.textContent = "";
    signinForm.reset(); signupForm.reset(); resetForm();
    teamCreateForm.reset(); teamTaskForm.reset(); inviteForm.reset();
    listOptions.open = false;
    $("date-entry").hidden = true;
    $("choose-date").setAttribute("aria-expanded", "false");
    switchAuthTab("signin-form"); showAuth(true); $("toast-region").replaceChildren();
    signinEmail.focus();
  }

  signupForm.addEventListener("submit", (e) => {
    e.preventDefault(); signupError.textContent = "";
    const username = String(signupUsername.value || "").trim();
    const email = normalizeEmail(signupEmail.value);
    const password = signupPassword.value; const confirm = signupConfirm.value;
    if (!username) { signupError.textContent = "Please enter a username."; signupUsername.focus(); return; }
    if (username.length < 2) { signupError.textContent = "Username must be at least 2 characters."; signupUsername.focus(); return; }
    if (!email || !isValidEmail(email)) { signupError.textContent = "Please enter a valid email address."; signupEmail.focus(); return; }
    if (!password || password.length < 6) { signupError.textContent = "Password must be at least 6 characters."; signupPassword.focus(); return; }
    if (password !== confirm) { signupError.textContent = "Passwords do not match."; signupConfirm.focus(); return; }
    const users = getUsers();
    if (users.some((u) => normalizeEmail(u.email) === email)) {
      signupError.textContent = "This email is already registered."; return;
    }
    users.push({ username, email, password, createdAt: Date.now() }); saveUsers(users);
    signupForm.reset(); loginUser(email); toast("Account created.");
  });

  signinForm.addEventListener("submit", (e) => {
    e.preventDefault(); signinError.textContent = "";
    const email = normalizeEmail(signinEmail.value); const password = signinPassword.value;
    if (!email || !password) { signinError.textContent = "Please enter your email and password."; return; }
    const user = findUserByEmail(email);
    if (!user || user.password !== password) { signinError.textContent = "Invalid email or password."; return; }
    signinForm.reset(); loginUser(email);
  });
  logoutBtn.addEventListener("click", logoutUser);

  // --- Views ---
  function setView(view) {
    activeView = view === "team" ? "team" : "personal";
    navPersonal.classList.toggle("active", activeView === "personal");
    navTeam.classList.toggle("active", activeView === "team");
    navPersonal.setAttribute("aria-current", activeView === "personal" ? "page" : "false");
    navTeam.setAttribute("aria-current", activeView === "team" ? "page" : "false");
    personalView.classList.toggle("hidden", activeView !== "personal");
    teamView.classList.toggle("hidden", activeView !== "team");
    listOptions.open = false;
    document.title = activeView === "team" ? "ToDoList · Team tasks" : "ToDoList · Personal planner";
    if (activeView === "team") renderTeamArea();
    else renderTeamReminders();
  }
  function renderTeamReminders() {
    const reminders = $("team-reminders");
    reminders.replaceChildren();
    for (const team of myTeams()) {
      const pending = getTeamTasks(team.id).filter(task => !task.completions?.[currentUser.email]?.completed);
      if (!pending.length) continue;
      const link = document.createElement("button");
      link.className = "reminder";
      link.innerHTML = icon("team") + `<span><strong>${esc(team.name)}</strong> · ${pending.length} pending team task${pending.length === 1 ? "" : "s"}</span>` + icon("arrow");
      link.onclick = () => {
        selectedTeamId = team.id;
        teamCategoryFilter.value = "all";
        setView("team");
      };
      reminders.append(link);
    }
  }
  window.addEventListener("storage", event => {
    if (!currentUser || (event.key !== TEAMS_KEY && event.key !== INVITES_KEY && !event.key?.startsWith(TEAM_TASKS_PREFIX))) return;
    if (activeView === "team") renderTeamArea();
    else renderTeamReminders();
  });
  navPersonal.addEventListener("click", () => setView("personal"));
  navTeam.addEventListener("click", () => { selectedTeamId = null; setView("team"); });

  // --- Personal task logic (existing features) ---
  function isOverdue(task) { return !task.recurrence && !task.achieved && daysUntil(task.deadline) < 0; }
  function statusOf(task) { if (task.achieved) return "completed"; if (isOverdue(task)) return "overdue"; return "incomplete"; }
  function deadlineInfo(task) {
    const days = daysUntil(task.deadline);
    if (task.achieved) return { label: "Completed", badgeClass: "completed", detail: `Deadline: ${formatDate(task.deadline)}` };
    if (days < 0) { const lateBy = Math.abs(days); return { label: "Overdue", badgeClass: "overdue", detail: `Overdue by ${lateBy} day${lateBy === 1 ? "" : "s"} (deadline was ${formatDate(task.deadline)})` }; }
    if (days === 0) return { label: "Due today", badgeClass: "due-soon", detail: `Due today (${formatDate(task.deadline)})` };
    if (days === 1) return { label: "Due tomorrow", badgeClass: "due-soon", detail: `1 day left — due ${formatDate(task.deadline)}` };
    if (days <= 3) return { label: `${days} days left`, badgeClass: "due-soon", detail: `${days} days left — due ${formatDate(task.deadline)}` };
    return { label: `${days} days left`, badgeClass: "on-track", detail: `${days} days left — due ${formatDate(task.deadline)}` };
  }
  function syncDeadlineMin() {
    if (!deadlineInput) return; const today = toISODate(todayAtMidnight());
    if (!editingId) { deadlineInput.min = today; return; }
    const editingTask = tasks.find((t) => t.id === editingId);
    deadlineInput.min = (editingTask && editingTask.deadline < today) ? editingTask.deadline : today;
  }
  function syncRepeatFields() {
    const repeating = repeatInput.value !== "none";
    $("repeat-help").textContent = !repeating ? "" : repeatInput.value === "daily" ? "Starts today. Each day has its own progress." : "Each scheduled day has its own progress.";
    repeatDays.classList.toggle("hidden", repeatInput.value !== "weekly");
    repeatUntilField.classList.toggle("hidden", !repeating);
    deadlineInput.closest(".field").classList.toggle("hidden", repeatInput.value === "daily");
    deadlineInput.required = !repeating;
    $("deadline-label").textContent = repeating ? "Start date (optional)" : "Deadline *";
    repeatUntil.required = false;
    repeatUntil.min = repeatInput.value === "daily" ? toISODate(todayAtMidnight()) : (deadlineInput.value || toISODate(todayAtMidnight()));
    repeatUntil.removeAttribute("max");
    repeatInput.disabled = !!editingId;
    repeatUntil.disabled = false;
    weekdayInputs.forEach((input) => { input.disabled = !!editingId; });
  }
  function migrateRoutines(stored) {
    const result = [], groups = new Map();
    stored.forEach((task) => {
      if (!task.recurrence || task.recurrence.routine) { result.push(task); return; }
      const key = task.recurrence.seriesId || task.id;
      let routine = groups.get(key);
      if (!routine) {
        routine = { ...task, recurrence: { ...task.recurrence, routine: true, start: task.deadline }, history: {} };
        groups.set(key, routine); result.push(routine);
      }
      if (task.deadline < routine.recurrence.start) routine.recurrence.start = task.deadline;
      routine.history[task.deadline] = { progress: task.progress, achieved: !!task.achieved };
    });
    return result;
  }
  function refreshRoutines(referenceDate = planDate.value || toISODate(todayAtMidnight())) {
    const today = referenceDate;
    tasks.forEach((task) => {
      if (!task.recurrence) return;
      const r = task.recurrence;
      const cursor = parseDeadline(today > r.start ? today : r.start);
      for (let n = 0; n < 7; n++) {
        if (r.frequency === "daily" || r.weekdays.includes(cursor.getDay())) break;
        cursor.setDate(cursor.getDate() + 1);
      }
      task.scheduleEnded = !!r.until && toISODate(cursor) > r.until;
      if (task.scheduleEnded) {
        cursor.setTime(parseDeadline(r.until).getTime());
        for (let n = 0; n < 7 && r.frequency === "weekly" && !r.weekdays.includes(cursor.getDay()); n++) cursor.setDate(cursor.getDate() - 1);
      }
      task.deadline = toISODate(cursor);
      const state = (task.history || {})[task.deadline] || { progress: 0, achieved: false };
      task.progress = state.progress; task.achieved = state.achieved;
    });
  }
  function updatePersonalProgress(task, value) {
    const wasAchieved = !!task.achieved;
    task.progress = value;
    task.achieved = value === 100;
    if (task.achieved && !wasAchieved) {
      task.completedAt = Date.now();
    } else if (!task.achieved) {
      delete task.completedAt;
    }
    task.updatedAt = Date.now();
    if (task.recurrence) {
      task.history = task.history || {};
      task.history[task.deadline] = { progress: value, achieved: task.achieved };
    }
  }
  function recurrenceLabel(task) {
    if (!task.recurrence) return "";
    if (task.recurrence.frequency === "daily") return "Daily";
    const names = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    return `Weekly: ${task.recurrence.weekdays.map((day) => names[day]).join(", ")}`;
  }
  repeatInput.addEventListener("change", () => { syncRepeatFields(); runRealityCheck(); });
  deadlineInput.addEventListener("change", syncRepeatFields);

  // --- Reality Check (Task Intelligence) ---
  const realityCheck = $("deadline-reality-check");
  let realityCheckTimer = null;

  function runRealityCheck() {
    if (!realityCheck || !window.TaskIntelligence) return;

    // IF ALREADY COMPLETED: LEAVE IT!
    if (editingId) {
      const currentTask = tasks.find((t) => t.id === editingId);
      if (currentTask && currentTask.achieved) {
        realityCheck.classList.add("hidden");
        realityCheck.innerHTML = "";
        return;
      }
    }
    if (Number(progressInput.value) === 100) {
      realityCheck.classList.add("hidden");
      realityCheck.innerHTML = "";
      return;
    }

    const title = titleInput.value.trim();
    const deadline = deadlineInput.value;
    const category = taskCategory ? taskCategory.value : "Other";

    if (!title || !deadline || repeatInput.value !== "none") {
      realityCheck.classList.add("hidden");
      realityCheck.innerHTML = "";
      return;
    }

    // Check previous history for this particular task or category (user tasks + dataset).
    // If it is a completely new task with no previous history -> evaluation will be null!
    const evaluation = window.TaskIntelligence.evaluateFeasibility(title, deadline, category, tasks, editingId);
    if (!evaluation || !evaluation.isRisky) {
      if (evaluation && evaluation.riskLevel === "safe" && title.length >= 4) {
        realityCheck.className = "reality-check-banner safe";
        realityCheck.innerHTML = `
          <div class="reality-check-content">
            ${icon("check")}
            <div>
              <strong>${esc(evaluation.title)}</strong>
              <p class="reality-check-msg" style="margin-bottom:0;">${evaluation.message}</p>
            </div>
          </div>
        `;
        realityCheck.classList.remove("hidden");
      } else {
        // Brand new task or normal: give nothing!
        realityCheck.classList.add("hidden");
        realityCheck.innerHTML = "";
      }
      return;
    }

    realityCheck.className = `reality-check-banner ${evaluation.riskLevel}`;
    realityCheck.innerHTML = `
      <div class="reality-check-header">
        ${icon("alert")}
        <div class="reality-check-title-group">
          <strong>${esc(evaluation.title)}</strong>
          <span class="reality-badge">${evaluation.leadDays === 0 ? "Due Today" : evaluation.leadDays + " Day Deadline"}</span>
        </div>
      </div>
      <p class="reality-check-msg">${evaluation.message}</p>
      <div class="reality-check-action">
        <span>${evaluation.recommendation}</span>
        <button type="button" class="btn btn-primary btn-sm" id="apply-suggested-deadline">
          Change Deadline to ${evaluation.suggestedDays} Days (${formatDate(evaluation.suggestedDate)})
        </button>
      </div>
    `;
    realityCheck.classList.remove("hidden");

    const applyBtn = realityCheck.querySelector("#apply-suggested-deadline");
    if (applyBtn) {
      applyBtn.addEventListener("click", () => {
        deadlineInput.value = evaluation.suggestedDate;
        syncRepeatFields();
        runRealityCheck();
        toast(`Deadline changed to ${evaluation.suggestedDays} days based on previous task history.`);
      });
    }
  }

  function debouncedRealityCheck() {
    clearTimeout(realityCheckTimer);
    realityCheckTimer = setTimeout(runRealityCheck, 180);
  }

  titleInput.addEventListener("input", debouncedRealityCheck);
  deadlineInput.addEventListener("input", debouncedRealityCheck);
  deadlineInput.addEventListener("change", runRealityCheck);
  taskCategory.addEventListener("change", runRealityCheck);

  function resetForm() {
    if (!form) return; form.reset(); progressInput.value = "0"; progressOutput.textContent = "0%"; editingId = null; editingSessionDate = null;
    if (realityCheck) { realityCheck.classList.add("hidden"); realityCheck.innerHTML = ""; }
    submitBtn.textContent = "Add task"; cancelEditBtn.classList.add("hidden"); formError.textContent = ""; syncDeadlineMin(); syncRepeatFields();
    $("task-options").open = false;
    $("composer-title").textContent = "Create a task";
    $("composer-description").textContent = "";
  }
  function startEdit(task) {
    $("task-options").open = !!task.recurrence || task.progress > 0;
    $("composer-title").textContent = "Edit your task";
    editingSessionDate = task.deadline;
    $("composer-description").textContent = task.recurrence ? `Editing progress for ${formatDate(task.deadline)}. Details apply to the routine.` : "";
    editingId = task.id; titleInput.value = task.title; deadlineInput.value = task.recurrence ? task.recurrence.start : task.deadline; progressInput.value = String(task.progress);
    progressOutput.textContent = `${task.progress}%`; notesInput.value = task.notes || ""; submitBtn.textContent = "Save changes";
    taskCategory.value = categoryOf(task);
    repeatInput.value = task.recurrence ? task.recurrence.frequency : "none";
    repeatUntil.value = task.recurrence ? task.recurrence.until : "";
    weekdayInputs.forEach((input) => { input.checked = !!task.recurrence && task.recurrence.weekdays.includes(Number(input.value)); });
    syncRepeatFields();
    cancelEditBtn.classList.remove("hidden"); formError.textContent = ""; syncDeadlineMin(); showEditor();
    if (task.achieved) {
      if (realityCheck) { realityCheck.classList.add("hidden"); realityCheck.innerHTML = ""; }
    } else {
      runRealityCheck();
    }
  }
  function matchesSearchAndCategory(task) {
    const query = taskSearch.value.trim().toLowerCase();
    return (categoryFilter.value === "all" || categoryOf(task) === categoryFilter.value)
      && `${task.title} ${task.notes || ""} ${categoryOf(task)}`.toLowerCase().includes(query);
  }
  function matchesListFilters(task) {
    const matchesStatus = activeFilter === "all" || (activeFilter === "pending" ? !task.achieved : statusOf(task) === activeFilter);
    return matchesStatus && matchesSearchAndCategory(task);
  }
  function getFilteredTasks() {
    return tasksForDate().filter(matchesListFilters).sort((a, b) => {
      if (a.achieved !== b.achieved) return a.achieved ? 1 : -1;
      if (taskSort.value === "newest") return b.createdAt - a.createdAt;
      if (taskSort.value === "progress") return b.progress - a.progress;
      return parseDeadline(a.deadline) - parseDeadline(b.deadline);
    });
  }
  function tasksForDate() {
    if (activeFilter === "overdue") return tasks.filter((task) => !task.scheduleEnded);
    return tasks.filter((task) => !planDate.value || (task.deadline === planDate.value && !task.scheduleEnded));
  }
  function scheduledOn(task, date) {
    if (!task.recurrence) return task.deadline === date;
    const r = task.recurrence;
    return date >= r.start && (!r.until || date <= r.until) && (r.frequency === "daily" || r.weekdays.includes(parseDeadline(date).getDay()));
  }
  function renderWeek() {
    const selected = parseDeadline(planDate.value || toISODate(todayAtMidnight()));
    $("stamp-day").textContent = planDate.value ? selected.getDate() : "All dates";
    $("stamp-caption").textContent = planDate.value ? selected.toLocaleDateString(undefined, {weekday: "long"}) + "\n" + selected.toLocaleDateString(undefined, {month: "long", year: "numeric"}) : "";
    const cursor = new Date(selected);
    cursor.setDate(cursor.getDate() - (cursor.getDay() + 6) % 7);
    const end = new Date(cursor);
    end.setDate(end.getDate() + 6);
    const weekFormat = new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" });
    $("week-heading").textContent = weekFormat.formatRange(cursor, end);
    $("week-strip").replaceChildren();
    for (let i = 0; i < 7; i++) {
      const date = toISODate(cursor), count = tasks.filter((task) => scheduledOn(task, date) && matchesListFilters(task.recurrence ? { ...task, deadline: date, achieved: !!task.history?.[date]?.achieved } : task)).length;
      const button = document.createElement("button"); button.type = "button"; button.className = "week-day";
      button.dataset.date = date;
      button.classList.toggle("active", date === planDate.value); button.classList.toggle("today", date === toISODate(todayAtMidnight()));
      button.setAttribute("aria-pressed", String(date === planDate.value)); button.setAttribute("aria-label", `${formatDate(date)}, ${count} matching tasks`);
      button.title = button.getAttribute("aria-label");
      button.innerHTML = `<span>${cursor.toLocaleDateString(undefined, { weekday: "short" })}</span><strong>${cursor.getDate()}</strong><small>${count || "–"}</small>`;
      $("week-strip").appendChild(button); cursor.setDate(cursor.getDate() + 1);
    }
  }
  $("week-strip").addEventListener("click", (event) => {
    const button = event.target.closest("[data-date]"); if (!button) return;
    planDate.value = button.dataset.date; renderPersonal();
    $("week-strip").querySelector(`[data-date="${planDate.value}"]`)?.focus({ preventScroll: true });
  });
  [["previous-week", -7], ["next-week", 7]].forEach(([id, offset]) => $(id).addEventListener("click", () => {
    const date = parseDeadline(planDate.value || toISODate(todayAtMidnight())); date.setDate(date.getDate() + offset); planDate.value = toISODate(date); renderPersonal();
  }));
  function renderPersonalStats(scoped) {
    const completed = scoped.filter(task => task.achieved).length;
    const percent = scoped.length ? Math.round(completed / scoped.length * 100) : 0;
    $("day-progress").value = percent;
    $("hero-percent").textContent = percent + "%";
    $("planner-summary").textContent = `${completed} of ${scoped.length} task${scoped.length === 1 ? "" : "s"} complete`;

    const matching = scoped.filter(matchesSearchAndCategory);
    const allMatching = tasks.filter(matchesSearchAndCategory);
    const done = matching.filter(task => task.achieved).length;
    const counts = { all: matching.length, pending: matching.length - done, overdue: allMatching.filter(isOverdue).length, completed: done };
    personalStats.querySelectorAll("[data-filter]").forEach(button => {
      button.setAttribute("aria-pressed", String(button.dataset.filter === activeFilter));
      button.querySelector(".stat-value").textContent = counts[button.dataset.filter];
    });
  }
  personalStats.addEventListener("click", event => {
    const button = event.target.closest("[data-filter]");
    if (!button) return;
    activeFilter = button.dataset.filter;
    renderPersonal();
  });
  function renderPersonal() {
    if (!currentUser) return;
    refreshRoutines();
    const focusedCard = document.activeElement?.closest(".task-card");
    const focusedId = focusedCard?.dataset.id;
    const focusedControl = document.activeElement?.classList.contains("progress-slider") ? ".progress-slider" : ".action-achieve";
    const openHistory = new Set(Array.from(taskList.querySelectorAll(".routine-history[open]")).map((item) => item.closest(".task-card").dataset.id));
    renderWeek();
    const openDetails = new Set(Array.from(taskList.querySelectorAll(".task-details[open]"), item => item.closest(".task-card").dataset.id));
    const today = toISODate(todayAtMidnight());
    let heading = "All dates";
    if (activeFilter === "overdue") {
      heading = "Overdue tasks";
    } else if (planDate.value) {
      heading = planDate.value === today ? "Today’s tasks" : planDate.value === tomorrowDate() ? "Tomorrow’s tasks" : formatDate(planDate.value);
    }
    $("planner-title").textContent = heading;
    $("filter-indicator").hidden = categoryFilter.value === "all";
    const scoped = tasksForDate();
    document.querySelectorAll("[data-plan-date]").forEach((button) => {
      const selected = button.dataset.planDate === "all" ? !planDate.value : planDate.value === (button.dataset.planDate === "today" ? toISODate(todayAtMidnight()) : tomorrowDate());
      button.setAttribute("aria-pressed", String(selected));
    });
    const visible = getFilteredTasks();
    $("task-results").textContent = `${visible.length} task${visible.length === 1 ? "" : "s"} in view`;
    taskList.innerHTML = "";
    visible.forEach((task) => {
      const node = template.content.firstElementChild.cloneNode(true);
      const s = statusOf(task); const info = deadlineInfo(task);
      if (task.recurrence) {
        info.label = task.scheduleEnded ? "Schedule ended" : (task.deadline === toISODate(todayAtMidnight()) ? "Today" : "Scheduled session");
        info.detail = (task.scheduleEnded ? "Last session: " : "Session: ") + formatDate(task.deadline) + (task.recurrence.until ? " · Ends " + formatDate(task.recurrence.until) : " · No end date");
      }
      node.dataset.id = task.id; node.classList.toggle("completed", !!task.achieved);
      node.classList.add(`task-${s}`);
      node.querySelector(".task-title").textContent = task.title;
      node.querySelector(".task-notes").textContent = task.notes || "";
      node.querySelector(".badges").prepend(categoryBadge(task));
      node.querySelector(".task-details").open = openDetails.has(task.id);
      node.querySelector(".detail-percent").textContent = (task.progress || 0) + "%";
      node.querySelector(".action-edit").setAttribute("aria-label", "Edit " + task.title);
      node.querySelector(".action-edit").title = "Edit task";
      node.querySelector(".action-delete").setAttribute("aria-label", "Delete " + task.title);
      const deadlineBadge = node.querySelector(".deadline-badge"); deadlineBadge.textContent = info.label; deadlineBadge.classList.add(info.badgeClass);
      node.querySelector(".deadline-text").textContent = info.detail + (task.recurrence ? ` • ${recurrenceLabel(task)}` : "");
      const slider = node.querySelector(".progress-slider"); const progressValue = node.querySelector(".progress-value");
      slider.value = String(task.progress); progressValue.textContent = `${task.progress}%`;
      slider.setAttribute("aria-label", `Progress for ${task.title}`);
      const achieveBtn = node.querySelector(".action-achieve");
      const action = task.achieved ? "Reopen" : "Complete";
      achieveBtn.setAttribute("aria-label", action + " " + task.title);
      achieveBtn.title = action + " task";
      achieveBtn.setAttribute("aria-pressed", String(!!task.achieved));
      achieveBtn.disabled = !!task.scheduleEnded; slider.disabled = !!task.scheduleEnded;
      if (task.recurrence) {
        const history = document.createElement("details"); history.className = "routine-history";
        history.open = openHistory.has(task.id);
        const summary = document.createElement("summary");
        const entries = Object.entries(task.history || {}).filter(([date]) => date <= toISODate(todayAtMidnight())).sort(([a], [b]) => b.localeCompare(a));
        summary.textContent = `${entries.filter(([, state]) => state.achieved).length} sessions completed · View history`;
        history.appendChild(summary);
        const list = document.createElement("ul");
        entries.slice(0, 30).forEach(([date, state]) => {
          const item = document.createElement("li"); item.textContent = `${formatDate(date)} — ${state.achieved ? "Completed" : `${state.progress}% progress`}`; list.appendChild(item);
        });
        if (!entries.length) { const item = document.createElement("li"); item.textContent = "Your session progress will appear here."; list.appendChild(item); }
        history.appendChild(list); node.querySelector(".task-content").appendChild(history);
      }
      taskList.appendChild(node);
    });
    emptyState.classList.toggle("hidden", visible.length !== 0);
    if (!visible.length) {
      const filtered = taskSearch.value.trim() || categoryFilter.value !== "all" || activeFilter === "overdue" || activeFilter === "completed";
      let title = "Nothing scheduled.";
      let message = "Add a task for this date or choose another day.";
      if (!tasks.length) {
        title = "Your first task goes here."; message = "Start with a title and a due date.";
      } else if (activeFilter === "overdue") {
        title = "No overdue tasks!"; message = "You’re completely up to date. Excellent work!";
      } else if (filtered) {
        title = "No matching tasks"; message = "Change the filters or show your full task list.";
      } else if (scoped.length && activeFilter === "pending") {
        title = "All caught up."; message = "You’ve finished the tasks for this view.";
      }
      $("empty-heading").textContent = title;
      $("empty-message").textContent = message;
      $("clear-filters").hidden = !tasks.length;
    }
    renderPersonalStats(scoped);
    if (focusedId) {
      const card = Array.from(taskList.children).find((item) => item.dataset.id === focusedId);
      (card?.querySelector(focusedControl) || (visible.length ? taskList : $("empty-new-task"))).focus({ preventScroll: true });
    }
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault(); formError.textContent = ""; if (!currentUser) return;
    refreshRoutines();
    const title = titleInput.value.trim();
    const category = taskCategory.value;
    const original = tasks.find((task) => task.id === editingId);
    const frequency = repeatInput.value;
    const today = toISODate(todayAtMidnight());
    const deadline = frequency === "daily" ? (original?.recurrence?.start || today) : (deadlineInput.value || (frequency === "weekly" ? today : ""));
    const progress = Math.min(100, Math.max(0, Number(progressInput.value) || 0));
    const notes = notesInput.value.trim();
    if (!title) { formError.textContent = "Please enter a task title."; titleInput.focus(); return; }
    if (!deadline) { formError.textContent = "Please select a deadline."; deadlineInput.focus(); return; }
    if (deadline < today && (!original || deadline !== (original.recurrence?.start || original.deadline))) { formError.textContent = "Choose today or a future date."; return; }
    const weekdays = weekdayInputs.filter((input) => input.checked).map((input) => Number(input.value));
    const until = repeatUntil.value;
    if (frequency === "weekly" && !weekdays.length) { $("task-options").open = true; formError.textContent = "Choose at least one day of the week."; weekdayInputs[0].focus(); return; }
    if (frequency !== "none" && until && until < deadline) { $("task-options").open = true; formError.textContent = "The end date must be on or after the start date."; repeatUntil.focus(); return; }
    if (frequency === "weekly" && until) {
      const first = parseDeadline(deadline);
      for (let n = 0; n < 7 && !weekdays.includes(first.getDay()); n++) first.setDate(first.getDate() + 1);
      if (toISODate(first) > until) { $("task-options").open = true; formError.textContent = "No selected weekdays fall within this date range."; return; }
    }
    if (original) {
      if (original.deadline && deadline > original.deadline) {
        original.shiftCount = (original.shiftCount || 0) + 1;
        original.originalDeadline = original.originalDeadline || original.deadline;
      }
      Object.assign(original, { title, notes, category, updatedAt: Date.now() });
      if (original.recurrence) { original.recurrence.until = until; original.deadline = editingSessionDate; }
      else original.deadline = deadline;
      updatePersonalProgress(original, progress);
    } else {
      const task = { id: uid(), title, deadline, notes, category, progress: 0, achieved: false, createdAt: Date.now(), updatedAt: Date.now() };
      if (frequency !== "none") task.recurrence = { routine: true, seriesId: uid(), frequency, weekdays, start: deadline, until };
      tasks.push(task); refreshRoutines(today); updatePersonalProgress(task, progress);
    }
    const savedId = original?.id || tasks[tasks.length - 1].id;
    const savedDate = original?.deadline || tasks[tasks.length - 1].deadline;
    savePersonalTasks(); editor.close(); renderPersonal();
    toast(original ? "Changes saved." : `Added “${title}”.`, "View task", () => {
      setView("personal"); planDate.value = savedDate; activeFilter = "all"; categoryFilter.value = "all"; taskSearch.value = ""; renderPersonal();
      const card = Array.from(taskList.children).find((item) => item.dataset.id === savedId); if (card) { scrollToElement(card); card.querySelector(".action-edit").focus({ preventScroll: true }); }
    });
  });
  cancelEditBtn.addEventListener("click", () => editor.close());
  progressInput.addEventListener("input", () => { progressOutput.textContent = `${progressInput.value}%`; debouncedRealityCheck(); });

  taskList.addEventListener("click", (e) => {
    const actionBtn = e.target.closest(".action-edit, .action-delete, .action-achieve"); if (!actionBtn) return;
    const card = actionBtn.closest(".task-card"); if (!card) return;
    refreshRoutines();
    const task = tasks.find((t) => t.id === card.dataset.id); if (!task) return;
    if (actionBtn.classList.contains("action-delete")) {
      tasks = tasks.filter((t) => t.id !== task.id); if (editingId === task.id) resetForm(); savePersonalTasks(); renderPersonal();
      toast(`Deleted “${task.title}”${task.recurrence ? " and its schedule" : ""}.`, "Undo", () => {
        if (!tasks.some((item) => item.id === task.id)) tasks.push(task); savePersonalTasks(); renderPersonal(); toast("Task restored.");
      }); return;
    }
    if (actionBtn.classList.contains("action-edit")) { startEdit(task); return; }
    if (actionBtn.classList.contains("action-achieve")) {
      if (task.scheduleEnded) return;
      const prevVal = task.progress;
      const nextVal = task.achieved ? 0 : 100;
      updatePersonalProgress(task, nextVal);
      savePersonalTasks(); renderPersonal();
      if (task.achieved) {
        toast(`“${task.title}” completed${task.recurrence ? " for " + formatDate(task.deadline) : ""}.`, "Undo", () => {
          updatePersonalProgress(task, prevVal);
          savePersonalTasks(); renderPersonal();
          toast("Task reopened.");
        });
      } else {
        toast("Task reopened.");
      }
    }
  });
  taskList.addEventListener("input", (e) => {
    const slider = e.target.closest(".progress-slider"); if (!slider) return; const card = slider.closest(".task-card"); if (!card) return;
    const id = card.dataset.id; const value = Math.min(100, Math.max(0, Number(slider.value) || 0));
    const valueEl = card.querySelector(".progress-value"); if (valueEl) valueEl.textContent = `${value}%`;
    card.querySelector(".detail-percent").textContent = `${value}%`;
   
    refreshRoutines();
    const task = tasks.find((t) => t.id === id);
    if (!task || task.scheduleEnded) return;
    updatePersonalProgress(task, value);
    savePersonalTasks();
  });
  taskList.addEventListener("change", (event) => {
    if (event.target.matches(".progress-slider")) {
      const card = event.target.closest(".task-card");
      const task = card ? tasks.find(t => t.id === card.dataset.id) : null;
      renderPersonal();
      if (task && task.achieved) {
        toast(`“${task.title}” completed.`, "Undo", () => {
          updatePersonalProgress(task, 0);
          savePersonalTasks(); renderPersonal();
          toast("Task reopened.");
        });
      }
    }
  });

  // --- Team logic ---
  function syncTeamDeadlineMin() { if (teamTaskDeadline) teamTaskDeadline.min = toISODate(todayAtMidnight()); }

  function renderTeamArea() {
    if (!currentUser) return;
    renderInvites();
    renderTeamsList();
    if (selectedTeamId) {
      const team = getTeams().find((t) => t.id === selectedTeamId);
      if (!team || !team.memberEmails.map(normalizeEmail).includes(currentUser.email)) { selectedTeamId = null; showTeamList(); return; }
      showTeamDetail(team);
    } else {
      showTeamList();
    }
  }
  function renderAgenda() {
    const agenda = $("shared-agenda");
    agenda.replaceChildren();
    const rows = myTeams().flatMap(team => getTeamTasks(team.id).map(task => ({team, task})))
      .filter(({task}) => !$("team-pending").checked || !task.completions?.[currentUser.email]?.completed)
      .sort((a,b) => a.task.deadline.localeCompare(b.task.deadline));
    $("agenda-count").textContent = rows.length + (rows.length === 1 ? " task" : " tasks") + " in view";
    if (!rows.length) {
      const pendingOnly = $("team-pending").checked;
      agenda.innerHTML = `<div class="empty-state"><div class="empty-mark">${icon("team")}</div><h3>${pendingOnly ? "No pending team tasks." : "No shared tasks yet."}</h3><p class="muted">Use Add task to schedule work for a group.</p></div>`;
    }
    for (const {team, task} of rows) {
      const complete = !!task.completions?.[currentUser.email]?.completed;
      const row = document.createElement("div");
      row.className = "agenda-row";
      const check = document.createElement("button");
      check.type = "button";
      check.className = "action-achieve";
      check.innerHTML = icon("check");
      check.setAttribute("aria-pressed", String(complete));
      check.setAttribute("aria-label", (complete ? "Reopen " : "Complete ") + task.title);
      check.onclick = () => {
        toggleTeamCompletion(team, task.id);
        renderAgenda();
        const next = agenda.querySelector(`[data-task-id="${CSS.escape(task.id)}"] .action-achieve`) || agenda.querySelector(".action-achieve") || $("team-pending");
        next.focus({preventScroll: true});
      };
      const open = document.createElement("button");
      open.type = "button";
      open.className = "agenda-open";
      const due = teamDeadlineDetail(task.deadline);
      open.innerHTML = `<span class="agenda-title"><strong>${esc(task.title)}</strong><small>${esc(team.name)} · ${esc(formatDate(task.deadline))}</small></span><span class="badge ${complete ? "completed" : due.badge}">${complete ? "Done" : esc(due.label)}</span>` + icon("chevron");
      open.onclick = () => {
        selectedTeamId = team.id;
        teamCategoryFilter.value = "all";
        renderTeamArea();
        Array.from(teamTaskList.children).find(card => card.dataset.taskId === task.id)?.querySelector(".action-team-complete")?.focus();
      };
      row.dataset.taskId = task.id;
      row.append(check, open);
      agenda.append(row);
    }
  }
  function toggleTeamCompletion(team, taskId) {
    const entries = getTeamTasks(team.id);
    const task = entries.find(item => item.id === taskId);
    if (!task) return;
    const email = currentUser.email;
    task.completions ||= {};
    const completed = !task.completions[email]?.completed;
    task.completions[email] = { completed, progress: completed ? 100 : 0, updatedAt: Date.now() };
    saveTeamTasks(team.id, entries);
    toast(completed ? "Your part is complete." : "Your task reopened.");
  }

  $("team-pending").onchange = renderAgenda;
  let continueWithTask = false;
  function openGroupForm(forTask) {
    continueWithTask = forTask;
    teamCreateError.textContent = "";
    $("group-hint").textContent = forTask ? "Create a group first, then add its first task." : "";
    $("group-dialog").showModal();
    teamNameInput.focus();
  }
  $("create-group").onclick = () => openGroupForm(false);
  function openSharedForm(teamId) {
    const teams = myTeams();
    if (!teams.length) { openGroupForm(true); return; }
    $("destination-team").replaceChildren(...teams.map(team => new Option(team.name, team.id)));
    if (teamId) $("destination-team").value = teamId;
    teamTaskError.textContent = "";
    syncTeamDeadlineMin();
    if (!teamTaskDeadline.value) teamTaskDeadline.value = toISODate(todayAtMidnight());
    $("shared-dialog").showModal();
    teamTaskTitle.focus();
  }
  $("add-shared-task").onclick = () => openSharedForm(selectedTeamId);
  function showTeamList() {
    renderAgenda();
    backToTeams.hidden = true;
    $("team-date").hidden = false;
    detailTeamName.textContent = "Team tasks";
    detailTeamDesc.textContent = "";
    teamListView.classList.remove("hidden");
    teamDetailView.classList.add("hidden");
  }
  function showTeamDetail(team) {
    if (teamDetailView.classList.contains("hidden")) teamCategoryFilter.value = "all";
    backToTeams.hidden = false;
    $("team-date").hidden = true;
    teamListView.classList.add("hidden"); teamDetailView.classList.remove("hidden");
    detailTeamName.textContent = team.name;
    detailTeamDesc.textContent = team.description || "";
    detailTeamMeta.textContent = `Created by ${shortName(team.ownerEmail)}`;
    syncTeamDeadlineMin();
    renderMembers(team);
    renderTeamTasks(team);
  }
  backToTeams.addEventListener("click", () => { selectedTeamId = null; inviteError.textContent = ""; teamTaskError.textContent = ""; renderTeamArea(); });

  function renderInvites() {
    const pending = myPendingInvites();
    inviteList.innerHTML = "";
    pending.forEach((inv) => {
      const div = document.createElement("div"); div.className = "invite-item";
      div.innerHTML = `<p><strong>${esc(inv.teamName || "Team")}</strong></p><p class="muted">Invited by ${esc(displayName(inv.fromEmail))}</p>`;
      const actions = document.createElement("div"); actions.className = "invite-actions";
      const accept = document.createElement("button"); accept.className = "btn btn-success btn-sm"; accept.textContent = "Accept";
      const decline = document.createElement("button"); decline.className = "btn btn-secondary btn-sm"; decline.textContent = "Decline";
      accept.addEventListener("click", () => respondInvite(inv.id, "accepted"));
      decline.addEventListener("click", () => respondInvite(inv.id, "declined"));
      actions.append(accept, decline); div.appendChild(actions); inviteList.appendChild(div);
    });
    const count = $("invite-count");
    if (pending.length && count.textContent !== String(pending.length)) $("invitations").open = true;
    count.textContent = pending.length ? String(pending.length) : "";
    count.hidden = !pending.length;
    inviteEmpty.classList.toggle("hidden", pending.length !== 0);
  }

  function respondInvite(inviteId, response) {
    const invites = getInvites(); const inv = invites.find((i) => i.id === inviteId); if (!inv || inv.status !== "pending") return;
    inv.status = response; inv.respondedAt = Date.now();
    if (response === "accepted") {
      const teams = getTeams(); const team = teams.find((t) => t.id === inv.teamId);
      if (team) {
        team.memberEmails = Array.from(new Set([...(team.memberEmails || []), normalizeEmail(inv.toEmail)].map(normalizeEmail)));
        saveTeams(teams);
        // ensure existing team tasks have entry for new member
        const tt = getTeamTasks(team.id);
        tt.forEach((task) => { task.completions = task.completions || {}; if (!task.completions[normalizeEmail(inv.toEmail)]) task.completions[normalizeEmail(inv.toEmail)] = { completed: false, progress: 0, updatedAt: Date.now() }; });
        saveTeamTasks(team.id, tt);
      }
    }
    saveInvites(invites);
    toast(response === "accepted" ? "You joined the group." : "Invitation declined.");
    renderTeamArea();
  }

  function renderTeamsList() {
    const teams = myTeams();
    teamsContainer.innerHTML = "";
    teams.forEach((team) => {
      const open = document.createElement("button");
      open.type = "button";
      open.className = "group-link";
      const members = team.memberEmails.length;
      open.innerHTML = `<span class="group-icon">${icon("team")}</span><span><strong>${esc(team.name)}</strong><small>${members} member${members === 1 ? "" : "s"}</small></span>` + icon("chevron");
      open.onclick = () => {
        selectedTeamId = team.id;
        renderTeamArea();
        backToTeams.focus();
      };
      teamsContainer.append(open);
    });
    teamsEmpty.classList.toggle("hidden", teams.length !== 0);
  }

  teamCreateForm.addEventListener("submit", (e) => {
    e.preventDefault(); teamCreateError.textContent = "";
    const name = teamNameInput.value.trim(); const desc = teamDescInput.value.trim();
    if (!name) { teamCreateError.textContent = "Please enter a team name."; teamNameInput.focus(); return; }
    const teams = getTeams();
    const team = { id: uid(), name, description: desc, ownerEmail: currentUser.email, memberEmails: [currentUser.email], createdAt: Date.now() };
    teams.push(team); saveTeams(teams);
    teamCreateForm.reset(); $("group-dialog").close(); renderTeamArea();
    toast("Group created.");
    if (continueWithTask) { continueWithTask = false; openSharedForm(team.id); }
  });

  function renderMembers(team) {
    memberList.innerHTML = "";
    (team.memberEmails || []).forEach((email) => {
      const li = document.createElement("li"); li.className = "member-item";
      const isOwner = normalizeEmail(email) === normalizeEmail(team.ownerEmail);
      const u = findUserByEmail(email);
      const name = u && u.username ? u.username : normalizeEmail(email);
      li.innerHTML = `<div class="member-main"><div class="member-name">${esc(name)} ${isOwner ? '<span class="badge neutral">Owner</span>' : ''}</div><div class="member-email">${esc(normalizeEmail(email))}</div></div>`;
      memberList.appendChild(li);
    });

    const existingActions = memberList.parentElement.querySelector(".group-management-actions");
    if (existingActions) existingActions.remove();

    const isCurrentOwner = normalizeEmail(team.ownerEmail) === currentUser.email;
    const groupActions = document.createElement("div");
    groupActions.className = "group-management-actions";
    groupActions.style.marginTop = "14px";
    if (isCurrentOwner) {
      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "btn btn-danger btn-sm";
      delBtn.textContent = "Delete group";
      delBtn.onclick = () => {
        if (!confirm(`Are you sure you want to delete group “${team.name}”?`)) return;
        let allTeams = getTeams().filter(t => t.id !== team.id);
        saveTeams(allTeams);
        localStorage.removeItem(teamTasksKey(team.id));
        let allInvites = getInvites().filter(i => i.teamId !== team.id);
        saveInvites(allInvites);
        selectedTeamId = null;
        renderTeamArea();
        toast(`Group “${team.name}” deleted.`);
      };
      groupActions.appendChild(delBtn);
    } else {
      const leaveBtn = document.createElement("button");
      leaveBtn.type = "button";
      leaveBtn.className = "btn btn-secondary btn-sm";
      leaveBtn.textContent = "Leave group";
      leaveBtn.onclick = () => {
        if (!confirm(`Are you sure you want to leave “${team.name}”?`)) return;
        const allTeams = getTeams();
        const current = allTeams.find(t => t.id === team.id);
        if (current) {
          current.memberEmails = (current.memberEmails || []).filter(e => normalizeEmail(e) !== currentUser.email);
          saveTeams(allTeams);
        }
        selectedTeamId = null;
        renderTeamArea();
        toast(`You left “${team.name}”.`);
      };
      groupActions.appendChild(leaveBtn);
    }
    memberList.parentElement.appendChild(groupActions);
  }

  inviteForm.addEventListener("submit", (e) => {
    e.preventDefault(); inviteError.textContent = "";
    if (!selectedTeamId) return;
    const team = getTeams().find((t) => t.id === selectedTeamId); if (!team) return;
    const email = normalizeEmail(inviteEmail.value);
    if (!email || !isValidEmail(email)) { inviteError.textContent = "Please enter a valid email address."; inviteEmail.focus(); return; }
    if (!findUserByEmail(email)) { inviteError.textContent = "No account found for this email on this device. Ask them to sign up first."; inviteEmail.focus(); return; }
    if (team.memberEmails.map(normalizeEmail).includes(email)) { inviteError.textContent = "This user is already a member of the team."; return; }
    const invites = getInvites();
    const dup = invites.find((i) => i.teamId === team.id && normalizeEmail(i.toEmail) === email && i.status === "pending");
    if (dup) { inviteError.textContent = "An invitation is already pending for this email."; return; }
    if (normalizeEmail(email) === currentUser.email) { inviteError.textContent = "You are already in this team."; return; }
    invites.push({ id: uid(), teamId: team.id, teamName: team.name, fromEmail: currentUser.email, toEmail: email, status: "pending", createdAt: Date.now() });
    saveInvites(invites); inviteForm.reset();
    toast(`Invitation sent to ${email}. They can accept it after signing in.`);
  });

  function ensureCompletionEntries(team, tasksArr) {
    const members = (team.memberEmails || []).map(normalizeEmail);
    let changed = false;
    tasksArr.forEach((task) => {
      task.completions = task.completions || {};
      members.forEach((m) => { if (!task.completions[m]) { task.completions[m] = { completed: false, progress: 0, updatedAt: Date.now() }; changed = true; } });
    });
    return changed;
  }

  teamTaskForm.addEventListener("submit", (e) => {
    e.preventDefault(); teamTaskError.textContent = "";
    const team = myTeams().find(item => item.id === $("destination-team").value);
    if (!team) return;
    const title = teamTaskTitle.value.trim(); const deadline = teamTaskDeadline.value; const notes = teamTaskNotes.value.trim(); const today = toISODate(todayAtMidnight());
    if (!title) { teamTaskError.textContent = "Please enter a task title."; teamTaskTitle.focus(); return; }
    if (!deadline) { teamTaskError.textContent = "Please select a deadline."; teamTaskDeadline.focus(); return; }
    if (deadline < today) { teamTaskError.textContent = "Deadline cannot be in the past. Please choose today or a future date."; teamTaskDeadline.focus(); return; }
    const ttasks = getTeamTasks(team.id);
    const completions = {};
    (team.memberEmails || []).forEach((m) => { completions[normalizeEmail(m)] = { completed: false, progress: 0, updatedAt: Date.now() }; });
    ttasks.push({ id: uid(), title, deadline, notes, category: teamTaskCategory.value, createdBy: currentUser.email, createdAt: Date.now(), completions });
    saveTeamTasks(team.id, ttasks); teamTaskForm.reset(); syncTeamDeadlineMin(); teamCategoryFilter.value = "all"; $("shared-dialog").close(); renderTeamArea(); toast("Team task added.");
  });

  function teamDeadlineDetail(dateStr) {
    const days = daysUntil(dateStr);
    if (days < 0) { const lateBy = Math.abs(days); return { text: `Overdue by ${lateBy} day${lateBy===1?"":"s"} (was ${formatDate(dateStr)})`, badge: 'overdue', label: 'Overdue' }; }
    if (days === 0) return { text: `Due today (${formatDate(dateStr)})`, badge: 'due-soon', label: 'Due today' };
    if (days === 1) return { text: `1 day left — due ${formatDate(dateStr)}`, badge: 'due-soon', label: '1 day left' };
    return { text: `${days} days left — due ${formatDate(dateStr)}`, badge: days <= 3 ? 'due-soon' : 'on-track', label: `${days} days left` };
  }

  function renderTeamTasks(team) {
    const openMembers = new Set(Array.from(teamTaskList.querySelectorAll(".member-statuses[open]"), box => box.closest(".team-task-card").dataset.taskId));
    const focusedCard = document.activeElement?.closest(".team-task-card");
    const focusedId = focusedCard?.dataset.taskId;
    const focusedSelector = document.activeElement?.classList.contains("action-team-progress") ? ".action-team-progress" : ".action-team-complete";
    let ttasks = getTeamTasks(team.id);
    if (ensureCompletionEntries(team, ttasks)) saveTeamTasks(team.id, ttasks);
    ttasks = [...ttasks].sort((a,b) => parseDeadline(a.deadline) - parseDeadline(b.deadline));
    ttasks = ttasks.filter((task) => teamCategoryFilter.value === "all" || categoryOf(task) === teamCategoryFilter.value);
    teamTaskList.innerHTML = "";
    ttasks.forEach((task) => {
      const me = currentUser.email;
      const my = (task.completions && task.completions[me]) || { completed: false, progress: 0 };
      const d = teamDeadlineDetail(task.deadline);
      const members = team.memberEmails || [];
      const doneCount = members.filter((m) => task.completions && task.completions[normalizeEmail(m)] && task.completions[normalizeEmail(m)].completed).length;

      const card = document.createElement("div"); card.className = "team-task-card"; card.dataset.taskId = task.id;
      const top = document.createElement("div"); top.className = "team-task-top";
      top.innerHTML = `<div><h3 class="team-task-title">${esc(task.title)}</h3><p class="team-task-meta">${esc(d.text)}</p>${task.notes ? `<p class="task-notes">${esc(task.notes)}</p>` : ''}<p class="team-task-meta" style="margin-top:6px;">Created by ${esc(shortName(task.createdBy))}</p></div><div class="badges"><span class="badge ${d.badge}">${d.label}</span></div>`;
      card.appendChild(top);
      top.querySelector(".badges").prepend(categoryBadge(task));

      const myBox = document.createElement("div"); myBox.className = "my-status-box";
      myBox.innerHTML = `<h4>Your status</h4><div class="status-controls"><button type="button" class="btn btn-sm ${my.completed ? 'btn-secondary' : 'btn-success'} action-team-complete">${my.completed ? 'Mark not completed' : 'Mark completed'}</button><div class="progress-inline"><label class="progress-label">Progress</label><input type="range" min="0" max="100" step="5" value="${Number(my.progress)||0}" class="action-team-progress"><span class="progress-value">${Number(my.progress)||0}%</span></div></div>`;
      card.appendChild(myBox);
      const progressSlider = myBox.querySelector("input"); progressSlider.setAttribute("aria-label", `Your progress for ${task.title}`);

      const ms = document.createElement("details");
      ms.className = "member-statuses";
      ms.open = openMembers.has(task.id);
      const summary = document.createElement("summary");
      summary.textContent = `Member progress · ${doneCount} of ${members.length} complete`;
      ms.append(summary);
      const grid = document.createElement("div"); grid.className = "member-status-grid";
      members.forEach((m) => {
        const st = (task.completions && task.completions[normalizeEmail(m)]) || { completed: false, progress: 0 };
        const item = document.createElement("div"); item.className = "member-status-item";
        item.innerHTML = `<div class="name">${esc(shortName(m))}${normalizeEmail(m)===me ? ' (You)' : ''}</div><div class="state ${st.completed ? 'done' : 'pending'}">${st.completed ? 'Completed' : 'Not completed'} • ${Number(st.progress)||0}%</div>`;
        grid.appendChild(item);
      });
      ms.appendChild(grid); card.appendChild(ms);

      if (normalizeEmail(task.createdBy) === me || normalizeEmail(team.ownerEmail) === me) {
        const ownerActions = document.createElement("div"); ownerActions.className = "task-owner-actions";
        const del = document.createElement("button"); del.className = "btn btn-danger btn-sm action-team-delete"; del.textContent = "Delete task";
        ownerActions.appendChild(del); card.appendChild(ownerActions);
      }

      teamTaskList.appendChild(card);
    });
    teamTaskEmpty.classList.toggle("hidden", ttasks.length !== 0);
    teamTaskEmpty.querySelector("h3").textContent = teamCategoryFilter.value === "all" ? "No group tasks yet." : "No tasks in this category";
    teamTaskEmpty.querySelector("p").textContent = teamCategoryFilter.value === "all" ? "Use Add task to schedule the first one." : "Choose another category to see more tasks.";
    if (focusedId) {
      const card = Array.from(teamTaskList.children).find((item) => item.dataset.taskId === focusedId);
      (card?.querySelector(focusedSelector) || teamCategoryFilter).focus({ preventScroll: true });
    }
  }

  teamTaskList.addEventListener("click", (e) => {
    if (!selectedTeamId) return; const team = getTeams().find((t) => t.id === selectedTeamId); if (!team) return;
    const card = e.target.closest(".team-task-card"); if (!card) return; const taskId = card.dataset.taskId;
    let ttasks = getTeamTasks(team.id); const task = ttasks.find((t) => t.id === taskId); if (!task) return;
    const me = currentUser.email; task.completions = task.completions || {};

    if (e.target.closest(".action-team-complete")) {
      toggleTeamCompletion(team, taskId);
      renderTeamTasks(team);
      return;
    }
    if (e.target.closest(".action-team-delete")) {
      if (normalizeEmail(task.createdBy) !== me && normalizeEmail(team.ownerEmail) !== me) return;
      ttasks = ttasks.filter((t) => t.id !== taskId); saveTeamTasks(team.id, ttasks); renderTeamTasks(team);
      toast(`Deleted “${task.title}”.`, "Undo", () => { const current = getTeamTasks(team.id); if (!current.some((item) => item.id === task.id)) current.push(task); saveTeamTasks(team.id, current); if (activeView === "team") renderTeamArea(); else renderTeamReminders(); toast("Team task restored."); }); return;
    }
  });
  teamTaskList.addEventListener("input", (e) => {
    const slider = e.target.closest(".action-team-progress"); if (!slider || !selectedTeamId) return;
    const team = getTeams().find((t) => t.id === selectedTeamId); if (!team) return;
    const card = e.target.closest(".team-task-card"); if (!card) return; const taskId = card.dataset.taskId;
    let ttasks = getTeamTasks(team.id); const task = ttasks.find((t) => t.id === taskId); if (!task) return;
    const me = currentUser.email; const value = Math.min(100, Math.max(0, Number(slider.value) || 0));
    card.querySelector(".progress-value").textContent = `${value}%`;
    task.completions = task.completions || {}; task.completions[me] = { completed: value === 100, progress: value, updatedAt: Date.now() };
    saveTeamTasks(team.id, ttasks);
  });
  teamTaskList.addEventListener("change", (event) => {
    if (!event.target.matches(".action-team-progress")) return;
    const id = event.target.closest(".team-task-card").dataset.taskId;
    const team = getTeams().find((item) => item.id === selectedTeamId);
    if (team) { const complete = Number(event.target.value) === 100; renderTeamTasks(team); Array.from(teamTaskList.children).find((card) => card.dataset.taskId === id)?.querySelector("input").focus({ preventScroll: true }); if (complete) toast("Your part is complete. Great teamwork!"); }
  });

  // Restore masked passwords whenever a form starts a new session.
  document.querySelectorAll('input[type="password"]').forEach(input => {
    const wrap = document.createElement("div");
    wrap.className = "password-wrap";
    input.replaceWith(wrap);
    wrap.append(input);
    const button = document.createElement("button");
    button.type = "button";
    button.className = "password-toggle";
    const name = input.labels[0]?.textContent.trim() || "Password";
    function setVisible(visible) {
      input.type = visible ? "text" : "password";
      button.innerHTML = icon(visible ? "eye-off" : "eye");
      button.setAttribute("aria-label", (visible ? "Hide " : "Show ") + name.toLowerCase());
      button.setAttribute("aria-pressed", String(visible));
    }
    setVisible(false);
    button.addEventListener("click", () => setVisible(input.type === "password"));
    input.form?.addEventListener("reset", () => setVisible(false));
    wrap.append(button);
  });

  // Refresh routine sessions when the date changes, including an overnight open tab.
  let lastDay = toISODate(todayAtMidnight());
  function refreshDay() {
    const day = toISODate(todayAtMidnight());
    if (day === lastDay) return;
    lastDay = day; updateTodayLabels();
    if (currentUser) renderPersonal();
  }
  setInterval(refreshDay, 60000);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) refreshDay(); });

  const brandEl = document.querySelector(".brand");
  if (brandEl) {
    brandEl.style.cursor = "pointer";
    brandEl.addEventListener("click", () => {
      if (currentUser) {
        setView("personal");
        planDate.value = toISODate(todayAtMidnight());
        activeFilter = "pending";
        categoryFilter.value = "all";
        taskSearch.value = "";
        renderPersonal();
      }
    });
  }

  // --- Init ---
  initTheme(); updateTodayLabels(); syncTeamDeadlineMin();
  const session = getSession();
  if (session && session.email && findUserByEmail(session.email)) { loginUser(session.email); }
  else { setSession(null); showAuth(true); }
})();
