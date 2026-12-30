import { useEffect, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { Icon } from "@iconify/react/dist/iconify.js";
import "../../assets/css/mastercom.css";
import "../../assets/css/feedbackManagement.css";

const formatDate = (value) => {
  if (!value) return "-";
  const normalizedValue =
    typeof value === "string" && /^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}/.test(value)
      ? value.replace(" ", "T").slice(0, 19)
      : value;
  const date = new Date(normalizedValue);
  if (Number.isNaN(date.getTime())) return "-";
  return date.toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
};

const readStoredState = (formId) => {
  try {
    return JSON.parse(sessionStorage.getItem(`teacher_feedback_state_${formId}`) || "null") || {};
  } catch {
    return {};
  }
};

const instructions = [
  {
    icon: "solar:document-text-outline",
    title: "Read Each Question Carefully",
    description: "Read and understand every question before selecting your response.",
  },
  {
    icon: "solar:chat-round-check-outline",
    title: "Provide Honest Feedback",
    description: "Share your genuine opinions based on your learning experience.",
  },
  {
    icon: "solar:checklist-minimalistic-outline",
    title: "Complete All Required Questions",
    description: "Respond to all mandatory questions before submitting your feedback.",
  },
  {
    icon: "solar:eye-outline",
    title: "Review Your Responses",
    description: "Check your selected answers before final submission, if review is available.",
  },
  {
    icon: "solar:shield-check-outline",
    title: "Submit Responsibly",
    description: "Follow the instructions on the feedback page and avoid duplicate submissions.",
  },
];

const TeacherFeedbackInstructionsPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { formId } = useParams();
  const stored = readStoredState(formId);
  const state = { ...stored, ...(location.state || {}) };
  const feedback = state.feedback || {};
  const feedbackFormId = state.formId ?? formId;
  const assignmentId = state.assignmentId ?? state.settingId;
  const storageKey = `teacher_feedback_instruction_${feedbackFormId}_${assignmentId}`;
  const [showInstructions, setShowInstructions] = useState(false);

  useEffect(() => {
    if (!feedbackFormId || !assignmentId) return;
    if (sessionStorage.getItem(storageKey) === "true") {
      navigate(`/dashboard/feedback-management/teacher-feedback/${feedbackFormId}/start/${assignmentId}`, {
        replace: true,
        state: { ...state, formId: feedbackFormId, assignmentId },
      });
    } else {
      setShowInstructions(true);
    }
  }, [feedbackFormId, assignmentId, navigate, storageKey]);

  const handleProceed = () => {
    if (!feedbackFormId || !assignmentId) {
      alert("Feedback form ID or assignment ID is missing. Please return to the feedback list and try again.");
      return;
    }
    sessionStorage.setItem(storageKey, "true");
    sessionStorage.setItem(
      `teacher_feedback_state_${feedbackFormId}`,
      JSON.stringify({ ...state, formId: feedbackFormId, assignmentId, feedback })
    );
    navigate(`/dashboard/feedback-management/teacher-feedback/${feedbackFormId}/start/${assignmentId}`, {
      replace: true,
      state: { ...state, feedback, formId: feedbackFormId, assignmentId, settingId: assignmentId },
    });
  };

  if (!feedbackFormId || !assignmentId) {
    return (
      <div className="feedback-management fee-report-scope">
        <div className="alert alert-warning d-flex align-items-center gap-3">
          Feedback information is missing. Please return to the feedback list and select a feedback form again.
          <button type="button" className="btn btn-submit" onClick={() => navigate("/dashboard/feedback-management/teacher-feedback/list")}>
            Go Back
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="feedback-management fee-report-scope d-flex flex-column gap-4 pb-2">
      {!showInstructions && (
        <div className="chfi-wrapper">
          <div className="chfi-card">
            <div className="card-body text-center">
              <h5>{feedback.feedback_name || "Teacher Feedback"}</h5>
              <p>Review the instructions before starting your feedback.</p>
              <button type="button" className="btn btn-submit" onClick={() => setShowInstructions(true)}>
                View Instructions
              </button>
            </div>
          </div>
        </div>
      )}

      {showInstructions && (
        <div className="chfi-wrapper">
          <div className="chfi-card">
            <div className="card-header">
              <div className="header-row">
                <span className="header-icon">
                  <Icon icon="solar:document-text-bold-duotone" width="22" />
                </span>
                <div>
                  <h5 className="card-title">{feedback.feedback_name || "Teacher Feedback Instructions"}</h5>
                </div>
              </div>
            </div>
            <div className="card-body">
              <p>
                {feedback.subject_name || "-"} · {formatDate(feedback.start_at)} to {formatDate(feedback.end_at)}
              </p>
              <div className="fm-instruction-list">
                {instructions.map((item) => (
                  <div className="fm-instruction-item" key={item.title}>
                    <Icon icon={item.icon} width="24" />
                    <div>
                      <strong>{item.title}</strong>
                      <div>{item.description}</div>
                    </div>
                  </div>
                ))}
              </div>
              <div className="actions mt-3">
                <button
                  type="button"
                  className="btn btn-reset"
                  onClick={() => navigate("/dashboard/feedback-management/teacher-feedback/list")}
                >
                  Back to List
                </button>
                <button type="button" className="btn btn-submit" onClick={handleProceed}>
                  Start Feedback
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TeacherFeedbackInstructionsPage;
