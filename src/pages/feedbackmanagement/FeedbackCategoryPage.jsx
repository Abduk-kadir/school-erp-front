import { useRef, useState } from "react";
import { Formik, Form, Field, ErrorMessage } from "formik";
import * as Yup from "yup";
import { Icon } from "@iconify/react/dist/iconify.js";
import axios from "axios";
import baseURL from "../../utils/baseUrl";
import FeedbackDataTable from "./FeedbackDataTable";
import "../../assets/css/mastercom.css";

const CATEGORY_API = `${baseURL}/api/admin/feedback/categories`;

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

const emptyValues = { category_name: "", order_by: 0 };

const validationSchema = Yup.object({
  category_name: Yup.string().trim().required("Category Name is required"),
  order_by: Yup.number().typeError("Display Order must be a number").min(0, "Display Order cannot be negative"),
});

const columns = [
  { title: "Category Name", sortField: "category_name", render: (row) => escapeHtml(row.category_name || "-") },
  { title: "Display Order", sortField: "order_by", render: (row) => escapeHtml(row.order_by ?? 0) },
  {
    title: "Action",
    render: () => `<div class="table-action-group">
      <button type="button" class="table-action-btn table-action-edit" data-feedback-action="edit" title="Edit" aria-label="Edit">Edit</button>
      <button type="button" class="table-action-btn table-action-delete" data-feedback-action="delete" title="Delete" aria-label="Delete">Delete</button>
    </div>`,
  },
];

const FeedbackCategoryPage = () => {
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
        ? { category_name: row.category_name || "", order_by: row.order_by ?? 0 }
        : emptyValues
    );
    setFormKey((key) => key + 1);
  };

  const refresh = () => setReloadKey((key) => key + 1);

  const handleSubmit = async (values, { setSubmitting }) => {
    setSuccessMsg("");
    setErrorMsg("");
    const payload = {
      category_name: values.category_name.trim(),
      order_by: Number(values.order_by ?? 0),
    };
    try {
      const res = editingId
        ? await axios.put(`${CATEGORY_API}/${editingId}`, payload, { headers: authHeaders() })
        : await axios.post(CATEGORY_API, payload, { headers: authHeaders() });
      if (res.data?.success === false) throw new Error(res.data.message || "Something went wrong.");
      setSuccessMsg(editingId ? "Feedback category updated successfully." : "Feedback category added successfully.");
      openForm();
      refresh();
    } catch (error) {
      setErrorMsg(error.response?.data?.message || error.message || "Something went wrong.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (row) => {
    if (!window.confirm("Are you sure you want to delete this category?")) return;
    try {
      const res = await axios.delete(`${CATEGORY_API}/${row.id}`, { headers: authHeaders() });
      if (res.data?.success === false) throw new Error(res.data.message || "Unable to delete category.");
      if (String(editingId) === String(row.id)) openForm();
      setSuccessMsg("Feedback category deleted successfully.");
      refresh();
    } catch (error) {
      setErrorMsg(error.response?.data?.message || error.message || "Unable to delete category.");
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
                <Icon icon="solar:tag-bold-duotone" width="24" />
              </span>
              <div>
                <h5 className="card-title">{editingId ? "Edit Feedback Category" : "Add Feedback Category"}</h5>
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
                      <label htmlFor="feedback_category_name" className="form-label">
                        <span className="label-dot" />
                        Category Name
                        <span className="text-danger"> *</span>
                      </label>
                      <div className="icon-field">
                        <span className="icon">
                          <Icon icon="solar:tag-bold-duotone" width="18" />
                        </span>
                        <Field
                          id="feedback_category_name"
                          name="category_name"
                          placeholder="Enter Category Name"
                          className="form-control"
                        />
                      </div>
                      <ErrorMessage name="category_name" component="div" className="text-danger field-error" />
                    </div>
                    <div className="field-row">
                      <label htmlFor="feedback_category_order" className="form-label">
                        <span className="label-dot" />
                        Display Order
                      </label>
                      <div className="icon-field">
                        <span className="icon">
                          <Icon icon="solar:sort-vertical-bold-duotone" width="18" />
                        </span>
                        <Field id="feedback_category_order" name="order_by" type="number" min="0" className="form-control" />
                      </div>
                      <ErrorMessage name="order_by" component="div" className="text-danger field-error" />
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
        url={CATEGORY_API}
        title="Feedback Category Master"
        icon="solar:list-bold-duotone"
        columns={columns}
        defaultSort="order_by"
        defaultOrder="asc"
        errorText="Failed to load feedback categories."
        onAction={handleAction}
        reloadKey={reloadKey}
      />
    </div>
  );
};

export default FeedbackCategoryPage;
