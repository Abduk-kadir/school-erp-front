import React, { useEffect, useMemo, useRef, useState } from "react";
import { Icon } from "@iconify/react/dist/iconify.js";
import axios from "axios";
import baseURL from "../../utils/baseUrl";
import "../../assets/css/mastercom.css";
import "../../assets/css/academicOfflineFeeReport.css";
import "../../assets/css/examination.css";

const authHeaders = () => {
  const token = localStorage.getItem("token");
  return token ? { Authorization: `Bearer ${token}` } : {};
};

const PesonalityQuestionassignClassEditModal = ({ show, onClose, row = null, onSaved }) => {
  const [questions, setQuestions] = useState([]);
  const [selectedQuestionIds, setSelectedQuestionIds] = useState([]);
  const [sequences, setSequences] = useState({});
  const [loadingQuestions, setLoadingQuestions] = useState(false);
  const [saving, setSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const selectAllRef = useRef(null);

  const resolvedSchemeId = useMemo(() => {
    const fromRow = row?.exam_scheme_id ?? row?.scheme?.id;
    return fromRow != null && fromRow !== "" ? Number(fromRow) : null;
  }, [row]);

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
    if (!show || !row) return;

    let cancelled = false;
    setSuccessMsg("");
    setErrorMsg("");
    setLoadingQuestions(true);

    axios
      .get(`${baseURL}/api/personality-questions`, {
        params: { start: 0, length: 1000 },
        headers: authHeaders(),
      })
      .then(({ data }) => {
        if (cancelled) return;
        const questionRows = (Array.isArray(data?.data) ? data.data : []).map((item) => ({
          ...item,
          id: Number(item.id),
        }));
        setQuestions(questionRows);

        const assigned = Array.isArray(row.questions) ? row.questions : [];
        const nextSelected = [];
        const nextSequences = {};
        questionRows.forEach((item) => {
          nextSequences[item.id] = "";
        });
        assigned.forEach((item) => {
          const questionId = Number(item.question_id ?? item.questionInfo?.id ?? item.id);
          if (!Number.isFinite(questionId)) return;
          if (nextSequences[questionId] === undefined) return;
          nextSelected.push(questionId);
          nextSequences[questionId] =
            item.sequence === "" || item.sequence == null ? "" : Number(item.sequence);
        });
        setSelectedQuestionIds([...new Set(nextSelected)]);
        setSequences(nextSequences);
      })
      .catch((err) => {
        if (cancelled) return;
        setQuestions([]);
        setSelectedQuestionIds([]);
        setSequences({});
        setErrorMsg(err.response?.data?.message || err.message || "Failed to load personality questions");
      })
      .finally(() => {
        if (!cancelled) setLoadingQuestions(false);
      });

    return () => {
      cancelled = true;
    };
  }, [show, row]);

  if (!show || !row) return null;

  const examName = row.scheme?.examNameInfo?.exam_name ?? "—";
  const className = row.scheme?.classInfo?.class_name ?? "—";
  const termName = row.scheme?.termInfo?.term_name ?? "—";

  const toggleSelectAll = (checked) => {
    setSelectedQuestionIds(checked ? questions.map((item) => Number(item.id)) : []);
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

  const handleUpdate = async () => {
    setSuccessMsg("");
    setErrorMsg("");

    if (!resolvedSchemeId) {
      setErrorMsg("Exam scheme is missing.");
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
      exam_scheme_id: Number(resolvedSchemeId),
      assignments: selectedQuestionIds.map((questionId) => ({
        question_id: questionId,
        sequence: Number(sequences[questionId]),
      })),
    };

    console.log("Update personality question assignment payload:", payload);
    setSaving(true);
    try {
      const { data } = await axios.put(
        `${baseURL}/api/assign-personality-question-answer-to-classes`,
        payload,
        { headers: authHeaders() }
      );
      if (data?.success === false) {
        setErrorMsg(data?.message || "Failed to update personality question assignments");
        return;
      }
      setSuccessMsg(data?.message || "Personality question assignments updated successfully");
      onSaved?.(payload);
    } catch (err) {
      setErrorMsg(
        err.response?.data?.message || err.message || "Failed to update personality question assignments"
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <div className="chfi-modal-backdrop" onClick={onClose} />
      <div
        className="chfi-modal-wrap"
        role="dialog"
        aria-modal="true"
        aria-labelledby="personality-question-assign-edit-title"
      >
        <div className="chfi-wrapper chfi-modal" style={{ width: "min(960px, 100%)" }}>
          <div className="chfi-card adr-card">
            <div className="card-header">
              <div className="header-row">
                <span className="header-icon">
                  <Icon icon="solar:pen-new-square-bold-duotone" width="22" />
                </span>
                <div>
                  <h5 id="personality-question-assign-edit-title" className="card-title">
                    Edit Personality Question To Class
                  </h5>
                  <p className="card-subtitle mb-0">Update selected questions and sequence for this class</p>
                </div>
                <button type="button" className="chfi-modal-close" onClick={onClose} aria-label="Close">
                  <Icon icon="solar:close-circle-bold" width="20" />
                </button>
              </div>
            </div>

            <div className="card-body">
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

              <div className="adr-result" style={{ borderTop: "none", marginTop: 0, paddingTop: 0 }}>
                <div className="adr-student">
                  <div className="adr-student-title">
                    <Icon icon="solar:document-text-bold-duotone" width="16" />
                    Assignment Details
                  </div>
                  <div className="adr-student-lines">
                    <div>exam - {examName}</div>
                    <div>class - {className}</div>
                    <div>term - {termName}</div>
                  </div>
                </div>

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
                            disabled={loadingQuestions || !questions.length}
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
                      {loadingQuestions ? (
                        <tr>
                          <td colSpan={4} className="text-center text-muted py-3">
                            Loading personality questions...
                          </td>
                        </tr>
                      ) : questions.length === 0 ? (
                        <tr>
                          <td colSpan={4} className="text-center text-muted py-3">
                            No personality questions found.
                          </td>
                        </tr>
                      ) : (
                        questions.map((item, index) => {
                          const questionId = Number(item.id);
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
                              <td className="adr-remark-cell">{item.question}</td>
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
                    onClick={handleUpdate}
                    disabled={saving || loadingQuestions || !questions.length}
                  >
                    {saving ? (
                      <>
                        <Icon icon="line-md:loading-loop" width="16" />
                        Updating...
                      </>
                    ) : (
                      <>
                        <Icon icon="solar:diskette-bold-duotone" width="18" />
                        Update 
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default PesonalityQuestionassignClassEditModal;
