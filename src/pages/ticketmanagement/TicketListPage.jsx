import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import baseURL from "../../utils/baseUrl";
import TicketDataTable from "./TicketDataTable";

const TICKET_API = `${baseURL}/api/admin/ticket`;
const ROUTE_BASE = "/dashboard/ticket-management";
const listParams = { start: 0, length: 1000 };
const emptySummary = { total: 0, open: 0, closed: 0 };
const statuses = ["Open", "Pending", "Resolved", "Closed"];

const authHeaders = () => {
  const token = localStorage.getItem("token");
  return {
    Accept: "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
};

const normalizeList = (payload) => {
  const list = payload?.data ?? payload;
  return Array.isArray(list) ? list : [];
};

const escapeHtml = (value) =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const formatDate = (value) => {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return date.toLocaleDateString("en-IN", { day: "2-digit", month: "2-digit", year: "numeric" });
};

const fullName = (person) =>
  [
    person?.student_first_name ?? person?.first_name ?? person?.firstname,
    person?.student_last_name ?? person?.last_name ?? person?.surname,
  ]
    .filter(Boolean)
    .join(" ") ||
  person?.name ||
  "";

const detailsPath = (row) => `${ROUTE_BASE}/tickets/${encodeURIComponent(row.id)}`;

const columns = [
  {
    title: "Ticket No",
    sortField: "ticket_no",
    render: (row) =>
      `<a class="tm-link" href="${detailsPath(row)}" data-ticket-action="view">${escapeHtml(row.ticket_no || "-")}</a>`,
  },
  { title: "Subject", sortField: "subject", wrap: true, render: (row) => escapeHtml(row.subject || "-") },
  { title: "Student", render: (row) => escapeHtml(fullName(row.student) || "-") },
  { title: "Ticket Category", render: (row) => escapeHtml(row.category?.name || "-") },
  { title: "Class", render: (row) => escapeHtml(row.class?.class || row.class?.class_name || "-") },
  {
    title: "Division",
    render: (row) => escapeHtml(row.division?.division || row.division?.division_name || "All"),
  },
  {
    title: "Assigned To",
    wrap: true,
    render: (row) => escapeHtml(row.assignedUsers?.map(fullName).join(", ") || "-"),
  },
  {
    title: "Status",
    sortField: "status",
    render: (row) => {
      const tone = statuses.includes(row.status) ? `tm-pill-${row.status.toLowerCase()}` : "";
      return `<span class="tm-pill ${tone}">${escapeHtml(row.status || "-")}</span>`;
    },
  },
  { title: "Created Date", sortField: "created_at", render: (row) => formatDate(row.created_at) },
  {
    title: "Last Reply Date",
    sortField: "last_reply_date",
    render: (row) => formatDate(row.last_reply_date),
  },
  {
    title: "Action",
    render: (row) => `<div class="table-action-group">
      <a class="table-action-btn table-action-view-document" href="${detailsPath(row)}" data-ticket-action="view" title="View Details" aria-label="View Details">View</a>
      ${
        row.status !== "Closed"
          ? '<button type="button" class="table-action-btn tm-action-close" data-ticket-action="close" title="Close Ticket" aria-label="Close Ticket">Close</button>'
          : ""
      }
    </div>`,
  },
];

const TicketListPage = () => {
  const navigate = useNavigate();
  const [summary, setSummary] = useState(emptySummary);
  const [categories, setCategories] = useState([]);
  const [classes, setClasses] = useState([]);
  const [users, setUsers] = useState([]);
  const [reloadKey, setReloadKey] = useState(0);
  const [notice, setNotice] = useState(null);

  useEffect(() => {
    const load = (url, setter, params) =>
      axios
        .get(url, { params, headers: authHeaders() })
        .then((res) => setter(normalizeList(res.data)))
        .catch(() => setter([]));
    load(`${TICKET_API}/category/dropdown`, setCategories);
    load(`${baseURL}/api/classes`, setClasses, listParams);
    load(`${baseURL}/api/staff`, setUsers, listParams);
  }, []);

  const closeTicket = async (row) => {
    if (!window.confirm("Are you sure you want to close this ticket?")) return;
    setNotice(null);
    try {
      const res = await axios.put(`${TICKET_API}/close/${row.id}`, {}, { headers: authHeaders() });
      if (res.data?.success === false) throw new Error(res.data.message);
      setNotice({ type: "success", text: "Ticket closed successfully." });
      setReloadKey((key) => key + 1);
    } catch (error) {
      setNotice({
        type: "danger",
        text: error.response?.data?.message || "Unable to close ticket.",
      });
    }
  };

  const handleAction = (action, row) => {
    if (action === "view") navigate(detailsPath(row));
    if (action === "close") closeTicket(row);
  };

  const filters = [
    { name: "from_date", label: "From Date", type: "date", max: "to_date" },
    { name: "to_date", label: "To Date", type: "date", min: "from_date" },
    {
      name: "category_id",
      label: "Category",
      icon: "solar:tag-bold-duotone",
      placeholder: "All Categories",
      options: categories.map((item) => ({ value: item.id, label: item.name })),
    },
    {
      name: "class_id",
      label: "Class",
      icon: "solar:square-academic-cap-bold-duotone",
      placeholder: "All Classes",
      options: classes.map((item) => ({ value: item.id, label: item.class_name })),
    },
    {
      name: "assigned_to",
      label: "Assigned To",
      icon: "solar:user-bold-duotone",
      placeholder: "All Users",
      options: users.map((item) => ({ value: item.id, label: fullName(item) })),
    },
    {
      name: "status",
      label: "Status",
      icon: "solar:shield-check-bold-duotone",
      placeholder: "All Status",
      options: statuses.map((status) => ({ value: status, label: status })),
    },
  ];

  const cards = [
    { label: "Total Tickets", value: summary.total, note: "Total tickets created" },
    { label: "Open Tickets", value: summary.open, note: "Open, Pending & Resolved" },
    { label: "Closed Tickets", value: summary.closed, note: "Successfully closed tickets" },
  ];

  return (
    <div className="ticket-management fee-report-scope d-flex flex-column gap-4 pb-2">
      <div className="tm-summary-grid">
        {cards.map((card) => (
          <div key={card.label} className="tm-summary-card">
            <div className="tm-summary-head">{card.label}</div>
            <div className="tm-summary-body">
              <h4 className="tm-summary-value">{card.value ?? 0}</h4>
              <p className="tm-summary-note">{card.note}</p>
            </div>
          </div>
        ))}
      </div>

      <TicketDataTable
        url={`${TICKET_API}/list`}
        title="Ticket List"
        icon="solar:ticket-bold-duotone"
        columns={columns}
        defaultSort="created_at"
        filters={filters}
        errorText="Unable to load tickets."
        onAction={handleAction}
        onLoaded={(result) => setSummary(result.summary || emptySummary)}
        reloadKey={reloadKey}
        notice={notice}
        onClearNotice={() => setNotice(null)}
        headerAction={{ label: "Create Ticket", onClick: () => navigate(`${ROUTE_BASE}/create-ticket`) }}
      />
    </div>
  );
};

export default TicketListPage;
