import { useRef, useState } from "react";
import { Formik, Form, Field, ErrorMessage } from "formik";
import * as Yup from "yup";
import { Icon } from "@iconify/react/dist/iconify.js";
import axios from "axios";
import baseURL from "../../utils/baseUrl";
import FeedbackDataTable from "./FeedbackDataTable";
import "../../assets/css/mastercom.css";

const FORM_API = `${baseURL}/api/admin/feedback/forms`;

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

const toDateTimeLocal = (value) => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value).replace(" ", "T").slice(0, 16);
  const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return localDate.toISOString().slice(0, 16);
};

const formatDateTime = (value) => {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return escapeHtml(String(value).replace("T", " "));
  return date.toLocaleString("en-IN");
};

const statusPill = (status) => {
  const value = String(status || "").toLowerCase();
  const cls =
    value === "published"
      ? "fm-pill-published"
      : value === "draft"
        ? "fm-pill-draft"
        : value === "closed"
          ? "fm-pill-closed-form"
          : "fm-pill-archived";
  return `<span class="fm-pill ${cls}">${escapeHtml(status || "-")}</span>`;
};

const emptyValues = {
  feedback_name: "",
  description: "",
  feedback_type: "Teacher",
  start_at: "",
  end_at: "",
  status: "draft",
  number_of_que_per_page: 5,
};

const validationSchema = Yup.object({
  feedback_name: Yup.string().trim().required("Feedback Name is required"),
  feedback_type: Yup.string().required("Feedback Type is required"),
  status: Yup.string().required("Status is required"),
  number_of_que_per_page: Yup.number().typeError("Questions per page must be a number").min(1, "Must be at least 1"),
});

const filters = [
  {
    name: "feedback_type",
    label: "Feedback Type",
    icon: "solar:users-group-rounded-bold-duotone",
    placeholder: "All Types",
    options: [
      { value: "Teacher", label: "Teacher" },
      { value: "Student", label: "Student" },
      { value: "Parent", label: "Parent" },
    ],
  },
  {
    name: "status",
    label: "Status",
    icon: "solar:shield-check-bold-duotone",
    placeholder: "All Status",
    options: [
      { value: "draft", label: "Draft" },
      { value: "published", label: "Published" },
      { value: "closed", label: "Closed" },
      { value: "archived", label: "Archived" },
    ],
  },
];

const columns = [
  { title: "Feedback Name", sortField: "feedback_name", wrap: true, render: (row) => escapeHtml(row.feedback_name || "-") },
  { title: "Type", sortField: "feedback_type", render: (row) => escapeHtml(row.feedback_type || "-") },
  { title: "Start At", sortField: "start_at", render: (row) => formatDateTime(row.start_at) },
  { title: "End At", sortField: "end_at", render: (row) => formatDateTime(row.end_at) },
  { title: "Questions Per Page", sortField: "number_of_que_per_page", render: (row) => escapeHtml(row.number_of_que_per_page ?? 5) },
  { title: "Status", sortField: "status", render: (row) => statusPill(row.status) },
  {
    title: "Action",
    render: () => `<div class="table-action-group">
      <button type="button" class="table-action-btn table-action-edit" data-feedback-action="edit" title="Edit" aria-label="Edit">Edit</button>
      <button type="button" class="table-action-btn table-action-delete" data-feedback-action="delete" title="Delete" aria-label="Delete">Delete</button>
    </div>`,
  },
];

