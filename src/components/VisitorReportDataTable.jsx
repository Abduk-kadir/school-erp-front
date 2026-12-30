/* eslint-disable react/prop-types */
import { useCallback, useEffect, useRef, useState } from "react";
import $ from "jquery";
import "datatables.net-dt";
import axios from "axios";
import { Icon } from "@iconify/react/dist/iconify.js";
import "../assets/css/mastercom.css";
import "../assets/css/academicOfflineFeeReport.css";
import "../assets/css/editdelete.css";

const authHeaders = () => {
  const token = localStorage.getItem("token");
  return token ? { Authorization: `Bearer ${token}` } : {};
};

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

const defaultFilters = () => ({
  from_date: today(),
  to_date: today(),
  visitor_id: "",
  visit_status: "",
  search: "",
  to_meet: "",
  gate_no: "",
});

const getError = (error) =>
  error?.response?.data?.message ||
  error?.response?.data?.error ||
  error?.message ||
  "Something went wrong. Please try again.";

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

const FilterField = ({ label, icon, children }) => (
  <div className="report-filter-field">
    <label className="form-label">
      <span className="label-dot" />
      {label}
    </label>
    <div className="icon-field">
      <span className="icon">
        <Icon icon={icon} width="18" />
      </span>
      {children}
    </div>
  </div>
);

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

const tableStyles = `
  .fee-report-scope .visitor-report-table {
    table-layout: auto;
    min-width: 100%;
  }
  .fee-report-scope .visitor-report-table thead th,
  .fee-report-scope .visitor-report-table tbody td {
    text-align: left !important;
    vertical-align: middle;
    padding-left: 14px !important;
    padding-right: 14px !important;
    white-space: nowrap;
  }
  .fee-report-scope .visitor-report-table thead th:not(:last-child),
  .fee-report-scope .visitor-report-table tbody td:not(:last-child) {
    border-right: 1px solid rgba(148, 163, 184, 0.22) !important;
  }
  .fee-report-scope .visitor-report-table thead th .dt-column-title {
    display: inline-block;
    text-align: left;
  }
  .fee-report-scope .visitor-report-table thead th .dt-column-order {
    display: none;
  }
  .fee-report-scope .visitor-report-table tbody td.visitor-report-wrap {
    white-space: normal;
    min-width: 160px;
    max-width: 260px;
    overflow-wrap: anywhere;
  }
  .fee-report-scope .visitor-report-table tbody td.dt-empty {
    text-align: center !important;
  }
  .fee-report-scope .visitor-report-table tbody td .table-action-group {
    justify-content: flex-start;
    flex-wrap: nowrap;
  }
`;

