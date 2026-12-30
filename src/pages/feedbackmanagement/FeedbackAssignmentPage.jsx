import { useEffect, useMemo, useRef, useState } from "react";
import { Formik, Form, Field, ErrorMessage } from "formik";
import * as Yup from "yup";
import { Icon } from "@iconify/react/dist/iconify.js";
import axios from "axios";
import baseURL from "../../utils/baseUrl";
import FeedbackDataTable from "./FeedbackDataTable";
import "../../assets/css/mastercom.css";

const ASSIGNMENT_API = `${baseURL}/api/admin/feedback/question-assignments`;
const FORMS_DROPDOWN = `${baseURL}/api/admin/feedback/forms/dropdown`;
const QUESTIONS_DROPDOWN = `${baseURL}/api/admin/feedback/questions/dropdown`;
const TEACHERS_DROPDOWN = `${baseURL}/api/admin/feedback/teachers/dropdown`;
const listParams = { start: 0, length: 1000 };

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

const normalizeList = (payload) => {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.data?.data)) return payload.data.data;
  return [];
};

const escapeHtml = (value) =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const getQuestionIds = (value) => {
  const values = Array.isArray(value) ? value : typeof value === "string" ? value.split(",") : [];
  return [...new Set(values.map((id) => String(id).trim()).filter(Boolean))];
};

const normalizeFeedbackType = (form) => {
  const value = String(
    form?.feedback_for ?? form?.target_type ?? form?.audience_type ?? form?.form_type ?? form?.feedback_type ?? ""
  )
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, "_");
  if (value.includes("parent")) return "parent";
  if (value.includes("teacher")) return "teacher";
  if (value.includes("student")) return "student";
  return value;
};

const isClassDivisionRequiredForForm = (form) => {
  const type = normalizeFeedbackType(form);
  return type !== "staff" && type !== "teacher";
};

const isTeacherRequiredForForm = (form) => {
  const type = normalizeFeedbackType(form);
  return type === "student" || type === "teacher";
};

const staffName = (user) =>
  [user?.first_name ?? user?.firstname, user?.last_name ?? user?.surname].filter(Boolean).join(" ") ||
  user?.name ||
  user?.teacher_name ||
  user?.full_name ||
  "";

const emptyValues = {
  form_id: "",
  class_id: "",
  division_ids: [],
  subject_id: "",
  teacher_id: "",
  question_ids: [],
  status: "active",
};

const validationSchema = Yup.object({
  form_id: Yup.string().required("Feedback Form is required"),
  question_ids: Yup.array().min(1, "Please select at least one question"),
});

const parseProgramSubjects = (payload) => {
  const list = Array.isArray(payload?.data) ? payload.data : [];
  const subjectMap = new Map();
  list.forEach((item) => {
    const subject = item?.subject || item;
    const id = subject?.id ?? item?.subject_id;
    if (id && !subjectMap.has(id)) {
      subjectMap.set(id, {
        id,
        subject_name: subject?.subject_name || subject?.name || item?.subject_name || "",
      });
    }
  });
  return Array.from(subjectMap.values());
};

