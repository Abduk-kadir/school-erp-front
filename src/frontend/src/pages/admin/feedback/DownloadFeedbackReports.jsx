import React, { useCallback, useEffect, useRef, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";

import AlertMessage from "../../../components/form/AlertMessage";

import { getFeedbackForms } from "../../../api/feedbackQuestionAssignment.js";

import {
    getTeachers,
    getClasses,
} from "../../../api/dropdownApi";

import {
    getDivisionsByClass,
    getSubjectsByClass,
} from "../../../api/dependentDropdownApi";

import { 
    downloadFeedbackReport,
    downloadStudentFeedbackReport,
    downloadGraphicalFeedbackReport,
 } from "../../../api/feedbackReport.js";

const DEFAULT_FORM = {
    form_id: "",
    class_id: "",
    division_id: "",
    subject_id: "",
    teacher_id: "",
};

const unwrapResponse = (response) => {
    let result = response?.data ?? response;

    while (
        result &&
        !Array.isArray(result) &&
        result.data &&
        !Array.isArray(result.data) &&
        typeof result.data === "object" &&
        !("total" in result) &&
        !("totalPages" in result)
    ) {
        result = result.data;
    }

    return result;
};

const getRows = (response) => {
    const result = unwrapResponse(response);

    if (Array.isArray(result)) return result;
    if (Array.isArray(result?.data)) return result.data;
    if (Array.isArray(result?.rows)) return result.rows;

    return [];
};

const getErrorMessage = (error, fallback) => {
    const status = error?.response?.status;

    if (status === 401) {
        return "Your session may have expired. Please check your login and try again.";
    }

    if (status === 403) {
        return "You do not have permission to access this report.";
    }

    return (
        error?.response?.data?.message ||
        error?.message ||
        fallback
    );
};

const getClassName = (item) =>
    item?.class_name || item?.class || item?.name || `Class #${item.id}`;

const getDivisionName = (item) =>
    item?.division_name ||
    item?.division ||
    item?.name ||
    `Division #${item.id}`;

const getSubjectName = (item) =>
    item?.subject_name || item?.name || `Subject #${item.id}`;

const getTeacherName = (item) =>
    item?.teacher_name ||
    item?.name ||
    item?.full_name ||
    `Teacher #${item.id}`;

const normalizeFeedbackType = (form) => {
    const value = String(
        form?.feedback_for ??
            form?.target_type ??
            form?.audience_type ??
            form?.form_type ??
            form?.feedback_type ??
            ""
    )
        .trim()
        .toLowerCase()
        .replace(/[\s-]+/g, "_");

    if (value.includes("parent")) return "parent";
    if (value.includes("teacher")) return "teacher";
    if (value.includes("student")) return "student";

    return value;
};

const isTeacherAudience = (form) =>
    normalizeFeedbackType(form) === "teacher";

const isTeacherRequiredForForm = (form) => {
    const type = normalizeFeedbackType(form);
    return type === "student";
};

const areClassFiltersRequired = (form) => {
    const type = normalizeFeedbackType(form);

    // For Teacher feedback, all academic filters are optional.
    return type !== "teacher";
};

const getFilenameFromResponse = (response, fallback) => {
    const disposition = response?.headers?.["content-disposition"];

    if (disposition) {
        const match = disposition.match(
            /filename\*?=(?:UTF-8''|")?([^";\n]+)/
        );

        if (match?.[1]) {
            try {
                return decodeURIComponent(match[1].replace(/"$/, ""));
            } catch {
                return match[1].replace(/"$/, "");
            }
        }
    }

    return fallback;
};

const downloadBlob = (blob, filename) => {
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = filename;

    document.body.appendChild(link);
    link.click();
    link.remove();

    window.setTimeout(() => {
        window.URL.revokeObjectURL(url);
    }, 1000);
};

const DownloadFeedbackReports = () => {
    const {
        control,
        handleSubmit,
        reset,
        setValue,
        formState: { errors },
    } = useForm({
        defaultValues: DEFAULT_FORM,
        mode: "onChange",
    });

    const formId = useWatch({ control, name: "form_id" });
    const classId = useWatch({ control, name: "class_id" });
    const divisionId = useWatch({ control, name: "division_id" });
    const subjectId = useWatch({ control, name: "subject_id" });
    const teacherId = useWatch({ control, name: "teacher_id" });

    const [forms, setForms] = useState([]);
    const [classes, setClasses] = useState([]);
    const [divisions, setDivisions] = useState([]);
    const [subjects, setSubjects] = useState([]);
    const [teachers, setTeachers] = useState([]);

    const [dropdownLoading, setDropdownLoading] = useState(true);
    const [classDropdownLoading, setClassDropdownLoading] = useState(false);
    const [downloading, setDownloading] = useState("");
    const [errorMessage, setErrorMessage] = useState("");
    const [successMessage, setSuccessMessage] = useState("");

    // Prevent duplicate requests from this mounted component.
    const initialLoadRef = useRef(false);

    // Ignore stale class-dependent requests.
    const classRequestRef = useRef(0);

    const selectedForm = forms.find(
        (item) => String(item.id) === String(formId)
    );

    const teacherAudience = isTeacherAudience(selectedForm);
    const teacherRequired = isTeacherRequiredForForm(selectedForm);
    const classFiltersRequired = areClassFiltersRequired(selectedForm);

    const loadDropdowns = useCallback(async () => {
        if (initialLoadRef.current) return;

        initialLoadRef.current = true;
        setDropdownLoading(true);
        setErrorMessage("");

        try {
            const formsResponse = await getFeedbackForms();

            if (unwrapResponse(formsResponse)?.success === false) {
                throw new Error(
                    unwrapResponse(formsResponse)?.message ||
                    "Failed to load feedback forms."
                );
            }

            setForms(getRows(formsResponse));

            const classesResponse = await getClasses();

            if (unwrapResponse(classesResponse)?.success === false) {
                throw new Error(
                    unwrapResponse(classesResponse)?.message ||
                    "Failed to load classes."
                );
            }

            setClasses(getRows(classesResponse));

            const teachersResponse = await getTeachers();

            if (unwrapResponse(teachersResponse)?.success === false) {
                throw new Error(
                    unwrapResponse(teachersResponse)?.message ||
                    "Failed to load teachers."
                );
            }

            setTeachers(getRows(teachersResponse));
        } catch (error) {
            initialLoadRef.current = false;

            setErrorMessage(
                getErrorMessage(error, "Failed to load report filters.")
            );
        } finally {
            setDropdownLoading(false);
        }
    }, []);

    useEffect(() => {
        loadDropdowns();

        return () => {
            // Invalidate outstanding class requests on unmount.
            classRequestRef.current += 1;
        };
    }, [loadDropdowns]);

    useEffect(() => {
        const requestId = ++classRequestRef.current;

        setDivisions([]);
        setSubjects([]);

        if (!classId) {
            setClassDropdownLoading(false);
            return;
        }

        let cancelled = false;

        const loadClassDependencies = async () => {
            setClassDropdownLoading(true);

            try {
                const [
                    divisionResponse,
                    subjectResponse,
                ] = await Promise.all([
                    getDivisionsByClass(classId),
                    getSubjectsByClass(classId),
                ]);

                if (
                    cancelled ||
                    requestId !== classRequestRef.current
                ) {
                    return;
                }

                const divisionResult = unwrapResponse(divisionResponse);
                const subjectResult = unwrapResponse(subjectResponse);

                if (
                    divisionResult?.success === false ||
                    subjectResult?.success === false
                ) {
                    throw new Error(
                        divisionResult?.message ||
                            subjectResult?.message ||
                            "Failed to load class dropdowns."
                    );
                }

                setDivisions(getRows(divisionResponse));
                setSubjects(getRows(subjectResponse));
            } catch (error) {
                if (
                    !cancelled &&
                    requestId === classRequestRef.current
                ) {
                    setErrorMessage(
                        getErrorMessage(
                            error,
                            "Failed to load divisions and subjects."
                        )
                    );
                }
            } finally {
                if (
                    !cancelled &&
                    requestId === classRequestRef.current
                ) {
                    setClassDropdownLoading(false);
                }
            }
        };

        loadClassDependencies();

        return () => {
            cancelled = true;
        };
    }, [classId]);

    useEffect(() => {
        // if (!teacherRequired && teacherId) {
        //     setValue("teacher_id", "");
        // }
    }, [teacherRequired, teacherId, setValue]);

    const onClassChange = (value, onChange) => {
        onChange(value);

        setValue("division_id", "");
        setValue("subject_id", "");

        setDivisions([]);
        setSubjects([]);
        setErrorMessage("");
        setSuccessMessage("");
    };

    const onFormChange = (value, onChange) => {
        onChange(value);
        setValue("teacher_id", "");
        setErrorMessage("");
        setSuccessMessage("");
    };

    
    const onSubmit = async (values, reportType) => {
        setErrorMessage("");
        setSuccessMessage("");

        const form = forms.find(
            (item) => String(item.id) === String(values.form_id)
        );

        if (!form) {
            setErrorMessage("Please select a feedback form.");
            return;
        }

        const type = normalizeFeedbackType(form);
        const isTeacherForm = type === "teacher";
        const requiresClassFilters = type !== "teacher";
        const requiresTeacher = type === "student";

        if (requiresClassFilters && !values.class_id) {
            setErrorMessage("Please select a class.");
            return;
        }

        if (requiresClassFilters && !values.division_id) {
            setErrorMessage("Please select a division.");
            return;
        }

        if (requiresTeacher && !values.teacher_id) {
            setErrorMessage("Please select a teacher for this feedback form.");
            return;
        }

        const payload = {
            form_id: Number(values.form_id),

            // Teacher feedback can include all classes and divisions.
            class_id: values.class_id
                ? String(values.class_id)
                : "",

            division_id: values.division_id
                ? String(values.division_id)
                : "",

            // Blank means all subjects.
            subject_id: values.subject_id
                ? String(values.subject_id)
                : "",

            // Blank means all teachers when the teacher filter is optional.
            teacher_id: values.teacher_id
                ? String(values.teacher_id)
                : "",
        };

        const reportApis = {
            general: {
                api: downloadFeedbackReport,
                filename: "feedback-report",
            },
            student: {
                api: downloadStudentFeedbackReport,
                filename: "student-feedback-report",
            },
            graphical: {
                api: downloadGraphicalFeedbackReport,
                filename: "graphical-feedback-report",
            },
        };

        const selectedReport = reportApis[reportType];

        if (!selectedReport) {
            setErrorMessage("Invalid feedback report type.");
            return;
        }

        setDownloading(reportType);

        try {
            const response = await selectedReport.api(payload);

            const blob =
                response.data instanceof Blob
                    ? response.data
                    : new Blob([response.data]);

            if (
                blob.type.includes("application/json") ||
                blob.type.includes("text/html")
            ) {
                const responseText = await blob.text();
                let message = "Failed to generate feedback report.";

                try {
                    const errorData = JSON.parse(responseText);
                    message = errorData.message || message;
                } catch {
                    if (blob.type.includes("text/html")) {
                        message =
                            "The server returned HTML instead of a PDF. Check your session and API endpoint.";
                    }
                }

                throw new Error(message);
            }

            if (!blob.size) {
                throw new Error("The report is empty.");
            }

            const filename = getFilenameFromResponse(
                response,
                `${selectedReport.filename}-${Date.now()}.pdf`
            );

            downloadBlob(blob, filename);

            const messages = {
                general: "Feedback report downloaded successfully.",
                student: "Student feedback report downloaded successfully.",
                graphical: "Graphical feedback report downloaded successfully.",
            };

            setSuccessMessage(messages[reportType]);
        } catch (error) {
            setErrorMessage(
                getErrorMessage(
                    error,
                    "Failed to download feedback report."
                )
            );
        } finally {
            setDownloading("");
        }
    };


    const handleDownload = (reportType) => {
        handleSubmit((values) => onSubmit(values, reportType))();
    };

    const handleReset = () => {
        classRequestRef.current += 1;

        reset(DEFAULT_FORM);
        setDivisions([]);
        setSubjects([]);
        setClassDropdownLoading(false);
        setErrorMessage("");
        setSuccessMessage("");
    };

    const handleRetry = () => {
        initialLoadRef.current = false;
        loadDropdowns();
    };

    const canDownload =
        Boolean(formId) &&
        (!classFiltersRequired ||
            (Boolean(classId) && Boolean(divisionId))) &&
        (!teacherRequired || Boolean(teacherId)) &&
        !dropdownLoading &&
        !classDropdownLoading &&
        !downloading;

    return (
        <div className="container-fluid py-4 feedback-report-page">
            <style>{`
                .feedback-report-page {
                    color: #243047;
                }

                .feedback-report-card {
                    background: #fff;
                    border: 1px solid #e7ebf2;
                    border-radius: 12px;
                    box-shadow: 0 3px 14px rgba(31,45,61,.04);
                }

                .feedback-report-header {
                    padding: 20px 24px;
                    border-bottom: 1px solid #edf0f5;
                }

                .feedback-report-body {
                    padding: 24px;
                }

                .feedback-report-label {
                    display: block;
                    font-size: 13px;
                    font-weight: 600;
                    color: #3d4b61;
                    margin-bottom: 7px;
                }

                .feedback-report-required {
                    color: #dc3545;
                }

                .feedback-report-select {
                    min-height: 42px;
                    border: 1px solid #dfe5ee;
                    border-radius: 7px;
                    font-size: 13px;
                }

                .feedback-report-hint {
                    font-size: 12px;
                    color: #78849a;
                    margin-top: 6px;
                }

                .feedback-report-summary {
                    background: #f7f9fc;
                    border: 1px solid #e8edf4;
                    border-radius: 9px;
                    padding: 16px;
                }
            `}</style>

            <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
                <div>
                    <h5 className="mb-1 fw-bold">
                        Download Feedback Reports
                    </h5>
                    <div className="text-muted small">
                        Select the feedback form and academic filters to
                        generate a report.
                    </div>
                </div>

                <div className="d-flex gap-2">
                    {errorMessage && (
                        <button
                            type="button"
                            className="btn btn-outline-primary"
                            onClick={handleRetry}
                            disabled={dropdownLoading || Boolean(downloading)}
                        >
                            <i className="fa fa-refresh me-2" />
                            Retry Loading
                        </button>
                    )}

                    <button
                        type="button"
                        className="btn btn-outline-secondary"
                        onClick={handleReset}
                        disabled={Boolean(downloading)}
                    >
                        <i className="fa fa-refresh me-2" />
                        Reset Filters
                    </button>
                </div>
            </div>

            <AlertMessage
                type="danger"
                message={errorMessage}
                onClose={() => setErrorMessage("")}
            />

            <AlertMessage
                type="success"
                message={successMessage}
                onClose={() => setSuccessMessage("")}
            />

            <div className="feedback-report-card">
                <div className="feedback-report-header">
                    <h6 className="fw-bold mb-1">
                        <i className="fa fa-filter text-primary me-2" />
                        Report Filters
                    </h6>

                    <div className="text-muted small">
                        Fields marked with * are mandatory.
                    </div>
                </div>

                <div className="feedback-report-body">
                    {(dropdownLoading || classDropdownLoading) && (
                        <div className="text-muted small mb-3">
                            <span className="spinner-border spinner-border-sm me-2" />
                            Loading report filters...
                        </div>
                    )}

                    <form
                        onSubmit={(event) => {
                            event.preventDefault();
                        }}
                    >
                        <div className="row">
                            <div className="col-md-6 mb-4">
                                <Controller
                                    name="form_id"
                                    control={control}
                                    rules={{
                                        required: "Please select a feedback form.",
                                    }}
                                    render={({ field }) => (
                                        <>
                                            <label className="feedback-report-label">
                                                Feedback Form
                                                <span className="feedback-report-required"> *</span>
                                            </label>

                                            <select
                                                {...field}
                                                className={`form-select feedback-report-select ${
                                                    errors.form_id ? "is-invalid" : ""
                                                }`}
                                                disabled={dropdownLoading || Boolean(downloading)}
                                                onChange={(event) =>
                                                    onFormChange(
                                                        event.target.value,
                                                        field.onChange
                                                    )
                                                }
                                            >
                                                <option value="">
                                                    Select Feedback Form
                                                </option>

                                                {forms.map((item) => (
                                                    <option
                                                        key={item.id}
                                                        value={String(item.id)}
                                                    >
                                                        {item.feedback_name ||
                                                            item.form_name ||
                                                            item.name ||
                                                            `Form #${item.id}`}
                                                    </option>
                                                ))}
                                            </select>

                                            {errors.form_id && (
                                                <div className="invalid-feedback">
                                                    {errors.form_id.message}
                                                </div>
                                            )}

                                            {selectedForm && (
                                                <div className="feedback-report-hint">
                                                    Audience:{" "}
                                                    {normalizeFeedbackType(selectedForm) ||
                                                        "Not specified"}
                                                </div>
                                            )}
                                        </>
                                    )}
                                />
                            </div>

                            <div className="col-md-6 mb-4">
                                <Controller
                                    name="class_id"
                                    control={control}
                                    rules={{
                                        validate: (value) =>
                                            !classFiltersRequired ||
                                            Boolean(value) ||
                                            "Please select a class.",
                                    }}
                                    render={({ field }) => (
                                        <>
                                            <label className="feedback-report-label">
                                                Class
                                                {classFiltersRequired && (
                                                    <span className="feedback-report-required"> *</span>
                                                )}
                                            </label>

                                            <select
                                                {...field}
                                                className={`form-select feedback-report-select ${
                                                    errors.class_id ? "is-invalid" : ""
                                                }`}
                                                disabled={dropdownLoading || Boolean(downloading)}
                                                onChange={(event) =>
                                                    onClassChange(
                                                        event.target.value,
                                                        field.onChange
                                                    )
                                                }
                                            >
                                                <option value="">
                                                    Select Class
                                                </option>

                                                {classes.map((item) => (
                                                    <option
                                                        key={item.id}
                                                        value={String(item.id)}
                                                    >
                                                        {getClassName(item)}
                                                    </option>
                                                ))}
                                            </select>

                                            {errors.class_id && (
                                                <div className="invalid-feedback">
                                                    {errors.class_id.message}
                                                </div>
                                            )}
                                        </>
                                    )}
                                />
                            </div>

                            <div className="col-md-6 mb-4">
                                <Controller
                                    name="division_id"
                                    control={control}
                                    rules={{
                                        validate: (value) =>
                                            !classFiltersRequired ||
                                            Boolean(value) ||
                                            "Please select a division.",
                                    }}
                                    render={({ field }) => (
                                        <>
                                            <label className="feedback-report-label">
                                                Division
                                                {classFiltersRequired && (
                                                    <span className="feedback-report-required"> *</span>
                                                )}
                                            </label>

                                            <select
                                                {...field}
                                                className={`form-select feedback-report-select ${
                                                    errors.division_id ? "is-invalid" : ""
                                                }`}
                                                disabled={
                                                    !classId ||
                                                    classDropdownLoading ||
                                                    Boolean(downloading)
                                                }
                                            >
                                                <option value="">
                                                    Select Division
                                                </option>

                                                {divisions.map((item) => (
                                                    <option
                                                        key={item.id}
                                                        value={String(item.id)}
                                                    >
                                                        {getDivisionName(item)}
                                                    </option>
                                                ))}
                                            </select>

                                            {errors.division_id && (
                                                <div className="invalid-feedback">
                                                    {errors.division_id.message}
                                                </div>
                                            )}

                                            {!classId && (
                                                <div className="feedback-report-hint">
                                                    Select a class first.
                                                </div>
                                            )}
                                        </>
                                    )}
                                />
                            </div>

                            <div className="col-md-6 mb-4">
                                <Controller
                                    name="subject_id"
                                    control={control}
                                    render={({ field }) => (
                                        <>
                                            <label className="feedback-report-label">
                                                Subject
                                            </label>

                                            <select
                                                {...field}
                                                className="form-select feedback-report-select"
                                                disabled={
                                                    !classId ||
                                                    classDropdownLoading ||
                                                    Boolean(downloading)
                                                }
                                            >
                                                <option value="">
                                                    All Subjects
                                                </option>

                                                {subjects.map((item) => (
                                                    <option
                                                        key={item.id}
                                                        value={String(item.id)}
                                                    >
                                                        {getSubjectName(item)}
                                                    </option>
                                                ))}
                                            </select>

                                            <div className="feedback-report-hint">
                                                Leave blank to include all subjects.
                                            </div>
                                        </>
                                    )}
                                />
                            </div>

                            <div className="col-md-6 mb-4">
                                <Controller
                                    name="teacher_id"
                                    control={control}
                                    rules={{
                                        validate: (value) =>
                                            !teacherRequired ||
                                            Boolean(value) ||
                                            "Please select a teacher for this feedback form.",
                                    }}
                                    render={({ field }) => (
                                        <>
                                            <label className="feedback-report-label">
                                                Teacher
                                                {teacherRequired && (
                                                    <span className="feedback-report-required"> *</span>
                                                )}
                                            </label>

                                            <select
                                                {...field}
                                                className={`form-select feedback-report-select ${
                                                    errors.teacher_id ? "is-invalid" : ""
                                                }`}
                                                disabled={
                                                    dropdownLoading ||
                                                    !formId ||
                                                    Boolean(downloading)
                                                }
                                            >
                                                <option value="">
                                                    {teacherRequired
                                                        ? "Select Teacher"
                                                        : "All Teachers"}
                                                </option>

                                                {teachers.map((item) => (
                                                    <option
                                                        key={item.id}
                                                        value={String(item.id)}
                                                    >
                                                        {getTeacherName(item)}
                                                    </option>
                                                ))}
                                            </select>

                                            {errors.teacher_id && (
                                                <div className="invalid-feedback">
                                                    {errors.teacher_id.message}
                                                </div>
                                            )}

                                            {!teacherRequired && (
                                                <div className="feedback-report-hint">
                                                    Teacher is optional for Parent / Teacher feedback.
                                                </div>
                                            )}
                                        </>
                                    )}
                                />
                            </div>
                        </div>

                        <div className="feedback-report-summary mb-4">
                            <div className="fw-semibold mb-2">
                                Selected Report Criteria
                            </div>

                            <div className="row g-3 small">
                                <div className="col-md-4">
                                    <span className="text-muted">Form:</span>{" "}
                                    {selectedForm?.feedback_name ||
                                        selectedForm?.form_name ||
                                        selectedForm?.name ||
                                        "Not Selected"}
                                </div>

                                <div className="col-md-4">
                                    <span className="text-muted">Class:</span>{" "}
                                    {classes.find(
                                        (item) => String(item.id) === String(classId)
                                    )
                                        ? getClassName(
                                              classes.find(
                                                  (item) => String(item.id) === String(classId)
                                              )
                                          )
                                        : "Not Selected"}
                                </div>

                                <div className="col-md-4">
                                    <span className="text-muted">Division:</span>{" "}
                                    {divisions.find(
                                        (item) => String(item.id) === String(divisionId)
                                    )
                                        ? getDivisionName(
                                              divisions.find(
                                                  (item) => String(item.id) === String(divisionId)
                                              )
                                          )
                                        : "Not Selected"}
                                </div>

                                <div className="col-md-4">
                                    <span className="text-muted">Subject:</span>{" "}
                                    {subjectId
                                        ? getSubjectName(
                                              subjects.find(
                                                  (item) => String(item.id) === String(subjectId)
                                              ) || { id: subjectId }
                                          )
                                        : "All Subjects"}
                                </div>

                                <div className="col-md-4">
                                    <span className="text-muted">Teacher:</span>{" "}
                                    {teacherId
                                        ? getTeacherName(
                                              teachers.find(
                                                  (item) => String(item.id) === String(teacherId)
                                              ) || { id: teacherId }
                                          )
                                        : "All Teachers"}
                                </div>
                            </div>
                        </div>

                        <div className="d-flex flex-wrap justify-content-end gap-2">
                            {/* General Feedback Report */}
                            <button
                                type="button"
                                className="btn btn-outline-danger"
                                disabled={!canDownload}
                                onClick={() => handleDownload("general")}
                            >
                                {downloading === "general" ? (
                                    <>
                                        <span className="spinner-border spinner-border-sm me-2" />
                                        Generating PDF...
                                    </>
                                ) : (
                                    <>
                                        <i className="fa fa-file-pdf-o me-2" />
                                        Download Feedback Report PDF
                                    </>
                                )}
                            </button>

                            {/* Student Feedback Report */}
                            <button
                                type="button"
                                className="btn btn-outline-primary"
                                disabled={!canDownload}
                                onClick={() => handleDownload("student")}
                            >
                                {downloading === "student" ? (
                                    <>
                                        <span className="spinner-border spinner-border-sm me-2" />
                                        Generating PDF...
                                    </>
                                ) : (
                                    <>
                                        <i className="fa fa-file-pdf-o me-2" />
                                        Download Student Feedback Report PDF
                                    </>
                                )}
                            </button>

                            {/* Graphical Feedback Report */}
                            <button
                                type="button"
                                className="btn btn-outline-success"
                                disabled={!canDownload}
                                onClick={() => handleDownload("graphical")}
                            >
                                {downloading === "graphical" ? (
                                    <>
                                        <span className="spinner-border spinner-border-sm me-2" />
                                        Generating PDF...
                                    </>
                                ) : (
                                    <>
                                        <i className="fa fa-file-pdf-o me-2" />
                                        Download Graphical Feedback Report PDF
                                    </>
                                )}
                            </button>
                        </div>

                    </form>
                </div>
            </div>
        </div>
    );
};

export default DownloadFeedbackReports;