import React, { useEffect, useMemo, useState } from "react";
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

const studentDisplayName = (s) =>
  [s?.first_name, s?.last_name, s?.father_name]
    .map((part) => String(part ?? "").trim())
    .filter(Boolean)
    .join(" ");

const MarkedPersonalityQuestionStudentEditModal = ({
  show,
  onClose,
  row = null,
  examSchemeId = null,
  classId = null,
}) => {
  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState([]);
  const [selectedAnswers, setSelectedAnswers] = useState({});
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  const resolvedSchemeId = useMemo(() => {
    if (examSchemeId != null && examSchemeId !== "") return Number(examSchemeId);
    const fromRow = row?.exam_scheme_id ?? row?.scheme?.id;
    return fromRow != null && fromRow !== "" ? Number(fromRow) : null;
  }, [examSchemeId, row]);

  const resolvedClassId = useMemo(() => {
    if (classId != null && classId !== "") return Number(classId);
    const fromRow = row?.class_id ?? row?.classInfo?.id ?? row?.scheme?.classInfo?.id;
    return fromRow != null && fromRow !== "" ? Number(fromRow) : null;
  }, [classId, row]);

  useEffect(() => {
    if (!show || !row) return;

    let cancelled = false;
    setSuccessMsg("");
    setErrorMsg("");
    setLoading(true);

    const assigned = Array.isArray(row.assignments)
      ? row.assignments
      : Array.isArray(row.assigned_answers)
        ? row.assigned_answers
        : [];

    Promise.all([
      axios.get(`${baseURL}/api/personality-questions`, {
        params: { start: 0, length: 1000 },
        headers: authHeaders(),
      }),
      resolvedClassId
        ? axios.get(`${baseURL}/api/personality-answers`, {
            params: { class_id: resolvedClassId, start: 0, length: 1000 },
            headers: authHeaders(),
          })
        : Promise.resolve({ data: { data: [] } }),
    ])
      .then(([questionsResponse, answersResponse]) => {
        if (cancelled) return;

        const questionRows = (Array.isArray(questionsResponse.data?.data)
          ? questionsResponse.data.data
          : []
        ).map((item) => ({ ...item, id: Number(item.id) }));
        setQuestions(questionRows);

        const answerRows = (Array.isArray(answersResponse.data?.data)
          ? answersResponse.data.data
          : []
        ).map((item) => ({ ...item, id: Number(item.id) }));
        setAnswers(answerRows);

        const nextAnswers = {};
        questionRows.forEach((item) => {
          nextAnswers[item.id] = "";
        });
        assigned.forEach((item) => {
          const questionId = Number(item.question_id ?? item.questionInfo?.id);
          const answerId = Number(item.answer_id ?? item.answerInfo?.id);
          if (!Number.isFinite(questionId) || nextAnswers[questionId] === undefined) return;
          nextAnswers[questionId] = Number.isFinite(answerId) ? answerId : "";
        });
        setSelectedAnswers(nextAnswers);
      })
      .catch((err) => {
        if (cancelled) return;
        setQuestions([]);
        setAnswers([]);
        setSelectedAnswers({});
        setErrorMsg(err.response?.data?.message || err.message || "Failed to load questions/answers");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [show, row, resolvedClassId]);

  if (!show || !row) return null;

  const setAnswer = (questionId, value) => {
    setSelectedAnswers((prev) => ({
      ...prev,
      [questionId]: value === "" ? "" : Number(value),
    }));
  };

  const handleUpdate = async () => {
    setSuccessMsg("");
    setErrorMsg("");

    if (!resolvedSchemeId) {
      setErrorMsg("Exam scheme is missing.");
      return;
    }
    if (!row?.reg_no && row?.reg_no !== 0) {
      setErrorMsg("Student registration number is missing.");
      return;
    }
    if (!questions.length) {
      setErrorMsg("No personality questions found.");
      return;
    }

    for (const question of questions) {
      const answerId = selectedAnswers[question.id];
      if (answerId === "" || answerId == null) {
        setErrorMsg("Please select answer for all personality questions.");
        return;
      }
    }

    const payload = {
      exam_scheme_id: Number(resolvedSchemeId),
      reg_no: Number(row.reg_no),
      assignments: questions.map((question) => ({
        question_id: Number(question.id),
        answer_id: Number(selectedAnswers[question.id]),
      })),
    };

    console.log("Update marked personality question to student payload:", payload);
    setSaving(true);
    try {
      const { data } = await axios.put(
        `${baseURL}/api/assign-personality-answer-to-students`,
        payload,
        { headers: authHeaders() }
      );
      if (data?.success === false) {
        setErrorMsg(data?.message || "Failed to update personality answers");
        return;
      }
      setSuccessMsg(data?.message || "Personality answers updated successfully");
    } catch (err) {
      setErrorMsg(err.response?.data?.message || err.message || "Failed to update personality answers");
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
        aria-labelledby="marked-personality-student-edit-title"
      >
        <div className="chfi-wrapper chfi-modal" style={{ width: "min(960px, 100%)" }}>
          <div className="chfi-card adr-card">
            <div className="card-header">
              <div className="header-row">
                <span className="header-icon">
                  <Icon icon="solar:pen-new-square-bold-duotone" width="22" />
                </span>
                <div>
                  <h5 id="marked-personality-student-edit-title" className="card-title">
                    Edit Marked Personality Question To Student
                  </h5>
                  <p className="card-subtitle mb-0">Update answers for this student</p>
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
                    <Icon icon="solar:user-bold-duotone" width="16" />
                    Student Details
                  </div>
                  <div className="adr-student-lines">
                    <div>reg_no - {row.reg_no ?? "—"}</div>
                    <div>name - {studentDisplayName(row) || "—"}</div>
                    <div>student_id: {row.id ?? "—"}</div>
                  </div>
                </div>

                <div className="report-table-wrap adr-table-full">
                  <table className="table report-table mb-0">
                    <thead>
                      <tr>
                        <th style={{ width: 70 }}>Sr No</th>
                        <th>Personality Question</th>
                        <th style={{ width: 220 }}>Answer</th>
                      </tr>
                    </thead>
                    <tbody>
                      {loading ? (
                        <tr>
                          <td colSpan={3} className="text-center text-muted py-3">
                            Loading questions and answers...
                          </td>
                        </tr>
                      ) : questions.length === 0 ? (
                        <tr>
                          <td colSpan={3} className="text-center text-muted py-3">
                            No personality questions found.
                          </td>
                        </tr>
                      ) : (
                        questions.map((item, index) => {
                          const questionId = Number(item.id);
                          return (
                            <tr key={questionId}>
                              <td>{index + 1}</td>
                              <td className="adr-remark-cell">{item.question}</td>
                              <td>
                                <select
                                  className="form-select form-select-sm"
                                  value={selectedAnswers[questionId] ?? ""}
                                  onChange={(e) => setAnswer(questionId, e.target.value)}
                                >
                                  <option value="">Select answer</option>
                                  {answers.map((answer) => (
                                    <option key={answer.id} value={answer.id}>
                                      {answer.answer}
                                    </option>
                                  ))}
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
                    disabled={saving || loading || !questions.length}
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

export default MarkedPersonalityQuestionStudentEditModal;