const FeedbackAssignmentPage = () => {
  const [forms, setForms] = useState([]);
  const [classes, setClasses] = useState([]);
  const [classDivMap, setClassDivMap] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [questions, setQuestions] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [editingId, setEditingId] = useState(null);
  const [initialValues, setInitialValues] = useState(emptyValues);
  const [formKey, setFormKey] = useState(0);
  const [reloadKey, setReloadKey] = useState(0);
  const [successMsg, setSuccessMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [viewRow, setViewRow] = useState(null);
  const formRef = useRef(null);

  useEffect(() => {
    const load = (url, setter, params = {}) =>
      axios.get(url, { params: { ...params, ...yearParams() }, headers: authHeaders() }).then((res) => setter(normalizeList(res.data)));

    const loadTeachers = async () => {
      try {
        const res = await axios.get(TEACHERS_DROPDOWN, { params: yearParams(), headers: authHeaders() });
        const rows = normalizeList(res.data);
        if (rows.length) {
          setTeachers(rows);
          return;
        }
      } catch {
        // Fall back to the ERP staff list used by other admin modules.
      }
      const res = await axios.get(`${baseURL}/api/staff`, { params: listParams, headers: authHeaders() });
      setTeachers(normalizeList(res.data));
    };

    Promise.allSettled([
      load(FORMS_DROPDOWN, setForms),
      load(`${baseURL}/api/classes`, setClasses, listParams),
      load(`${baseURL}/api/class-div-map-masters`, setClassDivMap, listParams),
      loadTeachers(),
      load(QUESTIONS_DROPDOWN, setQuestions),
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

  const fetchSubjects = async (classId) => {
    if (!classId) {
      setSubjects([]);
      return;
    }
    try {
      const res = await axios.get(`${baseURL}/api/program-subjects`, {
        params: { classId },
        headers: authHeaders(),
      });
      const mapped = parseProgramSubjects(res.data);
      if (mapped.length) {
        setSubjects(mapped);
        return;
      }
      const allRes = await axios.get(`${baseURL}/api/subjects`, { params: listParams, headers: authHeaders() });
      setSubjects(normalizeList(allRes.data));
    } catch {
      setSubjects([]);
    }
  };

  const formName = (id, row) =>
    row?.feedback_form_name || forms.find((item) => String(item.id) === String(id))?.feedback_name || "-";

  const columns = useMemo(
    () => [
      { title: "Feedback Form", wrap: true, render: (row) => escapeHtml(formName(row.form_id, row)) },
      {
        title: "Class / Division",
        wrap: true,
        render: (row) =>
          `${escapeHtml(row.class_name || "-")}<br><span class="text-muted">${escapeHtml(row.division_name || "-")}</span>`,
      },
      { title: "Subject", render: (row) => escapeHtml(row.subject_name || (row.subject_id ? row.subject_id : "All Subjects")) },
      { title: "Teacher", render: (row) => escapeHtml(row.teacher_name || (row.teacher_id ? row.teacher_id : "All Teachers")) },
      {
        title: "Questions",
        render: (row) =>
          `<div class="d-flex flex-column align-items-start gap-2"><span class="fm-pill fm-pill-info">${getQuestionIds(row.question_ids).length} Questions</span><button type="button" class="table-action-btn table-action-edit" data-feedback-action="view" title="View Questions" aria-label="View Questions">View</button></div>`,
      },
      {
        title: "Action",
        render: () => `<div class="table-action-group">
          <button type="button" class="table-action-btn table-action-edit" data-feedback-action="edit" title="Edit" aria-label="Edit">Edit</button>
          <button type="button" class="table-action-btn table-action-delete" data-feedback-action="delete" title="Delete" aria-label="Delete">Delete</button>
        </div>`,
      },
    ],
    // Form lookup is refreshed when dropdowns load.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [forms]
  );

  const openForm = async (row = null) => {
    setEditingId(row?.id ?? null);
    if (row?.class_id) await fetchSubjects(row.class_id);
    else setSubjects([]);
    setInitialValues(
      row
        ? {
            form_id: String(row.form_id ?? ""),
            class_id: String(row.class_id ?? ""),
            division_ids: row.division_id ? [String(row.division_id)] : [],
            subject_id: String(row.subject_id ?? ""),
            teacher_id: String(row.teacher_id ?? ""),
            question_ids: getQuestionIds(row.question_ids),
            status: row.status || "active",
          }
        : emptyValues
    );
    setFormKey((key) => key + 1);
  };

  const refresh = () => setReloadKey((key) => key + 1);

  const handleSubmit = async (values, { setSubmitting }) => {
    setSuccessMsg("");
    setErrorMsg("");
    const form = forms.find((item) => String(item.id) === String(values.form_id));
    if (!form) {
      setErrorMsg("Please select a valid feedback form.");
      setSubmitting(false);
      return;
    }
    const classDivisionRequired = isClassDivisionRequiredForForm(form);
    if (classDivisionRequired && !values.class_id) {
      setErrorMsg("Please select a class.");
      setSubmitting(false);
      return;
    }
    const divisionIds = [...new Set((values.division_ids || []).map(String).filter(Boolean))];
    if (classDivisionRequired && !divisionIds.length) {
      setErrorMsg("Please select at least one division.");
      setSubmitting(false);
      return;
    }
    if (editingId && divisionIds.length > 1) {
      setErrorMsg("Select at most one division when editing an assignment.");
      setSubmitting(false);
      return;
    }
    if (isTeacherRequiredForForm(form) && !values.teacher_id) {
      setErrorMsg("Please select a teacher for this feedback form.");
      setSubmitting(false);
      return;
    }
    const questionIds = getQuestionIds(values.question_ids);
    if (!questionIds.length) {
      setErrorMsg("Please select at least one question.");
      setSubmitting(false);
      return;
    }

    const payload = {
      class_id: values.class_id ? String(values.class_id) : null,
      division_ids: divisionIds,
      division_id: divisionIds.length ? divisionIds[0] : null,
      form_id: Number(values.form_id),
      question_ids: questionIds.join(","),
      status: values.status || "active",
      subject_id: values.subject_id ? String(values.subject_id) : null,
      teacher_id: values.teacher_id ? Number(values.teacher_id) : null,
    };

    try {
      const res = editingId
        ? await axios.put(`${ASSIGNMENT_API}/${editingId}`, { ...payload, division_id: divisionIds[0] || null }, {
            headers: authHeaders(),
            params: yearParams(),
          })
        : await axios.post(ASSIGNMENT_API, payload, { headers: authHeaders(), params: yearParams() });
      if (res.data?.success === false) throw new Error(res.data.message || "Failed to save assignment.");
      setSuccessMsg(editingId ? "Assignment updated successfully." : "Assignment created successfully.");
      openForm();
      refresh();
    } catch (error) {
      setErrorMsg(error.response?.data?.message || error.message || "Failed to save assignment.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (row) => {
    if (!window.confirm("Are you sure you want to delete this question assignment?")) return;
    try {
      const res = await axios.delete(`${ASSIGNMENT_API}/${row.id}`, { headers: authHeaders(), params: yearParams() });
      if (res.data?.success === false) throw new Error(res.data.message || "Failed to delete assignment.");
      if (String(editingId) === String(row.id)) openForm();
      setSuccessMsg("Assignment deleted successfully.");
      refresh();
    } catch (error) {
      setErrorMsg(error.response?.data?.message || error.message || "Failed to delete assignment.");
    }
  };

  const handleAction = (action, row) => {
    if (action === "delete") handleDelete(row);
    if (action === "view") setViewRow(row);
    if (action === "edit") {
      setSuccessMsg("");
      setErrorMsg("");
      openForm(row);
      formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const assignedQuestions = viewRow
    ? getQuestionIds(viewRow.question_ids).map((id, index) => {
        const question = questions.find((item) => String(item.id) === String(id));
        return { id, sr_no: index + 1, question_text: question?.question_text || `Question #${id}` };
      })
    : [];

  return (
    <div className="feedback-management fee-report-scope d-flex flex-column gap-4 pb-2">
      <div className="chfi-wrapper" ref={formRef}>
        <div className="chfi-card">
          <div className="card-header">
            <div className="header-row">
              <span className="header-icon">
                <Icon icon="solar:settings-bold-duotone" width="24" />
              </span>
              <div>
                <h5 className="card-title">{editingId ? "Edit Assignment Settings" : "Add Assignment Settings"}</h5>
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
                {({ isSubmitting, values, setFieldValue, setValues }) => {
                  const selectedForm = forms.find((item) => String(item.id) === String(values.form_id));
                  const classDivisionRequired = selectedForm ? isClassDivisionRequiredForForm(selectedForm) : true;
                  const teacherRequired = selectedForm ? isTeacherRequiredForForm(selectedForm) : false;
                  const divisions = getDivisionsForClass(values.class_id);
                  return (
                    <Form className="chfi-root dynamic-form">
                      <div className="field-row">
                        <label htmlFor="assign_form" className="form-label">
                          <span className="label-dot" />
                          Feedback Form
                          <span className="text-danger"> *</span>
                        </label>
                        <Field as="select" id="assign_form" name="form_id" className="form-select">
                          <option value="">Select Feedback Form</option>
                          {forms.map((item) => (
                            <option key={item.id} value={item.id}>
                              {item.feedback_name || item.name}
                            </option>
                          ))}
                        </Field>
                        <ErrorMessage name="form_id" component="div" className="text-danger field-error" />
                      </div>
                      <div className="field-row">
                        <label htmlFor="assign_class" className="form-label">
                          <span className="label-dot" />
                          Class
                          {classDivisionRequired && <span className="text-danger"> *</span>}
                        </label>
                        <Field
                          as="select"
                          id="assign_class"
                          name="class_id"
                          className="form-select"
                          onChange={(event) => {
                            const classId = event.target.value;
                            setValues({ ...values, class_id: classId, division_ids: [], subject_id: "" });
                            fetchSubjects(classId);
                          }}
                        >
                          <option value="">{classDivisionRequired ? "Select Class" : "All Classes"}</option>
                          {classes.map((item) => (
                            <option key={item.id} value={item.id}>
                              {item.class_name || item.name}
                            </option>
                          ))}
                        </Field>
                      </div>
                      <div className="field-row">
                        <label className="form-label">
                          <span className="label-dot" />
                          Division
                          {classDivisionRequired && <span className="text-danger"> *</span>}
                        </label>
                        <div className="fm-check-list">
                          {divisions.length === 0 && <span className="text-muted">Select a class to load divisions.</span>}
                          {divisions.map((division) => {
                            const checked = (values.division_ids || []).map(String).includes(String(division.id));
                            return (
                              <label className="fm-check-item" key={division.id}>
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={() => {
                                    const current = (values.division_ids || []).map(String);
                                    const next = checked
                                      ? current.filter((id) => id !== String(division.id))
                                      : [...current, String(division.id)];
                                    setFieldValue("division_ids", editingId ? next.slice(-1) : next);
                                  }}
                                />
                                {division.name || `Division #${division.id}`}
                              </label>
                            );
                          })}
                        </div>
                      </div>
                      <div className="field-row">
                        <label htmlFor="assign_subject" className="form-label">
                          <span className="label-dot" />
                          Subject
                        </label>
                        <Field as="select" id="assign_subject" name="subject_id" className="form-select">
                          <option value="">All Subjects</option>
                          {subjects.map((item) => (
                            <option key={item.id} value={item.id}>
                              {item.subject_name || item.name}
                            </option>
                          ))}
                        </Field>
                      </div>
                      <div className="field-row">
                        <label htmlFor="assign_teacher" className="form-label">
                          <span className="label-dot" />
                          Teacher
                          {teacherRequired && <span className="text-danger"> *</span>}
                        </label>
                        <Field as="select" id="assign_teacher" name="teacher_id" className="form-select">
                          <option value="">{teacherRequired ? "Select Teacher" : "All Teachers"}</option>
                          {teachers.map((item) => (
                            <option key={item.id} value={item.id}>
                              {staffName(item) || `Teacher #${item.id}`}
                            </option>
                          ))}
                        </Field>
                      </div>
                      <div className="field-row">
                        <label className="form-label">
                          <span className="label-dot" />
                          Questions
                          <span className="text-danger"> *</span>
                        </label>
                        <div className="d-flex gap-2 mb-2">
                          <button
                            type="button"
                            className="btn btn-submit"
                            onClick={() => setFieldValue("question_ids", questions.map((item) => String(item.id)))}
                          >
                            Select All
                          </button>
                          <button type="button" className="btn btn-reset" onClick={() => setFieldValue("question_ids", [])}>
                            Clear
                          </button>
                        </div>
                        <div className="fm-check-list">
                          {questions.map((item) => {
                            const checked = (values.question_ids || []).map(String).includes(String(item.id));
                            return (
                              <label className="fm-check-item" key={item.id}>
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={() => {
                                    const current = (values.question_ids || []).map(String);
                                    setFieldValue(
                                      "question_ids",
                                      checked ? current.filter((id) => id !== String(item.id)) : [...current, String(item.id)]
                                    );
                                  }}
                                />
                                {item.question_text || `Question #${item.id}`}
                              </label>
                            );
                          })}
                        </div>
                        <ErrorMessage name="question_ids" component="div" className="text-danger field-error" />
                      </div>
                      <div className="field-row">
                        <label htmlFor="assign_status" className="form-label">
                          <span className="label-dot" />
                          Status
                        </label>
                        <Field as="select" id="assign_status" name="status" className="form-select">
                          <option value="active">Active</option>
                          <option value="inactive">Inactive</option>
                        </Field>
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
                  );
                }}
              </Formik>
            </div>
          </div>
        </div>
      </div>

      <FeedbackDataTable
        key={forms.length}
        url={ASSIGNMENT_API}
        title="Question Assignment Settings"
        icon="solar:list-bold-duotone"
        columns={columns}
        defaultSort="id"
        defaultOrder="asc"
        withAcademicYear
        errorText="Failed to load question assignments."
        onAction={handleAction}
        reloadKey={reloadKey}
      />

      {viewRow && (
        <div className="chfi-modal-wrap" role="dialog" aria-modal="true">
          <div className="chfi-card" style={{ pointerEvents: "auto", width: "min(640px, 100%)", maxHeight: "calc(100vh - 32px)", overflow: "auto" }}>
            <div className="card-header">
              <div className="header-row">
                <span className="header-icon">
                  <Icon icon="solar:eye-bold-duotone" width="22" />
                </span>
                <div>
                  <h5 className="card-title">Assigned Questions</h5>
                </div>
              </div>
            </div>
            <div className="card-body">
              <p>
                {formName(viewRow.form_id, viewRow)} · {viewRow.class_name || "-"} · {viewRow.division_name || "-"}
              </p>
              {assignedQuestions.length === 0 ? (
                <div className="alert alert-warning">No questions are assigned to this record.</div>
              ) : (
                assignedQuestions.map((item) => (
                  <div className="fm-question-card mb-2" key={item.id}>
                    <strong>Q{item.sr_no}.</strong> {item.question_text}
                  </div>
                ))
              )}
              <div className="actions mt-3">
                <button type="button" className="btn btn-reset" onClick={() => setViewRow(null)}>
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default FeedbackAssignmentPage;
