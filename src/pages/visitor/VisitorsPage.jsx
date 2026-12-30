import { useMemo, useRef, useState } from "react";
import $ from "jquery";
import { Icon } from "@iconify/react/dist/iconify.js";
import axios from "axios";
import GenericTableDataLayer from "../../components/GenericTable";
import baseURL from "../../utils/baseUrl";
import VisitorForm from "./VisitorForm";
import "../../assets/css/mastercom.css";

const VISITORS_API = `${baseURL}/api/admin/visitors`;
const LIST_URL = `${VISITORS_API}/list`;

const authHeaders = () => {
  const token = localStorage.getItem("token");
  return {
    Accept: "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
};

// The visitors list endpoint uses search/page/limit and returns total,
// so adapt GenericTable's DataTables request for this URL only.
$.ajaxPrefilter((options) => {
  if (options.url !== LIST_URL || typeof options.data !== "string") return;
  const params = new URLSearchParams(options.data);
  const draw = Number(params.get("draw")) || 0;
  const start = Number(params.get("start")) || 0;
  const limit = Number(params.get("length")) || 10;
  options.data = $.param({
    search: params.get("search[value]") || "",
    page: Math.floor(start / limit) + 1,
    limit,
  });
  options.headers = { ...options.headers, ...authHeaders() };
  options.dataFilter = (text) => {
    const json = JSON.parse(text);
    const rows = json?.data || json?.visitors || [];
    const total = Number(json?.total ?? json?.pagination?.total ?? rows.length) || 0;
    return JSON.stringify({
      draw,
      recordsTotal: total,
      recordsFiltered: total,
      data: Array.isArray(rows) ? rows : [],
    });
  };
});

const escapeHtml = (value) =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const textCell = (value) => (value ? escapeHtml(value) : "-");

const formatDate = (value) => {
  if (!value || value === "-") return "-";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return escapeHtml(value);
  return parsed.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const photoUrl = (path) => {
  if (!path) return "";
  if (path.startsWith("http")) return path;
  return `${baseURL}${path.startsWith("/") ? "" : "/"}${path}`;
};

const VisitorsPage = () => {
  const [editingVisitor, setEditingVisitor] = useState(null);
  const [formKey, setFormKey] = useState(0);
  const [successMsg, setSuccessMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [tableRefreshKey, setTableRefreshKey] = useState(0);
  const formRef = useRef(null);

  const resetVisitorForm = (visitor = null) => {
    setEditingVisitor(visitor);
    setFormKey((prev) => prev + 1);
  };

  const handleEdit = async (id) => {
    setSuccessMsg("");
    setErrorMsg("");
    try {
      const res = await axios.get(`${VISITORS_API}/${id}`, { headers: authHeaders() });
      const response = res.data;
      if (response?.success === false || response?.status === false) {
        throw new Error(response.message || "Unable to load visitor details.");
      }
      const visitor =
        response?.visitor ??
        response?.data?.visitor ??
        response?.data?.data ??
        response?.data ??
        response;
      if (!visitor?.id) throw new Error("Visitor details not found.");
      resetVisitorForm(visitor);
      formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    } catch (error) {
      setErrorMsg(error.response?.data?.message || error.message);
    }
  };

  const handleDelete = async (id, table) => {
    if (!window.confirm("Are you sure you want to delete this visitor?")) return;
    setSuccessMsg("");
    setErrorMsg("");
    try {
      const res = await axios.delete(`${VISITORS_API}/delete/${id}`, {
        headers: authHeaders(),
      });
      const response = res.data;
      if (response?.success !== true && response?.status !== true) {
        throw new Error(response?.message || "Unable to delete visitor.");
      }
      setSuccessMsg(response.message || "Visitor deleted successfully.");
      if (String(editingVisitor?.id) === String(id)) resetVisitorForm();
      table.ajax.reload();
    } catch (error) {
      setErrorMsg(error.response?.data?.message || error.message);
    }
  };

  const columns = useMemo(
    () => [
      { data: "id", name: "id", title: "ID", orderable: false },
      {
        data: "fullname",
        name: "fullname",
        title: "Visitor",
        orderable: false,
        defaultContent: "",
        render: textCell,
      },
      {
        data: "photo_url",
        name: "photo_url",
        title: "Photo",
        orderable: false,
        defaultContent: "",
        render: (data) =>
          data
            ? `<button type="button" class="table-action-btn table-action-view-document" data-id="${escapeHtml(photoUrl(data))}" title="View visitor photo">View Photo</button>`
            : "-",
      },
      {
        data: "company_name",
        name: "company_name",
        title: "Company",
        orderable: false,
        defaultContent: "",
        render: textCell,
      },
      {
        data: "mobile_no",
        name: "mobile_no",
        title: "Mobile",
        orderable: false,
        defaultContent: "",
        render: textCell,
      },
      {
        data: "email_id",
        name: "email_id",
        title: "Email",
        orderable: false,
        defaultContent: "",
        render: textCell,
      },
      {
        data: "status",
        name: "status",
        title: "Status",
        orderable: false,
        defaultContent: "",
        render: (data) => {
          const value = String(data || "").toLowerCase();
          const color = value.includes("inactive")
            ? "#dc2626"
            : value.includes("active")
              ? "#15803d"
              : "#64748b";
          return `<span style="color:${color};font-weight:600">${textCell(data)}</span>`;
        },
      },
      {
        data: "addedBy",
        name: "addedBy",
        title: "Added By",
        orderable: false,
        defaultContent: "",
        render: (data) =>
          textCell([data?.first_name, data?.last_name].filter(Boolean).join(" ")),
      },
      {
        data: "created",
        name: "created",
        title: "Created",
        orderable: false,
        defaultContent: "",
        render: formatDate,
      },
      {
        data: null,
        title: "Actions",
        orderable: false,
        searchable: false,
        render: (data, type, row) => `
          <div class="table-action-group">
            <button type="button" class="table-action-btn table-action-edit" data-id="${escapeHtml(row.id)}" title="Edit Visitor">Edit</button>
            <button type="button" class="table-action-btn table-action-delete" data-id="${escapeHtml(row.id)}" title="Delete Visitor">Delete</button>
          </div>
        `,
      },
    ],
    []
  );

  return (
    <div>
      <div className="chfi-wrapper mb-3" ref={formRef}>
        <div className="chfi-card">
          <div className="card-header">
            <div className="header-row">
              <span className="header-icon">
                <Icon icon="solar:user-plus-bold-duotone" width="24" />
              </span>
              <div>
                <h5 className="card-title">
                  {editingVisitor ? "Edit Visitor" : "Add Visitor"}
                </h5>
              </div>
            </div>
          </div>

          <div className="card-body">
            {successMsg && (
              <div className="alert alert-success alert-dismissible fade show" role="alert">
                {successMsg}
                <button type="button" className="btn-close" onClick={() => setSuccessMsg("")} />
              </div>
            )}
            {errorMsg && (
              <div className="alert alert-danger alert-dismissible fade show" role="alert">
                {errorMsg}
                <button type="button" className="btn-close" onClick={() => setErrorMsg("")} />
              </div>
            )}

            <div className="form-area">
              <VisitorForm
                key={formKey}
                visitor={editingVisitor}
                cancelLabel={editingVisitor ? "Cancel" : "Reset"}
                onCancel={() => {
                  setSuccessMsg("");
                  setErrorMsg("");
                  resetVisitorForm();
                }}
                onSaved={(response, data, message) => {
                  setErrorMsg("");
                  setSuccessMsg(message);
                  resetVisitorForm();
                  setTableRefreshKey((prev) => prev + 1);
                }}
              />
            </div>
          </div>
        </div>
      </div>

      <GenericTableDataLayer
        key={tableRefreshKey}
        url={LIST_URL}
        columns={columns}
        pageName="Visitor List"
        onEdit={handleEdit}
        onDelete={handleDelete}
      />
    </div>
  );
};

export default VisitorsPage;
