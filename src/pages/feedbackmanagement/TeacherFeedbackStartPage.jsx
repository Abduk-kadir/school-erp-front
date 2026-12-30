import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Icon } from "@iconify/react/dist/iconify.js";
import axios from "axios";
import baseURL from "../../utils/baseUrl";
import "../../assets/css/mastercom.css";
import "../../assets/css/feedbackManagement.css";

const authHeaders = () => {
  const token = localStorage.getItem("token");
  return {
    Accept: "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
};

const endpoint = (formId, assignmentId) =>
  `${baseURL}/api/admin/teacher-feedback/${formId}/assignment/${assignmentId}`;

const getResponseData = (response) => response?.data?.data ?? response?.data ?? response;

const formatTime = (totalSeconds) => {
  const safe = Math.max(0, Number(totalSeconds) || 0);
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;
  return [hours, minutes, seconds].map((part) => String(part).padStart(2, "0")).join(":");
};

const normalizeQuestionType = (value) => {
  const type = String(value || "single_choice")
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, "_");
  if (["text", "textarea", "descriptive", "paragraph", "long_answer"].includes(type)) {
    return type === "text" ? "text" : "textarea";
  }
  if (["multiple_choice", "multiple", "checkbox", "checkboxes", "multi_select", "multiple_select"].includes(type)) {
    return "multiple_choice";
  }
  return "single_choice";
};

const normalizeSavedAnswers = (savedAnswers) => {
  if (!savedAnswers) return {};
  if (!Array.isArray(savedAnswers)) return savedAnswers;
  const result = {};
  savedAnswers.forEach((answer) => {
    const questionId = answer.question_id ?? answer.questionId;
    if (questionId == null) return;
    const optionIds =
      answer.option_ids ??
      answer.options?.map((option) => option.option_id ?? option.id) ??
      answer.FeedbackAnswerOptions?.map((item) => item.option_id) ??
      [];
    if (optionIds.length) {
      result[questionId] = optionIds.length === 1 ? String(optionIds[0]) : optionIds.map(String);
    } else if (answer.answer_text != null) {
      result[questionId] = answer.answer_text;
    }
  });
  return result;
};

const hasAnswer = (answer) => {
  if (Array.isArray(answer)) return answer.length > 0;
  return answer !== undefined && answer !== null && String(answer).trim() !== "";
};

