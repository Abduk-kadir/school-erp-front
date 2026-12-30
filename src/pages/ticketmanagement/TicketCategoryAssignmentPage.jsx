import { useEffect, useRef, useState } from "react";
import { Formik, Form, Field, ErrorMessage } from "formik";
import * as Yup from "yup";
import { Icon } from "@iconify/react/dist/iconify.js";
import axios from "axios";
import baseURL from "../../utils/baseUrl";
import TicketDataTable from "./TicketDataTable";
import "../../assets/css/mastercom.css";

const CATEGORY_API = `${baseURL}/api/admin/ticket/category`;
const listParams = { start: 0, length: 1000 };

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

const userName = (user) =>
  [user?.first_name ?? user?.firstname, user?.last_name ?? user?.surname].filter(Boolean).join(" ") ||
  user?.name ||
  "";

const emptyValues = { user_id: "", class_id: "", division_id: "", category_ids: [] };
const fixedParams = { is_active: "" };

const validationSchema = Yup.object({
  user_id: Yup.string().required("User is required"),
  category_ids: Yup.array().min(1, "Please select at least one category"),
});

const columns = [
  { title: "ID", sortField: "id", render: (row) => escapeHtml(row.id) },
  { title: "User", sortField: "user_name", render: (row) => escapeHtml(userName(row.user) || "-") },
  {
    title: "Categories",
    wrap: true,
    render: (row) =>
      row.categories?.length
        ? `<div class="d-flex flex-wrap gap-1">${row.categories
            .map((cat) => `<span class="tm-pill tm-pill-info">${escapeHtml(cat.name)}</span>`)
            .join("")}</div>`
        : "-",
  },
  { title: "Class", render: (row) => escapeHtml(row.class?.class || row.class?.class_name || "All") },
  {
    title: "Division",
    render: (row) => escapeHtml(row.division?.division || row.division?.division_name || "All"),
  },
  {
    title: "Created By",
    render: (row) =>
      escapeHtml(row.createdUser?.first_name || row.createdUser?.firstname || row.createdUser?.name || "-"),
  },
  { title: "Created At", sortField: "created_at", render: (row) => formatDate(row.created_at) },
  {
    title: "Action",
    render: () => `<div class="table-action-group">
      <button type="button" class="table-action-btn table-action-edit" data-ticket-action="edit" title="Edit" aria-label="Edit">Edit</button>
      <button type="button" class="table-action-btn table-action-delete" data-ticket-action="delete" title="Delete" aria-label="Delete">Delete</button>
    </div>`,
  },
];

