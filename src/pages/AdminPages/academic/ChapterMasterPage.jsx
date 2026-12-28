import { useEffect, useMemo, useState } from "react";
import { Formik, Form, Field, ErrorMessage } from "formik";
import * as Yup from "yup";
import { Icon } from "@iconify/react/dist/iconify.js";
import axios from "axios";
import GenericTableDataLayer from "../../../components/GenericTable";
import baseURL from "../../../utils/baseUrl";
import "../../../assets/css/mastercom.css";

const authHeaders = () => {
  const token = localStorage.getItem("token");
  return token ? { Authorization: `Bearer ${token}` } : {};
};

const listParams = { start: 0, length: 1000 };

const emptyValues = {
  class_id: "",
  term_id: "",
  division_ids: [],
  subject_id: "",
  chapter_name: "",
  total_lectures: "",
};

const validationSchema = Yup.object({
  class_id: Yup.string().required("Class is required"),
  term_id: Yup.string().required("Term is required"),
  division_ids: Yup.array().min(1, "Please select at least one division"),
  subject_id: Yup.string().required("Subject is required"),
  chapter_name: Yup.string().trim().required("Chapter name is required"),
  total_lectures: Yup.number()
    .typeError("Must be a number")
    .min(1, "Total lectures must be at least 1")
    .required("Total lectures is required"),
});

const normalizeList = (payload) => {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  return [];
};

const optionId = (item) => item?.id ?? item?.chapter_id ?? item?.topic_id;
const classLabel = (item) => item?.class_name || item?.name || "";
const termLabel = (item) => item?.term || item?.term_name || item?.name || "";
const divisionLabel = (item) =>
  item?.division || item?.division_name || item?.name || "";
const subjectLabel = (item) =>
  item?.subject_name || item?.value || item?.name || "";

const parseProgramSubjects = (payload) => {
  const list = Array.isArray(payload?.data) ? payload.data : [];
  const subjectMap = new Map();
  list.forEach((item) => {
    const subject = item?.subject;
    if (subject?.id && !subjectMap.has(subject.id)) {
      subjectMap.set(subject.id, subject);
    }
  });
  return Array.from(subjectMap.values());
};

