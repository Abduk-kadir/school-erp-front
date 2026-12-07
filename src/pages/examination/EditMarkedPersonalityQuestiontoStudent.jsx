import React, { useState, useEffect } from "react";
import { Icon } from "@iconify/react/dist/iconify.js";
import axios from "axios";
import baseURL from "../../utils/baseUrl";
import "../../assets/css/mastercom.css";
import "../../assets/css/examination.css";
import GenericTableDataLayer from "../../components/GenericTable";
import MarkedPersonalityQuestionStudentEditModal from "../../components/child/MarkedPersonalityQuestionStudentEditModal";

const EditMarkedPersonalityQuestiontoStudent = () => {
  const [exam, setExam] = useState([]);
  const [examSchemes, setExamSchemes] = useState([]);
  const [classdivisionmap, setClassDivisionMap] = useState([]);
  const [classlist, setClassList] = useState([]);
  const [termList, setTermList] = useState([]);
  const [divisionList, setDivisionList] = useState([]);

  const [selectedExam, setSelectedExam] = useState("");
  const [selectedClass, setSelectedClass] = useState("");
  const [selectedTerm, setSelectedTerm] = useState("");
  const [selectedDivision, setSelectedDivision] = useState("");
  const [examschemid, setExamSchemid] = useState(null);
  const [loading, setLoading] = useState(false);
  const [editRow, setEditRow] = useState(null);

  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    Promise.allSettled([
      axios.get(`${baseURL}/api/exam-names`),
      axios.get(`${baseURL}/api/class-div-map-masters`),
    ]).then(([examResponse, classDivisionResponse]) => {
      setExam(examResponse.value?.data?.data || []);
      setClassDivisionMap(classDivisionResponse.value?.data?.data || []);
    });
  }, []);

  const handleExamChange = async (e) => {
    const examId = e.target.value;
    setSelectedExam(examId);
    setSelectedClass("");
    setSelectedTerm("");
    setSelectedDivision("");
    setExamSchemid(null);
    setExamSchemes([]);
    setClassList([]);
    setTermList([]);
    setDivisionList([]);
    setLoading(false);
    setErrorMsg("");

    if (!examId) return;

    try {
      const { data } = await axios.get(`${baseURL}/api/exam-schemes/exam-name/${examId}`);
      setExamSchemes(data?.data || []);
      const filterClass = (data?.data || []).map((item) => ({
        id: item.classInfo?.id,
        class_name: item.classInfo?.class_name,
      }));
      setClassList([...new Map(filterClass.map((item) => [item.id, item])).values()]);
    } catch (err) {
      console.error("Failed to load exam schemes", err);
      setErrorMsg(err.response?.data?.message || "Failed to load exam schemes");
    }
  };

  const handleChangeClass = (e) => {
    const classId = e.target.value;
    setSelectedClass(classId);
    setSelectedTerm("");
    setSelectedDivision("");
    setExamSchemid(null);
    setLoading(false);
    setErrorMsg("");

    if (!classId) {
      setTermList([]);
      setDivisionList([]);
      return;
    }

    const filterTerms = examSchemes.filter((item) => item.classInfo?.id == classId);
    setTermList(filterTerms.map((item) => ({ id: item.termInfo?.id, term_name: item.termInfo?.term_name })));

    const division = classdivisionmap.filter((item) => item.classInfo?.id == classId);
    setDivisionList(
      division.map((item) => ({ id: item.divisionInfo?.id, division_name: item.divisionInfo?.division_name }))
    );
  };

  const handleChangeTerm = (e) => {
    const termId = e.target.value;
    setSelectedTerm(termId);
    setLoading(false);
    setErrorMsg("");
    setExamSchemid(
      examSchemes.find(
        (item) =>
          item.exam_name_id == selectedExam && item.classInfo?.id == selectedClass && item.termInfo?.id == termId
      )?.id ?? null
    );
  };

  const resolveExamSchemeId = () =>
    examschemid ??
    examSchemes.find(
      (item) =>
        item.exam_name_id == selectedExam &&
        item.classInfo?.id == selectedClass &&
        item.termInfo?.id == selectedTerm
    )?.id ??
    null;

  const handleSubmit = (e) => {
    e.preventDefault();
    setErrorMsg("");

    const missing = [
      [selectedExam, "Exam"],
      [selectedClass, "Class"],
      [selectedTerm, "Term"],
      [selectedDivision, "Division"],
    ]
      .filter(([value]) => !value)
      .map(([, label]) => label);

    if (missing.length) {
      setLoading(false);
      setErrorMsg(`Please select ${missing.join(", ")}`);
      return;
    }

    const examSchemeId = resolveExamSchemeId();
    if (!examSchemeId) {
      setLoading(false);
      setErrorMsg("No exam scheme found for the selected exam, class and term.");
      return;
    }

    setExamSchemid(examSchemeId);
    setLoading(true);

    console.log("Edit marked personality question search payload:", {
      exam_scheme_id: examSchemeId,
      class_id: selectedClass,
      term_id: selectedTerm,
      division_id: selectedDivision,
    });
  };

  const handleReset = () => {
    setSelectedExam("");
    setSelectedClass("");
    setSelectedTerm("");
    setSelectedDivision("");
    setExamSchemid(null);
    setExamSchemes([]);
    setClassList([]);
    setTermList([]);
    setDivisionList([]);
    setLoading(false);
    setEditRow(null);
    setErrorMsg("");
  };

  const fields = [
    {
      id: "edit-personality-exam",
      label: "Exam",
      required: true,
      icon: "solar:document-text-bold-duotone",
      value: selectedExam,
      onChange: handleExamChange,
      placeholder: "Select Exam",
      options: exam.map((item) => ({ value: item.id, label: item.exam_name })),
    },
    {
      id: "edit-personality-class",
      label: "Class",
      required: true,
      icon: "solar:square-academic-cap-bold-duotone",
      value: selectedClass,
      onChange: handleChangeClass,
      placeholder: "Select Class",
      options: classlist.map((item) => ({ value: item.id, label: item.class_name })),
    },
    {
      id: "edit-personality-term",
      label: "Term",
      required: true,
      icon: "solar:calendar-bold-duotone",
      value: selectedTerm,
      onChange: handleChangeTerm,
      placeholder: "Select Term",
      options: termList.map((item) => ({ value: item.id, label: item.term_name })),
    },
    {
      id: "edit-personality-division",
      label: "Division",
      required: true,
      icon: "solar:users-group-rounded-bold-duotone",
      value: selectedDivision,
      onChange: (e) => {
        setSelectedDivision(e.target.value);
        setLoading(false);
        setErrorMsg("");
      },
      placeholder: "Select Division",
      options: divisionList.map((item) => ({ value: item.id, label: item.division_name })),
    },
  ];

  const handleEdit = (id, row) => {
    console.log("Edit marked personality question to student:", id);
    console.log("row is:", row);
    if (!row) return;
    setEditRow(row);
  };

  const renderAssigned = (row) => {
    const items = row.assignments || row.assigned_answers || [];
    return (
      items
        .map((item) => {
          const question = item.question || item.questionInfo?.question || "";
          const answer = item.answer || item.answerInfo?.answer || "";
          if (question && answer) return `${question} - ${answer}`;
          return question || answer;
        })
        .filter(Boolean)
        .join("<br/>") || "-"
    );
  };

  return (
    <div className="chfi-wrapper mb-3">
      <div className="chfi-card">
        <div className="card-header">
          <div className="header-row">
            <span className="header-icon">
              <Icon icon="solar:pen-new-square-bold-duotone" width="22" />
            </span>
            <div>
              <h5 className="card-title">Edit & View Personality Question To Student</h5>
              <p className="card-subtitle mb-0">Search by exam, class, term and division</p>
            </div>
          </div>
        </div>

        <div className="card-body">
          {errorMsg && (
            <div className="alert alert-danger alert-dismissible fade show" role="alert">
              {errorMsg}
              <button type="button" className="btn-close" onClick={() => setErrorMsg("")} />
            </div>
          )}

          <div className="form-area">
            <form className="chfi-root dynamic-form" onSubmit={handleSubmit}>
              {fields.map((field) => (
                <div key={field.id} className="field-row">
                  <label htmlFor={field.id} className="form-label">
                    <span className="label-dot" />
                    {field.label}
                    {field.required && <span className="text-danger"> *</span>}
                  </label>
                  <div className="icon-field">
                    <span className="icon">
                      <Icon icon={field.icon} width="18" />
                    </span>
                    <select id={field.id} className="form-select" value={field.value} onChange={field.onChange}>
                      <option value="">{field.placeholder}</option>
                      {field.options.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              ))}

              <div className="actions">
                <button type="button" className="btn btn-reset" onClick={handleReset}>
                  <Icon icon="solar:restart-bold-duotone" width="16" />
                  Reset
                </button>
                <button type="submit" className="btn btn-submit">
                  <Icon icon="solar:magnifer-bold-duotone" width="18" />
                  Search
                </button>
              </div>
            </form>
          </div>
        </div>

        {selectedExam && selectedClass && selectedTerm && selectedDivision && loading && (
          <GenericTableDataLayer
            pageName="Edit Marked Personality Question To Student"
            url={`${baseURL}/api/assign-personality-answer-to-students?exam_scheme_id=${examschemid || resolveExamSchemeId()}&class_id=${selectedClass}&term_id=${selectedTerm}&division_id=${selectedDivision}`}
            columns={[
              { data: "reg_no", name: "reg_no", title: "Registration No" },
              { data: "first_name", name: "first_name", title: "First Name" },
              {
                data: null,
                name: "assignments",
                title: "Assigned Answers",
                orderable: false,
                searchable: false,
                render: (data, type, row) => renderAssigned(row),
              },
              {
                data: null,
                title: "Actions",
                orderable: false,
                searchable: false,
                render: (data, type, row) => `
                  <div class="table-action-group">
                    <button type="button" class="table-action-btn table-action-edit" data-id="${row.id}" title="Edit Marked Personality Question">Edit</button>
                  </div>
                `,
              },
            ]}
            onEdit={handleEdit}
          />
        )}

        <MarkedPersonalityQuestionStudentEditModal
          show={!!editRow}
          onClose={() => setEditRow(null)}
          row={editRow}
          examSchemeId={examschemid || resolveExamSchemeId()}
          classId={selectedClass}
        />
      </div>
    </div>
  );
};

export default EditMarkedPersonalityQuestiontoStudent;
