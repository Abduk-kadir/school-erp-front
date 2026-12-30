import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

import FormSection from "../../../components/form/FormSection";
import AlertMessage from "../../../components/form/AlertMessage";
import DataTable from "../../../components/form/ServerSideDataTable";
import { getTeacherFeedbackList } from "../../../api/TeacherFeedback.js";

const formatDate = (value) => {
    if (!value) return "-";

    // API date-time values are already in IST.
    const normalizedValue = String(value).replace(" ", "T");

    // Parse date components without UTC timezone conversion.
    const match = normalizedValue.match(
        /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?/
    );

    if (!match) return "-";

    const [, year, month, day, hour, minute] = match;

    const date = new Date(
        Number(year),
        Number(month) - 1,
        Number(day),
        Number(hour),
        Number(minute)
    );

    return date.toLocaleString("en-IN", {
        timeZone: "Asia/Kolkata",
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        hour12: true
    });
};

const getStatusBadge = (status) => {
    const config = {
        live: {
            label: "Live",
            className: "bg-success"
        },
        upcoming: {
            label: "Upcoming",
            className: "bg-primary"
        },
        completed: {
            label: "Completed",
            className: "bg-info text-dark"
        },
        expired: {
            label: "Expired",
            className: "bg-secondary"
        },
        unavailable: {
            label: "Unavailable",
            className: "bg-danger"
        }
    };

    const item =
        config[String(status || "").toLowerCase()] ||
        config.unavailable;

    return (
        <span className={`badge ${item.className}`}>
            {item.label}
        </span>
    );
};

