<<<<<<< HEAD
# ToDoList · Personal Planner & Collaborative Workspace

A modern, local-first personal planning and team task management application with a built-in **Task Intelligence Engine** powered by historical task benchmarking and live behavioral learning.

Built with clean vanilla web technologies (HTML5, modern CSS, ES6+ JavaScript), ToDoList runs entirely in the browser with zero external framework dependencies, instant load times, and persistent offline storage.

---

## 🌟 Key Features

### 📅 Personal Planner
- **Interactive Calendar & Schedule**: Week strip navigation, day-by-day views, quick filters (*Today*, *Tomorrow*, *All dates*), and custom date pickers.
- **Dynamic Completion Analytics**: Real-time progress bar, completion percentage, and active summary metrics for selected periods.
- **Dual Display Modes**: Seamlessly toggle between a dense **List view** and a spacious **Card grid view**.
- **Instant Search & Quick Filters**: Search tasks on the fly (press `/` to focus), and filter by status (*All*, *Pending*, *Overdue*, *Done*) or category.
- **Sorting Options**: Sort your tasks by deadline, newest created, or progress percentage.
- **Recurring Tasks**: Create daily or weekly routines with custom day-of-the-week selection and optional end dates. Each recurrence session tracks its own progress independently.
- **Undo Actions & Notifications**: Interactive toasts with one-click undo support for task completions and changes.

### 🧠 Task Intelligence Engine (`intelligence.js`)
- **Hybrid Learning Model**:
  - **Empirical Baseline**: Synthesized from an enterprise dataset of 5,000 tasks (`To-Do List DataSet.xlsx`) covering software engineering, infrastructure, design, and operations.
  - **Live User Behavior**: Analyzes user-specific historical habits. If tasks in a specific category frequently become overdue or shifted, the engine adapts its warnings.
- **Deadline Reality Checks**: Real-time suggestions when setting deadlines. Warns about unrealistic timeframes and common delay reasons (*Technical Roadblocks*, *Scope Expansion*, *Dependency Blocks*, *Review Cycles*).
- **1-Click Deadline Optimization**: Suggests realistic target dates based on historical median completion times and allows one-click auto-adjustment.
- **Quiet Mode for Trivial Tasks**: Automatically avoids prompting on simple everyday errands (e.g., *"Buy groceries"*), staying focused on complex work, projects, and study tasks.

### 👥 Team Workspace & Collaboration
- **Shared Agenda**: Consolidated overview of shared tasks across all teams.
- **Custom Groups**: Create dedicated groups/teams with descriptions and member management.
- **In-Browser Invitations**: Send and accept invitations to collaborate with other user accounts stored within the browser environment.
- **Team Task Filtering**: Filter shared group tasks by category and track team-wide deliverables.

### 🔐 Authentication & Local-First Security
- **Multi-Account Support**: Full sign-in, account creation, and password reset/recovery flow.
- **Privacy & Offline First**: All user profiles, teams, invitations, and tasks are stored locally via HTML5 `localStorage`. No data leaves your machine.
- **Dark / Light Mode**: Beautiful dark mode by default with instant toggle to light theme, persisted to settings.
- **Accessible & Responsive**: Keyboard navigable, semantic markup, SVG icons, and responsive layouts designed for desktop and mobile viewports.

---

## 🛠️ Tech Stack

- **Frontend**: Vanilla HTML5, Modern CSS (CSS Grid, Flexbox, CSS Custom Properties), Vanilla JavaScript (ES6+ Modules / IIFE).
- **Storage**: Browser `localStorage` (Structured JSON persistence).
- **Typography**: Bundled local fonts (`DM Sans`, `Instrument Serif`).
- **Icons**: Inline SVG symbol system.
- **Dependencies**: **0 external npm packages or CDNs** — fully self-contained and offline capable.

---

## 📂 Project Structure

```
To_Do_List/
├── assets/
│   ├── fonts/
│   │   ├── dm-sans-latin.woff2
│   │   ├── DM-Sans-OFL.txt
│   │   ├── instrument-serif-latin.woff2
│   │   └── Instrument-Serif-OFL.txt
│   └── woodland.jpg                  # Background artwork for auth banner
├── app.js                            # Core application logic, auth, tasks & team workflows
├── index.html                         # Semantic HTML5 markup, SVG icons & dialog modals
├── intelligence.js                   # Task Intelligence Engine & benchmark heuristics
├── styles.css                        # Complete design system, theme variables & layouts
├── To-Do List DataSet.xlsx           # Historical reference dataset (5,000 tasks)
└── README.md                         # Project documentation
```

---

## 🚀 Getting Started

Because ToDoList has zero dependencies and no build step, you can run it immediately in any modern web browser:

### Option 1: Direct File Open
Simply double-click `index.html` or open it with your browser:
```bash
# Windows
start index.html

# macOS
open index.html

# Linux
xdg-open index.html
```

### Option 2: Local HTTP Server (Recommended)
Running through a local web server ensures optimal performance and standard browser storage handling:

```bash
# Using Python 3
python -m http.server 8000

# Using Node.js (npx)
npx serve .
```
Then navigate to `http://localhost:8000` in your browser.

---

## ⌨️ Keyboard Shortcuts & Tips

- <kbd>/</kbd> — Focus the task search input immediately.
- <kbd>Esc</kbd> — Close any open modal dialog (Task Editor, Settings, Create Group).
- **Quick Dates** — Use the **Today**, **Tomorrow**, and **All dates** buttons in the schedule panel to jump to matching tasks.
- **Progress Slider** — Drag the progress slider on any task card to update completion from 0% to 100%. Marking a task as 100% automatically completes it.

---

## 📊 Storage Schema (LocalStorage)

| Key Pattern | Description |
| :--- | :--- |
| `todolist.users.v1` | Array of registered user profiles (email, username, encrypted/hashed password records). |
| `todolist.session.v1` | Active user session state. |
| `todolist.tasks.user.<id>` | Individual user's personal tasks and recurrence configurations. |
| `todolist.teams.v1` | Registered groups/teams metadata and member lists. |
| `todolist.teamtasks.<teamId>` | Shared team task lists. |
| `todolist.invites.v1` | Pending invitations between accounts. |
| `todolist.theme.v1` | User theme preference (`dark` or `light`). |

---

## 📄 License

This project is licensed under the MIT License. Fonts (`DM Sans` and `Instrument Serif`) are distributed under the SIL Open Font License (OFL).
=======
# To-Do-List
>>>>>>> f6fbed56fa4649bb62d4b353900b42485e48ff7f
