import { useCallback, useMemo, useState } from "react";
import axios from "axios";
import { Icon } from "@iconify/react/dist/iconify.js";
import VisitorReportDataTable from "../../components/VisitorReportDataTable";
import baseURL from "../../utils/baseUrl";
import "../../assets/css/mastercom.css";

const API_BASE = `${baseURL}/api/admin/visitor-visits`;

const authHeaders = () => {
  const token = localStorage.getItem("token");
  return token ? { Authorization: `Bearer ${token}` } : {};
};

const getError = (error) =>
  error?.response?.data?.message ||
  error?.response?.data?.error ||
  error?.message ||
  "Something went wrong. Please try again.";

const escapeHtml = (value) =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const formatDateTime = (value) => {
  if (!value) return "-";
  const date = new Date(String(value).replace(" ", "T"));
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
};

const getVisitId = (visit) => visit.id ?? visit.visit_id;
const getVisitorName = (visit) =>
  visit.fullname || visit.visitor_name || visit.visitor?.fullname || "-";
const getCompany = (visit) => visit.company_name || visit.visitor?.company_name || "-";
const getMobile = (visit) => visit.mobile_no || visit.visitor?.mobile_no || "-";
const getEmail = (visit) => visit.email_id || visit.visitor?.email_id || "-";
const getAddress = (visit) => visit.address || visit.visitor?.address || "-";
const getPhoto = (visit) => {
  const path =
    visit.photo_url || visit.photo || visit.visitor?.photo_url || visit.visitor?.photo || "";
  if (!path || /^(https?:|blob:|data:)/.test(path)) return path;
  return `${baseURL}${path.startsWith("/") ? "" : "/"}${path}`;
};
const isInside = (visit) => !(visit.out_date_time || visit.out_date || visit.out_time);

const textColumn = (title, getter) => ({
  title,
  data: null,
  render: (_data, _type, row) => escapeHtml(getter(row) || "-"),
});

const actionButton = (action, title, label, className) =>
  `<button type="button" class="table-action-btn ${className}" data-visitor-action="${action}" title="${title}">${label}</button>`;

const actionStyles = `
  .fee-report-scope .table-action-print {
    color: #475569;
    background: linear-gradient(180deg, #f8fafc 0%, #f1f5f9 100%);
    border-color: rgba(100, 116, 139, 0.3);
  }
  .fee-report-scope .table-action-print::before {
    background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23475569' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpolyline points='6 9 6 2 18 2 18 9'/%3E%3Cpath d='M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2'/%3E%3Crect x='6' y='14' width='12' height='8'/%3E%3C/svg%3E");
  }
  .fee-report-scope .table-action-mark-out {
    color: #15803d;
    background: linear-gradient(180deg, #f0fdf4 0%, #dcfce7 100%);
    border-color: rgba(22, 163, 74, 0.3);
  }
  .fee-report-scope .table-action-mark-out::before {
    background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%2315803d' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4'/%3E%3Cpolyline points='16 17 21 12 16 7'/%3E%3Cline x1='21' y1='12' x2='9' y2='12'/%3E%3C/svg%3E");
  }
`;