const TeacherFeedbackList = () => {
    const navigate = useNavigate();

    const [feedbackList, setFeedbackList] = useState([]);
    const [loading, setLoading] = useState(false);
    const [errorMessage, setErrorMessage] = useState("");
    const [successMessage, setSuccessMessage] = useState("");
    const [tableParams, setTableParams] = useState({
        page: 1,
        size: 10,
        search: "",
        sortField: "start_at",
        sortOrder: "asc",
        filters: {}
    });

    const fetchFeedback = useCallback(async () => {
        try {
            setLoading(true);
            setErrorMessage("");

            const response = await getTeacherFeedbackList();

            if (
                response?.success &&
                Array.isArray(response.data)
            ) {
                setFeedbackList(response.data);
            } else {
                setFeedbackList([]);
                setErrorMessage(
                    response?.message ||
                    "Failed to load teacher feedback forms."
                );
            }
        } catch (error) {
            console.error("Fetch teacher feedback:", error);

            setFeedbackList([]);
            setErrorMessage(
                error.response?.data?.message ||
                "Unable to load teacher feedback forms."
            );
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchFeedback();
    }, [fetchFeedback]);

    const handleTableChange = (params) => {
        setTableParams((previous) => ({
            ...previous,
            ...params,
            page: params.page ?? previous.page,
            size: params.size ?? previous.size,
            filters: params.filters ?? previous.filters
        }));
    };

    const handleStartFeedback = (item) => {
        if (
            String(item.status || "").toLowerCase() !== "live" ||
            item.can_start !== true
        ) {
            setErrorMessage(
                "This feedback is not currently available. Please refresh."
            );
            return;
        }

        navigate(
            `/admin/teacher-feedback/${item.form_id}/instructions`,
            {
                state: {
                    formId: item.form_id,
                    assignmentId: item.assignment_id,
                    questionIds: item.question_ids,
                    feedback: item
                }
            }
        );
    };

    const tableData = useMemo(() => {
        const search = String(tableParams.search || "")
            .trim()
            .toLowerCase();

        let rows = feedbackList.map((item, index) => {
            const status = String(
                item.status || "unavailable"
            ).toLowerCase();

            let action;

            if (item.submitted || status === "completed") {
                action = (
                    <button
                        type="button"
                        className="btn btn-sm btn-secondary"
                        disabled
                    >
                        Submitted
                    </button>
                );
            } else if (
                status === "live" &&
                item.can_start === true
            ) {
                action = (
                    <button
                        type="button"
                        className="btn btn-sm btn-success"
                        onClick={() => handleStartFeedback(item)}
                    >
                        Start Feedback
                    </button>
                );
            } else if (status === "upcoming") {
                action = (
                    <button
                        type="button"
                        className="btn btn-sm btn-secondary"
                        disabled
                    >
                        Not Started
                    </button>
                );
            } else if (status === "expired") {
                action = (
                    <button
                        type="button"
                        className="btn btn-sm btn-secondary"
                        disabled
                    >
                        Closed
                    </button>
                );
            } else {
                action = (
                    <button
                        type="button"
                        className="btn btn-sm btn-secondary"
                        disabled
                    >
                        Unavailable
                    </button>
                );
            }

            return {
                id: item.assignment_id ??
                    `${item.form_id}-${index}`,
                feedback_name:
                    item.feedback_name || "Feedback Form",
                subject_name: item.subject_name || "-",
                teacher_name: item.teacher_name || "-",
                start_at: formatDate(item.start_at),
                end_at: formatDate(item.end_at),
                status: getStatusBadge(status),
                action,
                _search: [
                    item.feedback_name,
                    item.subject_name,
                    item.teacher_name,
                    status,
                    item.description
                ]
                    .join(" ")
                    .toLowerCase(),
                _status: status,
                _startTime: item.start_at
                    ? new Date(
                        String(item.start_at).replace(" ", "T") +
                        (String(item.start_at).includes("+")
                            ? ""
                            : "")
                    ).getTime()
                    : 0
            };
        });

        if (search) {
            rows = rows.filter((row) =>
                row._search.includes(search)
            );
        }

        // Live feedback first, followed by upcoming,
        // completed, expired and unavailable feedback.
        const statusOrder = {
            live: 1,
            upcoming: 2,
            completed: 3,
            expired: 4,
            unavailable: 5
        };

        rows.sort((a, b) => {
            const statusDifference =
                (statusOrder[a._status] ?? 5) -
                (statusOrder[b._status] ?? 5);

            if (statusDifference !== 0) {
                return statusDifference;
            }

            return a._startTime - b._startTime;
        });

        return rows.map((row, index) => ({
            id: row.id,
            sr_no: index + 1,
            feedback_name: row.feedback_name,
            subject_name: row.subject_name,
            teacher_name: row.teacher_name,
            start_at: row.start_at,
            end_at: row.end_at,
            status: row.status,
            action: row.action
        }));
    }, [feedbackList, tableParams.search]);

    return (
        <div className="container-fluid mt-4">
            <div className="d-flex justify-content-between align-items-center mb-3">
                <FormSection title="Teacher Feedback" />

                <button
                    type="button"
                    className="btn btn-outline-primary"
                    onClick={fetchFeedback}
                    disabled={loading}
                >
                    <i
                        className="fa fa-refresh me-1"
                        aria-hidden="true"
                    />
                    Refresh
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

            {loading && (
                <div className="text-center py-2">
                    Loading teacher feedback forms...
                </div>
            )}

            <DataTable
                title="Teacher Feedback Forms"
                columns={[
                    {
                        label: "Sr. No.",
                        field: "sr_no"
                    },
                    {
                        label: "Feedback Form",
                        field: "feedback_name",
                        sortable: true,
                        filterable: true
                    },
                    {
                        label: "Subject",
                        field: "subject_name",
                        sortable: true,
                        filterable: true
                    },
                    {
                        label: "Teacher",
                        field: "teacher_name",
                        sortable: true,
                        filterable: true
                    },
                    {
                        label: "Start Date",
                        field: "start_at",
                        sortable: true
                    },
                    {
                        label: "End Date",
                        field: "end_at",
                        sortable: true
                    },
                    {
                        label: "Status",
                        field: "status"
                    },
                    {
                        label: "Action",
                        field: "action"
                    }
                ]}
                data={tableData}
                serverSide={false}
                total={tableData.length}
                page={tableParams.page}
                size={tableParams.size}
                searchable={true}
                exportable={false}
                rowsPerPageOptions={[10, 25, 50, 100]}
                onChange={handleTableChange}
            />
        </div>
    );
};

export default TeacherFeedbackList;