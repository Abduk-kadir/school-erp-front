
import React, { useCallback, useEffect, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import Modal from "../../../components/form/Modal";
import ControllerInput from "../../../components/form/ControllerInput";
import DataTable from "../../../components/form/ServerSideDataTable";
import FormSection from "../../../components/form/FormSection";
import AlertMessage from "../../../components/form/AlertMessage";

import {
    getFeedbackForms,
    addFeedbackForm,
    updateFeedbackForm,
    deleteFeedbackForm
} from "../../../api/feedback.js";

const DEFAULT_FORM = {
    feedback_name: "",
    description: "",
    feedback_type: "Teacher",
    start_at: "",
    end_at: "",
    status: "draft",
    number_of_que_per_page: 5
};

const FEEDBACK_TYPES = [
    { value: "Teacher", label: "Teacher" },
    { value: "Student", label: "Student" },
    { value: "Parent", label: "Parent" }
];

const FEEDBACK_STATUSES = [
    { value: "draft", label: "Draft" },
    { value: "published", label: "Published" },
    { value: "closed", label: "Closed" },
    { value: "archived", label: "Archived" }
];

const toDateTimeLocal = (value) => {
    if (!value) return "";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return String(value).replace(" ", "T").slice(0, 16);
    }

    const localDate = new Date(
        date.getTime() - date.getTimezoneOffset() * 60000
    );

    return localDate.toISOString().slice(0, 16);
};

const formatDateTime = (value) => {
    if (!value) return "-";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return String(value).replace("T", " ");
    }

    return date.toLocaleString();
};

const getTypeLabel = (value) =>
    FEEDBACK_TYPES.find((item) => item.value === value)?.label || value || "-";

const getStatusBadge = (status) => {
    const classes = {
        draft: "bg-secondary",
        published: "bg-success",
        closed: "bg-warning text-dark",
        archived: "bg-dark"
    };

    return (
        <span className={`badge ${classes[status] || "bg-secondary"}`}>
            {status ? status.charAt(0).toUpperCase() + status.slice(1) : "-"}
        </span>
    );
};

