/* eslint-disable react/prop-types */
import { useEffect, useRef, useState } from "react";
import $ from "jquery";
import "datatables.net-dt";
import { Icon } from "@iconify/react/dist/iconify.js";
import axios from "axios";
import baseURL from "../../utils/baseUrl";
import "../../assets/css/mastercom.css";
import "../../assets/css/academicOfflineFeeReport.css";
import "../../assets/css/editdelete.css";

const TODO_API = `${baseURL}/api/admin/EmployeeTodo`;

const authHeaders = () => {
  const token = localStorage.getItem("token");
  return {
    Accept: "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
};

const pad = (n) => String(n).padStart(2, "0");

const formatTodoDateTime = (value) => {
  if (!value) return "-";
  const date = new Date(
    typeof value === "string" && /^\d{4}-\d{2}-\d{2} /.test(value)
      ? value.replace(" ", "T")
      : value
  );
  if (Number.isNaN(date.getTime())) return "-";
  const hours = date.getHours();
  return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()} ${pad(
    hours % 12 || 12
  )}:${pad(date.getMinutes())} ${hours >= 12 ? "PM" : "AM"}`;
};

const emptyFilters = { search: "", from_date: "", to_date: "" };

const escapeHtml = (value) =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const isoToDisplayDMY = (iso) => {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return "";
  const [y, m, d] = iso.split("-");
  return `${d}/${m}/${y}`;
};

const openNativeDatePicker = (inputEl) => {
  if (!inputEl) return;
  if (typeof inputEl.showPicker === "function") inputEl.showPicker();
  else inputEl.click();
};

const columns = [
  {
    title: "#",
    data: null,
    render: (_data, _type, _row, meta) => meta.settings._iDisplayStart + meta.row + 1,
  },
  {
    title: "Task",
    data: "message",
    defaultContent: "",
    render: (data) => `<span style="white-space:pre-wrap">${escapeHtml(data || "-")}</span>`,
  },
  {
    title: "Date & Time",
    data: "datetime",
    defaultContent: "",
    className: "text-nowrap",
    render: (data) => formatTodoDateTime(data),
  },
  {
    title: "Created",
    data: "created",
    defaultContent: "",
    className: "text-nowrap",
    render: (data) => formatTodoDateTime(data),
  },
  {
    title: "Action",
    data: null,
    render: () => `<div class="table-action-group">
      <button type="button" class="table-action-btn table-action-edit" data-todo-action="edit" title="Edit ToDo">Edit</button>
      <button type="button" class="table-action-btn table-action-delete" data-todo-action="delete" title="Delete ToDo">Delete</button>
    </div>`,
  },
];

const DateFilter = ({ label, value, min, max, onChange }) => {
  const nativeRef = useRef(null);
  return (
    <div className="report-filter-field">
      <label className="form-label">
        <span className="label-dot" />
        {label}
      </label>
      <div className="icon-field report-date-dmy">
        <span className="icon">
          <Icon icon="solar:calendar-mark-bold-duotone" width="18" />
        </span>
        <input
          className="form-control"
          type="text"
          readOnly
          aria-label={label}
          value={value ? isoToDisplayDMY(value) : "Select Date"}
          onClick={() => openNativeDatePicker(nativeRef.current)}
        />
        <input
          ref={nativeRef}
          className="report-date-native"
          type="date"
          value={value}
          min={min || undefined}
          max={max || undefined}
          tabIndex={-1}
          aria-hidden="true"
          onChange={(e) => onChange(e.target.value)}
        />
      </div>
    </div>
  );
};

const TodoDataTable = ({ onEdit, onDelete, reloadKey = 0 }) => {
  const tableRef = useRef(null);
  const datatableRef = useRef(null);
  const callbacksRef = useRef({ onEdit, onDelete });
  const [filters, setFilters] = useState(emptyFilters);
  const appliedRef = useRef(emptyFilters);
  const [error, setError] = useState("");

  useEffect(() => {
    callbacksRef.current = { onEdit, onDelete };
  }, [onEdit, onDelete]);

  const updateFilter = (name, value) =>
    setFilters((current) => ({ ...current, [name]: value }));

  const handleFilter = (event) => {
    event.preventDefault();
    if (filters.from_date && filters.to_date && filters.from_date > filters.to_date) {
      setError("From date cannot be after To date.");
      return;
    }
    setError("");
    appliedRef.current = { ...filters };
    datatableRef.current?.ajax.reload();
  };

  useEffect(() => {
    if (!tableRef.current) return;
    const $table = $(tableRef.current);

    datatableRef.current = $table.DataTable({
      pageLength: 10,
      lengthMenu: [10, 25, 50, 100],
      processing: true,
      serverSide: true,
      searching: false,
      ordering: false,
      autoWidth: false,
      destroy: true,
      columns,
      ajax: async (d, callback) => {
        const limit = d.length || 10;
        const page = Math.floor(d.start / limit) + 1;
        try {
          const res = await axios.get(`${TODO_API}/`, {
            params: { page, limit, ...appliedRef.current },
            headers: authHeaders(),
          });
          const result = res.data?.data;
          const list = result?.rows || result?.data || [];
          const rows = Array.isArray(list) ? list : [];
          const total = Number(result?.count ?? result?.totalRecords ?? 0) || 0;
          if (rows.length === 0 && page > 1 && total > 0) {
            setTimeout(() => datatableRef.current?.page(page - 2).draw(false));
          }
          callback({ draw: d.draw, recordsTotal: total, recordsFiltered: total, data: rows });
        } catch (err) {
          setError(err.response?.data?.message || "Unable to load ToDo list.");
          callback({ draw: d.draw, recordsTotal: 0, recordsFiltered: 0, data: [] });
        }
      },
    });

    $table.on("click", "[data-todo-action]", function () {
      const row = datatableRef.current?.row($(this).closest("tr")).data();
      if (!row) return;
      if (this.getAttribute("data-todo-action") === "edit") callbacksRef.current.onEdit?.(row);
      else callbacksRef.current.onDelete?.(row);
    });

    return () => {
      $table.off("click", "[data-todo-action]");
      datatableRef.current?.destroy();
      datatableRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (reloadKey > 0) datatableRef.current?.ajax.reload(null, false);
  }, [reloadKey]);

  return (
    <div className="fee-report-scope d-flex flex-column gap-4 pb-2">
      <div className="chfi-wrapper">
        <section className="chfi-card" aria-label="ToDo filters">
          <div className="card-header">
            <div className="header-row">
              <span className="header-icon">
                <Icon icon="solar:filter-bold-duotone" width="22" />
              </span>
              <div>
                <h5 className="card-title">Filter ToDo List</h5>
              </div>
            </div>
          </div>
          <div className="card-body">
            <form className="report-filter-grid" onSubmit={handleFilter}>
              <div className="report-filter-field">
                <label className="form-label">
                  <span className="label-dot" />
                  Search
                </label>
                <div className="icon-field">
                  <span className="icon">
                    <Icon icon="solar:magnifer-bold-duotone" width="18" />
                  </span>
                  <input
                    type="search"
                    className="form-control"
                    aria-label="Search"
                    placeholder="Search task..."
                    value={filters.search}
                    onChange={(e) => updateFilter("search", e.target.value)}
                  />
                </div>
              </div>
              <DateFilter
                label="From Date"
                value={filters.from_date}
                max={filters.to_date}
                onChange={(value) => updateFilter("from_date", value)}
              />
              <DateFilter
                label="To Date"
                value={filters.to_date}
                min={filters.from_date}
                onChange={(value) => updateFilter("to_date", value)}
              />
              <div className="report-filter-field report-filter-action">
                <div className="d-flex gap-2">
                  <button type="submit" className="btn-submit chfi-root">
                    <Icon icon="solar:magnifer-bold-duotone" width="18" />
                    Apply filters
                  </button>
                </div>
              </div>
            </form>
          </div>
        </section>
      </div>

      <div className="chfi-wrapper">
        <section className="chfi-card report-table-card" aria-label="ToDo list">
          <div className="card-header">
            <div className="header-row">
              <span className="header-icon">
                <Icon icon="solar:checklist-minimalistic-bold-duotone" width="22" />
              </span>
              <div>
                <h5 className="card-title">My ToDo List</h5>
              </div>
            </div>
          </div>
          <div className="card-body">
            {error && (
              <div className="alert alert-danger alert-dismissible fade show" role="alert">
                {error}
                <button type="button" className="btn-close" onClick={() => setError("")} />
              </div>
            )}
            <div className="report-table-wrap">
              <table className="table report-table mb-0" ref={tableRef} style={{ width: "100%" }} />
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};

export default TodoDataTable;
