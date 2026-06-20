import { useState, useRef, useCallback } from "react";

// ─── Design tokens ───────────────────────────────────────────────────────────
const COLOR = {
  bg: "#0D1117",
  surface: "#161B22",
  border: "#21262D",
  accent: "#3FB950",      // GitHub-green — signals "ship it"
  accentSoft: "#1C3828",
  accentWarm: "#F78166",  // coral for hours/load warnings
  text: "#E6EDF3",
  muted: "#7D8590",
  cardBg: "#1C2128",
  highlight: "#2D333B",
};

const FONT = {
  display: "'JetBrains Mono', 'Fira Code', monospace",
  body: "'Inter', system-ui, sans-serif",
};

// ─── Seed data ────────────────────────────────────────────────────────────────
const SEED_TASKS = [
  { id: "t1", title: "Design system architecture", hours: 8, summary: "Define component hierarchy, state management strategy, and API contracts for the new platform.", status: "backlog", assignee: null, priority: "high" },
  { id: "t2", title: "Implement auth flow", hours: 5, summary: "OAuth2 login, JWT refresh logic, session persistence with secure cookie handling.", status: "backlog", assignee: null, priority: "high" },
  { id: "t3", title: "Build dashboard UI", hours: 6, summary: "Main metrics page with charts, filters, and drill-down navigation panels.", status: "backlog", assignee: null, priority: "medium" },
  { id: "t4", title: "Write API integration tests", hours: 4, summary: "Full coverage of REST endpoints including edge cases, error states, and rate-limit scenarios.", status: "backlog", assignee: null, priority: "medium" },
  { id: "t5", title: "Database schema migration", hours: 3, summary: "Migrate legacy tables to normalized schema, write rollback scripts, test on staging.", status: "backlog", assignee: null, priority: "high" },
  { id: "t6", title: "Performance profiling", hours: 4, summary: "Identify bottlenecks in render pipeline, optimize heavy queries, target <200ms TTFB.", status: "backlog", assignee: null, priority: "low" },
  { id: "t7", title: "Documentation & ADRs", hours: 3, summary: "Update README, write Architecture Decision Records for key technical choices made.", status: "backlog", assignee: null, priority: "low" },
  { id: "t8", title: "Accessibility audit", hours: 2, summary: "WCAG 2.1 AA audit, fix keyboard nav issues, add ARIA labels to interactive elements.", status: "backlog", assignee: null, priority: "medium" },
];

const SEED_MEMBERS = [
  { id: "m1", name: "Alex Chen", role: "Backend Dev", avatar: "AC", color: "#58A6FF" },
  { id: "m2", name: "Priya Nair", role: "Frontend Dev", avatar: "PN", color: "#BC8CFF" },
  { id: "m3", name: "Jordan Kim", role: "Full Stack", avatar: "JK", color: "#F78166" },
  { id: "m4", name: "Sam Torres", role: "QA Engineer", avatar: "ST", color: "#3FB950" },
];

const PRIORITY_COLOR = { high: "#F78166", medium: "#E3B341", low: "#3FB950" };

// ─── Utils ────────────────────────────────────────────────────────────────────
const totalHours = (tasks) => tasks.reduce((s, t) => s + t.hours, 0);
const uid = () => Math.random().toString(36).slice(2, 9);

