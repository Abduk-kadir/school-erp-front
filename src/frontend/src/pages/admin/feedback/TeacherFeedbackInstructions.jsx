import React, { useEffect, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { Icon } from "@iconify/react";

const formatDate = (value) => {
    if (!value) return "-";

    // Database datetime is stored in Indian local time.
    // Preserve the displayed time without applying a UTC conversion.
    const normalizedValue =
        typeof value === "string" &&
        /^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}/.test(value)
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

const TeacherFeedbackInstructions = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const { formId } = useParams();

    const state = location.state || {};
    const feedback = state.feedback || {};

    const feedbackFormId = state.formId ?? formId;
    const assignmentId = state.assignmentId ?? state.settingId;

    const storageKey = `teacher_feedback_instruction_${feedbackFormId}_${assignmentId}`;

    const [showInstructions, setShowInstructions] = useState(false);

    const instructions = [
        {
            icon: "solar:document-text-outline",
            title: "Read Each Question Carefully",
            description:
                "Read and understand every question before selecting your response.",
        },
        {
            icon: "solar:chat-round-check-outline",
            title: "Provide Honest Feedback",
            description:
                "Share your genuine opinions based on your learning experience.",
        },
        {
            icon: "solar:checklist-minimalistic-outline",
            title: "Complete All Required Questions",
            description:
                "Respond to all mandatory questions before submitting your feedback.",
        },
        {
            icon: "solar:eye-outline",
            title: "Review Your Responses",
            description:
                "Check your selected answers before final submission, if review is available.",
        },
        {
            icon: "solar:shield-check-outline",
            title: "Submit Responsibly",
            description:
                "Follow the instructions on the feedback page and avoid duplicate submissions.",
        },
    ];

    useEffect(() => {
        if (!feedbackFormId || !assignmentId) return;

        const alreadyConfirmed = sessionStorage.getItem(storageKey);

        if (alreadyConfirmed === "true") {
            navigate(
                `/admin/teacher-feedback/${feedbackFormId}/start/${assignmentId}`,
                {
                    replace: true,
                    state: {
                        ...state,
                        formId: feedbackFormId,
                        assignmentId,
                    },
                }
            );
        } else {
            setShowInstructions(true);
        }
    }, [feedbackFormId, assignmentId, navigate, storageKey]);
    
    const handleProceed = () => {
        try {
            // Validate required IDs
            if (!feedbackFormId || !assignmentId) {
                console.error("Missing feedback IDs:", {
                    feedbackFormId,
                    assignmentId,
                    locationState: state,
                    routeParams: { formId },
                });

                alert(
                    "Feedback form ID or assignment ID is missing. Please return to the feedback list and try again."
                );
                return;
            }

            // Save instruction confirmation
            sessionStorage.setItem(storageKey, "true");

            // Navigate to the feedback attempt page
            navigate(
                `/admin/teacher-feedback/${feedbackFormId}/start/${assignmentId}`,
                {
                    replace: true,
                    state: {
                        ...state,
                        feedback,
                        formId: feedbackFormId,
                        assignmentId: assignmentId,
                        settingId: assignmentId,
                    },
                }
            );
        } catch (error) {
            console.error("Unable to proceed to teacher feedback:", error);

            alert(
                error?.message ||
                "Unable to proceed to feedback. Please try again."
            );
        }
    };
    if (!feedbackFormId || !assignmentId) {
        return (
            <div className="dashboard-main-body">
                <div className="alert alert-warning d-flex align-items-center gap-3">
                    <Icon
                        icon="solar:danger-triangle-outline"
                        width="26"
                    />
                    {submitError && (
                        <div className="alert alert-danger py-2" role="alert">
                            {submitError}
                        </div>
                    )}
                    <div className="flex-grow-1">
                        Feedback information is missing. Please return to
                        the feedback list and select a feedback form again.
                    </div>

                    <button
                        type="button"
                        className="btn btn-primary"
                        onClick={() => navigate(-1)}
                    >
                        Go Back
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="dashboard-main-body">
            {!showInstructions && (
                <div className="card border-0 radius-12">
                    <div className="card-body p-24 text-center">
                        <div
                            className="rounded-circle d-inline-flex align-items-center justify-content-center mb-16"
                            style={{
                                width: 68,
                                height: 68,
                                background: "#eaf1ff",
                                color: "#487fff",
                            }}
                        >
                            <Icon
                                icon="solar:clipboard-list-bold-duotone"
                                width="38"
                            />
                        </div>

                        <h5 className="fw-semibold mb-8">
                            {feedback.feedback_name || "Teacher Feedback"}
                        </h5>

                        <p className="text-secondary-light mb-20">
                            Review the instructions before starting your feedback.
                        </p>

                        <button
                            type="button"
                            className="btn btn-primary d-inline-flex align-items-center gap-2"
                            onClick={() => setShowInstructions(true)}
                        >
                            <Icon
                                icon="solar:document-text-outline"
                                width="20"
                            />
                            View Instructions
                        </button>
                    </div>
                </div>
            )}

            {showInstructions && (
                <>
                    <style>{`
                        .feedback-instructions-overlay {
                            position: fixed;
                            inset: 0;
                            z-index: 1055;
                            display: flex;
                            align-items: center;
                            justify-content: center;
                            padding: 20px;
                            background: rgba(15, 23, 42, 0.62);
                            backdrop-filter: blur(4px);
                        }

                        .feedback-instructions-modal {
                            width: 100%;
                            max-width: 900px;
                            max-height: calc(100vh - 40px);
                            display: flex;
                            flex-direction: column;
                            overflow: hidden;
                            border: 0;
                            border-radius: 16px;
                            background: #fff;
                            box-shadow: 0 20px 70px rgba(0, 0, 0, 0.22);
                        }

                        .feedback-instructions-scroll {
                            min-height: 0;
                            overflow-y: auto;
                            overscroll-behavior: contain;
                        }

                        .feedback-instructions-banner {
                            padding: 28px;
                            background: linear-gradient(
                                120deg,
                                #487fff 0%,
                                #6b9aff 55%,
                                #8bafff 100%
                            );
                        }

                        .feedback-instructions-detail {
                            display: flex;
                            align-items: center;
                            gap: 14px;
                            height: 100%;
                            padding: 16px;
                            border: 1px solid #edf0f5;
                            border-radius: 12px;
                        }

                        .feedback-instructions-detail-icon {
                            width: 46px;
                            height: 46px;
                            flex-shrink: 0;
                            display: flex;
                            align-items: center;
                            justify-content: center;
                            border-radius: 10px;
                        }

                        .feedback-instructions-step {
                            display: flex;
                            align-items: flex-start;
                            gap: 14px;
                        }

                        .feedback-instructions-number {
                            width: 42px;
                            height: 42px;
                            flex-shrink: 0;
                            display: flex;
                            align-items: center;
                            justify-content: center;
                            border-radius: 50%;
                            background: #eef3ff;
                            color: #487fff;
                            font-weight: 600;
                        }

                        .feedback-instructions-notice {
                            padding: 18px;
                            border: 1px solid #ffe6ad;
                            border-radius: 12px;
                            background: #fff8e8;
                            color: #805b00;
                        }

                        @media (max-width: 575.98px) {
                            .feedback-instructions-overlay {
                                padding: 8px;
                            }

                            .feedback-instructions-modal {
                                max-height: calc(100vh - 16px);
                                border-radius: 12px;
                            }

                            .feedback-instructions-banner {
                                padding: 20px;
                            }

                            .feedback-instructions-modal-body {
                                padding: 18px !important;
                            }

                            .feedback-instructions-footer {
                                align-items: stretch !important;
                                flex-direction: column;
                            }

                            .feedback-instructions-footer button {
                                width: 100%;
                            }
                        }
                    `}</style>

                    <div
                        className="feedback-instructions-overlay"
                        role="presentation"
                    >
                        <div
                            className="feedback-instructions-modal"
                            role="dialog"
                            aria-modal="true"
                            aria-labelledby="feedback-instructions-title"
                        >
                            {/* Modal Heading */}
                            <div
                                className="d-flex align-items-center justify-content-between gap-3 px-24 py-16 border-bottom"
                                style={{ flexShrink: 0 }}
                            >
                                <div className="d-flex align-items-center gap-2">
                                    <Icon
                                        icon="solar:clipboard-list-bold-duotone"
                                        width="25"
                                        className="text-primary"
                                    />

                                    <h5
                                        id="feedback-instructions-title"
                                        className="fw-semibold mb-0"
                                    >
                                        Feedback Instructions
                                    </h5>
                                </div>

                                <span
                                    className="badge rounded-pill"
                                    style={{
                                        background: "#eaf1ff",
                                        color: "#487fff",
                                    }}
                                >
                                    Please Read
                                </span>
                            </div>

                            <div className="feedback-instructions-scroll">
                                {/* Feedback Banner */}
                                <div className="feedback-instructions-banner">
                                    <div className="d-flex flex-wrap align-items-center gap-20">
                                        <div
                                            className="d-flex align-items-center justify-content-center rounded-3 flex-shrink-0"
                                            style={{
                                                width: 64,
                                                height: 64,
                                                background:
                                                    "rgba(255,255,255,0.18)",
                                                color: "#fff",
                                            }}
                                        >
                                            <Icon
                                                icon="solar:clipboard-list-bold-duotone"
                                                width="38"
                                            />
                                        </div>

                                        <div className="flex-grow-1">
                                            <span
                                                className="badge rounded-pill mb-10"
                                                style={{
                                                    background:
                                                        "rgba(255,255,255,0.2)",
                                                    color: "#fff",
                                                }}
                                            >
                                                TEACHER FEEDBACK
                                            </span>

                                            <h5 className="text-white fw-semibold mb-8">
                                                {feedback.feedback_name ||
                                                    "Teacher Feedback Form"}
                                            </h5>

                                            <p className="text-white mb-0">
                                                {feedback.description ||
                                                    "Your feedback helps us improve the teaching and learning experience."}
                                            </p>
                                        </div>
                                    </div>
                                </div>

                                <div className="feedback-instructions-modal-body p-24">
                                    {/* Feedback Overview */}
                                    <h6 className="fw-semibold mb-20">
                                        <Icon
                                            icon="solar:info-circle-outline"
                                            className="me-2 text-primary"
                                            width="20"
                                        />
                                        Feedback Overview
                                    </h6>

                                    <div className="row g-3 mb-28">
                                        <div className="col-12 col-md-6">
                                            <div className="feedback-instructions-detail">
                                                <div
                                                    className="feedback-instructions-detail-icon"
                                                    style={{
                                                        background: "#eaf1ff",
                                                        color: "#487fff",
                                                    }}
                                                >
                                                    <Icon
                                                        icon="solar:book-2-outline"
                                                        width="24"
                                                    />
                                                </div>

                                                <div>
                                                    <span className="text-secondary-light d-block mb-4">
                                                        Subject
                                                    </span>

                                                    <h6 className="fw-semibold mb-0">
                                                        {feedback.subject_name ||
                                                            "General Feedback"}
                                                    </h6>
                                                </div>
                                            </div>
                                        </div>

                                        <div className="col-12 col-md-6">
                                            <div className="feedback-instructions-detail">
                                                <div
                                                    className="feedback-instructions-detail-icon"
                                                    style={{
                                                        background: "#e8f9f0",
                                                        color: "#16a765",
                                                    }}
                                                >
                                                    <Icon
                                                        icon="solar:user-id-outline"
                                                        width="24"
                                                    />
                                                </div>

                                                <div>
                                                    <span className="text-secondary-light d-block mb-4">
                                                        Teacher
                                                    </span>

                                                    <h6 className="fw-semibold mb-0">
                                                        {feedback.teacher_name ||
                                                            "Not specified"}
                                                    </h6>
                                                </div>
                                            </div>
                                        </div>

                                        <div className="col-12 col-md-6">
                                            <div className="feedback-instructions-detail">
                                                <div
                                                    className="feedback-instructions-detail-icon"
                                                    style={{
                                                        background: "#fff4e5",
                                                        color: "#f59e0b",
                                                    }}
                                                >
                                                    <Icon
                                                        icon="solar:calendar-outline"
                                                        width="24"
                                                    />
                                                </div>

                                                <div>
                                                    <span className="text-secondary-light d-block mb-4">
                                                        Available From
                                                    </span>

                                                    <h6 className="fw-semibold mb-0">
                                                        {formatDate(feedback.start_at)}
                                                    </h6>
                                                </div>
                                            </div>
                                        </div>

                                        <div className="col-12 col-md-6">
                                            <div className="feedback-instructions-detail">
                                                <div
                                                    className="feedback-instructions-detail-icon"
                                                    style={{
                                                        background: "#fff0f0",
                                                        color: "#e74c3c",
                                                    }}
                                                >
                                                    <Icon
                                                        icon="solar:clock-circle-outline"
                                                        width="24"
                                                    />
                                                </div>

                                                <div>
                                                    <span className="text-secondary-light d-block mb-4">
                                                        Submission Deadline
                                                    </span>

                                                    <h6 className="fw-semibold mb-0">
                                                        {formatDate(feedback.end_at)}
                                                    </h6>
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Instructions */}
                                    <div className="d-flex align-items-start gap-3 mb-24">
                                        <div
                                            className="rounded-3 d-flex align-items-center justify-content-center flex-shrink-0"
                                            style={{
                                                width: 46,
                                                height: 46,
                                                background: "#eaf1ff",
                                                color: "#487fff",
                                            }}
                                        >
                                            <Icon
                                                icon="solar:checklist-minimalistic-outline"
                                                width="26"
                                            />
                                        </div>

                                        <div>
                                            <h6 className="fw-semibold mb-6">
                                                Instructions to Follow
                                            </h6>

                                            <p className="text-secondary-light mb-0">
                                                Please read the following guidelines before proceeding.
                                            </p>
                                        </div>
                                    </div>

                                    <div className="d-flex flex-column gap-4">
                                        {instructions.map((item, index) => (
                                            <div
                                                key={item.title}
                                                className="feedback-instructions-step"
                                            >
                                                <div className="feedback-instructions-number">
                                                    {String(index + 1).padStart(
                                                        2,
                                                        "0"
                                                    )}
                                                </div>

                                                <div className="flex-grow-1 pt-2">
                                                    <h6 className="fw-semibold mb-6">
                                                        {item.title}
                                                    </h6>

                                                    <p className="text-secondary-light mb-0">
                                                        {item.description}
                                                    </p>
                                                </div>

                                                <Icon
                                                    icon={item.icon}
                                                    width="23"
                                                    className="text-primary mt-2 flex-shrink-0"
                                                />
                                            </div>
                                        ))}
                                    </div>

                                    {/* Important Notice */}
                                    <div className="feedback-instructions-notice d-flex align-items-start gap-3 mt-28">
                                        <Icon
                                            icon="solar:danger-triangle-outline"
                                            width="26"
                                            className="flex-shrink-0"
                                        />

                                        <div>
                                            <h6
                                                className="fw-semibold mb-6"
                                                style={{ color: "#805b00" }}
                                            >
                                                Important Notice
                                            </h6>

                                            <p className="mb-0">
                                                Complete your feedback before the submission deadline. Once submitted, your responses may not be editable.
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Modal Footer */}
                            <div
                                className="feedback-instructions-footer d-flex flex-wrap align-items-center justify-content-between gap-3 px-24 py-16 border-top"
                                style={{
                                    background: "#fff",
                                    flexShrink: 0,
                                }}
                            >
                                <div className="d-flex align-items-center gap-2 text-secondary-light">
                                    <Icon
                                        icon="solar:shield-check-outline"
                                        width="22"
                                        className="text-success"
                                    />

                                    <span className="small">
                                        Please provide thoughtful and honest feedback.
                                    </span>
                                </div>

                                <button
                                    type="button"
                                    className="btn btn-primary d-inline-flex align-items-center justify-content-center gap-2 px-24 py-12"
                                    onClick={handleProceed}
                                >
                                    Proceed to Feedback

                                    <Icon
                                        icon="solar:arrow-right-outline"
                                        width="20"
                                    />
                                </button>
                            </div>
                        </div>
                    </div>
                </>
            )}
        </div>
    );
};

export default TeacherFeedbackInstructions;