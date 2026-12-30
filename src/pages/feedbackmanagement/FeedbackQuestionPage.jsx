import { useEffect, useRef, useState } from "react";
import { Formik, Form, Field, ErrorMessage, FieldArray } from "formik";
import * as Yup from "yup";
import { Icon } from "@iconify/react/dist/iconify.js";
import axios from "axios";
import baseURL from "../../utils/baseUrl";
import FeedbackDataTable from "./FeedbackDataTable";
import "../../assets/css/mastercom.css";

const CATEGORY_API = `${baseURL}/api/admin/feedback/categories`;
const QUESTION_API = `${baseURL}/api/admin/feedback/questions`;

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

const makeOptionLabel = (index) => (index < 26 ? String.fromCharCode(65 + index) : `OPT${index + 1}`);

const emptyOptions = [
  { opt_label: "A", opt_text: "", option_order: 1, is_active: true },
  { opt_label: "B", opt_text: "", option_order: 2, is_active: true },
];

const emptyValues = {
  category_id: "",
  question_text: "",
  question_type: "single_choice",
  is_compulsory: true,
  order_by: 0,
  min_selections: 1,
  max_selections: 1,
  options: emptyOptions,
};

const isChoiceType = (type) => type === "single_choice" || type === "multiple_choice";

const typeLabel = (type) => {
  if (type === "multiple_choice") return "Multiple Choice";
  if (type === "text") return "Text Answer";
  return "Single Choice";
};

const validationSchema = Yup.object({
  category_id: Yup.string().required("Category is required"),
  question_text: Yup.string().trim().required("Question is required"),
  question_type: Yup.string().required("Question Type is required"),
});