const TeacherFeedbackStartPage = () => {
  const { formId, assignmentId } = useParams();
  const navigate = useNavigate();
  const storageKey = `teacher_feedback_instruction_${formId}_${assignmentId}`;

  const [ready, setReady] = useState(false);
  const [questions, setQuestions] = useState([]);
  const [feedback, setFeedback] = useState({});
  const [answers, setAnswers] = useState({});
  const [currentIndex, setCurrentIndex] = useState(0);
  const [secondsRemaining, setSecondsRemaining] = useState(0);
  const [attemptStarted, setAttemptStarted] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [saving, setSaving] = useState(false);

  const answersRef = useRef(answers);
  const submittingRef = useRef(false);
  const autoSubmitStartedRef = useRef(false);

  useEffect(() => {
    answersRef.current = answers;
  }, [answers]);

  const normalizedQuestions = useMemo(
    () =>
      questions.map((question, index) => ({
        ...question,
        id: question.id ?? question.question_id ?? index + 1,
        serial: index + 1,
        question_type: normalizeQuestionType(question.question_type ?? question.type),
        is_compulsory:
          question.is_compulsory === true ||
          question.is_compulsory === 1 ||
          String(question.is_compulsory).toLowerCase() === "true" ||
          String(question.is_compulsory) === "1",
        min_selections: Number(question.min_selections ?? 1),
        max_selections: Number(question.max_selections ?? 1),
        text: question.question_text ?? question.question ?? question.title ?? "",
        options: (question.options ?? question.answers ?? []).filter(
          (option) => typeof option !== "object" || option.is_active === undefined || Boolean(Number(option.is_active))
        ),
      })),
    [questions]
  );

  const currentQuestion = normalizedQuestions[currentIndex];

  const applyAttemptData = useCallback((data) => {
    const attempt = data?.attempt ?? data?.submission ?? data;
    const feedbackData = data?.feedback ?? data?.form ?? data?.feedback_form ?? data;
    setFeedback(feedbackData || {});
    const questionsData = data?.questions ?? attempt?.questions ?? feedbackData?.questions;
    if (Array.isArray(questionsData)) setQuestions(questionsData);
    const savedAnswers = data?.answers ?? attempt?.answers ?? data?.saved_answers ?? attempt?.saved_answers;
    if (savedAnswers !== undefined && savedAnswers !== null) setAnswers(normalizeSavedAnswers(savedAnswers));

    let remaining = data?.remaining_seconds ?? attempt?.remaining_seconds;
    if (remaining == null) {
      const deadline = data?.deadline_at ?? attempt?.deadline_at ?? data?.end_at ?? attempt?.end_at ?? feedbackData?.end_at;
      if (deadline) {
        let deadlineInput = deadline;
        if (
          typeof deadline === "string" &&
          /^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}/.test(deadline) &&
          !/(Z|[+-]\d{2}:?\d{2})$/i.test(deadline)
        ) {
          deadlineInput = `${deadline.replace(" ", "T").slice(0, 19)}+05:30`;
        }
        const deadlineDate = new Date(deadlineInput);
        if (!Number.isNaN(deadlineDate.getTime())) {
          remaining = Math.floor((deadlineDate.getTime() - Date.now()) / 1000);
        }
      }
    }
    if (remaining != null) setSecondsRemaining(Math.max(0, Number(remaining) || 0));

    const status = String(attempt?.submission_status ?? data?.submission_status ?? data?.status ?? "").toLowerCase();
    if (["submitted", "closed", "expired", "auto_submitted"].includes(status) || data?.is_submitted === true) {
      setIsSubmitted(true);
      submittingRef.current = true;
    }
    const started = Boolean(
      data?.attempt_started ??
        attempt?.attempt_started ??
        attempt?.started_at ??
        ["in_progress", "started", "submitted", "auto_submitted"].includes(status)
    );
    if (started) setAttemptStarted(true);
  }, []);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      if (!formId || !assignmentId) {
        setErrorMsg("Feedback form ID or assignment ID is missing from the route.");
        setReady(true);
        return;
      }
      try {
        const response = await axios.get(endpoint(formId, assignmentId), { headers: authHeaders() });
        if (cancelled) return;
        applyAttemptData(getResponseData(response));
      } catch (error) {
        if (!cancelled) {
          setErrorMsg(error.response?.data?.message || "Unable to load feedback from the server.");
          setQuestions([]);
        }
      } finally {
        if (!cancelled) setReady(true);
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, [formId, assignmentId, applyAttemptData]);

  useEffect(() => {
    if (!attemptStarted || isSubmitted || secondsRemaining <= 0) return undefined;
    const timerId = window.setInterval(() => {
      setSecondsRemaining((remaining) => Math.max(0, remaining - 1));
    }, 1000);
    return () => window.clearInterval(timerId);
  }, [attemptStarted, isSubmitted, secondsRemaining > 0]);

  const saveCurrentDraft = useCallback(async () => {
    if (!attemptStarted || isSubmitted || submittingRef.current) return;
    setSaving(true);
    try {
      const response = await axios.put(
        `${endpoint(formId, assignmentId)}/draft`,
        { answers: answersRef.current },
        { headers: authHeaders() }
      );
      const data = getResponseData(response);
      if (data?.auto_submitted || data?.is_submitted || String(data?.status || "").toLowerCase() === "submitted") {
        setIsSubmitted(true);
      }
    } catch (error) {
      console.error("Teacher feedback autosave failed:", error);
    } finally {
      setSaving(false);
    }
  }, [attemptStarted, isSubmitted, formId, assignmentId]);

  useEffect(() => {
    if (!attemptStarted || isSubmitted) return undefined;
    const intervalId = window.setInterval(() => {
      saveCurrentDraft();
    }, 10000);
    return () => window.clearInterval(intervalId);
  }, [attemptStarted, isSubmitted, saveCurrentDraft]);

  const finishFeedback = useCallback(
    async (automatic = false) => {
      if (submittingRef.current || isSubmitted) return;
      submittingRef.current = true;
      setSubmitting(true);
      setErrorMsg("");
      try {
        const url = automatic
          ? `${endpoint(formId, assignmentId)}/auto-submit`
          : `${endpoint(formId, assignmentId)}/submit`;
        await axios.post(url, { answers: answersRef.current }, { headers: authHeaders() });
        setIsSubmitted(true);
        sessionStorage.removeItem(storageKey);
        navigate("/dashboard/feedback-management/teacher-feedback/list", { replace: true });
      } catch (error) {
        setErrorMsg(error.response?.data?.message || "Unable to submit feedback. Please try again.");
        if (!automatic) submittingRef.current = false;
        else autoSubmitStartedRef.current = false;
      } finally {
        setSubmitting(false);
      }
    },
    [isSubmitted, formId, assignmentId, navigate, storageKey]
  );

  useEffect(() => {
    if (!attemptStarted || secondsRemaining > 0 || isSubmitted || autoSubmitStartedRef.current) return;
    autoSubmitStartedRef.current = true;
    finishFeedback(true);
  }, [attemptStarted, secondsRemaining, isSubmitted, finishFeedback]);

  const handleStart = async () => {
    setErrorMsg("");
    try {
      const startResponse = await axios.post(`${endpoint(formId, assignmentId)}/start`, {}, { headers: authHeaders() });
      applyAttemptData(getResponseData(startResponse));
      const attemptResponse = await axios.get(endpoint(formId, assignmentId), { headers: authHeaders() });
      applyAttemptData(getResponseData(attemptResponse));
      sessionStorage.setItem(storageKey, "true");
      setAttemptStarted(true);
    } catch (error) {
      setErrorMsg(error.response?.data?.message || "Unable to start the feedback. Please try again.");
    }
  };

  const setChoiceAnswer = (question, optionId) => {
    if (isSubmitted || !attemptStarted) return;
    if (question.question_type === "multiple_choice") {
      setAnswers((previous) => {
        const current = Array.isArray(previous[question.id]) ? previous[question.id].map(String) : [];
        const next = current.includes(String(optionId))
          ? current.filter((id) => id !== String(optionId))
          : [...current, String(optionId)];
        return { ...previous, [question.id]: next };
      });
      return;
    }
    setAnswers((previous) => ({ ...previous, [question.id]: String(optionId) }));
  };

  const handleSubmit = async () => {
    if (submitting || isSubmitted) return;
    if (!attemptStarted) {
      setErrorMsg("Please start the feedback before submitting.");
      return;
    }
    if (secondsRemaining <= 0) {
      await finishFeedback(true);
      return;
    }
    const currentAnswers = answersRef.current;
    const missingRequired = normalizedQuestions.find((question) => {
      if (!question.is_compulsory) return false;
      const answer = currentAnswers[question.id];
      if (question.question_type === "multiple_choice") {
        const selected = Array.isArray(answer) ? answer.length : 0;
        return selected < Number(question.min_selections || 0) || (question.max_selections > 0 && selected > question.max_selections);
      }
      return !hasAnswer(answer);
    });
    if (missingRequired) {
      setErrorMsg(`Please answer compulsory question ${missingRequired.serial} before submitting.`);
      return;
    }
    await finishFeedback(false);
  };

  if (!ready) {
    return (
      <div className="feedback-management fee-report-scope">
        <div className="text-center p-4">Loading teacher feedback...</div>
      </div>
    );
  }

  return (
    <div className="feedback-management fee-report-scope d-flex flex-column gap-4 pb-2">
      <div className="chfi-wrapper">
        <div className="chfi-card">
          <div className="card-header">
            <div className="header-row">
              <span className="header-icon">
                <Icon icon="solar:clipboard-check-bold-duotone" width="22" />
              </span>
              <div>
                <h5 className="card-title">{feedback.feedback_name || "Teacher Feedback"}</h5>
              </div>
              <div className="fm-header-actions">
                <span className="fm-timer">{attemptStarted ? formatTime(secondsRemaining) : "--:--:--"}</span>
                {saving && <span>Saving...</span>}
              </div>
            </div>
          </div>
          <div className="card-body">
            {errorMsg && (
              <div className="alert alert-danger alert-dismissible fade show" role="alert">
                {errorMsg}
                <button type="button" className="btn-close" aria-label="Close" onClick={() => setErrorMsg("")} />
              </div>
            )}
            {isSubmitted ? (
              <div className="alert alert-success">This feedback has already been submitted.</div>
            ) : !attemptStarted ? (
              <div className="text-center">
                <p>Start the feedback to begin answering questions.</p>
                <button type="button" className="btn btn-submit" onClick={handleStart}>
                  Start Feedback
                </button>
              </div>
            ) : (
              <div className="fm-attempt-layout">
                <div className="fm-question-card">
                  {currentQuestion ? (
                    <>
                      <div className="d-flex justify-content-between mb-3">
                        <strong>
                          Question {currentQuestion.serial} of {normalizedQuestions.length}
                        </strong>
                        {currentQuestion.is_compulsory && <span className="fm-pill fm-pill-draft">Required</span>}
                      </div>
                      <p>{currentQuestion.text}</p>
                      {["text", "textarea"].includes(currentQuestion.question_type) ? (
                        <textarea
                          className="form-control"
                          rows={4}
                          value={answers[currentQuestion.id] || ""}
                          onChange={(event) =>
                            setAnswers((previous) => ({ ...previous, [currentQuestion.id]: event.target.value }))
                          }
                        />
                      ) : (
                        currentQuestion.options.map((option) => {
                          const optionId = option.id ?? option.option_id;
                          const selected =
                            currentQuestion.question_type === "multiple_choice"
                              ? Array.isArray(answers[currentQuestion.id]) &&
                                answers[currentQuestion.id].map(String).includes(String(optionId))
                              : String(answers[currentQuestion.id] || "") === String(optionId);
                          return (
                            <label className="fm-check-item mb-2" key={optionId}>
                              <input
                                type={currentQuestion.question_type === "multiple_choice" ? "checkbox" : "radio"}
                                checked={selected}
                                onChange={() => setChoiceAnswer(currentQuestion, optionId)}
                              />
                              {option.opt_label ? `${option.opt_label}. ` : ""}
                              {option.opt_text || option.option_text || option.label}
                            </label>
                          );
                        })
                      )}
                      <div className="actions mt-3">
                        <button
                          type="button"
                          className="btn btn-reset"
                          disabled={currentIndex === 0}
                          onClick={() => setCurrentIndex((index) => Math.max(0, index - 1))}
                        >
                          Previous
                        </button>
                        <button
                          type="button"
                          className="btn btn-reset"
                          disabled={currentIndex >= normalizedQuestions.length - 1}
                          onClick={() => setCurrentIndex((index) => Math.min(normalizedQuestions.length - 1, index + 1))}
                        >
                          Next
                        </button>
                        <button type="button" className="btn btn-submit" disabled={submitting} onClick={handleSubmit}>
                          Submit Feedback
                        </button>
                      </div>
                    </>
                  ) : (
                    <div className="alert alert-warning">No questions are available for this feedback.</div>
                  )}
                </div>
                <div>
                  <div className="fm-qnav">
                    {normalizedQuestions.map((question, index) => (
                      <button
                        type="button"
                        key={question.id}
                        className={`${index === currentIndex ? "is-current" : ""} ${hasAnswer(answers[question.id]) ? "is-answered" : ""}`}
                        onClick={() => setCurrentIndex(index)}
                      >
                        {question.serial}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default TeacherFeedbackStartPage;
