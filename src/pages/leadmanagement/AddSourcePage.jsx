import { useRef, useState } from "react";
import $ from "jquery";
import axios from "axios";
import DepartmentAndDesignation from "../../components/child/master/DepartmentAndDesignation";
import GenericTableDataLayer from "../../components/GenericTable";
import baseURL from "../../utils/baseUrl";

const SOURCES_API = `${baseURL}/api/admin/leads/sources`;

const getAcademicYearId = () =>
  localStorage.getItem("academic_year_id") || localStorage.getItem("academicYearId");

const authHeaders = () => {
  const token = localStorage.getItem("token");
  const academicYearId = getAcademicYearId();
  return {
    Accept: "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(academicYearId ? { "X-Academic-Year-Id": academicYearId } : {}),
  };
};

const yearParams = () => {
  const academicYearId = getAcademicYearId();
  return academicYearId ? { academic_year_id: academicYearId } : {};
};

const escapeHtml = (value) =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const statusLabel = (value) => (Number(value) === 1 ? "Active" : "Inactive");

const columns = [
  { data: "id", name: "id", title: "ID" },
  { data: "name", name: "name", title: "Source Name", render: escapeHtml },
  { data: "code", name: "code", title: "Source Code", render: escapeHtml },
  { data: "display_order", name: "display_order", title: "Display Order" },
  { data: "status", name: "status", title: "Status", render: statusLabel },
  {
    data: null,
    title: "Actions",
    orderable: false,
    searchable: false,
    render: (data, type, row) => `
      <div class="table-action-group">
        <button type="button" class="table-action-btn table-action-edit" data-id="${escapeHtml(row.id)}" title="Edit Source">Edit</button>
        <button type="button" class="table-action-btn table-action-delete" data-id="${escapeHtml(row.id)}" title="Delete Source">Delete</button>
      </div>
    `,
  },
];

// The sources endpoint returns the full list, so adapt it for
// GenericTable's server-side DataTables request (this URL only).
$.ajaxPrefilter((options) => {
  if (options.url !== SOURCES_API || typeof options.data !== "string") return;
  const params = new URLSearchParams(options.data);
  const draw = Number(params.get("draw")) || 0;
  const start = Number(params.get("start")) || 0;
  const length = Number(params.get("length")) || 10;
  const search = (params.get("search[value]") || "").trim().toLowerCase();
  const sortKey = columns[Number(params.get("order[0][column]")) || 0]?.data || "id";
  const direction = params.get("order[0][dir]") === "desc" ? -1 : 1;

  options.data = $.param(yearParams());
  options.headers = { ...options.headers, ...authHeaders() };
  options.dataFilter = (text) => {
    const json = JSON.parse(text);
    const rows = Array.isArray(json?.data) ? json.data : [];
    const filtered = rows
      .filter((row) =>
        !search ||
        [row.id, row.name, row.code, row.display_order, statusLabel(row.status)].some(
          (value) => String(value ?? "").toLowerCase().includes(search)
        )
      )
      .sort(
        (a, b) =>
          direction *
          String(a[sortKey] ?? "").localeCompare(String(b[sortKey] ?? ""), undefined, {
            numeric: true,
            sensitivity: "base",
          })
      );
    return JSON.stringify({
      draw,
      recordsTotal: rows.length,
      recordsFiltered: filtered.length,
      data: length > 0 ? filtered.slice(start, start + length) : filtered,
    });
  };
});

const emptyValues = {
  name: "",
  code: "",
  display_order: 0,
  status: "1",
};

const initialFields = [
  {
    name: "name",
    label: "Source Name",
    type: "text",
    required: true,
    max: 100,
    placeholder: "e.g. Walk-in",
    icon: "solar:tag-bold-duotone",
  },
  {
    name: "code",
    label: "Source Code",
    type: "text",
    required: true,
    max: 50,
    placeholder: "e.g. WALKIN",
    icon: "solar:hashtag-square-bold-duotone",
  },
  {
    name: "display_order",
    label: "Display Order",
    type: "number",
    required: true,
    placeholder: "e.g. 1",
    icon: "solar:sort-vertical-bold-duotone",
  },
  {
    name: "status",
    label: "Status",
    type: "select",
    required: true,
    icon: "solar:shield-check-bold-duotone",
    options: [
      { value: "1", label: "Active" },
      { value: "0", label: "Inactive" },
    ],
  },
];