const FeedbackQuestionPage = () => {
  const [categories, setCategories] = useState([]);
  const [editingId, setEditingId] = useState(null);
  const [initialValues, setInitialValues] = useState(emptyValues);
  const [formKey, setFormKey] = useState(0);
  const [reloadKey, setReloadKey] = useState(0);
  const [successMsg, setSuccessMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const formRef = useRef(null);

  useEffect(() => {
    axios
      .get(CATEGORY_API, {
        headers: authHeaders(),
        params: { page: 1, size: 500, sortField: "order_by", sortOrder: "asc", filters: JSON.stringify({}) },
      })
      .then((res) => setCategories(Array.isArray(res.data?.data) ? res.data.data : []))
      .catch(() => setErrorMsg("Failed to load feedback categories."));
  }, []);

  const categoryName = (row) =>
    row.category_name || categories.find((item) => String(item.id) === String(row.category_id))?.category_name || "-";

  const filters = [
    {
      name: "category_id",
      label: "Category",
      icon: "solar:tag-bold-duotone",
      placeholder: "All Categories",
      options: categories.map((item) => ({ value: item.id, label: item.category_name })),
    },
    {
      name: "question_type",
      label: "Question Type",
      icon: "solar:list-check-bold-duotone",
      placeholder: "All Types",
      options: [
        { value: "single_choice", label: "Single Choice" },
        { value: "multiple_choice", label: "Multiple Choice" },
        { value: "text", label: "Text Answer" },
      ],
    },
  ];

  const columns = [
    { title: "Question", sortField: "question_text", wrap: true, render: (row) => escapeHtml(row.question_text || "-") },
    { title: "Category", sortField: "category_id", render: (row) => escapeHtml(categoryName(row)) },
    { title: "Type", sortField: "question_type", render: (row) => escapeHtml(typeLabel(row.question_type)) },
    {
      title: "Compulsory",
      sortField: "is_compulsory",
      render: (row) =>
        Number(row.is_compulsory) === 1 || row.is_compulsory === true
          ? '<span class="fm-pill fm-pill-active">Yes</span>'
          : '<span class="fm-pill fm-pill-inactive">No</span>',
    },
    { title: "Display Order", sortField: "order_by", render: (row) => escapeHtml(row.order_by ?? 0) },
    {
      title: "Action",
      render: () => `<div class="table-action-group">
        <button type="button" class="table-action-btn table-action-edit" data-feedback-action="edit" title="Edit" aria-label="Edit">Edit</button>
        <button type="button" class="table-action-btn table-action-delete" data-feedback-action="delete" title="Delete" aria-label="Delete">Delete</button>
      </div>`,
    },
  ];

  const openForm = (row = null) => {
    setEditingId(row?.id ?? null);
    if (!row) {
      setInitialValues(emptyValues);
    } else {
      const existingOptions = Array.isArray(row.options)
        ? row.options.map((option, index) => ({
            opt_label: option.opt_label || makeOptionLabel(index),
            opt_text: option.opt_text || "",
            option_order: option.option_order ?? index + 1,
            is_active: option.is_active !== false && Number(option.is_active) !== 0,
          }))
        : emptyOptions;
      setInitialValues({
        category_id: String(row.category_id || ""),
        question_text: row.question_text || "",
        question_type: row.question_type || "single_choice",
        is_compulsory: Boolean(Number(row.is_compulsory) || row.is_compulsory === true),
        order_by: row.order_by ?? 0,
        min_selections: Number(row.min_selections ?? 1),
        max_selections: Number(row.max_selections ?? 1),
        options: existingOptions.length ? existingOptions : emptyOptions,
      });
    }
    setFormKey((key) => key + 1);
  };

  const refresh = () => setReloadKey((key) => key + 1);

  const handleSubmit = async (values, { setSubmitting }) => {
    setSuccessMsg("");
    setErrorMsg("");
    const choice = isChoiceType(values.question_type);
    const options = choice
      ? (values.options || []).map((option, index) => ({
          opt_label: makeOptionLabel(index),
          opt_text: String(option.opt_text || "").trim(),
          option_order: index + 1,
          is_active: true,
        }))
      : [];

    if (choice && options.length < 2) {
      setErrorMsg("Add at least two options for a choice question.");
      setSubmitting(false);
      return;
    }
    if (choice && options.some((option) => !option.opt_text)) {
      setErrorMsg("Please enter text for every option.");
      setSubmitting(false);
      return;
    }

    const payload = {
      category_id: Number(values.category_id),
      question_text: values.question_text.trim(),
      question_type: values.question_type,
      is_compulsory: Boolean(values.is_compulsory),
      order_by: Number(values.order_by || 0),
      min_selections: choice ? Number(values.min_selections) : 0,
      max_selections: choice ? Number(values.max_selections) : 0,
      options,
    };

    if (values.question_type === "single_choice" && (payload.min_selections !== 1 || payload.max_selections !== 1)) {
      setErrorMsg("Single-choice questions must have minimum and maximum selections set to 1.");
      setSubmitting(false);
      return;
    }
    if (
      values.question_type === "multiple_choice" &&
      (payload.min_selections < 1 || payload.max_selections < payload.min_selections || payload.max_selections > options.length)
    ) {
      setErrorMsg("Check the minimum and maximum selections against the number of options.");
      setSubmitting(false);
      return;
    }

    try {
      const res = editingId
        ? await axios.put(`${QUESTION_API}/${editingId}`, payload, { headers: authHeaders() })
        : await axios.post(QUESTION_API, payload, { headers: authHeaders() });
      if (res.data?.success === false) throw new Error(res.data.message || "Unable to save feedback question.");
      setSuccessMsg(editingId ? "Feedback question updated successfully." : "Feedback question added successfully.");
      openForm();
      refresh();
    } catch (error) {
      setErrorMsg(error.response?.data?.message || error.message || "Unable to save feedback question.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (row) => {
    if (!window.confirm("Are you sure you want to delete this question?")) return;
    try {
      const res = await axios.delete(`${QUESTION_API}/${row.id}`, { headers: authHeaders() });
      if (res.data?.success === false) throw new Error(res.data.message || "Unable to delete question.");
      if (String(editingId) === String(row.id)) openForm();
      setSuccessMsg("Feedback question deleted successfully.");
      refresh();
    } catch (error) {
      setErrorMsg(error.response?.data?.message || error.message || "Unable to delete question.");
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
                <Icon icon="solar:question-circle-bold-duotone" width="24" />
              </span>
              <div>
                <h5 className="card-title">{editingId ? "Edit Feedback Question" : "Add Feedback Question"}</h5>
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
                {({ isSubmitting, values, setFieldValue }) => (
                  <Form className="chfi-root dynamic-form">
                    <div className="field-row">
                      <label htmlFor="question_category" className="form-label">
                        <span className="label-dot" />
                        Category
                        <span className="text-danger"> *</span>
                      </label>
                      <div className="icon-field">
                        <span className="icon">
                          <Icon icon="solar:tag-bold-duotone" width="18" />
                        </span>
                        <Field as="select" id="question_category" name="category_id" className="form-select">
                          <option value="">Select Category</option>
                          {categories.map((item) => (
                            <option key={item.id} value={item.id}>
                              {item.category_name}
                            </option>
                          ))}
                        </Field>
                      </div>
                      <ErrorMessage name="category_id" component="div" className="text-danger field-error" />
                    </div>
                    <div className="field-row">
                      <label htmlFor="question_text" className="form-label">
                        <span className="label-dot" />
                        Question
                        <span className="text-danger"> *</span>
                      </label>
                      <Field as="textarea" id="question_text" name="question_text" rows={3} className="form-control" />
                      <ErrorMessage name="question_text" component="div" className="text-danger field-error" />
                    </div>
                    <div className="field-row">
                      <label htmlFor="question_type" className="form-label">
                        <span className="label-dot" />
                        Question Type
                      </label>
                      <Field
                        as="select"
                        id="question_type"
                        name="question_type"
                        className="form-select"
                        onChange={(event) => {
                          const nextType = event.target.value;
                          setFieldValue("question_type", nextType);
                          if (nextType === "text") {
                            setFieldValue("min_selections", 0);
                            setFieldValue("max_selections", 0);
                          } else {
                            setFieldValue("min_selections", 1);
                            setFieldValue("max_selections", 1);
                            if (!values.options?.length) setFieldValue("options", emptyOptions);
                          }
                        }}
                      >
                        <option value="single_choice">Single Choice</option>
                        <option value="multiple_choice">Multiple Choice</option>
                        <option value="text">Text Answer</option>
                      </Field>
                    </div>
                    <div className="field-row">
                      <label className="form-label">
                        <span className="label-dot" />
                        Compulsory
                      </label>
                      <label className="d-flex align-items-center gap-2">
                        <Field type="checkbox" name="is_compulsory" />
                        Required question
                      </label>
                    </div>
                    <div className="field-row">
                      <label htmlFor="question_order" className="form-label">
                        <span className="label-dot" />
                        Display Order
                      </label>
                      <Field id="question_order" name="order_by" type="number" min="0" className="form-control" />
                    </div>
                    {isChoiceType(values.question_type) && (
                      <>
                        <div className="field-row">
                          <label htmlFor="min_selections" className="form-label">
                            <span className="label-dot" />
                            Minimum Selections
                          </label>
                          <Field
                            id="min_selections"
                            name="min_selections"
                            type="number"
                            min="1"
                            className="form-control"
                            disabled={values.question_type === "single_choice"}
                          />
                        </div>
                        <div className="field-row">
                          <label htmlFor="max_selections" className="form-label">
                            <span className="label-dot" />
                            Maximum Selections
                          </label>
                          <Field
                            id="max_selections"
                            name="max_selections"
                            type="number"
                            min="1"
                            className="form-control"
                            disabled={values.question_type === "single_choice"}
                          />
                        </div>
                        <div className="field-row">
                          <label className="form-label">
                            <span className="label-dot" />
                            Options
                            <span className="text-danger"> *</span>
                          </label>
                          <FieldArray name="options">
                            {({ push, remove }) => (
                              <div>
                                {(values.options || []).map((option, index) => (
                                  <div className="fm-option-row" key={`${option.opt_label}-${index}`}>
                                    <span>{makeOptionLabel(index)}</span>
                                    <Field name={`options.${index}.opt_text`} className="form-control" placeholder="Option text" />
                                    <button
                                      type="button"
                                      className="btn btn-reset"
                                      disabled={(values.options || []).length <= 2}
                                      onClick={() => remove(index)}
                                    >
                                      Remove
                                    </button>
                                  </div>
                                ))}
                                <button
                                  type="button"
                                  className="btn btn-submit"
                                  onClick={() =>
                                    push({
                                      opt_label: makeOptionLabel(values.options.length),
                                      opt_text: "",
                                      option_order: values.options.length + 1,
                                      is_active: true,
                                    })
                                  }
                                >
                                  Add Option
                                </button>
                              </div>
                            )}
                          </FieldArray>
                        </div>
                      </>
                    )}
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
        key={categories.length}
        url={QUESTION_API}
        title="Feedback Question Master"
        icon="solar:list-bold-duotone"
        columns={columns}
        defaultSort="id"
        defaultOrder="desc"
        filters={filters}
        errorText="Failed to load feedback questions."
        onAction={handleAction}
        reloadKey={reloadKey}
      />
    </div>
  );
};

export default FeedbackQuestionPage;
