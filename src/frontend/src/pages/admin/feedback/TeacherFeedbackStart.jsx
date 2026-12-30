
import React, {
    useCallback,
    useEffect,
    useMemo,
    useRef,
    useState,
} from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { Icon } from "@iconify/react";

import {
    getFeedbackAttempt,
    startFeedbackAttempt,
    saveFeedbackDraft,
    submitFeedback,
    autoSubmitFeedback,
} from "../../../api/teacherFeedback";

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

const getResponseData = (response) => {
    const body = response?.data ?? response ?? {};
    return body?.data ?? body;
};

const getInitialQuestionIndex = (questions = []) => {
    if (!questions.length) return 0;

    const pendingIndex = questions.findIndex(
        (question) => question.attended === false
    );

    if (pendingIndex !== -1) return pendingIndex;

    const hasAttended = questions.some(
        (question) => question.attended === true
    );

    return hasAttended ? questions.length - 1 : 0;
};

const formatDate = (value) => {
    if (!value) return "-";

    let input = value;

    // MySQL DATETIME values are timezone-free and represent IST in this app.
    if (
        typeof value === "string" &&
        /^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}/.test(value) &&
        !/(Z|[+-]\d{2}:?\d{2})$/i.test(value)
    ) {
        input = `${value.replace(" ", "T").slice(0, 19)}+05:30`;
    }

    const date = new Date(input);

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

const formatRemainingTime = (totalSeconds) => {
    const seconds = Math.max(0, Number(totalSeconds) || 0);
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const remainingSeconds = seconds % 60;

    return [hours, minutes, remainingSeconds]
        .map((part) => String(part).padStart(2, "0"))
        .join(":");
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
            result[questionId] =
                optionIds.length === 1
                    ? String(optionIds[0])
                    : optionIds.map(String);
        } else if (answer.answer_text != null) {
            result[questionId] = answer.answer_text;
        }
    });

    return result;
};

const normalizeQuestionType = (value) => {
    const type = String(value || "single_choice")
        .trim()
        .toLowerCase()
        .replace(/[\s-]+/g, "_");

    if (
        ["text", "textarea", "descriptive", "paragraph", "long_answer"].includes(
            type
        )
    ) {
        return type === "text" ? "text" : "textarea";
    }

    if (
        [
            "multiple_choice",
            "multiple",
            "checkbox",
            "checkboxes",
            "multi_select",
            "multiple_select",
        ].includes(type)
    ) {
        return "multiple_choice";
    }

    return "single_choice";
};

const hasAnswer = (answer) => {
    if (Array.isArray(answer)) return answer.length > 0;

    return (
        answer !== undefined &&
        answer !== null &&
        String(answer).trim() !== ""
    );
};

/* -------------------------------------------------------------------------- */
/* Teacher Feedback Component                                                 */
/* -------------------------------------------------------------------------- */