function exportCSV(tasks, members) {
  const memberMap = Object.fromEntries(members.map((m) => [m.id, m.name]));
  const rows = [["ID", "Title", "Hours", "Priority", "Assignee", "Summary"]];
  tasks.forEach((t) => {
    rows.push([t.id, t.title, t.hours, t.priority, memberMap[t.assignee] || "Unassigned", `"${t.summary}"`]);
  });
  const csv = rows.map((r) => r.join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `sprint-plan-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

function exportJSON(tasks, members, sprint) {
  const data = { sprint, members, tasks, exportedAt: new Date().toISOString() };
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `sprint-plan-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

// ─── Components ──────────────────────────────────────────────────────────────

function Avatar({ member, size = 32 }) {
  return (
    <div style={{
      width: size, height: size, borderRadius: "50%",
      background: member.color + "33",
      border: `2px solid ${member.color}`,
      display: "flex", alignItems: "center", justifyContent: "center",
      fontSize: size * 0.35, fontWeight: 700, color: member.color,
      fontFamily: FONT.display, flexShrink: 0,
    }}>
      {member.avatar}
    </div>
  );
}

function PriorityBadge({ priority }) {
  return (
    <span style={{
      fontSize: 10, fontWeight: 700, letterSpacing: "0.08em",
      textTransform: "uppercase", fontFamily: FONT.display,
      color: PRIORITY_COLOR[priority], background: PRIORITY_COLOR[priority] + "22",
      padding: "2px 7px", borderRadius: 4, border: `1px solid ${PRIORITY_COLOR[priority]}44`,
    }}>
      {priority}
    </span>
  );
}

function TaskCard({ task, members, onDragStart, compact = false }) {
  const assignee = members.find((m) => m.id === task.assignee);
  return (
    <div
      draggable
      onDragStart={(e) => onDragStart(e, task.id)}
      style={{
        background: COLOR.cardBg, border: `1px solid ${COLOR.border}`,
        borderRadius: 8, padding: compact ? "10px 12px" : "14px 16px",
        cursor: "grab", userSelect: "none",
        transition: "border-color 0.15s, transform 0.1s",
        borderLeft: `3px solid ${PRIORITY_COLOR[task.priority]}`,
      }}
      onMouseEnter={(e) => { e.currentTarget.style.borderColor = COLOR.accent; e.currentTarget.style.transform = "translateY(-1px)"; }}
      onMouseLeave={(e) => { e.currentTarget.style.borderColor = COLOR.border; e.currentTarget.style.transform = "translateY(0)"; }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8, marginBottom: 6 }}>
        <span style={{ fontFamily: FONT.body, fontSize: compact ? 12 : 13, fontWeight: 600, color: COLOR.text, lineHeight: 1.4 }}>
          {task.title}
        </span>
        <span style={{
          fontFamily: FONT.display, fontSize: 12, fontWeight: 700,
          color: COLOR.accentWarm, background: COLOR.accentWarm + "18",
          padding: "2px 8px", borderRadius: 5, flexShrink: 0,
        }}>
          {task.hours}h
        </span>
      </div>
      {!compact && (
        <p style={{ fontFamily: FONT.body, fontSize: 11, color: COLOR.muted, margin: "0 0 8px", lineHeight: 1.5 }}>
          {task.summary}
        </p>
      )}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <PriorityBadge priority={task.priority} />
        {assignee && <Avatar member={assignee} size={22} />}
      </div>
    </div>
  );
}

function MemberColumn({ member, tasks, members, onDrop, onDragOver, onDragStart, onRemoveTask }) {
  const memberTasks = tasks.filter((t) => t.assignee === member.id);
  const load = totalHours(memberTasks);
  const loadPct = Math.min(100, (load / 40) * 100);
  const overloaded = load > 40;

  return (
    <div
      onDrop={(e) => onDrop(e, member.id)}
      onDragOver={onDragOver}
      style={{
        background: COLOR.surface, border: `1px solid ${COLOR.border}`,
        borderRadius: 12, padding: 16, minWidth: 220, flex: 1,
        display: "flex", flexDirection: "column", gap: 10,
        transition: "border-color 0.15s",
      }}
      onDragEnter={(e) => e.currentTarget.style.borderColor = member.color}
      onDragLeave={(e) => e.currentTarget.style.borderColor = COLOR.border}
    >
      {/* Member header */}
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <Avatar member={member} size={36} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontFamily: FONT.body, fontSize: 13, fontWeight: 700, color: COLOR.text }}>{member.name}</div>
          <div style={{ fontFamily: FONT.display, fontSize: 10, color: COLOR.muted, marginTop: 1 }}>{member.role}</div>
        </div>
        <span style={{
          fontFamily: FONT.display, fontSize: 12, fontWeight: 700,
          color: overloaded ? COLOR.accentWarm : COLOR.accent,
        }}>
          {load}h
        </span>
      </div>

      {/* Load bar */}
      <div style={{ height: 4, background: COLOR.border, borderRadius: 4, overflow: "hidden" }}>
        <div style={{
          height: "100%", width: `${loadPct}%`,
          background: overloaded ? COLOR.accentWarm : member.color,
          borderRadius: 4, transition: "width 0.3s",
        }} />
      </div>

      {/* Drop zone hint */}
      {memberTasks.length === 0 && (
        <div style={{
          border: `1px dashed ${COLOR.border}`, borderRadius: 8,
          padding: "24px 12px", textAlign: "center",
          color: COLOR.muted, fontSize: 11, fontFamily: FONT.body,
        }}>
          Drop tasks here
        </div>
      )}

      {/* Tasks */}
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        {memberTasks.map((task) => (
          <div key={task.id} style={{ position: "relative" }}>
            <TaskCard task={task} members={members} onDragStart={onDragStart} compact />
            <button
              onClick={() => onRemoveTask(task.id)}
              style={{
                position: "absolute", top: 6, right: 6,
                background: "none", border: "none", cursor: "pointer",
                color: COLOR.muted, fontSize: 14, padding: "0 2px", lineHeight: 1,
                opacity: 0,
              }}
              onMouseEnter={(e) => e.currentTarget.style.opacity = 1}
              onMouseLeave={(e) => e.currentTarget.style.opacity = 0}
              title="Return to backlog"
            >
              ×
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

function AddTaskModal({ onAdd, onClose }) {
  const [form, setForm] = useState({ title: "", hours: "", summary: "", priority: "medium" });
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const valid = form.title.trim() && Number(form.hours) > 0;

  const inputStyle = {
    background: COLOR.bg, border: `1px solid ${COLOR.border}`, borderRadius: 8,
    padding: "10px 14px", color: COLOR.text, fontFamily: FONT.body, fontSize: 13,
    width: "100%", outline: "none", boxSizing: "border-box",
  };

  return (
    <div style={{
      position: "fixed", inset: 0, background: "#00000088", display: "flex",
      alignItems: "center", justifyContent: "center", zIndex: 100,
    }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div style={{
        background: COLOR.surface, border: `1px solid ${COLOR.border}`,
        borderRadius: 16, padding: 32, width: 480, maxWidth: "95vw",
      }}>
        <h2 style={{ fontFamily: FONT.display, color: COLOR.text, margin: "0 0 24px", fontSize: 18 }}>
          + New Task
        </h2>
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <input placeholder="Task title" style={inputStyle} value={form.title} onChange={(e) => set("title", e.target.value)} />
          <div style={{ display: "flex", gap: 12 }}>
            <input type="number" placeholder="Hours" style={{ ...inputStyle, flex: 1 }} value={form.hours} onChange={(e) => set("hours", e.target.value)} min={1} />
            <select style={{ ...inputStyle, flex: 1 }} value={form.priority} onChange={(e) => set("priority", e.target.value)}>
              <option value="high">High priority</option>
              <option value="medium">Medium priority</option>
              <option value="low">Low priority</option>
            </select>
          </div>
          <textarea
            placeholder="Brief summary of what this task involves…"
            style={{ ...inputStyle, minHeight: 80, resize: "vertical" }}
            value={form.summary}
            onChange={(e) => set("summary", e.target.value)}
          />
        </div>
        <div style={{ display: "flex", gap: 10, marginTop: 24 }}>
          <button
            disabled={!valid}
            onClick={() => { onAdd({ id: uid(), ...form, hours: Number(form.hours), status: "backlog", assignee: null }); onClose(); }}
            style={{
              flex: 1, background: valid ? COLOR.accent : COLOR.border,
              color: valid ? COLOR.bg : COLOR.muted, border: "none", borderRadius: 8,
              padding: "11px 0", fontFamily: FONT.display, fontWeight: 700, fontSize: 13,
              cursor: valid ? "pointer" : "not-allowed", transition: "background 0.2s",
            }}
          >
            Add Task
          </button>
          <button onClick={onClose} style={{
            background: "none", border: `1px solid ${COLOR.border}`, borderRadius: 8,
            padding: "11px 20px", color: COLOR.muted, fontFamily: FONT.body, cursor: "pointer",
          }}>
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}

function SprintStats({ tasks, members }) {
  const assigned = tasks.filter((t) => t.assignee);
  const unassigned = tasks.filter((t) => !t.assignee);
  const totalH = totalHours(tasks);
  const assignedH = totalHours(assigned);
  const stats = [
    { label: "Total tasks", value: tasks.length },
    { label: "Assigned", value: assigned.length },
    { label: "Unassigned", value: unassigned.length, warn: unassigned.length > 0 },
    { label: "Total hours", value: `${totalH}h` },
    { label: "Assigned hours", value: `${assignedH}h` },
  ];
  return (
    <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
      {stats.map((s) => (
        <div key={s.label} style={{
          background: COLOR.surface, border: `1px solid ${COLOR.border}`,
          borderRadius: 10, padding: "10px 16px", display: "flex", flexDirection: "column", gap: 2,
        }}>
          <span style={{ fontFamily: FONT.display, fontSize: 20, fontWeight: 700, color: s.warn ? COLOR.accentWarm : COLOR.accent }}>
            {s.value}
          </span>
          <span style={{ fontFamily: FONT.body, fontSize: 11, color: COLOR.muted }}>{s.label}</span>
        </div>
      ))}
    </div>
  );
}

// ─── Main App ─────────────────────────────────────────────────────────────────
export default function SprintPlanner() {
  const [tasks, setTasks] = useState(SEED_TASKS);
  const [members] = useState(SEED_MEMBERS);
  const [showModal, setShowModal] = useState(false);
  const [sprintName, setSprintName] = useState("Sprint 42");
  const [view, setView] = useState("board"); // "board" | "backlog"
  const draggingId = useRef(null);

  const backlogTasks = tasks.filter((t) => !t.assignee);

  const onDragStart = useCallback((e, taskId) => {
    draggingId.current = taskId;
    e.dataTransfer.effectAllowed = "move";
  }, []);

  const onDragOver = useCallback((e) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
  }, []);

  const onDrop = useCallback((e, memberId) => {
    e.preventDefault();
    if (!draggingId.current) return;
    setTasks((prev) => prev.map((t) => t.id === draggingId.current ? { ...t, assignee: memberId } : t));
    draggingId.current = null;
  }, []);

  const onDropBacklog = useCallback((e) => {
    e.preventDefault();
    if (!draggingId.current) return;
    setTasks((prev) => prev.map((t) => t.id === draggingId.current ? { ...t, assignee: null } : t));
    draggingId.current = null;
  }, []);

  const onRemoveTask = useCallback((taskId) => {
    setTasks((prev) => prev.map((t) => t.id === taskId ? { ...t, assignee: null } : t));
  }, []);

  const onDeleteTask = useCallback((taskId) => {
    setTasks((prev) => prev.filter((t) => t.id !== taskId));
  }, []);

  const Btn = ({ children, onClick, accent, style: s = {} }) => (
    <button onClick={onClick} style={{
      background: accent ? COLOR.accent : "none",
      border: `1px solid ${accent ? COLOR.accent : COLOR.border}`,
      color: accent ? COLOR.bg : COLOR.muted,
      borderRadius: 8, padding: "8px 16px",
      fontFamily: FONT.display, fontSize: 12, fontWeight: 700,
      cursor: "pointer", transition: "all 0.15s", ...s,
    }}
      onMouseEnter={(e) => { if (!accent) e.currentTarget.style.borderColor = COLOR.text; e.currentTarget.style.color = accent ? COLOR.bg : COLOR.text; }}
      onMouseLeave={(e) => { if (!accent) e.currentTarget.style.borderColor = COLOR.border; e.currentTarget.style.color = accent ? COLOR.bg : COLOR.muted; }}
    >
      {children}
    </button>
  );

  return (
    <div style={{ background: COLOR.bg, minHeight: "100vh", color: COLOR.text, fontFamily: FONT.body }}>
      {/* Header */}
      <div style={{
        background: COLOR.surface, borderBottom: `1px solid ${COLOR.border}`,
        padding: "16px 24px", display: "flex", alignItems: "center", gap: 16, flexWrap: "wrap",
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <span style={{ fontFamily: FONT.display, fontSize: 22, color: COLOR.accent, fontWeight: 900 }}>◈</span>
          <input
            value={sprintName}
            onChange={(e) => setSprintName(e.target.value)}
            style={{
              background: "none", border: "none", fontFamily: FONT.display,
              fontSize: 18, fontWeight: 800, color: COLOR.text, outline: "none",
              cursor: "text", minWidth: 140,
            }}
          />
        </div>
        <div style={{ flex: 1 }} />
        <div style={{ display: "flex", gap: 8 }}>
          {["board", "backlog"].map((v) => (
            <Btn key={v} onClick={() => setView(v)} accent={view === v}>
              {v === "board" ? "⊞ Board" : "☰ Backlog"}
            </Btn>
          ))}
        </div>
        <Btn onClick={() => setShowModal(true)} accent>+ Task</Btn>
        <Btn onClick={() => exportCSV(tasks, members)}>↓ CSV</Btn>
        <Btn onClick={() => exportJSON(tasks, members, sprintName)}>↓ JSON</Btn>
      </div>

      <div style={{ padding: "24px", maxWidth: 1400, margin: "0 auto" }}>
        {/* Stats bar */}
        <div style={{ marginBottom: 24 }}>
          <SprintStats tasks={tasks} members={members} />
        </div>

        {view === "board" ? (
          <>
            {/* Backlog drop zone (compact) */}
            <div
              onDrop={onDropBacklog}
              onDragOver={onDragOver}
              style={{
                background: COLOR.surface, border: `1px dashed ${COLOR.border}`,
                borderRadius: 12, padding: 16, marginBottom: 20,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: backlogTasks.length ? 12 : 0 }}>
                <span style={{ fontFamily: FONT.display, fontSize: 12, color: COLOR.muted, fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase" }}>
                  Backlog
                </span>
                <span style={{
                  fontFamily: FONT.display, fontSize: 11, fontWeight: 700,
                  color: backlogTasks.length > 0 ? COLOR.accentWarm : COLOR.muted,
                  background: (backlogTasks.length > 0 ? COLOR.accentWarm : COLOR.muted) + "22",
                  padding: "1px 8px", borderRadius: 10,
                }}>
                  {backlogTasks.length} tasks · {totalHours(backlogTasks)}h
                </span>
              </div>
              {backlogTasks.length > 0 ? (
                <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                  {backlogTasks.map((task) => (
                    <div key={task.id} style={{ width: 260 }}>
                      <TaskCard task={task} members={members} onDragStart={onDragStart} />
                    </div>
                  ))}
                </div>
              ) : (
                <div style={{ color: COLOR.muted, fontSize: 12, fontFamily: FONT.body, paddingTop: 4 }}>
                  ✓ All tasks assigned — drag from a member column to return tasks here
                </div>
              )}
            </div>

            {/* Member board */}
            <div style={{ display: "flex", gap: 16, overflowX: "auto", paddingBottom: 8 }}>
              {members.map((m) => (
                <MemberColumn
                  key={m.id} member={m} tasks={tasks} members={members}
                  onDrop={onDrop} onDragOver={onDragOver} onDragStart={onDragStart}
                  onRemoveTask={onRemoveTask}
                />
              ))}
            </div>
          </>
        ) : (
          /* Backlog list view */
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 8 }}>
              <span style={{ fontFamily: FONT.display, fontSize: 13, color: COLOR.muted }}>
                {tasks.length} tasks total · {totalHours(tasks)}h
              </span>
            </div>
            {tasks.map((task) => {
              const assignee = members.find((m) => m.id === task.assignee);
              return (
                <div key={task.id} style={{
                  background: COLOR.surface, border: `1px solid ${COLOR.border}`,
                  borderRadius: 10, padding: "14px 18px",
                  borderLeft: `3px solid ${PRIORITY_COLOR[task.priority]}`,
                  display: "flex", gap: 16, alignItems: "center",
                }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 600, fontSize: 14, marginBottom: 4 }}>{task.title}</div>
                    <div style={{ fontSize: 12, color: COLOR.muted, lineHeight: 1.5 }}>{task.summary}</div>
                  </div>
                  <div style={{ display: "flex", gap: 12, alignItems: "center", flexShrink: 0 }}>
                    <PriorityBadge priority={task.priority} />
                    <span style={{ fontFamily: FONT.display, fontSize: 13, fontWeight: 700, color: COLOR.accentWarm }}>{task.hours}h</span>
                    {assignee
                      ? <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                          <Avatar member={assignee} size={26} />
                          <span style={{ fontSize: 12, color: COLOR.muted }}>{assignee.name}</span>
                        </div>
                      : <span style={{ fontSize: 12, color: COLOR.muted, fontFamily: FONT.display }}>Unassigned</span>
                    }
                    <button
                      onClick={() => onDeleteTask(task.id)}
                      style={{
                        background: "none", border: `1px solid ${COLOR.border}`, borderRadius: 6,
                        color: COLOR.muted, cursor: "pointer", padding: "3px 8px", fontSize: 12,
                      }}
                      title="Delete task"
                    >
                      ✕
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {showModal && <AddTaskModal onAdd={(t) => setTasks((p) => [...p, t])} onClose={() => setShowModal(false)} />}
    </div>
  );
}