const ChapterMasterPage = () => {
  const [classes, setClasses] = useState([]);
  const [terms, setTerms] = useState([]);
  const [classDivMap, setClassDivMap] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [topics, setTopics] = useState([""]);
  const [topicError, setTopicError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [tableRefreshKey, setTableRefreshKey] = useState(0);

  useEffect(() => {
    const fetchBaseOptions = async () => {
      try {
        const [classRes, termRes, mapRes] = await Promise.all([
          axios.get(`${baseURL}/api/classes`, {
            params: listParams,
            headers: authHeaders(),
          }),
          axios.get(`${baseURL}/api/terms`, {
            params: listParams,
            headers: authHeaders(),
          }),
          axios.get(`${baseURL}/api/class-div-map-masters`, {
            params: listParams,
            headers: authHeaders(),
          }),
        ]);
        setClasses(normalizeList(classRes?.data));
        setTerms(normalizeList(termRes?.data));
        setClassDivMap(normalizeList(mapRes?.data));
      } catch (error) {
        console.error("Failed to load dropdown options", error);
        setErrorMsg("Failed to load dropdown options. Please try again.");
      }
    };
    fetchBaseOptions();
  }, []);

  const getDivisionsForClass = (classId) => {
    if (!classId) return [];
    const filtered = classDivMap.filter(
      (item) =>
        String(item.classid ?? item.classId ?? item.classInfo?.id) ===
        String(classId)
    );
    const divisionMap = new Map();
    filtered.forEach((item) => {
      const id = item.divisionInfo?.id ?? item.divisionid ?? item.divisionId;
      const name =
        item.divisionInfo?.division_name ??
        item.division_name ??
        item.division?.division_name ??
        "";
      if (id != null && !divisionMap.has(String(id))) {
        divisionMap.set(String(id), { id, division_name: name });
      }
    });
    return Array.from(divisionMap.values());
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
      const mapped = parseProgramSubjects(res?.data);
      if (mapped.length > 0) {
        setSubjects(mapped);
        return;
      }
      const allRes = await axios.get(`${baseURL}/api/subjects`, {
        params: listParams,
        headers: authHeaders(),
      });
      setSubjects(normalizeList(allRes?.data));
    } catch (error) {
      console.error("Failed to fetch subjects", error);
      setSubjects([]);
    }
  };

  const handleSubmit = async (values, { resetForm, setSubmitting }) => {
    setSuccessMsg("");
    setErrorMsg("");
    setTopicError("");

    const topicNames = topics.map((item) => item.trim()).filter(Boolean);
    if (topicNames.length === 0) {
      setTopicError("Please add at least one topic");
      setSubmitting(false);
      return;
    }

    try {
      const payload = {
        ...values,
        division_ids: values.division_ids,
        topics: topicNames,
      };
      await axios.post(`${baseURL}/api/admin/chapters`, payload, {
        headers: authHeaders(),
      });
      setSuccessMsg("Chapter added successfully!");
      resetForm();
      setTopics([""]);
      setSubjects([]);
      setTableRefreshKey((prev) => prev + 1);
    } catch (error) {
      setErrorMsg(error.response?.data?.message || "Something went wrong");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id, table) => {
    const ok = window.confirm("Are you sure you want to delete this record?");
    if (!ok) return;
    try {
      await axios.delete(`${baseURL}/api/admin/chapters/${id}`, {
        headers: authHeaders(),
      });
      alert("Chapter is deleted successfully");
      table.ajax.reload();
    } catch (error) {
      alert(error.response?.data?.message || error.message);
    }
  };

  const handleEdit = (id) => {
    console.log("Edit chapter:", id);
  };

  const columns = useMemo(
    () => [
      { data: "id", name: "id", title: "ID" },
      { data: "term", name: "term", title: "Term", defaultContent: "" },
      { data: "class", name: "class", title: "Class", defaultContent: "" },
      { data: "division", name: "division", title: "Division", defaultContent: "" },
      { data: "subject", name: "subject", title: "Subject", defaultContent: "" },
      {
        data: "chapter_name",
        name: "chapter_name",
        title: "Chapter Name",
        defaultContent: "",
      },
      {
        data: "total_lectures",
        name: "total_lectures",
        title: "Total Lectures",
        defaultContent: "",
      },
      {
        data: null,
        title: "Actions",
        orderable: false,
        searchable: false,
        render: (data, type, row) => {
          return `
            <div class="table-action-group">
              <button type="button" class="table-action-btn table-action-edit" data-id="${row.id}" title="Edit Chapter">Edit</button>
              <button type="button" class="table-action-btn table-action-delete" data-id="${row.id}" title="Delete Chapter">Delete</button>
            </div>
          `;
        },
      },
    ],
    []
  );

  return (
    <div>
      <div className="chfi-wrapper mb-3">
        <div className="chfi-card">
          <div className="card-header">
            <div className="header-row">
              <span className="header-icon">
                <Icon icon="solar:notebook-bookmark-bold-duotone" width="24" />
              </span>
              <div>
                <h5 className="card-title">Add Chapter</h5>
              </div>
            </div>
          </div>

          <div className="card-body">
            {successMsg && (
              <div className="alert alert-success alert-dismissible fade show" role="alert">
                {successMsg}
                <button
                  type="button"
                  className="btn-close"
                  onClick={() => setSuccessMsg("")}
                />
              </div>
            )}

            {errorMsg && (
              <div className="alert alert-danger alert-dismissible fade show" role="alert">
                {errorMsg}
                <button
                  type="button"
                  className="btn-close"
                  onClick={() => setErrorMsg("")}
                />
              </div>
            )}

            <div className="form-area">
              <Formik
                initialValues={emptyValues}
                validationSchema={validationSchema}
                onSubmit={handleSubmit}
              >
                {({ isSubmitting, resetForm, values, setFieldValue }) => {
                  const divisionOptions = getDivisionsForClass(values.class_id);

                  return (
                    <Form className="chfi-root dynamic-form">
                      <div className="field-row">
                        <label htmlFor="class_id" className="form-label">
                          <span className="label-dot" />
                          Class
                          <span className="text-danger"> *</span>
                        </label>
                        <div className="icon-field">
                          <span className="icon">
                            <Icon icon="solar:square-academic-cap-bold-duotone" width="18" />
                          </span>
                          <Field
                            as="select"
                            name="class_id"
                            className="form-select"
                            onChange={(e) => {
                              const classId = e.target.value;
                              setFieldValue("class_id", classId);
                              setFieldValue("term_id", "");
                              setFieldValue("division_ids", []);
                              setFieldValue("subject_id", "");
                              fetchSubjects(classId);
                            }}
                          >
                            <option value="">Select Class</option>
                            {classes.map((item) => (
                              <option key={optionId(item)} value={optionId(item)}>
                                {classLabel(item)}
                              </option>
                            ))}
                          </Field>
                        </div>
                        <ErrorMessage
                          name="class_id"
                          component="div"
                          className="text-danger field-error"
                        />
                      </div>

                      <div className="field-row">
                        <label htmlFor="term_id" className="form-label">
                          <span className="label-dot" />
                          Term
                          <span className="text-danger"> *</span>
                        </label>
                        <div className="icon-field">
                          <span className="icon">
                            <Icon icon="solar:calendar-bold-duotone" width="18" />
                          </span>
                          <Field as="select" name="term_id" className="form-select">
                            <option value="">Select Term</option>
                            {terms.map((item) => (
                              <option key={optionId(item)} value={optionId(item)}>
                                {termLabel(item)}
                              </option>
                            ))}
                          </Field>
                        </div>
                        <ErrorMessage
                          name="term_id"
                          component="div"
                          className="text-danger field-error"
                        />
                      </div>

                      <div className="field-row">
                        <label className="form-label">
                          <span className="label-dot" />
                          Division
                          <span className="text-danger"> *</span>
                        </label>
                        <div className="chip-select-box has-icon">
                          <span className="chip-select-icon">
                            <Icon icon="solar:widget-bold-duotone" width="16" />
                          </span>
                          {values.division_ids.map((id) => {
                            const option = divisionOptions.find(
                              (item) => String(optionId(item)) === String(id)
                            );
                            return (
                              <span className="chip-item" key={id}>
                                {option ? divisionLabel(option) : id}
                                <button
                                  type="button"
                                  className="chip-remove"
                                  onClick={() => {
                                    setFieldValue(
                                      "division_ids",
                                      values.division_ids.filter(
                                        (value) => String(value) !== String(id)
                                      )
                                    );
                                  }}
                                >
                                  <Icon icon="solar:close-square-bold" width="14" />
                                </button>
                              </span>
                            );
                          })}
                          <select
                            className="chip-select-input"
                            value=""
                            disabled={!values.class_id || divisionOptions.length === 0}
                            onChange={(e) => {
                              const val = e.target.value;
                              if (!val) return;
                              const option = divisionOptions.find(
                                (item) => String(optionId(item)) === String(val)
                              );
                              const id = optionId(option);
                              if (
                                id == null ||
                                values.division_ids
                                  .map(String)
                                  .includes(String(id))
                              ) {
                                return;
                              }
                              setFieldValue("division_ids", [
                                ...values.division_ids,
                                id,
                              ]);
                            }}
                          >
                            <option value="">
                              {values.class_id
                                ? "+ Select Division"
                                : "Select class to load divisions"}
                            </option>
                            {divisionOptions
                              .filter(
                                (item) =>
                                  !values.division_ids
                                    .map(String)
                                    .includes(String(optionId(item)))
                              )
                              .map((item) => (
                                <option
                                  key={optionId(item)}
                                  value={optionId(item)}
                                >
                                  {divisionLabel(item)}
                                </option>
                              ))}
                          </select>
                        </div>
                        <ErrorMessage
                          name="division_ids"
                          component="div"
                          className="text-danger field-error"
                        />
                      </div>

                      <div className="field-row">
                        <label htmlFor="subject_id" className="form-label">
                          <span className="label-dot" />
                          Subject
                          <span className="text-danger"> *</span>
                        </label>
                        <div className="icon-field">
                          <span className="icon">
                            <Icon icon="solar:book-2-bold-duotone" width="18" />
                          </span>
                          <Field
                            as="select"
                            name="subject_id"
                            className="form-select"
                            disabled={!values.class_id}
                          >
                            <option value="">Select Subject</option>
                            {subjects.map((item) => (
                              <option key={optionId(item)} value={optionId(item)}>
                                {subjectLabel(item)}
                              </option>
                            ))}
                          </Field>
                        </div>
                        <ErrorMessage
                          name="subject_id"
                          component="div"
                          className="text-danger field-error"
                        />
                      </div>

                      <div className="field-row">
                        <label htmlFor="chapter_name" className="form-label">
                          <span className="label-dot" />
                          Chapter Name
                          <span className="text-danger"> *</span>
                        </label>
                        <div className="icon-field">
                          <span className="icon">
                            <Icon icon="solar:bookmark-bold-duotone" width="18" />
                          </span>
                          <Field
                            type="text"
                            name="chapter_name"
                            placeholder="e.g. Chapter 1"
                            className="form-control"
                          />
                        </div>
                        <ErrorMessage
                          name="chapter_name"
                          component="div"
                          className="text-danger field-error"
                        />
                      </div>

                      <div className="field-row">
                        <label htmlFor="total_lectures" className="form-label">
                          <span className="label-dot" />
                          Total Lectures
                          <span className="text-danger"> *</span>
                        </label>
                        <div className="icon-field">
                          <span className="icon">
                            <Icon icon="solar:hashtag-square-bold-duotone" width="18" />
                          </span>
                          <Field
                            type="number"
                            name="total_lectures"
                            min={1}
                            placeholder="e.g. 8"
                            className="form-control"
                          />
                        </div>
                        <ErrorMessage
                          name="total_lectures"
                          component="div"
                          className="text-danger field-error"
                        />
                      </div>

                      <div className="field-row chfi-field-full assign-subject-form">
                        <label className="form-label">
                          <span className="label-dot" />
                          Topics
                          <span className="text-danger"> *</span>
                        </label>
                        {topics.map((topic, index) => (
                          <div key={index} className="as-field-with-actions mb-2">
                            <input
                              type="text"
                              className="form-control flex-grow-1"
                              value={topic}
                              placeholder="Enter topic name"
                              onChange={(e) => {
                                const next = [...topics];
                                next[index] = e.target.value;
                                setTopics(next);
                              }}
                            />
                            <div className="as-row-actions">
                              {index === topics.length - 1 && (
                                <button
                                  type="button"
                                  className="as-icon-btn as-icon-add"
                                  onClick={() => setTopics([...topics, ""])}
                                  title="Add topic"
                                >
                                  <Icon icon="solar:add-circle-bold-duotone" width="22" />
                                </button>
                              )}
                              {topics.length > 1 && (
                                <button
                                  type="button"
                                  className="as-icon-btn as-icon-remove"
                                  onClick={() =>
                                    setTopics(topics.filter((_, i) => i !== index))
                                  }
                                  title="Remove topic"
                                >
                                  <Icon icon="solar:trash-bin-trash-bold-duotone" width="20" />
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                        {topicError && (
                          <div className="text-danger field-error">{topicError}</div>
                        )}
                      </div>

                      <div className="actions">
                        <button
                          type="button"
                          className="btn btn-reset"
                          onClick={() => {
                            resetForm();
                            setTopics([""]);
                            setTopicError("");
                            setSubjects([]);
                            setSuccessMsg("");
                            setErrorMsg("");
                          }}
                          disabled={isSubmitting}
                        >
                          <Icon icon="solar:restart-bold-duotone" width="16" />
                          Reset
                        </button>
                        <button
                          type="submit"
                          className="btn btn-submit"
                          disabled={isSubmitting}
                        >
                          {isSubmitting ? (
                            <>
                              <Icon icon="line-md:loading-loop" width="16" />
                              Submitting...
                            </>
                          ) : (
                            <>
                              <Icon icon="solar:check-circle-bold-duotone" width="18" />
                              Save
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

      <GenericTableDataLayer
        key={tableRefreshKey}
        url={`${baseURL}/api/admin/chapters`}
        columns={columns}
        pageName="Chapter Master"
        onEdit={handleEdit}
        onDelete={handleDelete}
      />
    </div>
  );
};

export default ChapterMasterPage;