const TeacherFeedbackStart = ({
    feedback: feedbackProp,
    questions: questionProps,
    teacher: teacherProp,
    initialAnswers = {},
    onSubmit,
}) => {
    const { formId, assignmentId } = useParams();
    const location = useLocation();
    const navigate = useNavigate();

    const routeState = location.state || {};

    const [serverFeedback, setServerFeedback] = useState(null);
    const [serverQuestions, setServerQuestions] = useState(null);
    const [serverTeacher, setServerTeacher] = useState(null);

    const feedback =
        serverFeedback || feedbackProp || routeState.feedback || {};

    const teacher =
        serverTeacher || teacherProp || routeState.teacher || {};

    const questionData =
        serverQuestions ??
        questionProps ??
        routeState.questions ??
        feedback.questions ??
        [];

    const effectiveFormId = Number(
        formId || feedback.id || routeState.formId || 0
    );

    const effectiveAssignmentId = Number(
        assignmentId ||
            feedback.assignment_id ||
            feedback.assignmentId ||
            routeState.assignmentId ||
            0
    );

    const storageKey = `teacher_feedback_instruction_${effectiveFormId}_${effectiveAssignmentId}`;

    const [showInstructions, setShowInstructions] = useState(true);
    const [ready, setReady] = useState(false);
    const [secondsRemaining, setSecondsRemaining] = useState(0);
    const [currentIndex, setCurrentIndex] = useState(0);
    const [answers, setAnswers] = useState(initialAnswers || {});
    const [activeSection, setActiveSection] = useState("All Sections");
    const [showSubmit, setShowSubmit] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [submitError, setSubmitError] = useState("");
    const [isSubmitted, setIsSubmitted] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [apiLoading, setApiLoading] = useState(false);
    const [attemptStarted, setAttemptStarted] = useState(false);

    const answersRef = useRef(answers);
    const submittingRef = useRef(false);
    const autoSubmitStartedRef = useRef(false);
    const saveInProgressRef = useRef(false);
    const mountedRef = useRef(true);

    useEffect(() => {
        answersRef.current = answers;
    }, [answers]);

    useEffect(() => {
        mountedRef.current = true;

        return () => {
            mountedRef.current = false;
        };
    }, []);

    const questions = useMemo(() => {
        const list = Array.isArray(questionData) ? questionData : [];

        return list.map((question, index) => {
            const rawCompulsory =
                question.is_compulsory ??
                question.isCompulsory ??
                question.compulsory ??
                0;

            return {
                ...question,
                id: question.id ?? question.question_id ?? index + 1,
                serial: index + 1,
                question_type: normalizeQuestionType(
                    question.question_type ?? question.type
                ),
                is_compulsory:
                    rawCompulsory === true ||
                    rawCompulsory === 1 ||
                    String(rawCompulsory).toLowerCase() === "true" ||
                    String(rawCompulsory) === "1",
                min_selections: Number(question.min_selections ?? 1),
                max_selections: Number(question.max_selections ?? 1),
                text:
                    question.question_text ??
                    question.question ??
                    question.title ??
                    "",
                options: (question.options ?? question.answers ?? []).filter(
                    (option) =>
                        typeof option !== "object" ||
                        option.is_active === undefined ||
                        Boolean(Number(option.is_active))
                ),
                section:
                    question.section_name ??
                    question.category_name ??
                    question.category?.category_name ??
                    "General",
            };
        });
    }, [questionData]);

    const currentQuestion = questions[currentIndex];

    const isAttended = (questionId, answerSet = answers) =>
        hasAnswer(answerSet[questionId]);

    const attendedCount = questions.filter((question) =>
        isAttended(question.id)
    ).length;

    const notAttendedCount = questions.length - attendedCount;

    const sections = useMemo(
        () => [
            "All Sections",
            ...new Set(questions.map((question) => question.section)),
        ],
        [questions]
    );

    const visibleQuestions = questions.filter(
        (question) =>
            activeSection === "All Sections" ||
            question.section === activeSection
    );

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
                "Share your genuine opinions and suggestions constructively.",
        },
        {
            icon: "solar:checklist-minimalistic-outline",
            title: "Complete Required Questions",
            description:
                "Respond to all mandatory questions before submitting your feedback.",
        },
        {
            icon: "solar:eye-outline",
            title: "Review Your Responses",
            description:
                "Review your selected answers before final submission.",
        },
        {
            icon: "solar:shield-check-outline",
            title: "Submit Responsibly",
            description:
                "Avoid duplicate submissions. Submitted feedback may not be editable.",
        },
    ];

    /* ---------------------------------------------------------------------- */
    /* Load attempt response                                                   */
    /* ---------------------------------------------------------------------- */

    const applyAttemptData = useCallback((data) => {
        const attempt = data?.attempt ?? data?.submission ?? data;

        const feedbackData =
            data?.feedback ??
            attempt?.feedback ??
            data?.form ??
            attempt?.form ??
            {};

        const assignment = data?.assignment ?? attempt?.assignment ?? {};

        const teacherData =
            data?.teacher ??
            attempt?.teacher ??
            assignment?.teacher ??
            feedbackData?.teacher ??
            {};

        const teacherName =
            data?.teacher_name ??
            assignment?.teacher_name ??
            teacherData?.teacher_name ??
            teacherData?.name ??
            feedbackData?.teacher_name ??
            "";

        const subjectName =
            data?.subject_name ??
            assignment?.subject_name ??
            feedbackData?.subject_name ??
            feedbackData?.subject?.subject_name ??
            feedbackData?.subject?.name ??
            "";

        setServerFeedback({
            ...feedbackData,
            teacher_name: teacherName,
            subject_name: subjectName,
            assignment,
        });

        if (teacherData && typeof teacherData === "object") {
            setServerTeacher({
                ...teacherData,
                name:
                    teacherData.name ??
                    teacherData.fullname ??
                    teacherData.teacher_name ??
                    teacherName,
            });
        } else if (teacherName) {
            setServerTeacher({ name: teacherName });
        }

        const questionsData =
            data?.questions ??
            attempt?.questions ??
            feedbackData?.questions;

        if (Array.isArray(questionsData)) {
            setServerQuestions(questionsData);
            setCurrentIndex(getInitialQuestionIndex(questionsData));
        }

        const savedAnswers =
            data?.answers ??
            attempt?.answers ??
            data?.saved_answers ??
            attempt?.saved_answers;

        if (savedAnswers !== undefined && savedAnswers !== null) {
            setAnswers(normalizeSavedAnswers(savedAnswers));
        }

        let remaining =
            data?.remaining_seconds ?? attempt?.remaining_seconds;

        if (remaining == null) {
            const deadline =
                data?.deadline_at ??
                attempt?.deadline_at ??
                data?.end_at ??
                attempt?.end_at ??
                feedbackData?.end_at;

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
                    remaining = Math.floor(
                        (deadlineDate.getTime() - Date.now()) / 1000
                    );
                }
            }
        }

        if (remaining != null) {
            setSecondsRemaining(Math.max(0, Number(remaining) || 0));
        }

        const status = String(
            attempt?.submission_status ??
                data?.submission_status ??
                data?.status ??
                ""
        ).toLowerCase();

        if (
            ["submitted", "closed", "expired", "auto_submitted"].includes(
                status
            ) ||
            data?.is_submitted === true ||
            attempt?.is_submitted === true
        ) {
            setIsSubmitted(true);
            submittingRef.current = true;
        }
    }, []);

    /* ---------------------------------------------------------------------- */
    /* Save draft                                                              */
    /* ---------------------------------------------------------------------- */

    const saveCurrentDraft = useCallback(async () => {
        if (
            !attemptStarted ||
            isSubmitted ||
            submittingRef.current ||
            saveInProgressRef.current ||
            !effectiveFormId ||
            !effectiveAssignmentId
        ) {
            return;
        }

        saveInProgressRef.current = true;

        if (mountedRef.current) setIsSaving(true);

        try {
            const response = await saveFeedbackDraft(
                effectiveFormId,
                effectiveAssignmentId,
                answersRef.current
            );

            const data = getResponseData(response);

            const status = String(
                data?.submission_status ?? data?.status ?? ""
            ).toLowerCase();

            if (
                data?.auto_submitted ||
                data?.is_submitted ||
                status === "submitted"
            ) {
                setIsSubmitted(true);
                submittingRef.current = true;
            }

            if (data?.remaining_seconds != null) {
                setSecondsRemaining((previous) =>
                    Math.min(
                        previous,
                        Math.max(0, Number(data.remaining_seconds) || 0)
                    )
                );
            }
        } catch (error) {
            console.error("Teacher feedback autosave failed:", error);
        } finally {
            saveInProgressRef.current = false;

            if (mountedRef.current) setIsSaving(false);
        }
    }, [
        attemptStarted,
        isSubmitted,
        effectiveFormId,
        effectiveAssignmentId,
    ]);

    /* ---------------------------------------------------------------------- */
    /* Submit feedback                                                         */
    /* ---------------------------------------------------------------------- */

    const finishFeedback = useCallback(
        async (automatic = false) => {
            if (submittingRef.current || isSubmitted) return;

            submittingRef.current = true;
            setSubmitting(true);
            setSubmitError("");

            try {
                const finalAnswers = answersRef.current;

                const response = automatic
                    ? await autoSubmitFeedback(
                          effectiveFormId,
                          effectiveAssignmentId,
                          finalAnswers
                      )
                    : await submitFeedback(
                          effectiveFormId,
                          effectiveAssignmentId,
                          finalAnswers
                      );

                const data = getResponseData(response);

                setIsSubmitted(true);
                setShowSubmit(false);

                if (typeof onSubmit === "function") {
                    await onSubmit({
                        form_id: effectiveFormId,
                        assignment_id: effectiveAssignmentId,
                        answers: finalAnswers,
                        answer_details: questions.map((question) => {
                            const answer = finalAnswers[question.id];

                            const textQuestion = [
                                "text",
                                "textarea",
                                "descriptive",
                                "paragraph",
                            ].includes(question.question_type);

                            const optionIds = textQuestion
                                ? []
                                : Array.isArray(answer)
                                  ? answer.map(String)
                                  : answer != null && answer !== ""
                                    ? [String(answer)]
                                    : [];

                            return {
                                question_id: question.id,
                                answer_text: textQuestion
                                    ? String(answer ?? "")
                                    : null,
                                option_ids: optionIds,
                                question_status: isAttended(
                                    question.id,
                                    finalAnswers
                                )
                                    ? "marked"
                                    : "pending",
                            };
                        }),
                        attended_count: questions.filter((question) =>
                            isAttended(question.id, finalAnswers)
                        ).length,
                        not_attended_count: questions.filter(
                            (question) =>
                                !isAttended(question.id, finalAnswers)
                        ).length,
                        automatic,
                        server_response: data,
                    });
                }

                // Change this URL if your teacher list uses a different route.
                navigate("/admin/teacher-feedback/list", { replace: true });
            } catch (error) {
                console.error("Teacher feedback submission failed:", error);

                setSubmitError(
                    error?.response?.data?.message ||
                        error?.message ||
                        "Unable to submit feedback. Please try again."
                );

                if (!automatic) {
                    submittingRef.current = false;
                } else {
                    autoSubmitStartedRef.current = false;
                }
            } finally {
                if (mountedRef.current) setSubmitting(false);
            }
        },
        [
            isSubmitted,
            effectiveFormId,
            effectiveAssignmentId,
            onSubmit,
            questions,
            navigate,
        ]
    );

    /* ---------------------------------------------------------------------- */
    /* Load attempt                                                            */
    /* ---------------------------------------------------------------------- */

    useEffect(() => {
        let cancelled = false;

        const loadFeedbackFromApi = async () => {
            if (!effectiveFormId || !effectiveAssignmentId) {
                setSubmitError(
                    "Feedback form ID or assignment ID is missing from the route."
                );
                setReady(true);
                return;
            }

            setApiLoading(true);
            setSubmitError("");

            try {
                const response = await getFeedbackAttempt(
                    effectiveFormId,
                    effectiveAssignmentId
                );

                if (cancelled) return;

                const data = getResponseData(response);
                applyAttemptData(data);

                const attempt = data?.attempt ?? data?.submission ?? data;

                const status = String(
                    attempt?.submission_status ??
                        data?.submission_status ??
                        data?.status ??
                        ""
                ).toLowerCase();

                const started = Boolean(
                    data?.attempt_started ??
                        attempt?.attempt_started ??
                        attempt?.started_at ??
                        [
                            "in_progress",
                            "started",
                            "submitted",
                            "auto_submitted",
                        ].includes(status)
                );

                if (started) setAttemptStarted(true);

                if (
                    [
                        "submitted",
                        "auto_submitted",
                        "closed",
                        "expired",
                    ].includes(status) ||
                    data?.is_submitted === true ||
                    attempt?.is_submitted === true
                ) {
                    setIsSubmitted(true);
                    submittingRef.current = true;
                    setShowInstructions(false);
                } else {
                    let instructionsConfirmed = false;

                    try {
                        instructionsConfirmed =
                            sessionStorage.getItem(storageKey) === "true";
                    } catch {
                        // Session storage is optional.
                    }

                    setShowInstructions(
                        !instructionsConfirmed || !started
                    );
                }
            } catch (error) {
                if (cancelled) return;

                console.error(
                    "Unable to load teacher feedback:",
                    error
                );

                setSubmitError(
                    error?.response?.data?.message ||
                        "Unable to load feedback from the server. Please check the API route and try again."
                );

                // Do not display dummy questions when the API fails.
                setServerQuestions([]);
                setShowInstructions(true);
            } finally {
                if (!cancelled) {
                    setApiLoading(false);
                    setReady(true);
                }
            }
        };

        loadFeedbackFromApi();

        return () => {
            cancelled = true;
        };
    }, [
        effectiveFormId,
        effectiveAssignmentId,
        storageKey,
        applyAttemptData,
    ]);

    /* ---------------------------------------------------------------------- */
    /* Timer                                                                   */
    /* ---------------------------------------------------------------------- */

    useEffect(() => {
        if (
            !attemptStarted ||
            showInstructions ||
            isSubmitted ||
            secondsRemaining <= 0
        ) {
            return undefined;
        }

        const timerId = window.setInterval(() => {
            setSecondsRemaining((remaining) =>
                Math.max(0, remaining - 1)
            );
        }, 1000);

        return () => window.clearInterval(timerId);
    }, [
        attemptStarted,
        showInstructions,
        isSubmitted,
        secondsRemaining > 0,
    ]);

    /* ---------------------------------------------------------------------- */
    /* Autosave every 10 seconds                                               */
    /* ---------------------------------------------------------------------- */

    useEffect(() => {
        if (!attemptStarted || isSubmitted) return undefined;

        const intervalId = window.setInterval(() => {
            saveCurrentDraft();
        }, 10000);

        return () => window.clearInterval(intervalId);
    }, [attemptStarted, isSubmitted, saveCurrentDraft]);

    /* ---------------------------------------------------------------------- */
    /* Automatically submit when time ends                                    */
    /* ---------------------------------------------------------------------- */

    useEffect(() => {
        if (
            !attemptStarted ||
            showInstructions ||
            secondsRemaining > 0 ||
            isSubmitted ||
            autoSubmitStartedRef.current
        ) {
            return;
        }

        autoSubmitStartedRef.current = true;
        finishFeedback(true);
    }, [
        attemptStarted,
        showInstructions,
        secondsRemaining,
        isSubmitted,
        finishFeedback,
    ]);

    /* ---------------------------------------------------------------------- */
    /* Section navigation                                                      */
    /* ---------------------------------------------------------------------- */

    useEffect(() => {
        if (!currentQuestion) return;

        if (
            activeSection !== "All Sections" &&
            currentQuestion.section !== activeSection
        ) {
            const firstIndex = questions.findIndex(
                (question) => question.section === activeSection
            );

            if (firstIndex >= 0) setCurrentIndex(firstIndex);
        }
    }, [activeSection, currentQuestion, questions]);

    /* ---------------------------------------------------------------------- */
    /* Start feedback                                                          */
    /* ---------------------------------------------------------------------- */

    const handleProceed = async () => {
        if (apiLoading || attemptStarted || isSubmitted) return;

        if (!effectiveFormId || !effectiveAssignmentId) {
            setSubmitError(
                "Feedback form ID or assignment ID is missing."
            );
            return;
        }

        setApiLoading(true);
        setSubmitError("");

        try {
            const startResponse = await startFeedbackAttempt(
                effectiveFormId,
                effectiveAssignmentId
            );

            const startData = getResponseData(startResponse);
            applyAttemptData(startData);

            const attemptResponse = await getFeedbackAttempt(
                effectiveFormId,
                effectiveAssignmentId
            );

            const attemptData = getResponseData(attemptResponse);
            applyAttemptData(attemptData);

            const attempt =
                attemptData?.attempt ??
                attemptData?.submission ??
                attemptData;

            const status = String(
                attempt?.submission_status ??
                    attemptData?.submission_status ??
                    attemptData?.status ??
                    ""
            ).toLowerCase();

            if (
                ["submitted", "closed", "expired"].includes(status) ||
                attemptData?.is_submitted === true
            ) {
                setIsSubmitted(true);
                setShowInstructions(false);
                submittingRef.current = true;
                return;
            }

            try {
                sessionStorage.setItem(storageKey, "true");
            } catch {
                // Session storage is optional.
            }

            setAttemptStarted(true);
            setShowInstructions(false);
        } catch (error) {
            console.error("Unable to start teacher feedback:", error);

            setSubmitError(
                error?.response?.data?.message ||
                    "Unable to start the feedback. Please try again."
            );
        } finally {
            setApiLoading(false);
        }
    };

    /* ---------------------------------------------------------------------- */
    /* Answer handlers                                                         */
    /* ---------------------------------------------------------------------- */

    const goToQuestion = (index) => {
        if (index < 0 || index >= questions.length) return;

        setCurrentIndex(index);

        const targetSection = questions[index]?.section;

        if (
            targetSection &&
            activeSection !== "All Sections" &&
            targetSection !== activeSection
        ) {
            setActiveSection("All Sections");
        }
    };

    const updateAnswer = (value) => {
        if (
            !currentQuestion ||
            isSubmitted ||
            submitting ||
            secondsRemaining <= 0
        ) {
            return;
        }

        setAnswers((previous) => ({
            ...previous,
            [currentQuestion.id]: value,
        }));
    };

    const toggleMultipleAnswer = (value) => {
        if (
            !currentQuestion ||
            isSubmitted ||
            submitting ||
            secondsRemaining <= 0
        ) {
            return;
        }

        setAnswers((previous) => {
            const existing = Array.isArray(
                previous[currentQuestion.id]
            )
                ? previous[currentQuestion.id].map(String)
                : [];

            const selectedValue = String(value);
            const isSelected = existing.includes(selectedValue);

            const nextValues = isSelected
                ? existing.filter((item) => item !== selectedValue)
                : [...existing, selectedValue];

            const maximum = Number(
                currentQuestion.max_selections || 0
            );

            if (
                !isSelected &&
                maximum > 0 &&
                nextValues.length > maximum
            ) {
                return previous;
            }

            return {
                ...previous,
                [currentQuestion.id]: nextValues,
            };
        });
    };

    const clearResponse = () => {
        if (
            !currentQuestion ||
            isSubmitted ||
            submitting ||
            secondsRemaining <= 0
        ) {
            return;
        }

        setAnswers((previous) => {
            const next = { ...previous };
            delete next[currentQuestion.id];
            return next;
        });
    };

    /* ---------------------------------------------------------------------- */
    /* Validate and submit                                                     */
    /* ---------------------------------------------------------------------- */

    const handleSubmit = async () => {
        if (submitting || isSubmitted) return;

        if (!attemptStarted) {
            setSubmitError("Please start the feedback before submitting.");
            setShowSubmit(true);
            return;
        }

        if (secondsRemaining <= 0) {
            await finishFeedback(true);
            return;
        }

        const currentAnswers = answersRef.current;

        const missingRequired = questions.find((question) => {
            if (!question.is_compulsory) return false;

            const answer = currentAnswers[question.id];

            if (question.question_type === "multiple_choice") {
                const selected = Array.isArray(answer)
                    ? answer.length
                    : 0;

                const minimum = Number(
                    question.min_selections || 0
                );

                const maximum = Number(
                    question.max_selections || 0
                );

                return (
                    selected < minimum ||
                    (maximum > 0 && selected > maximum)
                );
            }

            return !isAttended(question.id, currentAnswers);
        });

        if (missingRequired) {
            setSubmitError(
                `Please answer compulsory question ${missingRequired.serial} before submitting.`
            );
            setShowSubmit(true);
            return;
        }

        await finishFeedback(false);
    };

    /* ---------------------------------------------------------------------- */
    /* Loading screen                                                          */
    /* ---------------------------------------------------------------------- */

    if (!ready) {
        return (
            <div className="dashboard-main-body tf-page">
                <div className="text-center p-4">
                    <Icon
                        icon="solar:refresh-circle-outline"
                        width="20"
                        className="me-2"
                    />
                    Loading teacher feedback from server...
                </div>
            </div>
        );
    }

    /* ---------------------------------------------------------------------- */
    /* Main UI                                                                  */
    /* ---------------------------------------------------------------------- */

    return (
        <div className="dashboard-main-body tf-page">
            <style>{`
                .tf-page { color: #252b42; }
                .tf-header {
                    padding: 18px 20px;
                    margin-bottom: 20px;
                    border-radius: 12px;
                    color: #fff;
                    background: linear-gradient(120deg,#487fff,#7b9cff);
                    box-shadow: 0 5px 18px rgba(72,127,255,.16);
                }
                .tf-header-title {
                    font-size: 18px;
                    font-weight: 700;
                    margin: 0 0 14px;
                }
                .tf-header-meta {
                    display: grid;
                    grid-template-columns: minmax(0,1fr) minmax(0,1fr) auto;
                    gap: 12px;
                    align-items: stretch;
                }
                .tf-header-detail {
                    display: flex;
                    align-items: center;
                    gap: 10px;
                    min-width: 0;
                    padding: 11px 13px;
                    border-radius: 9px;
                    background: rgba(255,255,255,.15);
                }
                .tf-header-detail-label {
                    display: block;
                    font-size: 11px;
                    opacity: .82;
                    margin-bottom: 2px;
                }
                .tf-header-detail-value {
                    display: block;
                    font-size: 14px;
                    font-weight: 600;
                    overflow-wrap: anywhere;
                }
                .tf-timer {
                    min-width: 150px;
                    justify-content: center;
                    background: #fff;
                    color: #244ca8;
                }
                .tf-timer.warning { color: #d92d20; background: #fff1f0; }
                .tf-timer-value {
                    font-size: 20px;
                    font-weight: 800;
                    font-variant-numeric: tabular-nums;
                    letter-spacing: 1px;
                }
                .tf-layout {
                    display: grid;
                    grid-template-columns: minmax(0,1fr) 310px;
                    gap: 20px;
                    align-items: start;
                }
                .tf-main,.tf-sidebar { min-width: 0; }
                .tf-question-panel,.tf-teacher-card,
                .tf-palette-card,.tf-legend-card {
                    background: #fff;
                    border: 1px solid #edf0f5;
                    border-radius: 12px;
                    box-shadow: 0 3px 14px rgba(20,35,70,.04);
                }
                .tf-section-tabs {
                    display: flex;
                    flex-wrap: wrap;
                    gap: 8px;
                    margin-bottom: 16px;
                }
                .tf-section-tabs button {
                    border: 1px solid #e2e8f0;
                    background: #fff;
                    color: #526078;
                    border-radius: 8px;
                    padding: 9px 14px;
                    cursor: pointer;
                }
                .tf-section-tabs button.active {
                    background: #487fff;
                    color: #fff;
                    border-color: #487fff;
                }
                .tf-question-heading {
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    flex-wrap: wrap;
                    gap: 12px;
                    padding: 18px 22px;
                    border-bottom: 1px solid #edf0f5;
                    background: linear-gradient(180deg,#fbfcff,#fff);
                    border-radius: 12px 12px 0 0;
                }
                .tf-question-number {
                    display: inline-flex;
                    align-items: center;
                    gap: 9px;
                    color: #263654;
                    font-weight: 750;
                }
                .tf-question-badge {
                    display: inline-grid;
                    place-items: center;
                    width: 36px;
                    height: 36px;
                    border-radius: 10px;
                    color: #fff;
                    background: #487fff;
                }
                .tf-question-type {
                    display: inline-flex;
                    align-items: center;
                    gap: 6px;
                    border-radius: 999px;
                    padding: 6px 10px;
                    color: #53627a;
                    background: #f1f4f9;
                    font-size: 12px;
                    font-weight: 650;
                }
                .tf-question-content { padding: 26px 22px; min-height: 270px; }
                .tf-question-text {
                    font-size: 18px;
                    font-weight: 700;
                    line-height: 1.65;
                    color: #202b43;
                    white-space: pre-wrap;
                }
                .tf-question-description {
                    margin: 8px 0 0;
                    color: #778198;
                    font-size: 13px;
                    line-height: 1.6;
                }
                .tf-answer-label {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    margin-top: 24px;
                    margin-bottom: 11px;
                    color: #526078;
                    font-size: 13px;
                    font-weight: 700;
                }
                .tf-options {
                    display: grid;
                    grid-template-columns: minmax(0,1fr);
                    gap: 11px;
                    margin-top: 20px;
                }
                .tf-option {
                    display: flex;
                    align-items: center;
                    gap: 12px;
                    min-width: 0;
                    min-height: 54px;
                    padding: 13px 15px;
                    border: 1px solid #e3e8f1;
                    border-radius: 11px;
                    background: #fff;
                    color: #39465f;
                    cursor: pointer;
                    transition: border-color .18s,background .18s;
                }
                .tf-option:hover { border-color: #9db8ff; background: #fafbff; }
                .tf-option:has(input:checked) {
                    border-color: #487fff;
                    background: #f2f6ff;
                    color: #234ca7;
                }
                .tf-option input {
                    flex: 0 0 auto;
                    width: 17px;
                    height: 17px;
                    margin: 0;
                    accent-color: #487fff;
                }
                .tf-option-text { min-width: 0; font-size: 14px; line-height: 1.45; }
                .tf-text-wrap { margin-top: 22px; }
                .tf-text-answer {
                    width: 100%;
                    min-height: 150px;
                    padding: 15px 16px;
                    resize: vertical;
                    border: 1px solid #dfe5ef;
                    border-radius: 11px;
                    background: #fbfcff;
                    color: #26334d;
                    font-size: 14px;
                    line-height: 1.7;
                }
                .tf-text-answer:focus {
                    outline: none;
                    border-color: #487fff;
                    background: #fff;
                    box-shadow: 0 0 0 3px rgba(72,127,255,.12);
                }
                .tf-answer-footer {
                    display: flex;
                    justify-content: space-between;
                    gap: 10px;
                    flex-wrap: wrap;
                    margin-top: 8px;
                    color: #8993a7;
                    font-size: 12px;
                }
                .tf-no-options { margin-top: 18px; color: #dc3545; font-size: 14px; }
                .tf-bottom-actions {
                    display: flex;
                    flex-wrap: wrap;
                    gap: 9px;
                    padding: 16px 20px;
                    border-top: 1px solid #edf0f5;
                }
                .tf-bottom-actions button,.tf-modal-actions button {
                    border: 1px solid #dce2ec;
                    border-radius: 8px;
                    padding: 9px 13px;
                    background: #fff;
                    color: #44506a;
                    cursor: pointer;
                }
                .tf-bottom-actions button:disabled { opacity: .45; cursor: not-allowed; }
                .tf-bottom-actions .tf-submit-btn {
                    margin-left: auto;
                    background: #487fff;
                    color: #fff;
                    border-color: #487fff;
                }
                .tf-sidebar { display: grid; gap: 16px; }
                .tf-teacher-card { display: flex; gap: 13px; align-items: center; padding: 16px; }
                .tf-avatar {
                    width: 58px;
                    height: 58px;
                    flex: 0 0 58px;
                    border-radius: 50%;
                    overflow: hidden;
                    background: #eef3ff;
                    color: #487fff;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    font-size: 25px;
                }
                .tf-avatar img { width: 100%; height: 100%; object-fit: cover; }
                .tf-teacher-info {
                    min-width: 0;
                    display: flex;
                    flex-direction: column;
                    gap: 4px;
                    overflow-wrap: anywhere;
                }
                .tf-teacher-info strong { font-size: 14px; }
                .tf-teacher-info span { font-size: 12px; color: #7b8498; }
                .tf-card-heading {
                    padding: 15px 16px;
                    font-weight: 700;
                    border-bottom: 1px solid #edf0f5;
                }
                .tf-palette {
                    display: grid;
                    grid-template-columns: repeat(5,minmax(0,1fr));
                    gap: 9px;
                    padding: 16px;
                    text-align: center;
                }
                .tf-palette-number {
                    height: 38px;
                    min-width: 0;
                    border: 0;
                    border-radius: 8px;
                    font-weight: 700;
                    cursor: pointer;
                }
                .tf-palette-number.attended { background: #d9f5e5; color: #16834a; }
                .tf-palette-number.not-attended { background: #ffe3e5; color: #c93440; }
                .tf-palette-number.selected { outline: 2px solid #487fff; outline-offset: 2px; }
                .tf-palette-summary { padding: 0 16px 16px; font-size: 12px; color: #737d91; }
                .tf-legend-row {
                    width: 100%;
                    display: flex;
                    align-items: center;
                    gap: 10px;
                    padding: 12px 16px;
                    border: 0;
                    background: #fff;
                    text-align: left;
                    cursor: pointer;
                    color: #4b556b;
                }
                .tf-legend-color { width: 13px; height: 13px; border-radius: 4px; flex-shrink: 0; }
                .tf-legend-color.attended { background: #36b875; }
                .tf-legend-color.not-attended { background: #ed6670; }
                .tf-total {
                    padding: 12px 16px;
                    border-top: 1px solid #edf0f5;
                    font-size: 13px;
                    font-weight: 700;
                }
                .tf-empty {
                    background: #fff;
                    border: 1px solid #edf0f5;
                    border-radius: 12px;
                    padding: 28px;
                    text-align: center;
                    color: #737d91;
                }
                .tf-overlay {
                    position: fixed;
                    inset: 0;
                    z-index: 1055;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    padding: 16px;
                    background: rgba(15,23,42,.65);
                    backdrop-filter: blur(4px);
                }
                .tf-modal {
                    width: 100%;
                    max-width: 850px;
                    max-height: calc(100vh - 32px);
                    display: flex;
                    flex-direction: column;
                    overflow: hidden;
                    border-radius: 16px;
                    background: #fff;
                    box-shadow: 0 20px 60px rgba(0,0,0,.2);
                }
                .tf-modal-scroll { min-height: 0; overflow-y: auto; }
                .tf-banner {
                    padding: 25px;
                    color: #fff;
                    background: linear-gradient(120deg,#487fff,#6b9aff 55%,#8bafff);
                }
                .tf-info {
                    display: flex;
                    align-items: center;
                    gap: 12px;
                    height: 100%;
                    padding: 15px;
                    border: 1px solid #edf0f5;
                    border-radius: 12px;
                }
                .tf-info-icon {
                    width: 44px;
                    height: 44px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    flex-shrink: 0;
                    border-radius: 10px;
                }
                .tf-step { display: flex; align-items: flex-start; gap: 14px; }
                .tf-step-number {
                    width: 40px;
                    height: 40px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    flex-shrink: 0;
                    border-radius: 50%;
                    background: #eef3ff;
                    color: #487fff;
                    font-weight: 600;
                }
                .tf-modal-footer {
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    gap: 12px;
                    padding: 16px 24px;
                    border-top: 1px solid #edf0f5;
                }
                .tf-confirm-modal {
                    width: 100%;
                    max-width: 430px;
                    background: #fff;
                    border-radius: 14px;
                    padding: 24px;
                    box-shadow: 0 20px 60px rgba(0,0,0,.2);
                }
                .tf-modal-actions {
                    display: flex;
                    justify-content: flex-end;
                    flex-wrap: wrap;
                    gap: 9px;
                    margin-top: 20px;
                }
                .tf-modal-actions .primary {
                    background: #487fff;
                    border-color: #487fff;
                    color: #fff;
                }
                @media(max-width: 992px) {
                    .tf-layout { grid-template-columns: minmax(0,1fr); }
                    .tf-sidebar { grid-template-columns: repeat(2,minmax(0,1fr)); }
                    .tf-teacher-card { grid-column: 1 / -1; }
                }
                @media(max-width: 700px) {
                    .tf-header-meta { grid-template-columns: minmax(0,1fr); }
                    .tf-timer { justify-content: flex-start; }
                    .tf-question-content { padding: 20px 16px; }
                    .tf-question-heading { padding: 15px 16px; }
                    .tf-question-text { font-size: 16px; }
                }
                @media(max-width: 576px) {
                    .tf-sidebar { grid-template-columns: minmax(0,1fr); }
                    .tf-bottom-actions { padding: 14px; }
                    .tf-bottom-actions .tf-submit-btn { margin-left: 0; }
                    .tf-banner { padding: 18px; }
                    .tf-modal-footer { flex-direction: column; align-items: stretch; padding: 16px; }
                    .tf-modal-footer button { width: 100%; }
                    .tf-modal { max-height: calc(100vh - 16px); }
                }
            `}</style>

            {/* Header */}
            <div className="tf-header">
                <h5 className="tf-header-title">
                    {feedback.feedback_name || "TEACHER FEEDBACK"}
                </h5>

                <div className="tf-header-meta">
                    <div className="tf-header-detail">
                        <Icon
                            icon="solar:book-2-bold-duotone"
                            width="27"
                        />
                        <div>
                            <span className="tf-header-detail-label">
                                Subject Details
                            </span>
                            <span className="tf-header-detail-value">
                                {feedback.subject_name ||
                                    feedback.assignment?.subject_name ||
                                    "Not specified"}
                            </span>
                        </div>
                    </div>

                    <div className="tf-header-detail">
                        <Icon
                            icon="solar:user-id-bold-duotone"
                            width="27"
                        />
                        <div>
                            <span className="tf-header-detail-label">
                                Teacher Name
                            </span>
                            <span className="tf-header-detail-value">
                                {feedback.teacher_name ||
                                    feedback.assignment?.teacher_name ||
                                    teacher.name ||
                                    teacher.teacher_name ||
                                    "Not specified"}
                            </span>
                        </div>
                    </div>

                    <div
                        className={`tf-header-detail tf-timer ${
                            secondsRemaining <= 300 ? "warning" : ""
                        }`}
                        aria-live="polite"
                    >
                        <Icon
                            icon="solar:stopwatch-bold-duotone"
                            width="29"
                        />
                        <div>
                            <span className="tf-header-detail-label">
                                Time Remaining
                            </span>
                            <span className="tf-timer-value">
                                {formatRemainingTime(secondsRemaining)}
                            </span>
                        </div>
                    </div>
                </div>

                {secondsRemaining === 0 &&
                    attemptStarted &&
                    !showInstructions &&
                    !isSubmitted && (
                        <div className="mt-2 small fw-semibold">
                            Time is over. Submitting feedback automatically...
                        </div>
                    )}
            </div>

            {/* Autosave indicator */}
            {attemptStarted && !isSubmitted && (
                <div className="d-flex align-items-center justify-content-end gap-2 mb-3 small text-secondary">
                    <Icon
                        icon={
                            isSaving
                                ? "solar:refresh-circle-outline"
                                : "solar:cloud-check-outline"
                        }
                        width="18"
                    />
                    {isSaving
                        ? "Saving responses..."
                        : "Responses autosave every 10 seconds"}
                </div>
            )}

            {/* Submission messages */}
            {isSubmitted && (
                <div className="alert alert-success" role="status">
                    <Icon
                        icon="solar:check-circle-bold"
                        width="20"
                        className="me-2"
                    />
                    Feedback submitted successfully. Your responses are now
                    locked.
                </div>
            )}

            {submitError && !showSubmit && !showInstructions && (
                <div className="alert alert-danger" role="alert">
                    {submitError}
                </div>
            )}

            {/* Questions */}
            {!questions.length ? (
                <div className="tf-empty">
                    {apiLoading
                        ? "Loading questions..."
                        : "No feedback questions are available."}
                </div>
            ) : (
                <div className="tf-layout">
                    <main className="tf-main">
                        {/* Section filters */}
                        {sections.length > 2 && (
                            <div className="tf-section-tabs">
                                {sections.map((section) => (
                                    <button
                                        type="button"
                                        key={section}
                                        className={
                                            activeSection === section
                                                ? "active"
                                                : ""
                                        }
                                        onClick={() => {
                                            setActiveSection(section);

                                            if (section !== "All Sections") {
                                                const index =
                                                    questions.findIndex(
                                                        (question) =>
                                                            question.section ===
                                                            section
                                                    );

                                                if (index >= 0) {
                                                    setCurrentIndex(index);
                                                }
                                            }
                                        }}
                                    >
                                        {section}
                                    </button>
                                ))}
                            </div>
                        )}

                        <section className="tf-question-panel">
                            <div className="tf-question-heading">
                                <div className="tf-question-number">
                                    <span className="tf-question-badge">
                                        {currentQuestion?.serial ||
                                            currentIndex + 1}
                                    </span>

                                    <span>
                                        Question{" "}
                                        {currentQuestion?.serial ||
                                            currentIndex + 1}{" "}
                                        <span className="text-secondary fw-normal">
                                            of {questions.length}
                                        </span>
                                    </span>
                                </div>

                                <span className="tf-question-type">
                                    {currentQuestion?.category_name ||
                                        currentQuestion?.section ||
                                        "General"}
                                </span>
                            </div>

                            <div className="tf-question-content">
                                <div className="tf-question-text">
                                    {currentQuestion?.text ||
                                        "Question text unavailable."}
                                </div>

                                {currentQuestion?.description && (
                                    <p className="tf-question-description">
                                        {currentQuestion.description}
                                    </p>
                                )}

                                {/* Text questions */}
                                {["text", "textarea"].includes(
                                    currentQuestion?.question_type
                                ) ? (
                                    <div className="tf-text-wrap">
                                        <label
                                            className="tf-answer-label"
                                            htmlFor={`teacher-feedback-answer-${currentQuestion.id}`}
                                        >
                                            <Icon
                                                icon="solar:pen-new-square-outline"
                                                width="18"
                                            />
                                            Your Response
                                        </label>

                                        <textarea
                                            id={`teacher-feedback-answer-${currentQuestion.id}`}
                                            className="tf-text-answer"
                                            rows={5}
                                            value={
                                                answers[currentQuestion.id] ??
                                                ""
                                            }
                                            onChange={(event) =>
                                                updateAnswer(event.target.value)
                                            }
                                            placeholder="Share your thoughts or suggestions here..."
                                            maxLength={2000}
                                            disabled={
                                                isSubmitted ||
                                                submitting ||
                                                secondsRemaining <= 0
                                            }
                                        />

                                        <div className="tf-answer-footer">
                                            <span>
                                                Write a clear and constructive
                                                response.
                                            </span>
                                            <span>
                                                {
                                                    String(
                                                        answers[
                                                            currentQuestion.id
                                                        ] ?? ""
                                                    ).length
                                                }
                                                /2000 characters
                                            </span>
                                        </div>
                                    </div>
                                ) : currentQuestion?.options?.length > 0 ? (
                                    <>
                                        <div className="tf-answer-label">
                                            <Icon
                                                icon={
                                                    currentQuestion.question_type ===
                                                    "multiple_choice"
                                                        ? "solar:checklist-minimalistic-outline"
                                                        : "solar:record-circle-outline"
                                                }
                                                width="18"
                                            />
                                            {currentQuestion.question_type ===
                                            "multiple_choice"
                                                ? "Select all that apply"
                                                : "Choose one answer"}
                                        </div>

                                        <div className="tf-options">
                                            {currentQuestion.options.map(
                                                (option, index) => {
                                                    const value =
                                                        typeof option ===
                                                        "object"
                                                            ? String(
                                                                  option.id ??
                                                                      option.option_id ??
                                                                      option.value ??
                                                                      index
                                                              )
                                                            : String(option);

                                                    const label =
                                                        typeof option ===
                                                        "object"
                                                            ? option.option_text ??
                                                              option.opt_text ??
                                                              option.option_name ??
                                                              option.label ??
                                                              option.value ??
                                                              `Option ${
                                                                  index + 1
                                                              }`
                                                            : option;
                                                    
                                                    const text =
                                                        typeof option ===
                                                        "object"
                                                            ?
                                                              option.text ??
                                                              `Option ${
                                                                  index + 1
                                                              }`
                                                            : option;

                                                    const isMultiple =
                                                        currentQuestion.question_type ===
                                                        "multiple_choice";

                                                    const currentAnswer =
                                                        answers[
                                                            currentQuestion.id
                                                        ];

                                                    const selected = isMultiple
                                                        ? Array.isArray(
                                                              currentAnswer
                                                          ) &&
                                                          currentAnswer
                                                              .map(String)
                                                              .includes(value)
                                                        : String(
                                                              currentAnswer ??
                                                                  ""
                                                          ) === value;

                                                    return (
                                                        <label
                                                            className="tf-option"
                                                            key={value}
                                                        >
                                                            <input
                                                                type={
                                                                    isMultiple
                                                                        ? "checkbox"
                                                                        : "radio"
                                                                }
                                                                name={`question-${currentQuestion.id}`}
                                                                value={value}
                                                                checked={
                                                                    selected
                                                                }
                                                                disabled={
                                                                    isSubmitted ||
                                                                    submitting ||
                                                                    secondsRemaining <=
                                                                        0
                                                                }
                                                                onChange={() =>
                                                                    isMultiple
                                                                        ? toggleMultipleAnswer(
                                                                              value
                                                                          )
                                                                        : updateAnswer(
                                                                              value
                                                                          )
                                                                }
                                                                className="form-check-input radius-4 border border-neutral-400"
                                                            />

                                                            <span className="tf-option-text">
                                                                {label} - {text}
                                                            </span>
                                                        </label>
                                                    );
                                                }
                                            )}
                                        </div>
                                    </>
                                ) : (
                                    <div className="tf-no-options">
                                        No options are configured for this
                                        question.
                                    </div>
                                )}

                                {currentQuestion?.is_compulsory && (
                                    <small className="text-danger d-block mt-3">
                                        * This question is compulsory.
                                    </small>
                                )}

                                {currentQuestion?.question_type ===
                                    "multiple_choice" && (
                                    <small className="text-secondary d-block mt-2">
                                        Select{" "}
                                        {currentQuestion.min_selections > 0
                                            ? `at least ${currentQuestion.min_selections}`
                                            : "any"}{" "}
                                        and up to{" "}
                                        {currentQuestion.max_selections ||
                                            "any number of"}{" "}
                                        option(s).
                                    </small>
                                )}
                            </div>

                            {/* Question controls */}
                            <div className="tf-bottom-actions">
                                <button
                                    type="button"
                                    onClick={clearResponse}
                                    disabled={
                                        isSubmitted ||
                                        submitting ||
                                        secondsRemaining <= 0
                                    }
                                >
                                    Clear Response
                                </button>

                                <button
                                    type="button"
                                    onClick={() =>
                                        goToQuestion(currentIndex - 1)
                                    }
                                    disabled={
                                        currentIndex === 0 ||
                                        isSubmitted ||
                                        submitting
                                    }
                                >
                                    Previous
                                </button>

                                <button
                                    type="button"
                                    onClick={() =>
                                        goToQuestion(currentIndex + 1)
                                    }
                                    disabled={
                                        currentIndex === questions.length - 1 ||
                                        isSubmitted ||
                                        submitting
                                    }
                                >
                                    Next
                                </button>

                                <button
                                    type="button"
                                    className="tf-submit-btn"
                                    disabled={
                                        isSubmitted ||
                                        submitting ||
                                        !attemptStarted
                                    }
                                    onClick={() => {
                                        setSubmitError("");
                                        setShowSubmit(true);
                                    }}
                                >
                                    Submit
                                </button>
                            </div>
                        </section>
                    </main>

                    {/* Sidebar */}
                    <aside className="tf-sidebar">
                        <div className="tf-teacher-card">
                            <div className="tf-avatar">
                                {teacher.photo || teacher.profile_photo ? (
                                    <img
                                        src={
                                            teacher.photo ||
                                            teacher.profile_photo
                                        }
                                        alt="Teacher"
                                    />
                                ) : (
                                    <Icon
                                        icon="solar:user-bold"
                                        width="28"
                                    />
                                )}
                            </div>

                            <div className="tf-teacher-info">
                                <strong>
                                    {teacher.name ||
                                        teacher.fullname ||
                                        teacher.teacher_name ||
                                        teacher.full_name ||
                                        feedback.teacher_name ||
                                        feedback.assignment?.teacher_name ||
                                        "Teacher"}
                                </strong>

                                <span>
                                    {teacher.employee_code ||
                                        teacher.employee_id ||
                                        teacher.staff_code ||
                                        ""}
                                </span>

                                <span>
                                    Feedback:{" "}
                                    {feedback.feedback_name ||
                                        "Teacher Feedback"}
                                </span>
                            </div>
                        </div>

                        <div className="tf-palette-card">
                            <div className="tf-card-heading">
                                Question Palette
                            </div>

                            <div className="tf-palette">
                                {visibleQuestions.map((question) => {
                                    const index = questions.findIndex(
                                        (item) => item.id === question.id
                                    );

                                    const attended = isAttended(question.id);

                                    return (
                                        <button
                                            key={question.id}
                                            type="button"
                                            title={`Question ${question.serial} - ${
                                                attended
                                                    ? "Attended"
                                                    : "Not Attended"
                                            }`}
                                            aria-label={`Question ${question.serial}, ${
                                                attended
                                                    ? "Attended"
                                                    : "Not Attended"
                                            }`}
                                            className={[
                                                "tf-palette-number",
                                                attended
                                                    ? "attended"
                                                    : "not-attended",
                                                index === currentIndex
                                                    ? "selected"
                                                    : "",
                                            ].join(" ")}
                                            onClick={() =>
                                                goToQuestion(index)
                                            }
                                        >
                                            {question.serial}
                                        </button>
                                    );
                                })}
                            </div>

                            <div className="tf-palette-summary">
                                {attendedCount} Attended / {notAttendedCount}{" "}
                                Not Attended
                            </div>
                        </div>

                        <div className="tf-legend-card">
                            <div className="tf-card-heading">Legend</div>

                            <button
                                type="button"
                                className="tf-legend-row"
                                onClick={() => {
                                    const index = questions.findIndex(
                                        (question) =>
                                            isAttended(question.id)
                                    );

                                    if (index >= 0) goToQuestion(index);
                                }}
                            >
                                <span className="tf-legend-color attended" />
                                <span>Attended: {attendedCount}</span>
                            </button>

                            <button
                                type="button"
                                className="tf-legend-row"
                                onClick={() => {
                                    const index = questions.findIndex(
                                        (question) =>
                                            !isAttended(question.id)
                                    );

                                    if (index >= 0) goToQuestion(index);
                                }}
                            >
                                <span className="tf-legend-color not-attended" />
                                <span>
                                    Not Attended: {notAttendedCount}
                                </span>
                            </button>

                            <div className="tf-total">
                                Total Questions: {questions.length}
                            </div>
                        </div>
                    </aside>
                </div>
            )}

            {/* ---------------------------------------------------------------- */}
            {/* Instructions popup                                              */}
            {/* ---------------------------------------------------------------- */}

            {showInstructions && (
                <div className="tf-overlay">
                    <div
                        className="tf-modal"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="tf-instructions-title"
                    >
                        <div className="d-flex align-items-center justify-content-between gap-3 px-4 py-3 border-bottom">
                            <h5
                                id="tf-instructions-title"
                                className="fw-semibold mb-0"
                            >
                                <Icon
                                    icon="solar:clipboard-list-bold-duotone"
                                    width="25"
                                    className="text-primary me-2"
                                />
                                Feedback Instructions
                            </h5>

                            <span className="badge bg-primary">
                                Teacher Feedback
                            </span>
                        </div>

                        <div className="tf-modal-scroll">
                            {submitError && (
                                <div
                                    className="alert alert-danger m-3 mb-0"
                                    role="alert"
                                >
                                    {submitError}
                                </div>
                            )}

                            <div className="tf-banner">
                                <div className="d-flex align-items-center gap-3">
                                    <div
                                        className="rounded-3 d-flex align-items-center justify-content-center flex-shrink-0"
                                        style={{
                                            width: 58,
                                            height: 58,
                                            background: "rgba(255,255,255,.2)",
                                        }}
                                    >
                                        <Icon
                                            icon="solar:clipboard-list-bold-duotone"
                                            width="36"
                                        />
                                    </div>

                                    <div>
                                        <h5 className="fw-semibold mb-2">
                                            {feedback.feedback_name ||
                                                "Teacher Feedback Form"}
                                        </h5>

                                        <p className="mb-0">
                                            {feedback.description ||
                                                "Please share your genuine feedback and suggestions."}
                                        </p>
                                    </div>
                                </div>
                            </div>

                            <div className="p-4">
                                <h6 className="fw-semibold mb-3">
                                    <Icon
                                        icon="solar:info-circle-outline"
                                        width="21"
                                        className="text-primary me-2"
                                    />
                                    Feedback Overview
                                </h6>

                                <div className="row g-3 mb-4">
                                    {[
                                        {
                                            title: "Subject",
                                            value:
                                                feedback.subject_name ||
                                                feedback.assignment
                                                    ?.subject_name ||
                                                "General Feedback",
                                            icon: "solar:book-2-outline",
                                            bg: "#eaf1ff",
                                            color: "#487fff",
                                        },
                                        {
                                            title: "Teacher",
                                            value:
                                                feedback.teacher_name ||
                                                teacher.name ||
                                                teacher.teacher_name ||
                                                "Not specified",
                                            icon: "solar:user-id-outline",
                                            bg: "#e8f9f0",
                                            color: "#16a765",
                                        },
                                        {
                                            title: "Available From",
                                            value: formatDate(
                                                feedback.start_at
                                            ),
                                            icon: "solar:calendar-outline",
                                            bg: "#fff4e5",
                                            color: "#f59e0b",
                                        },
                                        {
                                            title: "Submission Deadline",
                                            value: formatDate(feedback.end_at),
                                            icon: "solar:clock-circle-outline",
                                            bg: "#fff0f0",
                                            color: "#e74c3c",
                                        },
                                    ].map((item) => (
                                        <div
                                            className="col-12 col-md-6"
                                            key={item.title}
                                        >
                                            <div className="tf-info">
                                                <div
                                                    className="tf-info-icon"
                                                    style={{
                                                        background: item.bg,
                                                        color: item.color,
                                                    }}
                                                >
                                                    <Icon
                                                        icon={item.icon}
                                                        width="24"
                                                    />
                                                </div>

                                                <div>
                                                    <span className="text-secondary-light d-block small mb-1">
                                                        {item.title}
                                                    </span>

                                                    <h6 className="fw-semibold mb-0">
                                                        {item.value}
                                                    </h6>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>

                                <h6 className="fw-semibold mb-1">
                                    <Icon
                                        icon="solar:checklist-minimalistic-outline"
                                        width="22"
                                        className="text-primary me-2"
                                    />
                                    Instructions to Follow
                                </h6>

                                <p className="text-secondary-light small mb-4">
                                    Please read these guidelines before
                                    proceeding.
                                </p>

                                <div className="d-flex flex-column gap-4">
                                    {instructions.map((item, index) => (
                                        <div
                                            className="tf-step"
                                            key={item.title}
                                        >
                                            <div className="tf-step-number">
                                                {String(index + 1).padStart(
                                                    2,
                                                    "0"
                                                )}
                                            </div>

                                            <div className="flex-grow-1">
                                                <h6 className="fw-semibold mb-1">
                                                    {item.title}
                                                </h6>

                                                <p className="text-secondary-light mb-0">
                                                    {item.description}
                                                </p>
                                            </div>

                                            <Icon
                                                icon={item.icon}
                                                width="22"
                                                className="text-primary mt-1"
                                            />
                                        </div>
                                    ))}
                                </div>

                                <div
                                    className="d-flex align-items-start gap-3 p-3 mt-4 rounded-3"
                                    style={{
                                        background: "#fff8e8",
                                        border: "1px solid #ffe6ad",
                                        color: "#805b00",
                                    }}
                                >
                                    <Icon
                                        icon="solar:danger-triangle-outline"
                                        width="25"
                                        className="flex-shrink-0"
                                    />

                                    <div>
                                        <h6 className="fw-semibold mb-1">
                                            Important Notice
                                        </h6>

                                        <p className="mb-0">
                                            Complete your feedback before the
                                            deadline. Submitted responses may
                                            not be editable.
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="tf-modal-footer">
                            <span className="text-secondary-light small">
                                <Icon
                                    icon="solar:shield-check-outline"
                                    width="20"
                                    className="text-success me-2"
                                />
                                Please provide thoughtful and honest feedback.
                            </span>

                            <button
                                type="button"
                                className="btn btn-primary d-inline-flex align-items-center justify-content-center gap-2 px-4 py-3"
                                onClick={handleProceed}
                                disabled={apiLoading}
                            >
                                {apiLoading ? "Starting..." : "Proceed to Feedback"}

                                {!apiLoading && (
                                    <Icon
                                        icon="solar:arrow-right-outline"
                                        width="20"
                                    />
                                )}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* ---------------------------------------------------------------- */}
            {/* Submission confirmation popup                                   */}
            {/* ---------------------------------------------------------------- */}

            {showSubmit && (
                <div className="tf-overlay">
                    <div
                        className="tf-confirm-modal"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="tf-submit-title"
                    >
                        <h5
                            id="tf-submit-title"
                            className="fw-semibold mb-3"
                        >
                            Submit Teacher Feedback
                        </h5>

                        <p>
                            Attended: <strong>{attendedCount}</strong>
                            <br />
                            Not Attended: <strong>{notAttendedCount}</strong>
                        </p>

                        <p>
                            Are you sure you want to submit your feedback?
                        </p>

                        {submitError && (
                            <div
                                className="alert alert-danger py-2"
                                role="alert"
                            >
                                {submitError}
                            </div>
                        )}

                        <div className="tf-modal-actions">
                            <button
                                type="button"
                                onClick={() => {
                                    setShowSubmit(false);
                                    setSubmitError("");
                                }}
                                disabled={submitting}
                            >
                                Cancel
                            </button>

                            <button
                                type="button"
                                className="primary"
                                onClick={handleSubmit}
                                disabled={submitting || isSubmitted}
                            >
                                {submitting
                                    ? "Submitting..."
                                    : "Confirm Submit"}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default TeacherFeedbackStart;
