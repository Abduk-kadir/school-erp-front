import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import FullCalendar from "@fullcalendar/react";
import dayGridPlugin from "@fullcalendar/daygrid";
import timeGridPlugin from "@fullcalendar/timegrid";
import interactionPlugin from "@fullcalendar/interaction";
import { Icon } from "@iconify/react/dist/iconify.js";
import axios from "axios";
import baseURL from "../../utils/baseUrl";
import "../../assets/css/mastercom.css";

const TODO_API = `${baseURL}/api/admin/EmployeeTodo`;

const authHeaders = () => {
  const token = localStorage.getItem("token");
  return {
    Accept: "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
};

const pad = (n) => String(n).padStart(2, "0");

const dateKey = (date) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

const parseTodoDate = (value) => {
  if (!value) return null;
  const date = new Date(
    typeof value === "string" && /^\d{4}-\d{2}-\d{2} /.test(value)
      ? value.replace(" ", "T")
      : value
  );
  return Number.isNaN(date.getTime()) ? null : date;
};

const UPCOMING = "#198754";
const OVERDUE = "#d97706";

const formatDate = (value) => {
  const date = parseTodoDate(value);
  if (!date) return "-";
  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
};

const toCalendarDate = (value) => {
  if (!value) return null;
  if (typeof value === "string") {
    if (/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}/.test(value)) return value.replace(" ", "T");
    if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(value)) return value;
  }
  const date = parseTodoDate(value);
  if (!date) return null;
  return `${dateKey(date)}T${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
};

const calendarStyles = `
  .chfi-wrapper .chfi-card .card-body.todo-view-body { padding: 10px 12px; font-size: 0.85rem; line-height: 1.35; }
  .chfi-wrapper .chfi-card .todo-view-body .tab-btn { height: 30px; padding: 0 10px; font-size: 0.85rem; }
  .todo-view-body .badge { font-size: 0.78rem; font-weight: 700; }
  .todo-view-body .alert, .todo-view-body .small { font-size: 0.85rem; }
  .todo-legend { margin-left: auto; font-size: 0.78rem; font-weight: 600; color: #475569; }
  .todo-calendar .fc {
    --fc-border-color: rgba(148, 163, 184, 0.3);
    --fc-today-bg-color: rgba(37, 99, 235, 0.06);
    --fc-now-indicator-color: ${OVERDUE};
    font-size: 0.85rem;
  }
  .todo-calendar .fc .fc-toolbar { flex-wrap: wrap; gap: 6px; }
  .todo-calendar .fc .fc-toolbar.fc-header-toolbar { margin-bottom: 6px; }
  .todo-calendar .fc .fc-toolbar-title { font-size: 0.85rem !important; color: #1e3a8a; font-weight: 700; margin: 0; }
  .todo-calendar .fc .fc-toolbar-chunk { align-items: center; }
  .todo-calendar .fc .fc-button-primary {
    min-width: 0 !important;
    height: 28px;
    font-size: 0.75rem;
    padding: 0 8px;
    line-height: 1;
    background: #ffffff;
    border: 1px solid rgba(37, 99, 235, 0.35);
    color: #1d4ed8;
    font-weight: 700 !important;
    text-transform: capitalize;
    box-shadow: none;
  }
  .todo-calendar .fc .fc-button-primary:hover,
  .todo-calendar .fc .fc-button-primary:not(:disabled).fc-button-active {
    background: #2563eb;
    border-color: #2563eb;
    color: #ffffff;
  }
  .todo-calendar .fc .fc-button-primary:disabled { opacity: 0.5; }
  .todo-calendar .fc .fc-col-header-cell {
    background: linear-gradient(180deg, #f1f5f9 0%, #e2e8f0 100%);
    padding: 1px 0;
  }
  .todo-calendar .fc .fc-col-header-cell-cushion { color: #1e3a8a; text-transform: uppercase; font-weight: 700; font-size: 0.85rem; padding: 4px 2px; }
  .todo-calendar .fc .fc-daygrid-day-number { color: #0f172a; font-weight: 700; font-size: 0.85rem; padding: 0; width: 22px; height: 22px; margin: 1px 2px 0 0; }
  .todo-calendar .fc .fc-daygrid-body-unbalanced .fc-daygrid-day-events { min-height: 20px; margin-bottom: 2px; }
  .todo-calendar .fc .fc-timegrid-slot-label-cushion,
  .todo-calendar .fc .fc-timegrid-axis-cushion { font-size: 0.85rem; }
  .todo-calendar .fc .fc-event { cursor: pointer; border-radius: 4px; padding: 0 3px; font-size: 0.85rem; line-height: 1.35; }
  .todo-calendar .fc .fc-event .fc-event-main { padding: 0; background-color: transparent !important; color: #ffffff !important; }
  .todo-calendar .fc .fc-event.todo-event-upcoming { background-color: ${UPCOMING} !important; border-color: ${UPCOMING} !important; color: #ffffff !important; }
  .todo-calendar .fc .fc-event.todo-event-overdue { background-color: ${OVERDUE} !important; border-color: ${OVERDUE} !important; color: #ffffff !important; }
  .todo-calendar .fc .fc-daygrid-more-link { font-size: 0.78rem; font-weight: 600; padding: 0 3px; }
  .todo-recent { overflow-y: auto; font-size: 0.85rem; font-family: "Helvetica Neue", Helvetica; color: #0f172a; }
  .todo-day-card { display: flex; flex: 1 0 auto; border: 1px solid rgba(59, 130, 246, 0.18); border-radius: 10px; overflow: hidden; background: #fff; }
  .todo-day-date { width: 110px; flex-shrink: 0; background: #f8fafc; line-height: 1.35; font-weight: 700; }
  .todo-day-date.is-today { background: rgba(37, 99, 235, 0.07); }
  .todo-day-num { font-size: 0.85rem; font-weight: 700; }
  .todo-day-weekday { color: #1e3a8a; text-transform: uppercase; }
  .todo-day-heading { color: #1e3a8a; font-weight: 700; }
  .todo-task-item { background: #f8fafc; border: 1px solid rgba(148, 163, 184, 0.2); border-radius: 8px; cursor: pointer; text-align: left; width: 100%; font-family: inherit; font-size: 0.85rem; font-weight: 400; color: #0f172a; }
  .todo-task-item:hover { background: rgba(37, 99, 235, 0.06); }
  .todo-task-time { min-width: 64px; font-weight: 700; }
`;

const TodoListView = () => {
  const [todos, setTodos] = useState([]);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [activeTab, setActiveTab] = useState("calendar");
  const [calendarView, setCalendarView] = useState("dayGridMonth");
  const [selectedTodo, setSelectedTodo] = useState(null);
  const [monthHeight, setMonthHeight] = useState(300);
  const calendarRef = useRef(null);

  const measureMonth = () => {
    const node = calendarRef.current;
    if (node?.offsetHeight && node.querySelector(".fc-dayGridMonth-view")) {
      setMonthHeight(node.getBoundingClientRect().height);
    }
  };

  const showRecent = () => {
    measureMonth();
    setActiveTab("recent");
  };

  const loadTodos = useCallback(async () => {
    setLoading(true);
    setErrorMsg("");
    try {
      const res = await axios.get(`${TODO_API}/`, {
        params: { page: 1, limit: 100, search: "" },
        headers: authHeaders(),
      });
      const result = res.data?.data;
      const rows = result?.rows || result?.data || [];
      setTodos(Array.isArray(rows) ? rows : []);
    } catch (error) {
      setTodos([]);
      setErrorMsg(error.response?.data?.message || "Unable to load ToDo tasks.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTodos();
  }, [loadTodos]);

  const events = useMemo(() => {
    const now = new Date();
    return todos
      .map((todo) => {
        const start = toCalendarDate(todo.datetime);
        if (!start) return null;
        const isOverdue = new Date(start) < now;
        const color = isOverdue ? OVERDUE : UPCOMING;
        return {
          id: String(todo.id),
          title: todo.message,
          start,
          allDay: false,
          backgroundColor: color,
          borderColor: color,
          textColor: "#ffffff",
          classNames: [isOverdue ? "todo-event-overdue" : "todo-event-upcoming"],
          extendedProps: { todo, status: isOverdue ? "Overdue" : "Upcoming" },
        };
      })
      .filter(Boolean);
  }, [todos]);

  const recentDays = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return [-1, 0, 1].map((offset) => {
      const date = new Date(today);
      date.setDate(today.getDate() + offset);
      const key = dateKey(date);
      const tasks = todos
        .map((todo) => ({ todo, date: parseTodoDate(todo.datetime) }))
        .filter((item) => item.date && dateKey(item.date) === key)
        .sort((a, b) => a.date - b.date);
      return { date, key, isToday: offset === 0, tasks };
    });
  }, [todos]);

  const recentCount = recentDays.reduce((sum, day) => sum + day.tasks.length, 0);

  return (
    <>
      <style>{calendarStyles}</style>
      <div className="adm-panel">
        <div className="chfi-card">
          <div className="card-header">
            <div className="header-row">
              <span className="header-icon">
                <Icon icon="solar:calendar-bold-duotone" width="16" />
              </span>
              <div>
                <h5 className="card-title">Todo List Dashboard</h5>
              </div>
              <div className="header-meta">
                <button
                  type="button"
                  className="chfi-modal-close"
                  style={{ width: 28, height: 28 }}
                  title="Refresh"
                  aria-label="Refresh"
                  disabled={loading}
                  onClick={loadTodos}
                >
                  <Icon icon="solar:refresh-bold-duotone" width="16" />
                </button>
              </div>
            </div>
          </div>

          <div className="card-body todo-view-body">
            <div className="tab-bar mb-2 flex-wrap" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "calendar"}
                className={`tab-btn ${activeTab === "calendar" ? "tab-btn-active" : ""}`}
                onClick={() => setActiveTab("calendar")}
              >
                <Icon icon="solar:calendar-mark-bold-duotone" width="16" />
                Monthly Calendar
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "recent"}
                className={`tab-btn ${activeTab === "recent" ? "tab-btn-active" : ""}`}
                onClick={showRecent}
              >
                <Icon icon="solar:checklist-minimalistic-bold-duotone" width="16" />
                Last 3 Days List
                <span className="badge bg-primary rounded-pill">{recentCount}</span>
              </button>
              <div className="todo-legend d-flex align-items-center gap-3">
                {[
                  ["Upcoming", UPCOMING],
                  ["Overdue", OVERDUE],
                ].map(([label, color]) => (
                  <span className="d-flex align-items-center gap-1" key={label}>
                    <span
                      className="rounded-circle"
                      style={{ width: 8, height: 8, backgroundColor: color }}
                    />
                    {label}
                  </span>
                ))}
              </div>
            </div>

            {errorMsg && (
              <div className="alert alert-warning alert-dismissible fade show" role="alert">
                {errorMsg}
                <button type="button" className="btn-close" onClick={() => setErrorMsg("")} />
              </div>
            )}

            {loading && (
              <div className="text-center mb-2 small">
                <span className="spinner-border spinner-border-sm text-primary" role="status" />
                <span className="ms-2 text-secondary">Loading tasks...</span>
              </div>
            )}

            {activeTab === "calendar" && (
              <div
                className="todo-calendar"
                ref={calendarRef}
                onClickCapture={measureMonth}
              >
                <FullCalendar
                  plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin]}
                  initialView="dayGridMonth"
                  headerToolbar={{
                    left: "prev,next today",
                    center: "title",
                    right: "dayGridMonth,timeGridWeek,timeGridDay",
                  }}
                  buttonText={{ today: "Today", month: "Month", week: "Week", day: "Day" }}
                  events={events}
                  eventClick={(info) => setSelectedTodo(info.event.extendedProps.todo)}
                  height={calendarView === "dayGridMonth" ? "auto" : 320}
                  datesSet={(info) => setCalendarView(info.view.type)}
                  fixedWeekCount={false}
                  dayMaxEvents={1}
                  moreLinkClick="popover"
                  nowIndicator
                  editable={false}
                  selectable={false}
                  displayEventTime
                  eventTimeFormat={{
                    hour: "2-digit",
                    minute: "2-digit",
                    meridiem: "short",
                    hour12: true,
                  }}
                  eventDisplay="block"
                  slotMinTime="06:00:00"
                  slotMaxTime="22:00:00"
                  firstDay={1}
                />
              </div>
            )}

            {activeTab === "recent" && (
              <div className="todo-recent d-flex flex-column gap-2" style={{ height: monthHeight }}>
                {recentDays.map((day) => (
                  <div key={day.key} className="todo-day-card">
                    <div
                      className={`todo-day-date d-flex flex-column align-items-center justify-content-center p-2 text-center ${
                        day.isToday ? "is-today" : ""
                      }`}
                    >
                      <span className={`todo-day-num ${day.isToday ? "text-primary" : ""}`}>
                        {day.date.getDate()}
                      </span>
                      <span>
                        {day.date.toLocaleDateString("en-IN", { month: "short", year: "numeric" })}
                      </span>
                      <span className="todo-day-weekday">
                        {day.date.toLocaleDateString("en-IN", { weekday: "short" })}
                      </span>
                      {day.isToday && <span className="badge bg-primary mt-1">Today</span>}
                    </div>
                    <div className="flex-grow-1 p-2" style={{ minWidth: 0 }}>
                      <div className="d-flex justify-content-between align-items-center mb-1">
                        <span className="todo-day-heading d-flex align-items-center gap-1">
                          <Icon icon="solar:checklist-bold-duotone" width="14" className="text-primary" />
                          Scheduled Tasks
                        </span>
                        <span className="badge bg-light text-secondary border">
                          {day.tasks.length} {day.tasks.length === 1 ? "Task" : "Tasks"}
                        </span>
                      </div>
                      {day.tasks.length > 0 ? (
                        <div className="d-flex flex-column gap-1">
                          {day.tasks.map(({ todo, date }) => (
                            <button
                              type="button"
                              key={todo.id}
                              className="todo-task-item d-flex align-items-center gap-2 px-2 py-1"
                              onClick={() => setSelectedTodo(todo)}
                            >
                              <span className="todo-task-time text-primary flex-shrink-0">
                                {date.toLocaleTimeString("en-IN", {
                                  hour: "2-digit",
                                  minute: "2-digit",
                                  hour12: true,
                                })}
                              </span>
                              <span
                                className="rounded-circle flex-shrink-0"
                                style={{
                                  width: 7,
                                  height: 7,
                                  backgroundColor: date < new Date() ? OVERDUE : UPCOMING,
                                }}
                              />
                              <span className="flex-grow-1 text-truncate">
                                {todo.message}
                              </span>
                              <Icon icon="solar:alt-arrow-right-linear" width="14" />
                            </button>
                          ))}
                        </div>
                      ) : (
                        <div className="d-flex align-items-center justify-content-center gap-1 text-secondary py-1">
                          <Icon icon="solar:calendar-minimalistic-bold-duotone" width="14" />
                          No tasks scheduled
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {selectedTodo && createPortal(
        <>
          <div className="chfi-modal-backdrop" onClick={() => setSelectedTodo(null)} />
          <div
            className="chfi-modal-wrap"
            role="dialog"
            aria-modal="true"
            aria-labelledby="todo-details-title"
          >
            <div className="chfi-wrapper chfi-modal">
              <div className="chfi-card">
                <div className="card-header">
                  <div className="header-row">
                    <span className="header-icon">
                      <Icon icon="solar:bell-bing-bold-duotone" width="22" />
                    </span>
                    <div className="flex-grow-1">
                      <h5 id="todo-details-title" className="card-title">
                        ToDo Task Details
                      </h5>
                    </div>
                    <button
                      type="button"
                      className="chfi-modal-close"
                      onClick={() => setSelectedTodo(null)}
                      aria-label="Close"
                    >
                      <Icon icon="solar:close-circle-bold" width="20" />
                    </button>
                  </div>
                </div>
                <div className="card-body">
                  <div className="d-flex flex-column gap-3 mb-3">
                    <div>
                      <div className="text-muted small">Task</div>
                      <div className="fw-semibold text-break" style={{ whiteSpace: "pre-wrap" }}>
                        {selectedTodo.message}
                      </div>
                    </div>
                    <div>
                      <div className="text-muted small">Date & Time</div>
                      <div className="fw-semibold">{formatDate(selectedTodo.datetime)}</div>
                    </div>
                    <div>
                      <div className="text-muted small">Created Date</div>
                      <div className="fw-semibold">{formatDate(selectedTodo.created)}</div>
                    </div>
                  </div>
                  <div className="chfi-root">
                    <div className="actions">
                      <button
                        type="button"
                        className="btn btn-reset"
                        onClick={() => setSelectedTodo(null)}
                      >
                        Close
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </>,
        document.body
      )}
    </>
  );
};

export default TodoListView;
