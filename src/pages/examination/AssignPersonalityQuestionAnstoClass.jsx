import React, { useState, useEffect, useMemo, useRef } from "react";
import { Icon } from "@iconify/react/dist/iconify.js";
import axios from "axios";
import baseURL from "../../utils/baseUrl";
import "../../assets/css/mastercom.css";
import "../../assets/css/academicOfflineFeeReport.css";
import "../../assets/css/examination.css";
import GenericTableDataLayer from "../../components/GenericTable";
import PesonalityQuestionassignClassEditModal from "../../components/child/PesonalityQuestionassignClassEditModal";

const authHeaders = () => {
  const token = localStorage.getItem("token");
  return token ? { Authorization: `Bearer ${token}` } : {};
};

const AssignPersonalityQuestionAnstoClass = () => {
  const [exam, setExam] = useState([]);
  const [examSchemes, setExamSchemes] = useState([]);
  const [classlist, setClassList] = useState([]);
  const [termList, setTermList] = useState([]);

  const [selectedExam, setSelectedExam] = useState("");
  const [selectedClass, setSelectedClass] = useState("");
  const [selectedTerm, setSelectedTerm] = useState("");
  const [examschemid, setExamSchemid] = useState(null);

  const [showTable, setShowTable] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const [questions, setQuestions] = useState([]);
  const [selectedQuestionIds, setSelectedQuestionIds] = useState([]);
  const [sequences, setSequences] = useState({});
  const selectAllRef = useRef(null);
  const alertRef = useRef(null);
  const [editRow, setEditRow] = useState(null);
  const [tableReloadKey, setTableReloadKey] = useState(0);

  useEffect(() => {
    Promise.allSettled([
      axios.get(`${baseURL}/api/exam-names`),
      axios.get(`${baseURL}/api/personality-questions`, {
        params: { start: 0, length: 1000 },
        headers: authHeaders(),
      }),
    ]).then(([examResponse, questionsResponse]) => {
      setExam(examResponse.value?.data?.data || []);

      const questionRows = (
        Array.isArray(questionsResponse.value?.data?.data) ? questionsResponse.value.data.data : []
      ).map((row) => ({ ...row, id: Number(row.id) }));
      setQuestions(questionRows);

      const initialSequences = {};
      questionRows.forEach((row) => {
        initialSequences[row.id] = "";
      });
      setSequences(initialSequences);
    });
  }, []);

  const sequenceOptions = useMemo(
    () => Array.from({ length: questions.length }, (_, i) => i + 1),
    [questions.length]
  );

  const usedSequencesByQuestion = useMemo(() => {
    const used = {};
    Object.entries(sequences).forEach(([questionId, seq]) => {
      if (seq !== "" && seq != null) used[Number(seq)] = Number(questionId);
    });
    return used;
  }, [sequences]);

  const allSelected = useMemo(
    () => questions.length > 0 && selectedQuestionIds.length === questions.length,
    [questions, selectedQuestionIds]
  );
  const someSelected = selectedQuestionIds.length > 0 && !allSelected;

  useEffect(() => {
    if (selectAllRef.current) {
      selectAllRef.current.indeterminate = someSelected;
    }
  }, [someSelected]);

  useEffect(() => {
    if (errorMsg || successMsg) {
      window.scrollTo({ top: 0, behavior: "smooth" });
      const scrollParents = [
        document.querySelector(".dashboard-main"),
        document.querySelector(".dashboard-main-body"),
        document.querySelector("main"),
        document.scrollingElement,
      ].filter(Boolean);
      scrollParents.forEach((el) => {
        if (typeof el.scrollTo === "function") {
          el.scrollTo({ top: 0, behavior: "smooth" });
        } else {
          el.scrollTop = 0;
        }
      });
    }
  }, [errorMsg, successMsg]);

  const clearSelection = () => {
    setShowTable(false);
    setSelectedQuestionIds([]);
    setSuccessMsg("");
    setErrorMsg("");
    setSequences((prev) => {
      const empty = {};
      Object.keys(prev).forEach((id) => {
        empty[id] = "";
      });
      return empty;
    });
  };

  const handleExamChange = async (e) => {
    const examId = e.target.value;
    setSelectedExam(examId);
    setSelectedClass("");
    setSelectedTerm("");
    setExamSchemid(null);
    setExamSchemes([]);
    setClassList([]);
    setTermList([]);
    clearSelection();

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
    setExamSchemid(null);
    clearSelection();

    if (!classId) {
      setTermList([]);
      return;
    }

    const filterTerms = examSchemes.filter((item) => item.classInfo?.id == classId);
    setTermList(filterTerms.map((item) => ({ id: item.termInfo?.id, term_name: item.termInfo?.term_name })));
  };

  const handleChangeTerm = (e) => {
    const termId = e.target.value;
    setSelectedTerm(termId);
    clearSelection();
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
    setSuccessMsg("");
    setErrorMsg("");

    const missing = [
      [selectedExam, "Exam"],
      [selectedClass, "Class"],
      [selectedTerm, "Term"],
    ]
      .filter(([value]) => !value)
      .map(([, label]) => label);

    if (missing.length) {
      setShowTable(false);
      setErrorMsg(`Please select ${missing.join(", ")}`);
      return;
    }

    const examSchemeId = resolveExamSchemeId();
    if (!examSchemeId) {
      setShowTable(false);
      setErrorMsg("No exam scheme found for the selected exam, class and term.");
      return;
    }

    setExamSchemid(examSchemeId);
    setShowTable(true);
  };

  const handleReset = () => {
    setSelectedExam("");
    setSelectedClass("");
    setSelectedTerm("");
    setExamSchemid(null);
    setExamSchemes([]);
    setClassList([]);
    setTermList([]);
    clearSelection();
  };

  const toggleSelectAll = (checked) => {
    setSelectedQuestionIds(checked ? questions.map((row) => Number(row.id)) : []);
  };

  const toggleQuestion = (questionId, checked) => {
    const id = Number(questionId);
    setSelectedQuestionIds((prev) =>
      checked ? [...new Set([...prev, id])] : prev.filter((item) => item !== id)
    );
  };

  const setSequence = (questionId, value) => {
    const nextValue = value === "" ? "" : Number(value);
    setSequences((prev) => {
      const next = { ...prev };
      if (nextValue !== "") {
        Object.keys(next).forEach((id) => {
          if (Number(id) !== Number(questionId) && Number(next[id]) === nextValue) {
            next[id] = "";
          }
        });
      }
      next[questionId] = nextValue;
      return next;
    });
  };

  const handleSave = async () => {
    setSuccessMsg("");
    setErrorMsg("");

    const examSchemeId = resolveExamSchemeId();
    if (!examSchemeId || !selectedClass || !selectedTerm) {
      setErrorMsg("Please select exam, class and term first.");
      return;
    }
    if (!selectedQuestionIds.length) {
      setErrorMsg("Please select at least one personality question.");
      return;
    }

    const maxSequence = questions.length;
    const selectedSequences = [];
    for (const questionId of selectedQuestionIds) {
      const seq = sequences[questionId];
      if (seq === "" || seq == null) {
        setErrorMsg("Please select sequence for all checked personality questions.");
        return;
      }
      const seqNum = Number(seq);
      if (!Number.isFinite(seqNum) || seqNum < 1 || seqNum > maxSequence) {
        setErrorMsg(`Sequence must be between 1 and ${maxSequence}.`);
        return;
      }
      if (selectedSequences.includes(seqNum)) {
        setErrorMsg("Sequence should not be the same for two personality questions.");
        return;
      }
      selectedSequences.push(seqNum);
    }

    const payload = {
      exam_scheme_id: Number(examSchemeId),
      assignments: selectedQuestionIds.map((questionId) => ({
        question_id: questionId,
        sequence: Number(sequences[questionId]),
      })),
    };

    console.log("Assign Personality Question payload:", payload);
    setSaving(true);
    try {
      const { data } = await axios.post(
        `${baseURL}/api/assign-personality-question-answer-to-classes`,
        payload,
        { headers: authHeaders() }
      );
      if (data?.success === false) {
        setErrorMsg(data?.message || "Failed to save personality question assignments");
        return;
      }
      setSuccessMsg(data?.message || "Personality question assignments saved successfully");
    } catch (err) {
      setErrorMsg(
        err.response?.data?.message || err.message || "Failed to save personality question assignments"
      );
    } finally {
      setSaving(false);
    }
  };

  const fields = [
    {
      id: "personality-exam",
      label: "Exam",
      required: true,
      icon: "solar:document-text-bold-duotone",
      value: selectedExam,
      onChange: handleExamChange,
      placeholder: "Select Exam",
      options: exam.map((item) => ({ value: item.id, label: item.exam_name })),
    },
    {
      id: "personality-class",
      label: "Class",
      required: true,
      icon: "solar:square-academic-cap-bold-duotone",
      value: selectedClass,
      onChange: handleChangeClass,
      placeholder: "Select Class",
      options: classlist.map((item) => ({ value: item.id, label: item.class_name })),
    },
    {
      id: "personality-term",
      label: "Term",
      required: true,
      icon: "solar:calendar-bold-duotone",
      value: selectedTerm,
      onChange: handleChangeTerm,
      placeholder: "Select Term",
      options: termList.map((item) => ({ value: item.id, label: item.term_name })),
    },
  ];
  const handleEdit = (id, row) => {
    console.log("Edit personality question to class:", id);
    console.log("row is:", row);
    if (!row) return;
    setEditRow(row);
  };

  return (
    <div className="chfi-wrapper adr-page mb-3">
      <div className="chfi-card adr-card">
        <div className="card-header">
          <div className="header-row">
            <span className="header-icon">
              <Icon icon="solar:user-speak-bold-duotone" width="22" />
            </span>
            <div>
              <h5 className="card-title">Assign Personality Question And Answer To Class</h5>
              <p className="card-subtitle mb-0">
                Select exam, class and term, choose questions and sequence, then save
              </p>
            </div>
          </div>
        </div>

        <div className="card-body">
          <div ref={alertRef}>
            {successMsg && (
              <div className="adr-alert adr-alert-success" role="alert">
                <Icon icon="solar:check-circle-bold-duotone" width="18" />
                <span>{successMsg}</span>
                <button type="button" className="btn-close ms-auto" onClick={() => setSuccessMsg("")} />
              </div>
            )}

            {errorMsg && (
              <div className="adr-alert adr-alert-danger" role="alert">
                <Icon icon="solar:danger-triangle-bold-duotone" width="18" />
                <span>{errorMsg}</span>
                <button type="button" className="btn-close ms-auto" onClick={() => setErrorMsg("")} />
              </div>
            )}
          </div>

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
                <button type="button" className="btn btn-reset" onClick={handleReset} disabled={saving}>
                  <Icon icon="solar:restart-bold-duotone" width="16" />
                  Reset
                </button>
                <button type="submit" className="btn btn-submit" disabled={saving}>
                  <Icon icon="solar:diskette-bold-duotone" width="18" />
                  Submit
                </button>
              </div>
            </form>
          </div>

          {showTable && (
            <div className="adr-result adr-result-flush">
              <div className="report-table-wrap adr-table-full">
                <table className="table report-table mb-0">
                  <thead>
                    <tr>
                      <th style={{ width: 52 }} className="text-center">
                        <input
                          ref={selectAllRef}
                          type="checkbox"
                          className="form-check-input m-0"
                          checked={allSelected}
                          onChange={(e) => toggleSelectAll(e.target.checked)}
                          title="Select all"
                          aria-label="Select all questions"
                        />
                      </th>
                      <th style={{ width: 70 }}>Sr No</th>
                      <th>Personality Question</th>
                      <th style={{ width: 140 }}>Sequence</th>
                    </tr>
                  </thead>
                  <tbody>
                    {questions.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="text-center text-muted py-3">
                          No personality questions found.
                        </td>
                      </tr>
                    ) : (
                      questions.map((row, index) => {
                        const questionId = Number(row.id);
                        const checked = selectedQuestionIds.includes(questionId);
                        return (
                          <tr key={questionId}>
                            <td className="text-center">
                              <input
                                type="checkbox"
                                className="form-check-input m-0"
                                checked={checked}
                                onChange={(e) => toggleQuestion(questionId, e.target.checked)}
                                title="Select question"
                                aria-label={`Select question ${questionId}`}
                              />
                            </td>
                            <td>{index + 1}</td>
                            <td className="adr-remark-cell">{row.question}</td>
                            <td>
                              <select
                                className="form-select form-select-sm"
                                value={sequences[questionId] ?? ""}
                                onChange={(e) => setSequence(questionId, e.target.value)}
                              >
                                <option value="">Select sequence</option>
                                {sequenceOptions.map((n) => {
                                  const takenBy = usedSequencesByQuestion[n];
                                  const disabled = takenBy != null && takenBy !== questionId;
                                  return (
                                    <option key={n} value={n} disabled={disabled}>
                                      {n}
                                      {disabled ? " (used)" : ""}
                                    </option>
                                  );
                                })}
                              </select>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>

              <div className="adr-save-row">
                <button
                  type="button"
                  className="adr-save-btn"
                  onClick={handleSave}
                  disabled={saving || !questions.length}
                >
                  {saving ? (
                    <>
                      <Icon icon="line-md:loading-loop" width="16" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Icon icon="solar:diskette-bold-duotone" width="18" />
                      Save
                    </>
                  )}
                </button>
              </div>
            </div>
          )}
        </div>
        <GenericTableDataLayer
          key={tableReloadKey}
          pageName="Edit Personality Question to Class"
          url={`${baseURL}/api/assign-personality-question-answer-to-classes`}
          columns={[
            { data: "scheme.examNameInfo.exam_name", name: "exam_name", title: "Exam" },
            { data: "scheme.classInfo.class_name", name: "class_name", title: "Class" },
            { data: "scheme.termInfo.term_name", name: "term_name", title: "Term" },
            {
              data: null,
              name: "questions",
              title: "Question",
              orderable: false,
              searchable: false,
              render: (data, type, row) =>
                (row.questions || [])
                  .map((q) => q?.question || q?.questionInfo?.question)
                  .filter(Boolean)
                  .join("<br/>") || "-",
            },
            {
              data: null,
              title: "Actions",
              orderable: false,
              searchable: false,
              render: (data, type, row) => `
                <div class="table-action-group">
                  <button type="button" class="table-action-btn table-action-edit" data-id="${row.exam_scheme_id}" title="Edit Personality Question to Class">Edit</button>
                </div>
              `,
            },
          ]}
          onEdit={handleEdit}
        />

        <PesonalityQuestionassignClassEditModal
          show={!!editRow}
          onClose={() => setEditRow(null)}
          row={editRow}
          onSaved={() => {
            setTableReloadKey((prev) => prev + 1);
          }}
        />
      </div>
    </div>
  );
};

export default AssignPersonalityQuestionAnstoClass;
