# ◈ Sprint Planner

> A visual sprint planning tool for Scrum Masters — create tasks, drag-and-drop to assign team members, visualize load, and export your sprint plan.

## Features

- **Task backlog** — Create tasks with title, estimated hours, priority, and a brief summary
- **Drag & drop assignment** — Drag tasks from the backlog onto team member columns
- **Load visualization** — Per-member progress bar shows hours vs 40h capacity
- **Board / Backlog views** — Toggle between kanban board and flat list view
- **Export** — Download sprint plan as CSV or JSON

## Tech Stack

- React (JSX) with hooks
- HTML5 Drag and Drop API (no external DnD library)
- Zero dependencies beyond React

## Usage

1. **Add tasks** — Click `+ Task`, fill in title, hours, priority, summary
2. **Assign** — Drag a task card from the Backlog onto a team member column
3. **Reassign** — Drag between member columns, or click × to return to backlog
4. **Export** — ↓ CSV or ↓ JSON to download the sprint plan

---

Built with the Personal Agent Team workflow.