const FeedbackFormPage = () => {
  const [editingId, setEditingId] = useState(null);
  const [initialValues, setInitialValues] = useState(emptyValues);
  const [formKey, setFormKey] = useState(0);
  const [reloadKey, setReloadKey] = useState(0);
  const [successMsg, setSuccessMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const formRef = useRef(null);

  const openForm = (row = null) => {
    setEditingId(row?.id ?? null);
    setInitialValues(
      row
        ? {
            feedback_name: row.feedback_name || "",
            description: row.description || "",
            feedback_type: row.feedback_type || "Teacher",
            start_at: toDateTimeLocal(row.start_at),
            end_at: toDateTimeLocal(row.end_at),
            status: row.status || "draft",
            number_of_que_per_page: row.number_of_que_per_page ?? 5,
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
      feedback_name: values.feedback_name.trim(),
      description: values.description.trim() || null,
      feedback_type: values.feedback_type,
      start_at: values.start_at || null,
      end_at: values.end_at || null,
      status: values.status,
      number_of_que_per_page: Number(values.number_of_que_per_page),
    };
    try {
      const res = editingId
        ? await axios.put(`${FORM_API}/${editingId}`, payload, { headers: authHeaders() })
        : await axios.post(FORM_API, payload, { headers: authHeaders() });
      if (res.data?.success === false) throw new Error(res.data.message || "Unable to save feedback form.");
      setSuccessMsg(editingId ? "Feedback form updated successfully." : "Feedback form added successfully.");
      openForm();
      refresh();
    } catch (error) {
      setErrorMsg(error.response?.data?.message || error.message || "Unable to save feedback form.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (row) => {
    if (!window.confirm("Are you sure you want to delete this feedback form?")) return;
    try {
      const res = await axios.delete(`${FORM_API}/${row.id}`, { headers: authHeaders() });
      if (res.data?.success === false) throw new Error(res.data.message || "Unable to delete feedback form.");
      if (String(editingId) === String(row.id)) openForm();
      setSuccessMsg("Feedback form deleted successfully.");
      refresh();
    } catch (error) {
      setErrorMsg(error.response?.data?.message || error.message || "Unable to delete feedback form.");
    }
  };

  const handleAction = (action, row) => {
    if (action === "delete") handleDelete(row);
    if (action === "edit") {
      setSuccessMsg("");
      setErrorMsg("");
      openForm(row);
      formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <div className="feedback-management fee-report-scope d-flex flex-column gap-4 pb-2">
      <div className="chfi-wrapper" ref={formRef}>
        <div className="chfi-card">
          <div className="card-header">
            <div className="header-row">
              <span className="header-icon">
                <Icon icon="solar:clipboard-list-bold-duotone" width="24" />
              </span>
              <div>
                <h5 className="card-title">{editingId ? "Edit Feedback Form" : "Add Feedback Form"}</h5>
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
              <Formik key={formKey} initialValues={initialValues} validationSchema={validationSchema} onSubmit={handleSubmit}>
                {({ isSubmitting }) => (
                  <Form className="chfi-root dynamic-form">
                    <div className="field-row">
                      <label htmlFor="feedback_name" className="form-label">
                        <span className="label-dot" />
                        Feedback Name
                        <span className="text-danger"> *</span>
                      </label>
                      <div className="icon-field">
                        <span className="icon">
                          <Icon icon="solar:clipboard-text-bold-duotone" width="18" />
                        </span>
                        <Field id="feedback_name" name="feedback_name" placeholder="Enter Feedback Name" className="form-control" />
                      </div>
                      <ErrorMessage name="feedback_name" component="div" className="text-danger field-error" />
                    </div>
                    <div className="field-row">
                      <label htmlFor="feedback_description" className="form-label">
                        <span className="label-dot" />
                        Description
                      </label>
                      <Field as="textarea" id="feedback_description" name="description" rows={3} className="form-control" />
                    </div>
                    <div className="field-row">
                      <label htmlFor="feedback_type" className="form-label">
                        <span className="label-dot" />
                        Feedback Type
                        <span className="text-danger"> *</span>
                      </label>
                      <div className="icon-field">
                        <span className="icon">
                          <Icon icon="solar:users-group-rounded-bold-duotone" width="18" />
                        </span>
                        <Field as="select" id="feedback_type" name="feedback_type" className="form-select">
                          <option value="Teacher">Teacher</option>
                          <option value="Student">Student</option>
                          <option value="Parent">Parent</option>
                        </Field>
                      </div>
                    </div>
                    <div className="field-row">
                      <label htmlFor="feedback_start_at" className="form-label">
                        <span className="label-dot" />
                        Start At
                      </label>
                      <Field id="feedback_start_at" name="start_at" type="datetime-local" className="form-control" />
                    </div>
                    <div className="field-row">
                      <label htmlFor="feedback_end_at" className="form-label">
                        <span className="label-dot" />
                        End At
                      </label>
                      <Field id="feedback_end_at" name="end_at" type="datetime-local" className="form-control" />
                    </div>
                    <div className="field-row">
                      <label htmlFor="feedback_status" className="form-label">
                        <span className="label-dot" />
                        Status
                      </label>
                      <div className="icon-field">
                        <span className="icon">
                          <Icon icon="solar:shield-check-bold-duotone" width="18" />
                        </span>
                        <Field as="select" id="feedback_status" name="status" className="form-select">
                          <option value="draft">Draft</option>
                          <option value="published">Published</option>
                          <option value="closed">Closed</option>
                          <option value="archived">Archived</option>
                        </Field>
                      </div>
                    </div>
                    <div className="field-row">
                      <label htmlFor="number_of_que_per_page" className="form-label">
                        <span className="label-dot" />
                        Questions Per Page
                      </label>
                      <Field id="number_of_que_per_page" name="number_of_que_per_page" type="number" min="1" className="form-control" />
                      <ErrorMessage name="number_of_que_per_page" component="div" className="text-danger field-error" />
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

      <FeedbackDataTable
        url={FORM_API}
        title="Feedback Form Master"
        icon="solar:list-bold-duotone"
        columns={columns}
        defaultSort="id"
        defaultOrder="desc"
        filters={filters}
        errorText="Failed to load feedback forms."
        onAction={handleAction}
        reloadKey={reloadKey}
      />
    </div>
  );
};

export default FeedbackFormPage;
