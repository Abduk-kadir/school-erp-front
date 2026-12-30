
import React, { useCallback, useEffect, useState, useRef } from "react";
import { useForm, Controller } from "react-hook-form";

import $ from "jquery";
import select2 from "select2";
import "select2/dist/css/select2.min.css";

if (typeof window !== "undefined") {
    window.$ = window.jQuery = $;
}

if (typeof select2 === "function" && !$.fn.select2) {
    select2($);
}

import Modal from "../../../components/form/Modal";
import DataTable from "../../../components/form/ServerSideDataTable";
import AlertMessage from "../../../components/form/AlertMessage";

import {
    getQuestionAssignments,
    addQuestionAssignment,
    updateQuestionAssignment,
    deleteQuestionAssignment,
    getFeedbackForms,
    getFeedbackQuestions,
} from "../../../api/feedbackQuestionAssignment.js";

import { getTeachers, getClasses } from "../../../api/dropdownApi";

import {
    getDivisionsByClass,
    getSubjectsByClass,
} from "../../../api/dependentDropdownApi";

const DEFAULT_FORM = {
    form_id: "",
    class_id: "",
    division_ids: [],
    subject_id: "",
    teacher_id: "",
    question_ids: [],
    status: "active",
};

const unwrapResponse = (response) => {
    // Handle Axios responses and direct API responses.
    let result = response?.data ?? response;

    // Unwrap nested data only when pagination metadata
    // is not present on the current object.
    while (
        result &&
        !Array.isArray(result) &&
        result.data &&
        !Array.isArray(result.data) &&
        typeof result.data === "object" &&
        !("total" in result) &&
        !("totalPages" in result) &&
        !("count" in result)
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

const getPagination = (response, fallback = {}) => {
    const result = unwrapResponse(response) || {};
    const rows = getRows(result);

    const pagination =
        result.pagination ||
        result.meta ||
        result.paginator ||
        result;

    const size = Number(
        pagination.per_page ??
        pagination.perPage ??
        pagination.pageSize ??
        pagination.size ??
        fallback.size ??
        10
    ) || 10;

    const total = Number(
        pagination.total ??
        pagination.totalRecords ??
        pagination.total_records ??
        pagination.total_count ??
        pagination.recordsTotal ??
        pagination.count ??
        result.total ??
        result.totalRecords ??
        result.total_records ??
        rows.length
    );

    const page = Number(
        pagination.current_page ??
        pagination.currentPage ??
        pagination.page ??
        fallback.page ??
        1
    ) || 1;

    const totalPages = Number(
        pagination.last_page ??
        pagination.lastPage ??
        pagination.totalPages ??
        pagination.total_pages ??
        Math.ceil(total / size)
    );

    return {
        rows,
        total,
        page,
        size,
        totalPages,
    };
};

const getErrorMessage = (error, fallback) =>
    error?.response?.data?.message || error?.message || fallback;

const getQuestionText = (question) =>
    question.question_text ??
    question.question_name ??
    question.que_name ??
    question.question ??
    question.title ??
    `Question #${question.id}`;

const sortQuestionsByOrder = (questions = []) => {
    return [...questions].sort((a, b) => {
        const orderA = Number(a.order_by ?? Number.MAX_SAFE_INTEGER);
        const orderB = Number(b.order_by ?? Number.MAX_SAFE_INTEGER);

        return orderA - orderB || Number(a.id) - Number(b.id);
    });
};
// Use the same audience field in the backend controller.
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
const isClassDivisionRequiredForForm = (form) => {
    const type = normalizeFeedbackType(form);
    // Staff and Teacher feedback forms do not require class/division.
    return type !== "staff" && type !== "teacher";
};

const isTeacherRequiredForForm = (form) => {
    const type = normalizeFeedbackType(form);
    
    return type === "student" || type === "teacher";
};

const getQuestionIds = (value) => {
    const values = Array.isArray(value)
        ? value
        : typeof value === "string"
          ? value.split(",")
          : [];

    return [
        ...new Set(
            values.map((id) => String(id).trim()).filter(Boolean)
        ),
    ];
};

const getClassName = (item) =>
    item?.class_name || item?.class || item?.name || "-";

const getDivisionName = (item) =>
    item?.division || item?.division_name || item?.name || "-";

const getSubjectName = (item) =>
    item?.subject_name || item?.name || "-";

const getTeacherName = (item) =>
    item?.teacher_name || item?.name || item?.full_name || "-";


const DivisionSelect2 = ({
    value = [],
    options = [],
    onChange,
    disabled = false,
}) => {
    const selectRef = useRef(null);
    const onChangeRef = useRef(onChange);

    useEffect(() => {
        onChangeRef.current = onChange;
    }, [onChange]);

    useEffect(() => {
        const element = selectRef.current;
        if (!element) return;

        const $select = $(element);

        if (typeof $select.select2 !== "function") {
            console.error(
                "Select2 is not initialized. Check jQuery and Select2 imports."
            );
            return;
        }

        if (!$select.hasClass("select2-hidden-accessible")) {
            $select.select2({
                placeholder: "Search and select divisions",
                width: "100%",
                closeOnSelect: false,
                dropdownAutoWidth: true,
            });
        }

        const handleChange = () => {
            const selected = $select.val() || [];
            onChangeRef.current?.(selected.map(String));
        };

        $select.on("change.divisionSelect2", handleChange);

        return () => {
            $select.off(".divisionSelect2");

            if ($select.hasClass("select2-hidden-accessible")) {
                $select.select2("destroy");
            }
        };
    }, []);

    useEffect(() => {
        const element = selectRef.current;
        if (!element) return;

        const $select = $(element);
        const selectedIds = (Array.isArray(value) ? value : []).map(String);

        $select.prop("disabled", disabled);

        const fragment = document.createDocumentFragment();

        options.forEach((item) => {
            const id = String(item.id);
            const text =
                item.division ||
                item.division_name ||
                item.name ||
                `Division #${item.id}`;

            fragment.appendChild(
                new Option(text, id, false, selectedIds.includes(id))
            );
        });

        element.replaceChildren(fragment);

        $select.val(
            selectedIds.filter((id) =>
                options.some((item) => String(item.id) === id)
            )
        );

        if (typeof $select.select2 === "function") {
            $select.trigger("change.select2");
        }
    }, [options, value, disabled]);

    return (
        <select
            ref={selectRef}
            multiple
            className="form-select"
            style={{ width: "100%" }}
            disabled={disabled}
        />
    );
};

const getQuestionId = (question) =>
    String(
        question?.id ??
        question?.question_id ??
        question?.que_id ??
        ""
    );

const getAssignedQuestions = (assignment, questionsList = []) => {
    const questionIds = getQuestionIds(assignment?.question_ids);

    const assignedQuestions = questionIds.map((id) => {
        const question = questionsList.find(
            (item) => getQuestionId(item) === String(id)
        );

        return {
            id,
            question_text: question
                ? getQuestionText(question)
                : `Question #${id} — details unavailable in Question Master API`,
            question,
            order_by: question?.order_by ?? Number.MAX_SAFE_INTEGER,
        };
    });

    return assignedQuestions
        .sort((a, b) => {
            return (
                Number(a.order_by) - Number(b.order_by) ||
                Number(a.id) - Number(b.id)
            );
        })
        .map((item, index) => ({
            ...item,
            sr_no: index + 1,
        }));
};

const FeedbackQuestionAssignmentSetting = () => {
    const {
        control,
        handleSubmit,
        reset,
        watch,
        setValue,
    } = useForm({ defaultValues: DEFAULT_FORM });

    const selectedClassId = watch("class_id");
    const selectedDivisionIds = watch("division_ids") || [];
    const selectedQuestions = watch("question_ids") || [];
    const selectedFeedbackFormId = watch("form_id");

    const [assignments, setAssignments] = useState([]);

    const [forms, setForms] = useState([]);
    const [classes, setClasses] = useState([]);
    const [divisions, setDivisions] = useState([]);
    const [subjects, setSubjects] = useState([]);
    const [teachers, setTeachers] = useState([]);
    const [questions, setQuestions] = useState([]);

    const [showModal, setShowModal] = useState(false);
    const [editData, setEditData] = useState(null);
    const [errorMessage, setErrorMessage] = useState("");
    const [successMessage, setSuccessMessage] = useState("");
    const [loading, setLoading] = useState(false);
    const [dropdownLoading, setDropdownLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [deletingId, setDeletingId] = useState(null);
    const [total, setTotal] = useState(0);
    const [questionSearch, setQuestionSearch] = useState("");
    const [viewQuestionsAssignment, setViewQuestionsAssignment] = useState(null);

    const [tableParams, setTableParams] = useState({
        page: 1,
        size: 10,
        search: "",
        sortField: "id",
        sortOrder: "asc",
        filters: {},
    });

    const selectedFeedbackForm = forms.find(
        (form) => String(form.id) === String(selectedFeedbackFormId)
    );

    const teacherRequired = isTeacherRequiredForForm(
        selectedFeedbackForm
    );
    const classDivisionRequired = isClassDivisionRequiredForForm(selectedFeedbackForm);

    const fetchAssignments = useCallback(async (params) => {
        try {
            setLoading(true);
            setErrorMessage("");

            const response = await getQuestionAssignments({
                page: params.page,
                size: params.size,
                search: params.search || "",
                sortField: params.sortField || "id",
                sortOrder: params.sortOrder || "asc",
                filters: JSON.stringify(params.filters || {}),
            });

            const result = unwrapResponse(response);

            if (result?.success === false) {
                throw new Error(
                    result.message || "Failed to load assignments."
                );
            }

            const pagination = getPagination(response, params);

            console.log("Question assignment pagination:", {
                rowsReceived: pagination.rows.length,
                total: pagination.total,
                page: pagination.page,
                size: pagination.size,
                totalPages: pagination.totalPages,
                response: result,
            });

            setAssignments(pagination.rows);
            setTotal(pagination.total);

            setTableParams((previous) => {
                const nextPage = Math.min(
                    pagination.page,
                    Math.max(1, pagination.totalPages)
                );

                if (
                    previous.page === nextPage &&
                    previous.size === pagination.size
                ) {
                    return previous;
                }

                return {
                    ...previous,
                    page: nextPage,
                    size: pagination.size,
                };
            });
        } catch (error) {
            console.error("Fetch assignments:", error);

            setAssignments([]);
            setTotal(0);

            setErrorMessage(
                getErrorMessage(
                    error,
                    "Failed to load question assignments."
                )
            );
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchAssignments(tableParams);
    }, [fetchAssignments, tableParams]);

    useEffect(() => {
        let cancelled = false;

        const loadDropdowns = async () => {
            setDropdownLoading(true);
            setErrorMessage("");

            const request = async (name, apiCall) => {
                console.log(`[Feedback Settings] START: ${name}`);

                try {
                    const response = await apiCall();

                    console.log(`[Feedback Settings] SUCCESS: ${name}`, {
                        status: response?.status,
                        data: response?.data,
                    });

                    const result = unwrapResponse(response);

                    if (result?.success === false) {
                        throw new Error(
                            result.message || `${name} failed`
                        );
                    }

                    return response;
                } catch (error) {
                    console.error(`[Feedback Settings] FAILED: ${name}`, {
                        status: error?.response?.status,
                        response: error?.response?.data,
                        message: error?.message,
                    });

                    throw new Error(
                        `${name}: ${
                            error?.response?.data?.message ||
                            error?.message ||
                            "Request failed"
                        }`
                    );
                }
            };

            try {
                const formResponse = await request(
                    "Feedback Forms",
                    () => getFeedbackForms()
                );
                if (cancelled) return;
                setForms(getRows(formResponse));

                const classResponse = await request(
                    "Classes",
                    () => getClasses()
                );
                if (cancelled) return;
                setClasses(getRows(classResponse));

                const teacherResponse = await request(
                    "Teachers",
                    () => getTeachers()
                );
                if (cancelled) return;
                setTeachers(getRows(teacherResponse));

                const questionResponse = await request(
                    "Feedback Questions",
                    () => getFeedbackQuestions({
                        page: 1,
                        size: 500,
                    })
                );

                if (cancelled) return;

                const questionRows = getRows(questionResponse);

                setQuestions(sortQuestionsByOrder(questionRows));

            } catch (error) {
                if (!cancelled) {
                    setErrorMessage(
                        error?.message ||
                        "Failed to load feedback settings."
                    );
                }
            } finally {
                if (!cancelled) {
                    setDropdownLoading(false);
                }
            }
        };

        loadDropdowns();

        return () => {
            cancelled = true;
        };
    }, []);


    const fetchClassDependencies = useCallback(async (classId) => {
        if (!classId) {
            setDivisions([]);
            setSubjects([]);
            return;
        }

        const [divisionResponse, subjectResponse] = await Promise.all([
            getDivisionsByClass(classId),
            getSubjectsByClass(classId),
        ]);

        const divisionResult = unwrapResponse(divisionResponse);
        const subjectResult = unwrapResponse(subjectResponse);

        if (
            divisionResult?.success === false ||
            subjectResult?.success === false
        ) {
            throw new Error(
                divisionResult?.message ||
                subjectResult?.message ||
                "Failed to load class-related dropdowns."
            );
        }

        setDivisions(getRows(divisionResult));
        setSubjects(getRows(subjectResult));
    }, []);

    useEffect(() => {
        let cancelled = false;

        const loadDependencies = async () => {
            if (!selectedClassId) {
                setDivisions([]);
                setSubjects([]);
                return;
            }

            try {
                const [divisionResponse, subjectResponse] =
                    await Promise.all([
                        getDivisionsByClass(selectedClassId),
                        getSubjectsByClass(selectedClassId),
                    ]);

                if (cancelled) return;

                const divisionResult = unwrapResponse(divisionResponse);
                const subjectResult = unwrapResponse(subjectResponse);

                if (
                    divisionResult?.success === false ||
                    subjectResult?.success === false
                ) {
                    throw new Error(
                        divisionResult?.message ||
                        subjectResult?.message ||
                        "Failed to load class-related dropdowns."
                    );
                }

                setDivisions(getRows(divisionResult));
                setSubjects(getRows(subjectResult));
            } catch (error) {
                if (!cancelled) {
                    setDivisions([]);
                    setSubjects([]);
                    setErrorMessage(
                        getErrorMessage(
                            error,
                            "Failed to load class-related dropdowns."
                        )
                    );
                }
            }
        };

        loadDependencies();

        return () => {
            cancelled = true;
        };
    }, [selectedClassId]);

    const handleTableChange = useCallback((params) => {
        setTableParams((previous) => {
            const nextSize = Math.max(
                1,
                Math.min(500, Number(params.size ?? previous.size) || 10)
            );

            return {
                ...previous,
                ...params,
                page: Math.max(
                    1,
                    Number(params.page ?? previous.page) || 1
                ),
                size: nextSize,
                search: params.search ?? previous.search,
                sortField:
                    params.sortField || previous.sortField || "id",
                sortOrder:
                    params.sortOrder || previous.sortOrder || "asc",
                filters: params.filters ?? previous.filters,
            };
        });
    }, []);

    const handleAdd = () => {
        setEditData(null);
        reset(DEFAULT_FORM);
        setQuestionSearch("");
        setErrorMessage("");
        setSuccessMessage("");
        setShowModal(true);
    };

    const handleEdit = async (item) => {
        try {
            setErrorMessage("");
            setSuccessMessage("");

            await fetchClassDependencies(item.class_id);

            setEditData(item);

            reset({
                form_id: String(item.form_id ?? ""),
                class_id: String(item.class_id ?? ""),
                division_ids: item.division_id
                    ? [String(item.division_id)]
                    : [],
                subject_id: String(item.subject_id ?? ""),
                teacher_id: String(item.teacher_id ?? ""),
                question_ids: getQuestionIds(item.question_ids),
                status: item.status || "active",
            });

            setQuestionSearch("");
            setShowModal(true);
        } catch (error) {
            setErrorMessage(
                getErrorMessage(error, "Failed to load assignment details.")
            );
        }
    };

    const onSubmit = async (formData) => {
        try {
            setSaving(true);
            setErrorMessage("");
            setSuccessMessage("");

            const form = forms.find(
                (item) => String(item.id) === String(formData.form_id)
            );

            if (!form) {
                setErrorMessage("Please select a valid feedback form.");
                return;
            }

            if (classDivisionRequired && !formData.class_id) {
                setErrorMessage("Please select a class.");
                return;
            }

            const divisionIds = [
                ...new Set(
                    (formData.division_ids || [])
                        .map(String)
                        .map((id) => id.trim())
                        .filter(Boolean)
                ),
            ];

            if (classDivisionRequired && !divisionIds.length) {
                setErrorMessage("Please select at least one division.");
                return;
            }

            if (editData && divisionIds.length > 1) {
                setErrorMessage(
                    "Select at most one division when editing an assignment."
                );
                return;
            }

            if (
                isTeacherRequiredForForm(form) &&
                !formData.teacher_id
            ) {
                setErrorMessage(
                    "Please select a teacher for this feedback form."
                );
                return;
            }

            const questionIds = getQuestionIds(formData.question_ids);

            if (!questionIds.length) {
                setErrorMessage("Please select at least one question.");
                return;
            }

            const payload = {
                class_id: formData.class_id
                    ? String(formData.class_id)
                    : null,
                division_ids: divisionIds,
                // Keep the legacy single-division field available for compatibility.
                division_id: divisionIds.length ? divisionIds[0] : null,
                form_id: Number(formData.form_id),
                question_ids: questionIds.join(","),
                status: formData.status || "active",
                subject_id: formData.subject_id
                    ? String(formData.subject_id)
                    : null,
                teacher_id: formData.teacher_id
                    ? Number(formData.teacher_id)
                    : null,
            };

            if (editData) {
                // Update an existing assignment.
                const response = unwrapResponse(
                    await updateQuestionAssignment(editData.id, {
                        ...payload,
                        division_id: divisionIds[0],
                    })
                );

                if (response?.success === false) {
                    throw new Error(
                        response.message || "Failed to update assignment."
                    );
                }

                setSuccessMessage("Assignment updated successfully.");
            } else {
                // Create one assignment with all selected divisions.
                const response = unwrapResponse(
                    await addQuestionAssignment(payload)
                );

                if (response?.success === false) {
                    throw new Error(
                        response.message || "Failed to create assignment."
                    );
                }

                setSuccessMessage("Assignment created successfully.");
            }

            setShowModal(false);
            setEditData(null);
            reset(DEFAULT_FORM);
            setQuestionSearch("");

            setTableParams((previous) => ({
                ...previous,
                page: editData ? previous.page : 1,
            }));

        } catch (error) {
            console.error("Save question assignment:", error);

            setErrorMessage(
                getErrorMessage(error, "Failed to save assignment.")
            );
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (id) => {
        if (
            !window.confirm(
                "Are you sure you want to delete this question assignment?"
            )
        ) {
            return;
        }

        try {
            setDeletingId(id);
            setErrorMessage("");
            setSuccessMessage("");

            const response = unwrapResponse(
                await deleteQuestionAssignment(id)
            );

            if (response?.success === false) {
                throw new Error(
                    response.message || "Failed to delete assignment."
                );
            }

            setSuccessMessage("Assignment deleted successfully.");

            setTableParams((previous) => ({
                ...previous,
                page:
                    assignments.length === 1 && previous.page > 1
                        ? previous.page - 1
                        : previous.page,
            }));
        } catch (error) {
            setErrorMessage(
                getErrorMessage(error, "Failed to delete assignment.")
            );
        } finally {
            setDeletingId(null);
        }
    };

    const getFormName = (id) => {
        const item = forms.find(
            (form) => String(form.id) === String(id)
        );

        return (
            item?.feedback_name ||
            item?.form_name ||
            item?.name ||
            "-"
        );
    };

    const getQuestionNames = (value) =>
        getQuestionIds(value)
            .map((id) => {
                const question = questions.find(
                    (item) => String(item.id) === String(id)
                );

                return question
                    ? getQuestionText(question)
                    : `Question #${id}`;
            })
            .join(", ") || "-";

    const filteredQuestions = questions.filter((question) => {
        const search = questionSearch.trim().toLowerCase();

        return (
            !search ||
            getQuestionText(question).toLowerCase().includes(search) ||
            String(question.id).includes(search)
        );
    });

    return (
        <div className="container-fluid py-4 fqa-page">
            <style>{`
                .fqa-page { color: #243047; }
                .fqa-heading { font-weight: 700; letter-spacing: -.35px; }
                .fqa-subtitle, .fqa-muted { color: #78849a; font-size: 12px; }
                .fqa-panel {
                    background: #fff;
                    border: 1px solid #e7ebf2;
                    border-radius: 12px;
                    box-shadow: 0 3px 14px rgba(31,45,61,.035);
                }
                .fqa-panel-header {
                    padding: 16px 20px;
                    border-bottom: 1px solid #edf0f5;
                }
                .fqa-panel-body { padding: 20px; }
                .fqa-label {
                    font-size: 13px;
                    font-weight: 600;
                    margin-bottom: 7px;
                    color: #3d4b61;
                }
                .fqa-required { color: #dc3545; }
                .fqa-select, .fqa-search {
                    border-color: #dfe5ee;
                    border-radius: 7px;
                    font-size: 13px;
                }
                .fqa-select { min-height: 42px; }
                .fqa-select:focus, .fqa-search:focus {
                    border-color: #86b7fe;
                    box-shadow: 0 0 0 .2rem rgba(13,110,253,.10);
                }
                .fqa-question-list {
                    max-height: 350px;
                    overflow-y: auto;
                    padding: 2px;
                }
                .fqa-question-item {
                    display: flex;
                    align-items: flex-start;
                    gap: 10px;
                    border: 1px solid #e4e9f1;
                    border-radius: 8px;
                    padding: 12px;
                    height: 100%;
                    cursor: pointer;
                }
                .fqa-question-item:hover { border-color: #9ebef8; background: #f8faff; }
                .fqa-question-item.selected { border-color: #6ea0f7; background: #f1f6ff; }
                .fqa-question-text { font-size: 12px; line-height: 1.55; overflow-wrap: anywhere; }
                .fqa-question-id { color: #1769d2; font-weight: 700; margin-right: 5px; }
                .fqa-counter {
                    display: inline-flex;
                    align-items: center;
                    gap: 5px;
                    padding: 5px 9px;
                    border-radius: 6px;
                    background: #edf4ff;
                    color: #175cc0;
                    font-size: 12px;
                    font-weight: 600;
                }
                .fqa-section-title { font-size: 14px; font-weight: 700; margin-bottom: 3px; }
                .fqa-modal-footer { border-top: 1px solid #edf0f5; padding-top: 16px; }
            `}</style>

            <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
                <div className="d-flex align-items-center gap-2">
                    {/* <span
                        className="d-inline-flex align-items-center justify-content-center rounded-3 bg-primary text-white"
                        style={{ width: 42, height: 42 }}
                    >
                        <i className="fa fa-tasks" />
                    </span> */}
                    <div>
                        <h6 className="">
                            Question Assignment Settings
                        </h6>
                        <div className="fqa-subtitle">
                            Assign feedback questions by class, division, subject and teacher.
                        </div>
                    </div>
                </div>

                <button
                    type="button"
                    className="btn btn-primary"
                    onClick={handleAdd}
                    disabled={dropdownLoading}
                >
                    <i className="fa fa-plus me-2" />
                    + Add Assignment
                </button>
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

            <div className="fqa-panel">
                <div className="fqa-panel-header d-flex justify-content-between align-items-center flex-wrap gap-2">
                    <div>
                        <div className="fqa-section-title">
                            Assignment Records
                        </div>
                        <div className="fqa-muted">
                            View and manage question assignments.
                        </div>
                    </div>
                    <span className="fqa-counter">
                        <i className="fa fa-list" /> {total} Records
                    </span>
                </div>

                <div className="fqa-panel-body">
                    {(loading || dropdownLoading) && (
                        <div className="text-muted small mb-3">
                            <span className="spinner-border spinner-border-sm me-2" />
                            Loading feedback settings...
                        </div>
                    )}

                    <DataTable
                        title="Question Assignment Settings"
                        columns={[
                            { label: "Sr. No.", field: "sr_no" },
                            {
                                label: "Feedback Form",
                                field: "feedback_form_name",
                                sortable: false,
                            },
                            { label: "Class / Division", field: "class_division" },
                            { label: "Subject", field: "subject_name" },
                            { label: "Teacher", field: "teacher_name" },
                            { label: "Questions", field: "questions" },
                            { label: "Actions", field: "action" },
                        ]}
                        data={assignments.map((item, index) => {
                            const classItem = classes.find(
                                (row) => String(row.id) === String(item.class_id)
                            );

                            const divisionItem = divisions.find(
                                (row) => String(row.id) === String(item.division_id)
                            );

                            const subjectItem = subjects.find(
                                (row) => String(row.id) === String(item.subject_id)
                            );

                            const teacherItem = teachers.find(
                                (row) => String(row.id) === String(item.teacher_id)
                            );

                            return {
                                id: item.id,

                                sr_no:
                                    (tableParams.page - 1) * tableParams.size +
                                    index + 1,

                                feedback_form_name:
                                    item.feedback_form_name ||
                                    getFormName(item.form_id),

                                class_division: (
                                    <div>
                                        <div className="fw-semibold small">
                                            {item.class_name || getClassName(classItem)}
                                        </div>
                                        <div className="text-muted small">
                                            {item.division_name ||
                                                getDivisionName(divisionItem) ||
                                                `Division #${item.division_id}`}
                                        </div>
                                    </div>
                                ),

                                subject_name:
                                    item.subject_name ||
                                    (item.subject_id
                                        ? getSubjectName(subjectItem)
                                        : "All Subjects"),

                                teacher_name:
                                    item.teacher_name ||
                                    (item.teacher_id
                                        ? getTeacherName(teacherItem)
                                        : "All Teachers"),

                                questions: (
                                    <div className="d-flex flex-column align-items-start gap-2">
                                        <span className="badge bg-light text-primary border">
                                            {getQuestionIds(item.question_ids).length} Questions
                                        </span>

                                        <button
                                            type="button"
                                            className="btn btn-sm btn-outline-info text-nowrap"
                                            onClick={() =>
                                                setViewQuestionsAssignment(item)
                                            }
                                        >
                                            <i className="fa fa-eye me-1" />
                                            View Question Details
                                        </button>
                                    </div>
                                ),

                                action: (
                                    <div className="d-flex gap-2">
                                        <button
                                            type="button"
                                            className="btn btn-sm btn-outline-primary"
                                            onClick={() => handleEdit(item)}
                                        >
                                            <i className="fa fa-edit me-1" />
                                            Edit
                                        </button>

                                        <button
                                            type="button"
                                            className="btn btn-sm btn-outline-danger"
                                            disabled={deletingId === item.id}
                                            onClick={() => handleDelete(item.id)}
                                        >
                                            {deletingId === item.id ? (
                                                <span className="spinner-border spinner-border-sm" />
                                            ) : (
                                                <>
                                                    <i className="fa fa-trash me-1" />
                                                    Delete
                                                </>
                                            )}
                                        </button>
                                    </div>
                                ),
                            };
                        })}
                        serverSide
                        total={total}
                        page={tableParams.page}
                        size={tableParams.size}
                        searchable
                        exportable={false}
                        rowsPerPageOptions={[10, 25, 50, 100, 500]}
                        onChange={handleTableChange}
                    />
                </div>
            </div>

            <Modal
                show={showModal}
                title={editData ? "Edit Question Assignment" : "Create Question Assignment"}
                onClose={() => {
                    if (!saving) setShowModal(false);
                }}
                classname="modal-xl"
                showBtn={false}
            >
                <form onSubmit={handleSubmit(onSubmit)}>
                    <div className="fqa-page">
                        <div className="fqa-section-title mb-3">
                            <i className="fa fa-sliders me-2 text-primary" />
                            Assignment Details
                        </div>

                        <div className="row">
                            <div className="col-md-6 mb-3">
                                <Controller
                                    name="form_id"
                                    control={control}
                                    rules={{ required: "Please select a feedback form." }}
                                    render={({ field, fieldState }) => (
                                        <>
                                            <label className="fqa-label">
                                                Feedback Form <span className="fqa-required">*</span>
                                            </label>
                                            <select
                                                {...field}
                                                className={`form-select fqa-select ${fieldState.error ? "is-invalid" : ""}`}
                                                disabled={dropdownLoading}
                                                onChange={(event) => {
                                                    field.onChange(event.target.value);
                                                    setValue("teacher_id", "", {
                                                        shouldDirty: true,
                                                        shouldValidate: true,
                                                    });
                                                }}
                                            >
                                                <option value="">Select Feedback Form</option>
                                                {forms.map((item) => (
                                                    <option key={item.id} value={String(item.id)}>
                                                        {item.feedback_name || item.form_name || item.name || `Form #${item.id}`}
                                                    </option>
                                                ))}
                                            </select>
                                            {fieldState.error && (
                                                <div className="invalid-feedback">{fieldState.error.message}</div>
                                            )}
                                            {selectedFeedbackForm && (
                                                <div className="fqa-muted mt-1">
                                                    Audience: {normalizeFeedbackType(selectedFeedbackForm) || "Not specified"}
                                                </div>
                                            )}
                                        </>
                                    )}
                                />
                            </div>

                            <div className="col-md-6 mb-3">
                                <Controller
                                    name="status"
                                    control={control}
                                    render={({ field }) => (
                                        <>
                                            <label className="fqa-label">Assignment Status</label>
                                            <select {...field} className="form-select fqa-select">
                                                <option value="active">Active</option>
                                                <option value="inactive">Inactive</option>
                                            </select>
                                        </>
                                    )}
                                />
                            </div>
                        </div>

                        <div className="fqa-panel mb-4">
                            <div className="fqa-panel-header">
                                <div className="fqa-section-title">
                                    <i className="fa fa-graduation-cap me-2 text-primary" />
                                    Academic Assignment
                                </div>
                                <div className="fqa-muted">
                                    {classDivisionRequired
                                        ? "Select a class and one or more divisions."
                                        : "Class and division are optional for Staff and Teacher feedback forms."}
                                </div>
                            </div>

                            <div className="fqa-panel-body">
                                <div className="row">
                                    <div className="col-md-6 mb-3">
                                        <Controller
                                            name="class_id"
                                            control={control}
                                            rules={{
                                                validate: (value) =>
                                                    !classDivisionRequired ||
                                                    Boolean(value) ||
                                                    "Please select a class.",
                                            }}
                                            render={({ field, fieldState }) => (
                                                <>
                                                    <label className="fqa-label">
                                                        Class
                                                        {classDivisionRequired && (
                                                            <span className="fqa-required"> *</span>
                                                        )}
                                                        {!classDivisionRequired && (
                                                            <span className="text-muted ms-1">(Optional)</span>
                                                        )}
                                                    </label>
                                                    <select
                                                        {...field}
                                                        className={`form-select fqa-select ${fieldState.error ? "is-invalid" : ""}`}
                                                        disabled={dropdownLoading}
                                                        onChange={(event) => {
                                                            field.onChange(event.target.value);
                                                            setValue("division_ids", [], {
                                                                shouldDirty: true,
                                                                shouldValidate: true,
                                                            });
                                                            setValue("subject_id", "");
                                                        }}
                                                    >
                                                        <option value="">Select Class</option>
                                                        {classes.map((item) => (
                                                            <option key={item.id} value={String(item.id)}>
                                                                {getClassName(item)}
                                                            </option>
                                                        ))}
                                                    </select>
                                                    {fieldState.error && (
                                                        <div className="invalid-feedback">{fieldState.error.message}</div>
                                                    )}
                                                </>
                                            )}
                                        />
                                    </div>

                                    <div className="col-md-6 mb-3">    
                                        <Controller
                                            name="division_ids"
                                            control={control}
                                            rules={{
                                                validate: (value) =>
                                                    !classDivisionRequired ||
                                                    (Array.isArray(value) && value.length > 0) ||
                                                    "Please select at least one division.",
                                            }}
                                            render={({ field, fieldState }) => (
                                                <>
                                                    <label className="fqa-label">
                                                        Divisions
                                                        {classDivisionRequired && (
                                                            <span className="fqa-required"> *</span>
                                                        )}
                                                        {!classDivisionRequired && (
                                                            <span className="text-muted ms-1">(Optional)</span>
                                                        )}
                                                    </label>

                                                    <DivisionSelect2
                                                        value={field.value || []}
                                                        options={divisions}
                                                        onChange={field.onChange}
                                                        disabled={!selectedClassId || dropdownLoading}
                                                    />

                                                    <div className="d-flex gap-2 mt-2">
                                                        <button
                                                            type="button"
                                                            className="btn btn-sm btn-outline-primary"
                                                            disabled={!divisions.length || dropdownLoading}
                                                            onClick={() =>
                                                                field.onChange(
                                                                    divisions.map((item) => String(item.id))
                                                                )
                                                            }
                                                        >
                                                            Select All
                                                        </button>

                                                        <button
                                                            type="button"
                                                            className="btn btn-sm btn-outline-secondary"
                                                            disabled={!selectedDivisionIds.length}
                                                            onClick={() => field.onChange([])}
                                                        >
                                                            Clear
                                                        </button>
                                                    </div>

                                                    <div className="fqa-muted mt-2">
                                                        {selectedDivisionIds.length} division(s) selected.
                                                        Each division gets a separate assignment record.
                                                    </div>

                                                    {fieldState.error && (
                                                        <div className="text-danger small mt-2">
                                                            {fieldState.error.message}
                                                        </div>
                                                    )}
                                                </>
                                            )}
                                        />

                                    </div>

                                    <div className="col-md-6 mb-3">
                                        <Controller
                                            name="subject_id"
                                            control={control}
                                            render={({ field }) => (
                                                <>
                                                    <label className="fqa-label">Subject</label>
                                                    <select
                                                        {...field}
                                                        className="form-select fqa-select"
                                                        disabled={!selectedClassId || dropdownLoading}
                                                    >
                                                        <option value="">All Subjects / No Subject</option>
                                                        {subjects.map((item) => (
                                                            <option key={item.id} value={String(item.id)}>
                                                                {getSubjectName(item)}
                                                            </option>
                                                        ))}
                                                    </select>
                                                </>
                                            )}
                                        />
                                    </div>

                                    <div className="col-md-6 mb-3">
                                        <Controller
                                            name="teacher_id"
                                            control={control}
                                            rules={{
                                                validate: (value) =>
                                                    !teacherRequired || Boolean(value) ||
                                                    "Please select a teacher for this feedback form.",
                                            }}
                                            render={({ field, fieldState }) => (
                                                <>
                                                    <label className="fqa-label">
                                                        Teacher
                                                        {teacherRequired && <span className="fqa-required"> *</span>}
                                                    </label>
                                                    <select
                                                        {...field}
                                                        className={`form-select fqa-select ${fieldState.error ? "is-invalid" : ""}`}
                                                        disabled={dropdownLoading}
                                                    >
                                                        <option value="">
                                                            {teacherRequired ? "Select Teacher" : "All Teachers / No Teacher"}
                                                        </option>
                                                        {teachers.map((item) => (
                                                            <option key={item.id} value={String(item.id)}>
                                                                {getTeacherName(item)}
                                                            </option>
                                                        ))}
                                                    </select>
                                                    {fieldState.error && (
                                                        <div className="invalid-feedback">{fieldState.error.message}</div>
                                                    )}
                                                    {!teacherRequired && (
                                                        <div className="fqa-muted mt-1">
                                                            Teacher selection is optional for Parent feedback.
                                                        </div>
                                                    )}
                                                </>
                                            )}
                                        />
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="fqa-panel mb-4">
                            <div className="fqa-panel-header d-flex flex-wrap justify-content-between align-items-center gap-3">
                                <div>
                                    <div className="fqa-section-title">
                                        <i className="fa fa-check-square-o me-2 text-primary" />
                                        Select Feedback Questions
                                    </div>
                                    <div className="fqa-muted">
                                        Search by question ID or text and select questions.
                                    </div>
                                </div>
                                <span className="fqa-counter">
                                    <i className="fa fa-check-circle" /> {selectedQuestions.length} Selected
                                </span>
                            </div>

                            <div className="fqa-panel-body">
                                <div className="row align-items-center mb-3">
                                    <div className="col-lg-7 mb-2 mb-lg-0">
                                        <div className="input-group">
                                            <span className="input-group-text bg-white">
                                                <i className="fa fa-search text-muted" />
                                            </span>
                                            <input
                                                type="text"
                                                className="form-control fqa-search"
                                                placeholder="Search question by ID or text..."
                                                value={questionSearch}
                                                onChange={(event) => setQuestionSearch(event.target.value)}
                                            />
                                            {questionSearch && (
                                                <button
                                                    type="button"
                                                    className="btn btn-outline-secondary"
                                                    onClick={() => setQuestionSearch("")}
                                                >
                                                    Clear
                                                </button>
                                            )}
                                        </div>
                                    </div>

                                    <div className="col-lg-5 d-flex flex-wrap justify-content-lg-end gap-2">
                                        <button
                                            type="button"
                                            className="btn btn-sm btn-outline-primary"
                                            disabled={!filteredQuestions.length}
                                            onClick={() => {
                                                const current = getQuestionIds(watch("question_ids"));
                                                const filtered = filteredQuestions.map((item) => String(item.id));
                                                setValue("question_ids", [...new Set([...current, ...filtered])], {
                                                    shouldDirty: true,
                                                    shouldValidate: true,
                                                });
                                            }}
                                        >
                                            <i className="fa fa-check-square me-1" /> Select Filtered
                                        </button>
                                        <button
                                            type="button"
                                            className="btn btn-sm btn-outline-secondary"
                                            disabled={!selectedQuestions.length}
                                            onClick={() => setValue("question_ids", [], {
                                                shouldDirty: true,
                                                shouldValidate: true,
                                            })}
                                        >
                                            <i className="fa fa-times me-1" /> Clear All
                                        </button>
                                    </div>
                                </div>

                                <div className="d-flex justify-content-between mb-3">
                                    <span className="fqa-muted">
                                        Showing {filteredQuestions.length} of {questions.length} questions
                                    </span>
                                    <span className="fqa-muted">
                                        {selectedQuestions.length} selected in total
                                    </span>
                                </div>

                                {questions.length === 0 ? (
                                    <div className="alert alert-info mb-0">
                                        No questions found. Create questions in Question Master first.
                                    </div>
                                ) : filteredQuestions.length === 0 ? (
                                    <div className="alert alert-warning mb-0">
                                        No questions match your search.
                                    </div>
                                ) : (
                                    <Controller
                                        name="question_ids"
                                        control={control}
                                        rules={{
                                            validate: (value) =>
                                                getQuestionIds(value).length > 0 ||
                                                "Please select at least one question.",
                                        }}
                                        render={({ field, fieldState }) => {
                                            const currentIds = getQuestionIds(field.value);

                                            return (
                                                <>
                                                    <div className="fqa-question-list">
                                                        <div className="row">
                                                            {filteredQuestions.map((question) => {
                                                                const id = String(question.id);
                                                                const checked = currentIds.includes(id);

                                                                return (
                                                                    <div className="col-lg-6 mb-2" key={question.id}>
                                                                        <label className={`fqa-question-item ${checked ? "selected" : ""}`}>
                                                                            <input
                                                                                type="checkbox"
                                                                                className="form-check-input"
                                                                                checked={checked}
                                                                                onChange={(event) => {
                                                                                    field.onChange(
                                                                                        event.target.checked
                                                                                            ? [...new Set([...currentIds, id])]
                                                                                            : currentIds.filter((value) => value !== id)
                                                                                    );
                                                                                }}
                                                                            />
                                                                            <span className="fqa-question-text">
                                                                                <span className="fqa-question-id">#{id}</span>
                                                                                {getQuestionText(question)}
                                                                            </span>
                                                                        </label>
                                                                    </div>
                                                                );
                                                            })}
                                                        </div>
                                                    </div>
                                                    {fieldState.error && (
                                                        <div className="text-danger small mt-2">
                                                            {fieldState.error.message}
                                                        </div>
                                                    )}
                                                </>
                                            );
                                        }}
                                    />
                                )}
                            </div>
                        </div>

                        <div className="fqa-modal-footer d-flex justify-content-end gap-2">
                            <button
                                type="button"
                                className="btn btn-light border px-4"
                                onClick={() => setShowModal(false)}
                                disabled={saving}
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                className="btn btn-primary px-4"
                                disabled={saving || dropdownLoading}
                            >
                                {saving ? (
                                    <>
                                        <span className="spinner-border spinner-border-sm me-2" />
                                        Saving Assignment...
                                    </>
                                ) : (
                                    <>
                                        <i className="fa fa-save me-2" />
                                        {editData ? "Update Assignment" : "Save Assignment"}
                                    </>
                                )}
                            </button>
                        </div>
                    </div>
                </form>
            </Modal>

            <Modal
                show={Boolean(viewQuestionsAssignment)}
                title="Assigned Question Details"
                onClose={() => setViewQuestionsAssignment(null)}
                classname="modal-lg"
                showBtn={false}
            >
                {viewQuestionsAssignment && (
                    <div className="fqa-page">
                        <div className="fqa-panel mb-3">
                            <div className="fqa-panel-header">
                                <div className="fqa-section-title">
                                    <i className="fa fa-file-text-o me-2 text-primary" />
                                    Assignment Information
                                </div>
                            </div>

                            <div className="fqa-panel-body">
                                <div className="row g-3">
                                    <div className="col-md-6">
                                        <div className="fqa-muted">Feedback Form</div>
                                        <div className="fw-semibold">
                                            {viewQuestionsAssignment.feedback_form_name ||
                                                getFormName(viewQuestionsAssignment.form_id)}
                                        </div>
                                    </div>

                                    <div className="col-md-6">
                                        <div className="fqa-muted">Class / Division</div>
                                        <div className="fw-semibold">
                                            {viewQuestionsAssignment.class_name || "-"}
                                            {" / "}
                                            {viewQuestionsAssignment.division_name || "-"}
                                        </div>
                                    </div>

                                    <div className="col-md-6">
                                        <div className="fqa-muted">Subject</div>
                                        <div className="fw-semibold">
                                            {viewQuestionsAssignment.subject_name ||
                                                "All Subjects"}
                                        </div>
                                    </div>

                                    <div className="col-md-6">
                                        <div className="fqa-muted">Teacher</div>
                                        <div className="fw-semibold">
                                            {viewQuestionsAssignment.teacher_name ||
                                                "All Teachers"}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="d-flex justify-content-between align-items-center mb-3">
                            <div className="fqa-section-title">
                                Assigned Questions
                            </div>

                            <span className="fqa-counter">
                                <i className="fa fa-list me-1" />
                                {getAssignedQuestions(viewQuestionsAssignment, questions).length}
                                {" "}Questions
                            </span>
                        </div>

                        {getAssignedQuestions(viewQuestionsAssignment, questions).length === 0 ? (
                            <div className="alert alert-warning">
                                No questions are assigned to this record.
                            </div>
                        ) : (
                            <div className="fqa-question-list">
                                {getAssignedQuestions(viewQuestionsAssignment, questions).map(
                                    (item) => (
                                        <div
                                            key={item.id}
                                            className="fqa-panel mb-2"
                                        >
                                            <div className="fqa-panel-body">
                                                <div className="d-flex align-items-start gap-3">
                                                    <span
                                                        className="badge bg-primary rounded-pill"
                                                        style={{
                                                            minWidth: 36,
                                                            padding: "7px 9px",
                                                        }}
                                                    >
                                                        Q{item.sr_no}
                                                    </span>

                                                    <div className="flex-grow-1">
                                                        <div className="fqa-muted mb-1">
                                                            Question ID: {item.id}
                                                        </div>

                                                        <div
                                                            className="fqa-question-text"
                                                            style={{
                                                                fontSize: 14,
                                                                color: "#243047",
                                                            }}
                                                        >
                                                            {item.question_text}
                                                        </div>

                                                        {item.question?.options &&
                                                            Array.isArray(
                                                                item.question.options
                                                            ) && (
                                                                <div className="mt-3">
                                                                    <div className="fqa-muted mb-2">
                                                                        Options
                                                                    </div>

                                                                    {item.question.options.map(
                                                                        (option, index) => (
                                                                            <div
                                                                                key={
                                                                                    option.id ??
                                                                                    index
                                                                                }
                                                                                className="small mb-1"
                                                                            >
                                                                                <span className="text-muted me-2">
                                                                                    {String.fromCharCode(
                                                                                        65 + index
                                                                                    )}.
                                                                                </span>

                                                                                {typeof option ===
                                                                                "string"
                                                                                    ? option
                                                                                    : option.option_text ||
                                                                                    option.option_name ||
                                                                                    option.name ||
                                                                                    `Option ${index + 1}`}
                                                                            </div>
                                                                        )
                                                                    )}
                                                                </div>
                                                            )}
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    )
                                )}
                            </div>
                        )}

                        <div className="d-flex justify-content-end mt-4">
                            <button
                                type="button"
                                className="btn btn-secondary px-4"
                                onClick={() => setViewQuestionsAssignment(null)}
                            >
                                <i className="fa fa-times me-1" />
                                Close
                            </button>
                        </div>
                    </div>
                )}
            </Modal>
        </div>
    );
};

export default FeedbackQuestionAssignmentSetting;