const TicketCategoryAssignmentPage = () => {
  const [users, setUsers] = useState([]);
  const [classes, setClasses] = useState([]);
  const [classDivMap, setClassDivMap] = useState([]);
  const [categories, setCategories] = useState([]);
  const [editData, setEditData] = useState(null);
  const [initialValues, setInitialValues] = useState(emptyValues);
  const [formKey, setFormKey] = useState(0);
  const [reloadKey, setReloadKey] = useState(0);
  const [successMsg, setSuccessMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const formRef = useRef(null);

  useEffect(() => {
    const load = (url, setter, params) =>
      axios
        .get(url, { params, headers: authHeaders() })
        .then((res) => setter(normalizeList(res.data)));

    Promise.allSettled([
      load(`${baseURL}/api/staff`, setUsers, listParams),
      load(`${baseURL}/api/classes`, setClasses, listParams),
      load(`${baseURL}/api/class-div-map-masters`, setClassDivMap, listParams),
      load(`${CATEGORY_API}/dropdown`, setCategories),
    ]).then((results) => {
      if (results.some((result) => result.status === "rejected")) {
        setErrorMsg("Failed to load dropdown options. Please try again.");
      }
    });
  }, []);

  const getDivisionsForClass = (classId) => {
    if (!classId) return [];
    const map = new Map();
    classDivMap
      .filter((item) => String(item.classid ?? item.classId ?? item.classInfo?.id) === String(classId))
      .forEach((item) => {
        const id = item.divisionInfo?.id ?? item.divisionid ?? item.divisionId;
        if (id != null && !map.has(String(id))) {
          map.set(String(id), { id, name: item.divisionInfo?.division_name ?? item.division_name ?? "" });
        }
      });
    return Array.from(map.values());
  };

  const openForm = (row = null) => {
    setEditData(row);
    setInitialValues(
      row
        ? {
            user_id: row.user_id || "",
            class_id: row.class_id || "",
            division_id: row.division_id || "",
            category_ids: row.categories?.map((cat) => Number(cat.id)) || [],
          }
        : emptyValues
    );
    setFormKey((key) => key + 1);
  };

  const refresh = () => setReloadKey((key) => key + 1);
  const scrollToForm = () => formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });

  const handleSubmit = async (values, { setSubmitting }) => {
    setSuccessMsg("");
    setErrorMsg("");
    const payload = {
      ...values,
      class_id: values.class_id || null,
      division_id: values.division_id || null,
    };
    try {
      const res = editData
        ? await axios.put(`${CATEGORY_API}/assignment`, payload, { headers: authHeaders() })
        : await axios.post(`${CATEGORY_API}/assignment/`, payload, { headers: authHeaders() });
      if (res.data?.success === false) throw new Error(res.data.message || "Something went wrong.");
      setSuccessMsg("Assignment saved successfully.");
      openForm();
      refresh();
    } catch (error) {
      setErrorMsg(error.response?.data?.message || error.message || "Something went wrong.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (row) => {
    if (!window.confirm("Are you sure you want to delete this assignment?")) return;
    setSuccessMsg("");
    setErrorMsg("");
    try {
      const res = await axios.delete(`${CATEGORY_API}/assignment/${row.id}`, {
        params: { class_id: "", division_id: "" },
        headers: authHeaders(),
      });
      if (res.data?.success === false) throw new Error(res.data.message);
      setSuccessMsg("Assignment deleted successfully.");
      if (editData && String(editData.id) === String(row.id)) openForm();
      refresh();
    } catch (error) {
      setErrorMsg(error.response?.data?.message || "Unable to delete assignment.");
    }
    scrollToForm();
  };

  const handleAction = (action, row) => {
    if (action === "delete") handleDelete(row);
    if (action === "edit") {
      setSuccessMsg("");
      setErrorMsg("");
      openForm(row);
      scrollToForm();
    }
  };

  const categoryName = (id) =>
    [...categories, ...(editData?.categories || [])].find((cat) => Number(cat.id) === id)?.name || id;

  const filters = [
    {
      name: "user_id",
      label: "User",
      icon: "solar:user-bold-duotone",
      placeholder: "All Users",
      options: users.map((user) => ({ value: user.id, label: userName(user) })),
    },
    {
      name: "class_id",
      label: "Class",
      icon: "solar:square-academic-cap-bold-duotone",
      placeholder: "All Classes",
      options: classes.map((cls) => ({ value: cls.id, label: cls.class_name })),
    },
  ];

  return (
    <div className="ticket-management fee-report-scope d-flex flex-column gap-4 pb-2">
      <div className="chfi-wrapper" ref={formRef}>
        <div className="chfi-card">
          <div className="card-header">
            <div className="header-row">
              <span className="header-icon">
                <Icon icon="solar:user-check-rounded-bold-duotone" width="24" />
              </span>
              <div>
                <h5 className="card-title">
                  {editData ? "Edit Ticket Category Assignment" : "Assign Ticket Categories"}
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
                {({ isSubmitting, values, setFieldValue, setValues }) => (
                  <Form className="chfi-root dynamic-form">
                    <div className="field-row">
                      <label htmlFor="assign_user" className="form-label">
                        <span className="label-dot" />
                        User
                        <span className="text-danger"> *</span>
                      </label>
                      <div className="icon-field">
                        <span className="icon">
                          <Icon icon="solar:user-bold-duotone" width="18" />
                        </span>
                        <Field as="select" id="assign_user" name="user_id" className="form-select">
                          <option value="">Select User</option>
                          {users.map((user) => (
                            <option key={user.id} value={user.id}>
                              {userName(user)}
                            </option>
                          ))}
                        </Field>
                      </div>
                      <ErrorMessage name="user_id" component="div" className="text-danger field-error" />
                    </div>

                    <div className="field-row">
                      <label htmlFor="assign_class" className="form-label">
                        <span className="label-dot" />
                        Class
                      </label>
                      <div className="icon-field">
                        <span className="icon">
                          <Icon icon="solar:square-academic-cap-bold-duotone" width="18" />
                        </span>
                        <Field
                          as="select"
                          id="assign_class"
                          name="class_id"
                          className="form-select"
                          onChange={(e) =>
                            setValues({ ...values, class_id: e.target.value, division_id: "" })
                          }
                        >
                          <option value="">All Classes</option>
                          {classes.map((cls) => (
                            <option key={cls.id} value={cls.id}>
                              {cls.class_name}
                            </option>
                          ))}
                        </Field>
                      </div>
                    </div>

                    <div className="field-row">
                      <label htmlFor="assign_division" className="form-label">
                        <span className="label-dot" />
                        Division
                      </label>
                      <div className="icon-field">
                        <span className="icon">
                          <Icon icon="solar:widget-bold-duotone" width="18" />
                        </span>
                        <Field
                          as="select"
                          id="assign_division"
                          name="division_id"
                          className="form-select"
                          disabled={!values.class_id}
                        >
                          <option value="">All Divisions</option>
                          {getDivisionsForClass(values.class_id).map((division) => (
                            <option key={division.id} value={division.id}>
                              {division.name}
                            </option>
                          ))}
                        </Field>
                      </div>
                    </div>

                    <div className="field-row">
                      <label htmlFor="assign_categories" className="form-label">
                        <span className="label-dot" />
                        Categories
                        <span className="text-danger"> *</span>
                      </label>
                      <div className="chip-select-box has-icon">
                        <span className="chip-select-icon">
                          <Icon icon="solar:tag-bold-duotone" width="16" />
                        </span>
                        {values.category_ids.map((id) => (
                          <span className="chip-item" key={id}>
                            {categoryName(id)}
                            <button
                              type="button"
                              className="chip-remove"
                              aria-label={`Remove ${categoryName(id)}`}
                              onClick={() =>
                                setFieldValue(
                                  "category_ids",
                                  values.category_ids.filter((value) => value !== id)
                                )
                              }
                            >
                              <Icon icon="solar:close-square-bold" width="14" />
                            </button>
                          </span>
                        ))}
                        <select
                          id="assign_categories"
                          className="chip-select-input"
                          value=""
                          onChange={(e) => {
                            if (e.target.value) {
                              setFieldValue("category_ids", [
                                ...values.category_ids,
                                Number(e.target.value),
                              ]);
                            }
                          }}
                        >
                          <option value="">+ Select Categories</option>
                          {categories
                            .filter((cat) => !values.category_ids.includes(Number(cat.id)))
                            .map((cat) => (
                              <option key={cat.id} value={cat.id}>
                                {cat.name}
                              </option>
                            ))}
                        </select>
                      </div>
                      <ErrorMessage name="category_ids" component="div" className="text-danger field-error" />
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
                        {editData ? "Cancel" : "Reset"}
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
                            {editData ? "Update" : "Save"}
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
        url={`${CATEGORY_API}/assignment/list`}
        title="Ticket Category Assignment"
        icon="solar:list-bold-duotone"
        columns={columns}
        filters={filters}
        fixedParams={fixedParams}
        errorText="Failed to load ticket category assignments."
        onAction={handleAction}
        reloadKey={reloadKey}
      />
    </div>
  );
};

export default TicketCategoryAssignmentPage;
