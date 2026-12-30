import { useEffect, useState } from "react";
import { Formik, Form, Field } from "formik";
import { Icon } from "@iconify/react/dist/iconify.js";
import axios from "axios";
import baseURL from "../../utils/baseUrl";
import "../../assets/css/mastercom.css";
import "../../assets/css/academicOfflineFeeReport.css";
import "../../assets/css/feedbackManagement.css";

const FORMS_DROPDOWN = `${baseURL}/api/admin/feedback/forms/dropdown`;
const TEACHERS_DROPDOWN = `${baseURL}/api/admin/feedback/teachers/dropdown`;
const listParams = { start: 0, length: 1000 };

const getAcademicYearId = () =>
  localStorage.getItem("academic_year_id") || localStorage.getItem("academicYearId");

const authHeaders = () => {
  const token = localStorage.getItem("token");
  return {
    Accept: "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
};

const yearParams = () => {
  const academicYearId = getAcademicYearId();
  return academicYearId ? { academic_year_id: academicYearId } : {};
};

const normalizeList = (payload) => {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  return [];
};

const staffName = (user) =>
  [user?.first_name ?? user?.firstname, user?.last_name ?? user?.surname].filter(Boolean).join(" ") ||
  user?.name ||
  user?.teacher_name ||
  "";

const normalizeFeedbackType = (form) => {
  const value = String(
    form?.feedback_for ?? form?.target_type ?? form?.audience_type ?? form?.form_type ?? form?.feedback_type ?? ""
  )
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, "_");
  if (value.includes("teacher")) return "teacher";
  if (value.includes("student")) return "student";
  if (value.includes("parent")) return "parent";
  return value;
};

const parseProgramSubjects = (payload) => {
  const list = Array.isArray(payload?.data) ? payload.data : [];
  const subjectMap = new Map();
  list.forEach((item) => {
    const subject = item?.subject || item;
    const id = subject?.id ?? item?.subject_id;
    if (id && !subjectMap.has(id)) {
      subjectMap.set(id, { id, subject_name: subject?.subject_name || subject?.name || item?.subject_name || "" });
    }
  });
  return Array.from(subjectMap.values());
};

const downloadBlob = (blob, filename) => {
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
};

const emptyValues = { form_id: "", class_id: "", division_id: "", subject_id: "", teacher_id: "" };

const reportMap = {
  general: { url: `${baseURL}/api/admin/feedback/download-reports`, filename: "feedback-report" },
  student: { url: `${baseURL}/api/admin/feedback/download-student-reports`, filename: "student-feedback-report" },
  graphical: { url: `${baseURL}/api/admin/feedback/download-graphical-reports`, filename: "graphical-feedback-report" },
};