const VisitorReportDataTable = ({
  apiBase,
  columns,
  headerText,
  onAction,
  reloadKey = 0,
  notice,
  onClearNotice,
}) => {
  const tableRef = useRef(null);
  const datatableRef = useRef(null);
  const onActionRef = useRef(onAction);

  const [visitors, setVisitors] = useState([]);
  const [filters, setFilters] = useState(defaultFilters);
  const appliedRef = useRef({ ...filters, limit: "25" });
  const [error, setError] = useState("");
  const [exporting, setExporting] = useState(false);
  const [exportNotice, setExportNotice] = useState("");

  useEffect(() => {
    onActionRef.current = onAction;
  }, [onAction]);

  useEffect(() => {
    const loadVisitors = async () => {
      try {
        const response = await axios.get(`${apiBase}/visitors`, {
          params: { limit: 500 },
          headers: authHeaders(),
        });
        const rows = response.data.data || response.data.visitors || [];
        setVisitors(Array.isArray(rows) ? rows : []);
      } catch (err) {
        console.error("Unable to load visitors:", err);
        setVisitors([]);
      }
    };
    loadVisitors();
  }, [apiBase]);

  const updateFilter = (name, value) =>
    setFilters((current) => ({ ...current, [name]: value }));

  const handleFilter = (event) => {
    event.preventDefault();
    if (filters.from_date && filters.to_date && filters.from_date > filters.to_date) {
      setError("From date cannot be after To date.");
      return;
    }
    setError("");
    appliedRef.current = { ...filters, limit: appliedRef.current.limit };
    datatableRef.current?.ajax.reload();
  };

  const downloadReportPDF = async () => {
    setExporting(true);
    setError("");
    setExportNotice("");
    try {
      const response = await axios.get(`${apiBase}/report/pdf`, {
        params: appliedRef.current,
        responseType: "blob",
        headers: authHeaders(),
      });
      const url = window.URL.createObjectURL(
        new Blob([response.data], { type: "application/pdf" })
      );
      const now = new Date();
      const pad = (n) => String(n).padStart(2, "0");
      const dateTime = `${today()}_${pad(now.getHours())}-${pad(now.getMinutes())}-${pad(now.getSeconds())}`;
      const link = document.createElement("a");
      link.href = url;
      link.download = `visitor-visits-report-${dateTime}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      setExportNotice("PDF report downloaded successfully.");
    } catch (err) {
      setError(getError(err));
    } finally {
      setExporting(false);
    }
  };

  const fetchReport = useCallback(
    async (d, callback) => {
      const limit = d.length || 25;
      const page = Math.floor(d.start / limit) + 1;
      appliedRef.current = { ...appliedRef.current, limit: String(limit) };
      try {
        const response = await axios.get(`${apiBase}/report`, {
          params: { ...appliedRef.current, page, limit },
          headers: authHeaders(),
        });
        const result = response.data;
        if (result.status === false || result.success === false) {
          throw new Error(result.message || "Unable to load visitor report.");
        }
        const rows = result.data || result.visits || result.records || [];
        const total = Number(result.total ?? result.pagination?.total ?? 0) || 0;
        callback({
          draw: d.draw,
          recordsTotal: total,
          recordsFiltered: total,
          data: Array.isArray(rows) ? rows : [],
        });
      } catch (err) {
        setError(getError(err));
        callback({ draw: d.draw, recordsTotal: 0, recordsFiltered: 0, data: [] });
      }
    },
    [apiBase]
  );

  useEffect(() => {
    if (!tableRef.current) return;
    const $table = $(tableRef.current);

    datatableRef.current = $table.DataTable({
      pageLength: 25,
      lengthMenu: [10, 25, 50, 100],
      processing: true,
      serverSide: true,
      searching: false,
      ordering: false,
      autoWidth: false,
      destroy: true,
      ajax: fetchReport,
      columns: columns.map((column) => ({
        ...column,
        type: "string",
        className: ["dt-left", column.className].filter(Boolean).join(" "),
      })),
    });

    $table.on("click", "[data-visitor-action]", function () {
      const action = this.getAttribute("data-visitor-action");
      const row = datatableRef.current?.row($(this).closest("tr")).data();
      if (row) onActionRef.current?.(action, row);
    });

    return () => {
      $table.off("click", "[data-visitor-action]");
      datatableRef.current?.destroy();
      datatableRef.current = null;
    };
  }, [fetchReport, columns]);

  useEffect(() => {
    if (reloadKey > 0) datatableRef.current?.ajax.reload(null, false);
  }, [reloadKey]);

  const successText = exportNotice || (notice?.type === "success" ? notice.text : "");
  const errorText = error || (notice?.type === "danger" ? notice.text : "");

  return (
    <div className="fee-report-scope d-flex flex-column gap-4 pb-2">
      <style>{tableStyles}</style>
      <div className="chfi-wrapper">
        <section className="chfi-card" aria-label="Report filters">
          <div className="card-header">
            <div className="header-row">
              <span className="header-icon">
                <Icon icon="solar:filter-bold-duotone" width="22" />
              </span>
              <div>
                <h5 className="card-title">Filter {headerText} report</h5>
              </div>
            </div>
          </div>

          <div className="card-body">
            <form className="report-filter-grid" onSubmit={handleFilter}>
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
              <FilterField label="Visitor" icon="solar:user-bold-duotone">
                <select
                  className="form-select"
                  aria-label="Visitor"
                  value={filters.visitor_id}
                  onChange={(e) => updateFilter("visitor_id", e.target.value)}
                >
                  <option value="">All Visitors</option>
                  {visitors.map((visitor) => (
                    <option key={visitor.id} value={visitor.id}>
                      {visitor.fullname || visitor.name}
                      {visitor.mobile_no ? ` - ${visitor.mobile_no}` : ""}
                    </option>
                  ))}
                </select>
              </FilterField>
              <FilterField label="Visit Status" icon="solar:login-2-bold-duotone">
                <select
                  className="form-select"
                  aria-label="Visit Status"
                  value={filters.visit_status}
                  onChange={(e) => updateFilter("visit_status", e.target.value)}
                >
                  <option value="">All Statuses</option>
                  <option value="inside">Inside</option>
                  <option value="out">Checked Out</option>
                </select>
              </FilterField>
              <FilterField label="Search" icon="solar:magnifer-bold-duotone">
                <input
                  type="search"
                  className="form-control"
                  aria-label="Search"
                  placeholder="Name, mobile, company..."
                  value={filters.search}
                  onChange={(e) => updateFilter("search", e.target.value)}
                />
              </FilterField>
              <FilterField label="Person To Meet" icon="solar:user-hand-up-bold-duotone">
                <input
                  type="text"
                  className="form-control"
                  aria-label="Person To Meet"
                  placeholder="Person name"
                  value={filters.to_meet}
                  onChange={(e) => updateFilter("to_meet", e.target.value)}
                />
              </FilterField>
              <FilterField label="Gate Number" icon="solar:home-2-bold-duotone">
                <input
                  type="text"
                  className="form-control"
                  aria-label="Gate Number"
                  placeholder="Enter gate number"
                  value={filters.gate_no}
                  onChange={(e) => updateFilter("gate_no", e.target.value)}
                />
              </FilterField>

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
        <section className="chfi-card report-table-card" aria-label="Report table">
          <div className="card-header">
            <div className="header-row report-header-row">
              <div className="header-row" style={{ gap: 8, minWidth: 0 }}>
                <span className="header-icon">
                  <Icon icon="solar:document-text-bold-duotone" width="22" />
                </span>
                <div className="min-w-0">
                  <h5 className="card-title">{headerText} report</h5>
                </div>
              </div>
              <div className="report-export-group">
                <button
                  type="button"
                  className="export-btn"
                  disabled={exporting}
                  onClick={downloadReportPDF}
                  title="Export PDF"
                >
                  {exporting ? (
                    <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true" />
                  ) : (
                    <Icon icon="vscode-icons:file-type-pdf2" width="18" />
                  )}
                  PDF
                </button>
              </div>
            </div>
          </div>
          <div className="card-body">
            {errorText && (
              <div className="alert alert-danger alert-dismissible fade show" role="alert">
                {errorText}
                <button
                  type="button"
                  className="btn-close"
                  onClick={() => {
                    setError("");
                    onClearNotice?.();
                  }}
                />
              </div>
            )}
            {successText && (
              <div className="alert alert-success alert-dismissible fade show" role="alert">
                {successText}
                <button
                  type="button"
                  className="btn-close"
                  onClick={() => {
                    setExportNotice("");
                    onClearNotice?.();
                  }}
                />
              </div>
            )}
            <div className="report-table-wrap">
              <table
                className="table report-table visitor-report-table mb-0"
                ref={tableRef}
                style={{ width: "100%" }}
              />
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};

export default VisitorReportDataTable;