const AddSourcePage = () => {
  const [initialValues, setInitialValues] = useState(emptyValues);
  const [successMsg, setSuccessMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [tableRefreshKey, setTableRefreshKey] = useState(0);
  const [editingId, setEditingId] = useState(null);
  const formRef = useRef(null);

  const handleSubmit = async (values) => {
    setSuccessMsg("");
    setErrorMsg("");

    const payload = {
      name: String(values.name).trim(),
      code: String(values.code).trim(),
      display_order: Number(values.display_order),
      status: Number(values.status),
    };

    try {
      if (!Number.isInteger(payload.display_order) || payload.display_order < 0) {
        throw new Error("Display order must be a non-negative integer");
      }
      const config = {
        headers: { ...authHeaders(), "Content-Type": "application/json" },
        params: yearParams(),
      };
      const res = editingId
        ? await axios.put(`${SOURCES_API}/${editingId}`, payload, config)
        : await axios.post(SOURCES_API, payload, config);
      if (res.data?.success === false) {
        throw new Error(
          res.data.message || (editingId ? "Unable to update source" : "Unable to add source")
        );
      }
      setSuccessMsg(
        res.data?.message ||
          (editingId ? "Source updated successfully!" : "Source added successfully!")
      );
      setEditingId(null);
      setInitialValues({ ...emptyValues });
      setTableRefreshKey((prev) => prev + 1);
    } catch (error) {
      // The form clears itself after submit, so keep the entered values on failure.
      setInitialValues({ ...values });
      setErrorMsg(error.response?.data?.message || error.message || "Something went wrong");
    }
  };

  const handleReset = () => {
    setSuccessMsg("");
    setErrorMsg("");
    setEditingId(null);
    setInitialValues({ ...emptyValues });
    setTableRefreshKey((prev) => prev + 1);
  };

  const handleDelete = async (id, table) => {
    const ok = window.confirm("Are you sure you want to delete this record?");

    if (!ok) return;
    try {
      const res = await axios.delete(`${SOURCES_API}/${id}`, {
        headers: authHeaders(),
        params: yearParams(),
      });
      if (res.data?.success === false) {
        throw new Error(res.data.message || "Unable to delete source");
      }
      if (editingId && String(editingId) === String(id)) {
        setEditingId(null);
        setInitialValues({ ...emptyValues });
        setErrorMsg("");
      }
      alert("Source is deleted successfully");
      table.ajax.reload();
    } catch (error) {
      alert(error.response?.data?.message || error.message);
    }
  };

  const handleEdit = (id, row) => {
    if (!row) return;
    setSuccessMsg("");
    setErrorMsg("");
    setEditingId(id);
    setInitialValues({
      name: row.name ?? "",
      code: row.code ?? "",
      display_order: row.display_order ?? 0,
      status: Number(row.status) === 1 ? "1" : "0",
    });
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div ref={formRef}>
      <DepartmentAndDesignation
        initialFields={initialFields}
        initialValues={initialValues}
        onSubmit={handleSubmit}
        submitButtonText={editingId ? "Update" : "Save"}
        resetButtonText={editingId ? "Cancel" : "Reset"}
        handleReset={handleReset}
        successMsg={successMsg}
        errorMsg={errorMsg}
        setSuccessMsg={setSuccessMsg}
        setErrorMsg={setErrorMsg}
        cardTitle="Source"
        cardIcon="solar:tag-bold-duotone"
      />
      <GenericTableDataLayer
        key={tableRefreshKey}
        url={SOURCES_API}
        columns={columns}
        pageName="Sources"
        onEdit={handleEdit}
        onDelete={handleDelete}
      />
    </div>
  );
};

export default AddSourcePage;