const FeedbackFormMaster = () => {
    const { control, handleSubmit, reset } = useForm({
        defaultValues: DEFAULT_FORM
    });

    const [forms, setForms] = useState([]);
    const [total, setTotal] = useState(0);
    const [showModal, setShowModal] = useState(false);
    const [editData, setEditData] = useState(null);
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [errorMessage, setErrorMessage] = useState("");
    const [successMessage, setSuccessMessage] = useState("");

    const [tableParams, setTableParams] = useState({
        page: 1,
        size: 10,
        search: "",
        sortField: "id",
        sortOrder: "desc",
        filters: {}
    });

    const fetchForms = useCallback(async (params) => {
        try {
            setLoading(true);
            setErrorMessage("");

            const response = await getFeedbackForms({
                page: params.page,
                size: params.size,
                search: params.search,
                sortField: params.sortField,
                sortOrder: params.sortOrder,
                filters: JSON.stringify(params.filters || {})
            });

            if (response?.success && Array.isArray(response.data)) {
                setForms(response.data);
                setTotal(Number(response.total) || 0);
            } else {
                setForms([]);
                setTotal(0);
                setErrorMessage(
                    response?.message || "Unable to load feedback forms."
                );
            }
        } catch (error) {
            console.error("Fetch feedback forms:", error);
            setForms([]);
            setTotal(0);
            setErrorMessage(
                error.response?.data?.message ||
                "Unable to load feedback forms."
            );
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchForms(tableParams);
    }, [fetchForms, tableParams]);

    const handleTableChange = (params) => {
        setTableParams((previous) => ({
            ...previous,
            ...params,
            page: params.page ?? previous.page,
            size: params.size ?? previous.size,
            filters: params.filters ?? previous.filters
        }));
    };

    const handleAdd = () => {
        setEditData(null);
        reset(DEFAULT_FORM);
        setErrorMessage("");
        setShowModal(true);
    };

    const handleEdit = (item) => {
        setEditData(item);

        reset({
            feedback_name: item.feedback_name || "",
            description: item.description || "",
            feedback_type: item.feedback_type || "subject_wise",
            start_at: toDateTimeLocal(item.start_at),
            end_at: toDateTimeLocal(item.end_at),
            status: item.status || "draft",
            number_of_que_per_page: item.number_of_que_per_page ?? 5
        });

        setErrorMessage("");
        setShowModal(true);
    };

    const onSubmit = async (formData) => {
        try {
            setSaving(true);
            setErrorMessage("");
            setSuccessMessage("");

            const payload = {
                feedback_name: String(formData.feedback_name || "").trim(),
                description: String(formData.description || "").trim() || null,
                feedback_type: formData.feedback_type,
                start_at: formData.start_at || null,
                end_at: formData.end_at || null,
                status: formData.status,
                number_of_que_per_page: Number(
                    formData.number_of_que_per_page
                )
            };

            const response = editData
                ? await updateFeedbackForm(editData.id, payload)
                : await addFeedbackForm(payload);

            if (!response?.success) {
                setErrorMessage(
                    response?.message || "Unable to save feedback form."
                );
                return;
            }

            const wasEditing = Boolean(editData);

            setShowModal(false);
            setEditData(null);
            reset(DEFAULT_FORM);

            setSuccessMessage(
                wasEditing
                    ? "Feedback form updated successfully."
                    : "Feedback form added successfully."
            );

            const nextParams = {
                ...tableParams,
                page: wasEditing ? tableParams.page : 1
            };

            setTableParams(nextParams);
            await fetchForms(nextParams);
        } catch (error) {
            console.error("Save feedback form:", error);
            setErrorMessage(
                error.response?.data?.message ||
                "Unable to save feedback form."
            );
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm("Are you sure you want to delete this feedback form?")) {
            return;
        }

        try {
            setErrorMessage("");
            setSuccessMessage("");

            const response = await deleteFeedbackForm(id);

            if (!response?.success) {
                setErrorMessage(
                    response?.message || "Unable to delete feedback form."
                );
                return;
            }

            setSuccessMessage("Feedback form deleted successfully.");

            const nextPage =
                forms.length === 1 && tableParams.page > 1
                    ? tableParams.page - 1
                    : tableParams.page;

            const nextParams = {
                ...tableParams,
                page: nextPage
            };

            setTableParams(nextParams);
            await fetchForms(nextParams);
        } catch (error) {
            console.error("Delete feedback form:", error);
            setErrorMessage(
                error.response?.data?.message ||
                "Unable to delete feedback form."
            );
        }
    };

    const columns = [
        { label: "Sr. No.", field: "sr_no" },
        {
            label: "Feedback Name",
            field: "feedback_name",
            sortable: true,
            filterable: true
        },
        {
            label: "Feedback Type",
            field: "feedback_type",
            sortable: true,
            filterable: true
        },
        {
            label: "Start At",
            field: "start_at",
            sortable: true
        },
        {
            label: "End At",
            field: "end_at",
            sortable: true
        },
        {
            label: "Questions Per Page",
            field: "number_of_que_per_page",
            sortable: true
        },
        {
            label: "Status",
            field: "status",
            sortable: true,
            filterable: true
        },
        { label: "Actions", field: "action" }
    ];

    const tableData = forms.map((item, index) => ({
        id: item.id,
        sr_no: (tableParams.page - 1) * tableParams.size + index + 1,
        feedback_name: item.feedback_name || "-",
        feedback_type: getTypeLabel(item.feedback_type),
        start_at: formatDateTime(item.start_at),
        end_at: formatDateTime(item.end_at),
        number_of_que_per_page: item.number_of_que_per_page ?? 5,
        status: getStatusBadge(item.status),
        action: (
            <div className="d-flex gap-2">
                <button
                    type="button"
                    className="btn btn-sm btn-warning"
                    onClick={() => handleEdit(item)}
                >
                    Edit
                </button>

                <button
                    type="button"
                    className="btn btn-sm btn-danger"
                    onClick={() => handleDelete(item.id)}
                >
                    Delete
                </button>
            </div>
        )
    }));

    return (
        <div className="container-fluid mt-4">
            <div className="d-flex justify-content-between align-items-center mb-3">
                <FormSection title="Feedback Forms Master" />

                <button
                    type="button"
                    className="btn btn-primary"
                    onClick={handleAdd}
                >
                    Add Feedback Form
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
                    Loading feedback forms...
                </div>
            )}

            <DataTable
                title="Feedback Forms"
                columns={columns}
                data={tableData}
                serverSide={true}
                total={total}
                page={tableParams.page}
                size={tableParams.size}
                filters={tableParams.filters}
                searchable={true}
                exportable={false}
                rowsPerPageOptions={[10, 25, 50, 100, 500]}
                onChange={handleTableChange}
            />

            <Modal
                show={showModal}
                title={editData ? "Edit Feedback Form" : "Add Feedback Form"}
                onClose={() => setShowModal(false)}
                classname="modal-lg"
                showBtn={false}
            >
                <form onSubmit={handleSubmit(onSubmit)}>
                    <div className="row">
                        <div className="col-md-8 mb-3">
                            <Controller
                                name="feedback_name"
                                control={control}
                                rules={{
                                    required: "Feedback name is required",
                                    validate: (value) =>
                                        String(value || "").trim().length > 0 ||
                                        "Feedback name is required",
                                    maxLength: {
                                        value: 200,
                                        message:
                                            "Feedback name cannot exceed 200 characters"
                                    }
                                }}
                                render={({ field, fieldState }) => (
                                    <ControllerInput
                                        label="Feedback Name"
                                        {...field}
                                        error={fieldState.error?.message}
                                    />
                                )}
                            />
                        </div>

                        <div className="col-md-4 mb-3">
                            <Controller
                                name="feedback_type"
                                control={control}
                                rules={{
                                    required: "Feedback type is required"
                                }}
                                render={({ field, fieldState }) => (
                                    <div>
                                        <label className="form-label">
                                            Feedback Type
                                        </label>
                                        <select
                                            {...field}
                                            className="form-select"
                                        >
                                            {FEEDBACK_TYPES.map((item) => (
                                                <option
                                                    key={item.value}
                                                    value={item.value}
                                                >
                                                    {item.label}
                                                </option>
                                            ))}
                                        </select>
                                        {fieldState.error && (
                                            <small className="text-danger">
                                                {fieldState.error.message}
                                            </small>
                                        )}
                                    </div>
                                )}
                            />
                        </div>

                        <div className="col-md-12 mb-3">
                            <Controller
                                name="description"
                                control={control}
                                render={({ field }) => (
                                    <div>
                                        <label className="form-label">
                                            Description
                                        </label>
                                        <textarea
                                            {...field}
                                            className="form-control"
                                            rows={3}
                                            maxLength={5000}
                                            placeholder="Enter feedback description"
                                        />
                                    </div>
                                )}
                            />
                        </div>

                        <div className="col-md-6 mb-3">
                            <Controller
                                name="start_at"
                                control={control}
                                render={({ field }) => (
                                    <div>
                                        <label className="form-label">
                                            Start Date & Time
                                        </label>
                                        <input
                                            {...field}
                                            type="datetime-local"
                                            className="form-control"
                                        />
                                    </div>
                                )}
                            />
                        </div>

                        <div className="col-md-6 mb-3">
                            <Controller
                                name="end_at"
                                control={control}
                                render={({ field }) => (
                                    <div>
                                        <label className="form-label">
                                            End Date & Time
                                        </label>
                                        <input
                                            {...field}
                                            type="datetime-local"
                                            className="form-control"
                                        />
                                    </div>
                                )}
                            />
                        </div>

                        <div className="col-md-6 mb-3">
                            <Controller
                                name="number_of_que_per_page"
                                control={control}
                                rules={{
                                    required: "Questions per page is required",
                                    validate: (value) =>
                                        (
                                            Number.isInteger(Number(value)) &&
                                            Number(value) >= 1 &&
                                            Number(value) <= 65535
                                        ) ||
                                        "Enter a positive whole number"
                                }}
                                render={({ field, fieldState }) => (
                                    <ControllerInput
                                        label="Questions Per Page"
                                        type="number"
                                        {...field}
                                        error={fieldState.error?.message}
                                    />
                                )}
                            />
                        </div>

                        <div className="col-md-6 mb-3">
                            <Controller
                                name="status"
                                control={control}
                                rules={{ required: "Status is required" }}
                                render={({ field, fieldState }) => (
                                    <div>
                                        <label className="form-label">
                                            Status
                                        </label>
                                        <select
                                            {...field}
                                            className="form-select"
                                        >
                                            {FEEDBACK_STATUSES.map((item) => (
                                                <option
                                                    key={item.value}
                                                    value={item.value}
                                                >
                                                    {item.label}
                                                </option>
                                            ))}
                                        </select>
                                        {fieldState.error && (
                                            <small className="text-danger">
                                                {fieldState.error.message}
                                            </small>
                                        )}
                                    </div>
                                )}
                            />
                        </div>
                    </div>

                    <div className="mt-3 text-end">
                        <button
                            type="button"
                            className="btn btn-secondary me-2"
                            onClick={() => setShowModal(false)}
                            disabled={saving}
                        >
                            Cancel
                        </button>

                        <button
                            type="submit"
                            className="btn btn-success"
                            disabled={saving}
                        >
                            {saving
                                ? "Saving..."
                                : editData
                                    ? "Update"
                                    : "Save"}
                        </button>
                    </div>
                </form>
            </Modal>
        </div>
    );
};

export default FeedbackFormMaster;
