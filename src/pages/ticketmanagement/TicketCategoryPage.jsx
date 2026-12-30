import { useRef, useState } from "react";
import { Formik, Form, Field, ErrorMessage } from "formik";
import * as Yup from "yup";
import { Icon } from "@iconify/react/dist/iconify.js";
import axios from "axios";
import baseURL from "../../utils/baseUrl";
import TicketDataTable from "./TicketDataTable";
import "../../assets/css/mastercom.css";

const CATEGORY_API = `${baseURL}/api/admin/ticket/category`;

const authHeaders = () => {
  const token = localStorage.getItem("token");
  return {
    Accept: "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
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

const isActive = (row) => Number(row?.is_active) === 1;

const userName = (user) =>
  user?.name ||
  [user?.first_name ?? user?.firstname, user?.last_name ?? user?.surname].filter(Boolean).join(" ");

const emptyValues = { name: "", description: "", is_active: "1" };

const validationSchema = Yup.object({
  name: Yup.string().trim().required("Category Name is required"),
});

const filters = [
  {
    name: "is_active",
    label: "Status",
    icon: "solar:shield-check-bold-duotone",
    placeholder: "All",
    options: [
      { value: "1", label: "Active" },
      { value: "0", label: "Inactive" },
    ],
  },
];

const columns = [
  { title: "ID", sortField: "id", render: (row) => escapeHtml(row.id) },
  { title: "Category Name", sortField: "name", render: (row) => escapeHtml(row.name || "-") },
  { title: "Description", wrap: true, render: (row) => escapeHtml(row.description || "-") },
  {
    title: "Status",
    sortField: "is_active",
    render: (row) =>
      isActive(row)
        ? '<span class="tm-pill tm-pill-active">Active</span>'
        : '<span class="tm-pill tm-pill-inactive">Inactive</span>',
  },
  { title: "Created By", render: (row) => escapeHtml(userName(row.createdUser) || "-") },
  { title: "Created At", sortField: "created_at", render: (row) => formatDate(row.created_at) },
  {
    title: "Action",
    render: (row) => {
      const active = isActive(row);
      const label = active ? "Deactivate" : "Activate";
      return `<div class="table-action-group">
        <button type="button" class="table-action-btn table-action-edit" data-ticket-action="edit" title="Edit" aria-label="Edit">Edit</button>
        <button type="button" class="table-action-btn ${active ? "tm-action-off" : "tm-action-on"}" data-ticket-action="status" title="${label}" aria-label="${label}">${label}</button>
      </div>`;
    },
  },
];

const TicketCategoryPage = () => {
  const [editingId, setEditingId] = useState(null);
  const [initialValues, setInitialValues] = useState(emptyValues);
  const [formKey, setFormKey] = useState(0);
  const [reloadKey, setReloadKey] = useState(0);
  const [successMsg, setSuccessMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [notice, setNotice] = useState(null);
  const formRef = useRef(null);

  const openForm = (row = null) => {
    setEditingId(row?.id ?? null);
    setInitialValues(
      row
        ? {
            name: row.name || "",
            description: row.description || "",
            is_active: isActive(row) ? "1" : "0",
          }
        : emptyValues
    );
    setFormKey((key) => key + 1);
  };

  const refresh = () => setReloadKey((key) => key + 1);

  const handleSubmit = async (values, { setSubmitting }) => {
    setSuccessMsg("");
    setErrorMsg("");
    const payload = {
      name: values.name.trim(),
      description: values.description,
      is_active: Number(values.is_active),
    };
    try {
      const res = editingId
        ? await axios.put(`${CATEGORY_API}/update/${editingId}`, payload, { headers: authHeaders() })
        : await axios.post(`${CATEGORY_API}/create`, payload, { headers: authHeaders() });
      if (res.data?.success === false) throw new Error(res.data.message || "Something went wrong.");
      setSuccessMsg(editingId ? "Category updated successfully." : "Category created successfully.");
      openForm();
      refresh();
    } catch (error) {
      setErrorMsg(error.response?.data?.message || error.message || "Something went wrong.");
    } finally {
      setSubmitting(false);
    }
  };

  const changeStatus = async (row) => {
    setNotice(null);
    const next = isActive(row) ? 0 : 1;
    try {
      const res = await axios.post(
        `${CATEGORY_API}/change-status`,
        { id: row.id, is_active: next },
        { headers: authHeaders() }
      );
      if (res.data?.success === false) throw new Error(res.data.message);
      if (String(editingId) === String(row.id)) openForm({ ...row, is_active: next });
      refresh();
    } catch (error) {
      setNotice({
        type: "danger",
        text: error.response?.data?.message || "Unable to change category status.",
      });
    }
  };

  const handleAction = (action, row) => {
    if (action === "status") changeStatus(row);
    if (action === "edit") {
      setSuccessMsg("");
      setErrorMsg("");
      openForm(row);
      formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <div className="ticket-management fee-report-scope d-flex flex-column gap-4 pb-2">
      <div className="chfi-wrapper" ref={formRef}>
        <div className="chfi-card">
          <div className="card-header">
            <div className="header-row">
              <span className="header-icon">
                <Icon icon="solar:tag-bold-duotone" width="24" />
              </span>
              <div>
                <h5 className="card-title">
                  {editingId ? "Edit Ticket Category" : "Add Ticket Category"}
                </h5>
              </div>
            </div>
          </div>

          <div className="card-body">
            {successMsg && (
              <div className="alert alert-success alert-dismissible fade show" role="alert">
                {successMsg}
                <button type="button" className="btn-close" aria-label="Close" onClick={() => setSuccessMsg("")} />
              </div>
            )}
            {errorMsg && (
              <div className="alert alert-danger alert-dismissible fade show" role="alert">
                {errorMsg}
                <button type="button" className="btn-close" aria-label="Close" onClick={() => setErrorMsg("")} />
              </div>
            )}

            <div className="form-area">
              <Formik
                key={formKey}
                initialValues={initialValues}
                validationSchema={validationSchema}
                onSubmit={handleSubmit}
              >
                {({ isSubmitting }) => (
                  <Form className="chfi-root dynamic-form">
                    <div className="field-row">
                      <label htmlFor="category_name" className="form-label">
                        <span className="label-dot" />
                        Category Name
                        <span className="text-danger"> *</span>
                      </label>
                      <div className="icon-field">
                        <span className="icon">
                          <Icon icon="solar:tag-bold-duotone" width="18" />
                        </span>
                        <Field
                          id="category_name"
                          name="name"
                          placeholder="Enter Category Name"
                          className="form-control"
                        />
                      </div>
                      <ErrorMessage name="name" component="div" className="text-danger field-error" />
                    </div>

                    <div className="field-row">
                      <label htmlFor="category_description" className="form-label">
                        <span className="label-dot" />
                        Description
                      </label>
                      <Field
                        as="textarea"
                        id="category_description"
                        name="description"
                        rows={3}
                        placeholder="Enter Description"
                        className="form-control"
                      />
                    </div>

                    <div className="field-row">
                      <label htmlFor="category_status" className="form-label">
                        <span className="label-dot" />
                        Status
                      </label>
                      <div className="icon-field">
                        <span className="icon">
                          <Icon icon="solar:shield-check-bold-duotone" width="18" />
                        </span>
                        <Field as="select" id="category_status" name="is_active" className="form-select">
                          <option value="1">Active</option>
                          <option value="0">Inactive</option>
                        </Field>
                      </div>
                    </div>

                    <div className="actions">
                      <button
                        type="button"
                        className="btn btn-reset"
                        disabled={isSubmitting}
                        onClick={() => {
                          setSuccessMsg("");
                          setErrorMsg("");
                          openForm();
                        }}
                      >
                        <Icon icon="solar:restart-bold-duotone" width="16" />
                        {editingId ? "Cancel" : "Reset"}
                      </button>
                      <button type="submit" className="btn btn-submit" disabled={isSubmitting}>
                        {isSubmitting ? (
                          <>
                            <Icon icon="line-md:loading-loop" width="16" />
                            Saving...
                          </>
                        ) : (
                          <>
                            <Icon icon="solar:check-circle-bold-duotone" width="18" />
                            {editingId ? "Update" : "Save"}
                          </>
                        )}
                      </button>
                    </div>
                  </Form>
                )}
              </Formik>
            </div>
          </div>
        </div>
      </div>

      <TicketDataTable
        url={`${CATEGORY_API}/list`}
        title="Ticket Category Master"
        icon="solar:list-bold-duotone"
        columns={columns}
        filters={filters}
        errorText="Failed to load ticket categories."
        onAction={handleAction}
        reloadKey={reloadKey}
        notice={notice}
        onClearNotice={() => setNotice(null)}
      />
    </div>
  );
};

export default TicketCategoryPage;