const VisitorVisitReportPage = () => {
  const [selectedVisit, setSelectedVisit] = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [photoPreview, setPhotoPreview] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [notice, setNotice] = useState(null);

  const columns = useMemo(
    () => [
      {
        title: "#",
        data: null,
        render: (_data, _type, _row, meta) => meta.settings._iDisplayStart + meta.row + 1,
      },
      {
        title: "Photo",
        data: null,
        render: (_data, _type, row) =>
          getPhoto(row)
            ? actionButton("photo", "View visitor photo", "View Photo", "table-action-view-document")
            : "-",
      },
      {
        title: "Visitor",
        data: null,
        render: (_data, _type, row) =>
          `<div class="fw-semibold">${escapeHtml(getVisitorName(row))}</div><div class="text-muted small">ID: ${escapeHtml(getVisitId(row) ?? "-")}</div>`,
      },
      textColumn("Company", getCompany),
      textColumn("Mobile", getMobile),
      textColumn("Person To Meet", (row) => row.to_meet),
      { ...textColumn("Purpose", (row) => row.meeting_purpose), className: "visitor-report-wrap" },
      textColumn("Check In", (row) => formatDateTime(row.in_date_time)),
      textColumn("Check Out", (row) => formatDateTime(row.out_date_time)),
      textColumn("Vehicle", (row) => row.vehicle_number),
      textColumn("Gate", (row) => row.gate_no),
      {
        title: "Status",
        data: null,
        render: (_data, _type, row) =>
          isInside(row)
            ? `<span class="badge bg-success">Inside</span>`
            : `<span class="badge bg-secondary">Checked Out</span>`,
      },
      { ...textColumn("Remarks", (row) => row.remarks), className: "visitor-report-wrap" },
      {
        title: "Actions",
        data: null,
        render: (_data, _type, row) => `<div class="table-action-group">
          ${actionButton("view", "View details", "View", "table-action-view-document")}
          ${actionButton("print", "Print visit", "Print", "table-action-print")}
          ${isInside(row) ? actionButton("mark-out", "Mark visitor out", "Mark Out", "table-action-mark-out") : ""}
        </div>`,
      },
    ],
    []
  );

  const printVisit = useCallback((visit) => {
    const id = getVisitId(visit);
    if (!id) {
      setNotice({ type: "danger", text: "Visit ID is missing." });
      return;
    }
    window.open(`${API_BASE}/${id}/print`, "_blank", "noopener,noreferrer");
  }, []);

  const markOut = useCallback(async (visit) => {
    const id = getVisitId(visit);
    if (!id) {
      setNotice({ type: "danger", text: "Visit ID is missing." });
      return;
    }
    if (!window.confirm(`Are you sure you want to mark ${getVisitorName(visit)} as out?`)) {
      return;
    }

    setActionLoading(true);
    setNotice(null);
    try {
      const response = await axios.patch(`${API_BASE}/${id}/mark-out`, {}, { headers: authHeaders() });
      const result = response.data;
      if (result.status === false || result.success === false) {
        throw new Error(result.message || "Unable to mark visitor out.");
      }
      setNotice({ type: "success", text: result.message || "Visitor marked out successfully." });
      setSelectedVisit((current) =>
        current && getVisitId(current) === id
          ? {
              ...current,
              out_date_time:
                result.out_date_time || result.data?.out_date_time || new Date().toISOString(),
            }
          : current
      );
      setReloadKey((key) => key + 1);
    } catch (err) {
      setNotice({ type: "danger", text: getError(err) });
    } finally {
      setActionLoading(false);
    }
  }, []);

  const openDetails = useCallback(async (visit) => {
    const id = getVisitId(visit);
    if (!id) {
      setNotice({ type: "danger", text: "Visit ID is missing." });
      return;
    }
    setSelectedVisit(visit);
    setDetailsLoading(true);
    try {
      const response = await axios.get(`${API_BASE}/${id}`, { headers: authHeaders() });
      const result = response.data;
      if (result.status === false || result.success === false) {
        throw new Error(result.message || "Unable to load visit details.");
      }
      const loaded = result.data || result.visit || result;
      const details = getVisitId(loaded) ? loaded : { ...loaded, id };
      setSelectedVisit((current) => (current && getVisitId(current) === id ? details : current));
    } catch (err) {
      setNotice({ type: "danger", text: getError(err) });
    } finally {
      setDetailsLoading(false);
    }
  }, []);

  const handleAction = useCallback(
    (action, visit) => {
      if (action === "photo") setPhotoPreview(getPhoto(visit));
      if (action === "view") openDetails(visit);
      if (action === "print") printVisit(visit);
      if (action === "mark-out" && !actionLoading) markOut(visit);
    },
    [openDetails, printVisit, markOut, actionLoading]
  );

  const clearNotice = useCallback(() => setNotice(null), []);

  const details = selectedVisit
    ? [
        ["Visitor Name", getVisitorName(selectedVisit)],
        ["Company", getCompany(selectedVisit)],
        ["Mobile Number", getMobile(selectedVisit)],
        ["Email", getEmail(selectedVisit)],
        ["Address", getAddress(selectedVisit)],
        ["Person To Meet", selectedVisit.to_meet],
        ["Meeting Purpose", selectedVisit.meeting_purpose],
        ["Check In", formatDateTime(selectedVisit.in_date_time)],
        ["Check Out", formatDateTime(selectedVisit.out_date_time)],
        ["Vehicle Number", selectedVisit.vehicle_number],
        ["Gate Number", selectedVisit.gate_no],
        ["Remarks", selectedVisit.remarks],
      ]
    : [];

  return (
    <>
      <style>{actionStyles}</style>
      <VisitorReportDataTable
        apiBase={API_BASE}
        columns={columns}
        headerText="Visitor Visit"
        onAction={handleAction}
        reloadKey={reloadKey}
        notice={notice}
        onClearNotice={clearNotice}
      />

      {selectedVisit && (
        <>
          <div className="chfi-modal-backdrop" onClick={() => setSelectedVisit(null)} />
          <div
            className="chfi-modal-wrap"
            role="dialog"
            aria-modal="true"
            aria-labelledby="visit-details-title"
          >
            <div className="chfi-wrapper chfi-modal">
              <div className="chfi-card">
                <div className="card-header">
                  <div className="header-row">
                    <span className="header-icon">
                      <Icon icon="solar:user-id-bold-duotone" width="22" />
                    </span>
                    <div className="flex-grow-1">
                      <h5 id="visit-details-title" className="card-title">
                        Visitor Visit Details
                      </h5>
                    </div>
                    <button
                      type="button"
                      className="chfi-modal-close"
                      onClick={() => setSelectedVisit(null)}
                      aria-label="Close"
                    >
                      <Icon icon="solar:close-circle-bold" width="20" />
                    </button>
                  </div>
                </div>
                <div className="card-body">
                  {notice && (
                    <div className={`alert alert-${notice.type}`} role="alert">
                      {notice.text}
                    </div>
                  )}
                  {detailsLoading && (
                    <p className="text-muted mb-2">Loading visit details...</p>
                  )}
                  <div className="d-flex align-items-center gap-3 mb-3">
                    {getPhoto(selectedVisit) ? (
                      <img
                        src={getPhoto(selectedVisit)}
                        alt={getVisitorName(selectedVisit)}
                        width="72"
                        height="72"
                        style={{ objectFit: "cover", borderRadius: "50%" }}
                      />
                    ) : (
                      <Icon icon="solar:user-circle-bold-duotone" width="72" />
                    )}
                    <div>
                      <h6 className="mb-1">{getVisitorName(selectedVisit)}</h6>
                      <span
                        className={`badge ${isInside(selectedVisit) ? "bg-success" : "bg-secondary"}`}
                      >
                        {isInside(selectedVisit) ? "Inside" : "Checked Out"}
                      </span>
                    </div>
                  </div>
                  <div className="row g-3 mb-3">
                    {details.map(([label, value]) => (
                      <div className="col-sm-6" key={label}>
                        <div className="text-muted small">{label}</div>
                        <div className="fw-semibold text-break">{value || "-"}</div>
                      </div>
                    ))}
                  </div>
                  <div className="chfi-root">
                    <div className="actions flex-wrap">
                      {isInside(selectedVisit) && (
                        <button
                          type="button"
                          className="btn btn-reset"
                          disabled={actionLoading}
                          onClick={() => markOut(selectedVisit)}
                        >
                          <Icon icon="solar:logout-2-bold-duotone" width="16" />
                          {actionLoading ? "Please wait..." : "Mark Visitor Out"}
                        </button>
                      )}
                      <button
                        type="button"
                        className="btn btn-submit"
                        onClick={() => printVisit(selectedVisit)}
                      >
                        <Icon icon="solar:printer-bold-duotone" width="18" />
                        Print
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      {photoPreview && (
        <>
          <div className="chfi-modal-backdrop" onClick={() => setPhotoPreview("")} />
          <div
            className="chfi-modal-wrap"
            role="dialog"
            aria-modal="true"
            aria-labelledby="visitor-photo-title"
          >
            <div className="chfi-wrapper chfi-modal">
              <div className="chfi-card">
                <div className="card-header">
                  <div className="header-row">
                    <span className="header-icon">
                      <Icon icon="solar:gallery-bold-duotone" width="22" />
                    </span>
                    <div className="flex-grow-1">
                      <h5 id="visitor-photo-title" className="card-title">
                        Visitor Photo
                      </h5>
                    </div>
                    <button
                      type="button"
                      className="chfi-modal-close"
                      onClick={() => setPhotoPreview("")}
                      aria-label="Close"
                    >
                      <Icon icon="solar:close-circle-bold" width="20" />
                    </button>
                  </div>
                </div>
                <div className="card-body text-center">
                  <img
                    src={photoPreview}
                    alt="Visitor"
                    style={{ maxWidth: "100%", maxHeight: "60vh", borderRadius: 12 }}
                  />
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </>
  );
};

export default VisitorVisitReportPage;