const FeedbackReportPage = () => {
  const [forms, setForms] = useState([]);
  const [classes, setClasses] = useState([]);
  const [classDivMap, setClassDivMap] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [downloading, setDownloading] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    const load = (url, setter, params = {}) =>
      axios.get(url, { params, headers: authHeaders() }).then((res) => setter(normalizeList(res.data)));

    const loadTeachers = async () => {
      try {
        const res = await axios.get(TEACHERS_DROPDOWN, { headers: authHeaders() });
        const rows = normalizeList(res.data);
        if (rows.length) {
          setTeachers(rows);
          return;
        }
      } catch {
        // Fall back to ERP staff list.
      }
      const res = await axios.get(`${baseURL}/api/staff`, { params: listParams, headers: authHeaders() });
      setTeachers(normalizeList(res.data));
    };

    Promise.allSettled([
      load(FORMS_DROPDOWN, setForms, yearParams()),
      load(`${baseURL}/api/classes`, setClasses, listParams),
      load(`${baseURL}/api/class-div-map-masters`, setClassDivMap, listParams),
      loadTeachers(),
    ]).then((results) => {
      if (results.some((result) => result.status === "rejected")) {
        setErrorMsg("Failed to load report filters. Please try again.");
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
      const res = await axios.get(`${baseURL}/api/program-subjects`, { params: { classId }, headers: authHeaders() });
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

  const downloadReport = async (values, reportType) => {
    setSuccessMsg("");
    setErrorMsg("");
    if (!values.form_id) {
      setErrorMsg("Please select a feedback form.");
      return;
    }
    const form = forms.find((item) => String(item.id) === String(values.form_id));
    const type = normalizeFeedbackType(form);
    const requiresClassFilters = type !== "teacher";
    const requiresTeacher = type === "student";
    if (requiresClassFilters && !values.class_id) {
      setErrorMsg("Please select a class.");
      return;
    }
    if (requiresClassFilters && !values.division_id) {
      setErrorMsg("Please select a division.");
      return;
    }
    if (requiresTeacher && !values.teacher_id) {
      setErrorMsg("Please select a teacher for this feedback form.");
      return;
    }

    const selected = reportMap[reportType];
    setDownloading(reportType);
    try {
      const response = await axios.get(selected.url, {
        headers: authHeaders(),
        responseType: "blob",
        params: {
          form_id: Number(values.form_id),
          class_id: values.class_id ? String(values.class_id) : "",
          division_id: values.division_id ? String(values.division_id) : "",
          subject_id: values.subject_id ? String(values.subject_id) : "",
          teacher_id: values.teacher_id ? String(values.teacher_id) : "",
          format: "pdf",
        },
      });
      const blob = response.data instanceof Blob ? response.data : new Blob([response.data]);
      if (blob.type.includes("application/json") || blob.type.includes("text/html")) {
        const responseText = await blob.text();
        let message = "Failed to generate feedback report.";
        try {
          message = JSON.parse(responseText).message || message;
        } catch {
          if (blob.type.includes("text/html")) message = "The server returned HTML instead of a PDF.";
        }
        throw new Error(message);
      }
      if (!blob.size) throw new Error("The report is empty.");
      downloadBlob(blob, `${selected.filename}-${Date.now()}.pdf`);
      setSuccessMsg("Feedback report downloaded successfully.");
    } catch (error) {
      setErrorMsg(error.response?.data?.message || error.message || "Failed to download feedback report.");
    } finally {
      setDownloading("");
    }
  };

  return (
    <div className="feedback-management fee-report-scope d-flex flex-column gap-4 pb-2">
      <div className="chfi-wrapper">
        <div className="chfi-card">
          <div className="card-header">
            <div className="header-row">
              <span className="header-icon">
                <Icon icon="solar:download-bold-duotone" width="24" />
              </span>
              <div>
                <h5 className="card-title">Feedback Report Download</h5>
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
            <Formik initialValues={emptyValues}>
              {({ values, setValues, resetForm }) => {
                const selectedForm = forms.find((item) => String(item.id) === String(values.form_id));
                const classRequired = selectedForm ? normalizeFeedbackType(selectedForm) !== "teacher" : true;
                const teacherRequired = selectedForm ? normalizeFeedbackType(selectedForm) === "student" : false;
                const divisions = getDivisionsForClass(values.class_id);
                return (
                  <Form className="chfi-root dynamic-form">
                    <div className="report-filter-grid">
                      <div className="report-filter-field">
                        <label className="form-label">
                          <span className="label-dot" />
                          Feedback Form
                        </label>
                        <Field as="select" name="form_id" className="form-select">
                          <option value="">Select Feedback Form</option>
                          {forms.map((item) => (
                            <option key={item.id} value={item.id}>
                              {item.feedback_name || item.name}
                            </option>
                          ))}
                        </Field>
                      </div>
                      <div className="report-filter-field">
                        <label className="form-label">
                          <span className="label-dot" />
                          Class
                          {classRequired && <span className="text-danger"> *</span>}
                        </label>
                        <Field
                          as="select"
                          name="class_id"
                          className="form-select"
                          onChange={(event) => {
                            const classId = event.target.value;
                            setValues({ ...values, class_id: classId, division_id: "", subject_id: "" });
                            fetchSubjects(classId);
                          }}
                        >
                          <option value="">{classRequired ? "Select Class" : "All Classes"}</option>
                          {classes.map((item) => (
                            <option key={item.id} value={item.id}>
                              {item.class_name}
                            </option>
                          ))}
                        </Field>
                      </div>
                      <div className="report-filter-field">
                        <label className="form-label">
                          <span className="label-dot" />
                          Division
                          {classRequired && <span className="text-danger"> *</span>}
                        </label>
                        <Field as="select" name="division_id" className="form-select">
                          <option value="">{classRequired ? "Select Division" : "All Divisions"}</option>
                          {divisions.map((item) => (
                            <option key={item.id} value={item.id}>
                              {item.name}
                            </option>
                          ))}
                        </Field>
                      </div>
                      <div className="report-filter-field">
                        <label className="form-label">
                          <span className="label-dot" />
                          Subject
                        </label>
                        <Field as="select" name="subject_id" className="form-select">
                          <option value="">All Subjects</option>
                          {subjects.map((item) => (
                            <option key={item.id} value={item.id}>
                              {item.subject_name || item.name}
                            </option>
                          ))}
                        </Field>
                      </div>
                      <div className="report-filter-field">
                        <label className="form-label">
                          <span className="label-dot" />
                          Teacher
                          {teacherRequired && <span className="text-danger"> *</span>}
                        </label>
                        <Field as="select" name="teacher_id" className="form-select">
                          <option value="">{teacherRequired ? "Select Teacher" : "All Teachers"}</option>
                          {teachers.map((item) => (
                            <option key={item.id} value={item.id}>
                              {staffName(item) || `Teacher #${item.id}`}
                            </option>
                          ))}
                        </Field>
                      </div>
                    </div>
                    <div className="fm-report-actions mt-3">
                      <button type="button" className="btn btn-submit" disabled={Boolean(downloading)} onClick={() => downloadReport(values, "general")}>
                        {downloading === "general" ? "Downloading..." : "Download Feedback Report"}
                      </button>
                      <button type="button" className="btn btn-submit" disabled={Boolean(downloading)} onClick={() => downloadReport(values, "student")}>
                        {downloading === "student" ? "Downloading..." : "Download Student Report"}
                      </button>
                      <button type="button" className="btn btn-submit" disabled={Boolean(downloading)} onClick={() => downloadReport(values, "graphical")}>
                        {downloading === "graphical" ? "Downloading..." : "Download Graphical Report"}
                      </button>
                      <button
                        type="button"
                        className="btn btn-reset"
                        onClick={() => {
                          resetForm();
                          setSubjects([]);
                          setSuccessMsg("");
                          setErrorMsg("");
                        }}
                      >
                        Reset Filters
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
  );
};

export default FeedbackReportPage;
