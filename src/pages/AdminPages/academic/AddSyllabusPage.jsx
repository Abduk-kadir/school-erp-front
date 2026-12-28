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

const getDivisionsForClass = (classDivMap, classId) => {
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

const emptyValues = {
  class_id: "",
  term_id: "",
  division_id: "",
  subject_id: "",
  chapter_id: "",
  topic_id: [],
  lecture_date: "",
  number_of_lecture: "",
  remarks: "",
};

const validationSchema = Yup.object({
  class_id: Yup.string().required("Class is required"),
  term_id: Yup.string().required("Term is required"),
  division_id: Yup.string().required("Division is required"),
  subject_id: Yup.string().required("Subject is required"),
  chapter_id: Yup.string().required("Chapter is required"),
  topic_id: Yup.array().min(1, "Please select at least one topic"),
  lecture_date: Yup.string().required("Lecture date required"),
  number_of_lecture: Yup.number()
    .typeError("Must be a number")
    .min(1, "Minimum 1 lecture")
    .required("Total lectures required"),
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
const topicLabel = (item) =>
  item?.topic_title || item?.topic_name || item?.name || "";

const AddSyllabusPage = () => {
  const [classes, setClasses] = useState([]);
  const [terms, setTerms] = useState([]);
  const [classDivMap, setClassDivMap] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [chapters, setChapters] = useState([]);
  const [topics, setTopics] = useState([]);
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

  const fetchChapters = async (classId, divisionId, termId, subjectId) => {
    if (!classId || !divisionId || !termId || !subjectId) {
      setChapters([]);
      return;
    }
    try {
      const res = await axios.get(
        `${baseURL}/api/common/get-chapters-list/${classId}/${divisionId}/${termId}/${subjectId}`,
        { headers: authHeaders() }
      );
      setChapters(normalizeList(res?.data));
    } catch (error) {
      console.error("Failed to load chapters", error);
      setChapters([]);
    }
  };

  const fetchTopics = async (chapterId) => {
    if (!chapterId) {
      setTopics([]);
      return;
    }
    try {
      const res = await axios.get(
        `${baseURL}/api/common/get-topics-list/${chapterId}`,
        { headers: authHeaders() }
      );
      setTopics(normalizeList(res?.data));
    } catch (error) {
      console.error("Failed to load topics", error);
      setTopics([]);
    }
  };

  const handleSubmit = async (values, { resetForm, setSubmitting }) => {
    setSuccessMsg("");
    setErrorMsg("");
    try {
      const payload = {
        class_id: values.class_id,
        term_id: values.term_id,
        division_id: values.division_id,
        subject_id: values.subject_id,
        chapter_id: values.chapter_id,
        topic_id: values.topic_id,
        lecture_date: values.lecture_date,
        number_of_lecture: values.number_of_lecture,
        remarks: values.remarks,
      };
      const response = await axios.post(
        `${baseURL}/api/admin/add-syllabus`,
        payload,
        { headers: authHeaders() }
      );
      if (response.data?.success === false) {
        setErrorMsg(response.data.message || "Failed to save syllabus.");
        return;
      }
      setSuccessMsg("Syllabus added successfully!");
      resetForm();
      setSubjects([]);
      setChapters([]);
      setTopics([]);
      setTableRefreshKey((prev) => prev + 1);
    } catch (error) {
      setErrorMsg(error.response?.data?.message || "Something went wrong");
    } finally {
      setSubmitting(false);
    }
  };

  const columns = useMemo(
    () => [
      { data: 0, title: "Term", defaultContent: "" },
      { data: 1, title: "Teacher", defaultContent: "" },
      { data: 2, title: "Class", defaultContent: "" },
      { data: 3, title: "Division", defaultContent: "" },
      { data: 4, title: "Subject", defaultContent: "" },
      { data: 5, title: "Chapter", defaultContent: "" },
      { data: 6, title: "Total Lectures", defaultContent: "" },
      {
        data: 7,
        title: "Topics Covered",
        defaultContent: "",
        orderable: false,
      },
      { data: 8, title: "Consumed", defaultContent: "" },
      { data: 9, title: "Pending", defaultContent: "" },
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
                <h5 className="card-title">Add Syllabus</h5>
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
                  const divisionOptions = getDivisionsForClass(
                    classDivMap,
                    values.class_id
                  );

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
                            setFieldValue("division_id", "");
                            setFieldValue("subject_id", "");
                            setFieldValue("chapter_id", "");
                            setFieldValue("topic_id", []);
                            setChapters([]);
                            setTopics([]);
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
                        <Field
                          as="select"
                          name="term_id"
                          className="form-select"
                          onChange={(e) => {
                            const termId = e.target.value;
                            setFieldValue("term_id", termId);
                            setFieldValue("chapter_id", "");
                            setFieldValue("topic_id", []);
                            setTopics([]);
                            fetchChapters(
                              values.class_id,
                              values.division_id,
                              termId,
                              values.subject_id
                            );
                          }}
                        >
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
                      <label htmlFor="division_id" className="form-label">
                        <span className="label-dot" />
                        Division
                        <span className="text-danger"> *</span>
                      </label>
                      <div className="icon-field">
                        <span className="icon">
                          <Icon icon="solar:widget-bold-duotone" width="18" />
                        </span>
                        <Field
                          as="select"
                          name="division_id"
                          className="form-select"
                          onChange={(e) => {
                            const divisionId = e.target.value;
                            setFieldValue("division_id", divisionId);
                            setFieldValue("chapter_id", "");
                            setFieldValue("topic_id", []);
                            setTopics([]);
                            fetchChapters(
                              values.class_id,
                              divisionId,
                              values.term_id,
                              values.subject_id
                            );
                          }}
                        >
                          <option value="">Select Division</option>
                          {divisionOptions.map((item) => (
                            <option key={optionId(item)} value={optionId(item)}>
                              {divisionLabel(item)}
                            </option>
                          ))}
                        </Field>
                      </div>
                      <ErrorMessage
                        name="division_id"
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
                          onChange={(e) => {
                            const subjectId = e.target.value;
                            setFieldValue("subject_id", subjectId);
                            setFieldValue("chapter_id", "");
                            setFieldValue("topic_id", []);
                            setTopics([]);
                            fetchChapters(
                              values.class_id,
                              values.division_id,
                              values.term_id,
                              subjectId
                            );
                          }}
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
                      <label htmlFor="chapter_id" className="form-label">
                        <span className="label-dot" />
                        Chapter
                        <span className="text-danger"> *</span>
                      </label>
                      <div className="icon-field">
                        <span className="icon">
                          <Icon icon="solar:bookmark-bold-duotone" width="18" />
                        </span>
                        <Field
                          as="select"
                          name="chapter_id"
                          className="form-select"
                          onChange={(e) => {
                            const chapterId = e.target.value;
                            setFieldValue("chapter_id", chapterId);
                            setFieldValue("topic_id", []);
                            fetchTopics(chapterId);
                          }}
                        >
                          <option value="">Select Chapter</option>
                          {chapters.map((item) => (
                            <option key={optionId(item)} value={optionId(item)}>
                              {item.chapter_name}
                            </option>
                          ))}
                        </Field>
                      </div>
                      <ErrorMessage
                        name="chapter_id"
                        component="div"
                        className="text-danger field-error"
                      />
                    </div>

                    <div className="field-row chfi-field-full">
                      <label className="form-label">
                        <span className="label-dot" />
                        Topic
                        <span className="text-danger"> *</span>
                      </label>
                      <div className="chfi-checkbox-group">
                        {topics.length === 0 ? (
                          <span>Select chapter to load topics</span>
                        ) : (
                          topics.map((item) => {
                            const id = optionId(item);
                            const checked = values.topic_id
                              .map(String)
                              .includes(String(id));
                            return (
                              <label
                                key={id}
                                htmlFor={`topic_${id}`}
                                className={`chfi-checkbox-chip${
                                  checked ? " is-checked" : ""
                                }`}
                              >
                                <input
                                  type="checkbox"
                                  id={`topic_${id}`}
                                  className="form-check-input"
                                  checked={checked}
                                  onChange={(e) => {
                                    const next = e.target.checked
                                      ? [...values.topic_id, id]
                                      : values.topic_id.filter(
                                          (value) => String(value) !== String(id)
                                        );
                                    setFieldValue("topic_id", next);
                                  }}
                                />
                                <span>{topicLabel(item)}</span>
                              </label>
                            );
                          })
                        )}
                      </div>
                      <ErrorMessage
                        name="topic_id"
                        component="div"
                        className="text-danger field-error"
                      />
                    </div>

                    <div className="field-row">
                      <label htmlFor="lecture_date" className="form-label">
                        <span className="label-dot" />
                        Lecture Date
                        <span className="text-danger"> *</span>
                      </label>
                      <div className="icon-field">
                        <span className="icon">
                          <Icon icon="solar:calendar-mark-bold-duotone" width="18" />
                        </span>
                        <Field
                          type="date"
                          name="lecture_date"
                          className="form-control"
                        />
                      </div>
                      <ErrorMessage
                        name="lecture_date"
                        component="div"
                        className="text-danger field-error"
                      />
                    </div>

                    <div className="field-row">
                      <label htmlFor="number_of_lecture" className="form-label">
                        <span className="label-dot" />
                        Total Lectures Taken
                        <span className="text-danger"> *</span>
                      </label>
                      <div className="icon-field">
                        <span className="icon">
                          <Icon icon="solar:hashtag-square-bold-duotone" width="18" />
                        </span>
                        <Field
                          type="number"
                          name="number_of_lecture"
                          min={1}
                          placeholder="e.g. 1"
                          className="form-control"
                        />
                      </div>
                      <ErrorMessage
                        name="number_of_lecture"
                        component="div"
                        className="text-danger field-error"
                      />
                    </div>

                    <div className="field-row chfi-field-full">
                      <label htmlFor="remarks" className="form-label">
                        <span className="label-dot" />
                        Remarks
                      </label>
                      <Field
                        as="textarea"
                        name="remarks"
                        rows={3}
                        placeholder="Optional remarks"
                        className="form-control"
                      />
                    </div>

                    <div className="actions">
                      <button
                        type="button"
                        className="btn btn-reset"
                        onClick={() => {
                          resetForm();
                          setSubjects([]);
                          setChapters([]);
                          setTopics([]);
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
        url={`${baseURL}/api/admin/get-syllabus-tracking-report`}
        columns={columns}
        pageName="Syllabus"
      />
    </div>
  );
};

export default AddSyllabusPage;
