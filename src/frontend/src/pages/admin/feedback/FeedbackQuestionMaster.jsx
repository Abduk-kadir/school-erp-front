
import React, { useCallback, useEffect, useState } from "react";
import { Controller, useFieldArray, useForm } from "react-hook-form";

import Modal from "../../../components/form/Modal";
import ControllerInput from "../../../components/form/ControllerInput";
import DataTable from "../../../components/form/ServerSideDataTable";
import FormSection from "../../../components/form/FormSection";
import AlertMessage from "../../../components/form/AlertMessage";

import {
    getFeedbackCategories,
    getFeedbackQuestions,
    addFeedbackQuestion,
    updateFeedbackQuestion,
    deleteFeedbackQuestion
} from "../../../api/feedback.js";

const DEFAULT_FORM = {
    category_id: "",
    question_text: "",
    question_type: "single_choice",
    is_compulsory: true,
    order_by: 0,
    min_selections: 1,
    max_selections: 1,
    options: [
        { opt_label: "A", opt_text: "", option_order: 1, is_active: true },
        { opt_label: "B", opt_text: "", option_order: 2, is_active: true }
    ]
};

const QUESTION_TYPES = [
    { value: "single_choice", label: "Single Choice" },
    { value: "multiple_choice", label: "Multiple Choice" },
    { value: "text", label: "Text Answer" }
];

const makeOptionLabel = (index) => {
    if (index < 26) return String.fromCharCode(65 + index);
    return `OPT${index + 1}`;
};

const FeedbackQuestionMaster = () => {
    const {
        control,
        handleSubmit,
        reset,
        watch,
        setValue
    } = useForm({
        defaultValues: DEFAULT_FORM
    });

    const {
        fields: optionFields,
        append,
        remove,
        replace
    } = useFieldArray({
        control,
        name: "options"
    });

    const [questions, setQuestions] = useState([]);
    const [categories, setCategories] = useState([]);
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

    const questionType = watch("question_type");
    const minSelections = watch("min_selections");
    const maxSelections = watch("max_selections");

    const fetchCategories = useCallback(async () => {
        try {
            const response = await getFeedbackCategories({
                page: 1,
                size: 500,
                sortField: "order_by",
                sortOrder: "asc"
            });

            if (response?.success && Array.isArray(response.data)) {
                setCategories(response.data);
            } else {
                setCategories([]);
            }
        } catch (error) {
            console.error("Fetch feedback categories:", error);
            setCategories([]);
        }
    }, []);

    const fetchQuestions = useCallback(async (params) => {
        try {
            setLoading(true);
            setErrorMessage("");

            const response = await getFeedbackQuestions({
                page: params.page,
                size: params.size,
                search: params.search,
                sortField: params.sortField,
                sortOrder: params.sortOrder,
                filters: JSON.stringify(params.filters || {})
            });

            if (response?.success && Array.isArray(response.data)) {
                setQuestions(response.data);
                setTotal(Number(response.total) || 0);
            } else {
                setQuestions([]);
                setTotal(0);
                setErrorMessage(
                    response?.message || "Unable to load feedback questions."
                );
            }
        } catch (error) {
            console.error("Fetch feedback questions:", error);
            setQuestions([]);
            setTotal(0);
            setErrorMessage(
                error.response?.data?.message ||
                "Unable to load feedback questions."
            );
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchCategories();
    }, [fetchCategories]);

    useEffect(() => {
        fetchQuestions(tableParams);
    }, [fetchQuestions, tableParams]);

    const handleTableChange = (params) => {
        setTableParams((previous) => ({
            ...previous,
            ...params,
            page: params.page ?? previous.page,
            size: params.size ?? previous.size,
            filters: params.filters ?? previous.filters
        }));
    };

    const resetForm = () => {
        reset(DEFAULT_FORM);
        replace(DEFAULT_FORM.options);
    };

    const handleAdd = () => {
        setEditData(null);
        resetForm();
        setErrorMessage("");
        setShowModal(true);
    };

    const handleEdit = (question) => {
        setEditData(question);

        const existingOptions = Array.isArray(question.options)
            ? question.options.map((option, index) => ({
                id: option.id,
                opt_label: option.opt_label || makeOptionLabel(index),
                opt_text: option.opt_text || "",
                option_order: Number(option.option_order ?? index + 1),
                is_active: Boolean(Number(option.is_active ?? 1))
            }))
            : [];

        const formValues = {
            category_id: question.category_id
                ? String(question.category_id)
                : "",
            question_text: question.question_text || "",
            question_type: question.question_type || "single_choice",
            is_compulsory: Boolean(Number(question.is_compulsory)),
            order_by: Number(question.order_by ?? 0),
            min_selections: Number(question.min_selections ?? 1),
            max_selections: Number(question.max_selections ?? 1),
            options: existingOptions.length
                ? existingOptions
                : question.question_type === "text"
                    ? []
                    : DEFAULT_FORM.options
        };

        reset(formValues);
        replace(formValues.options);
        setErrorMessage("");
        setShowModal(true);
    };

    const handleQuestionTypeChange = (value, onChange) => {
        onChange(value);

        if (value === "text") {
            replace([]);
            setValue("min_selections", 0);
            setValue("max_selections", 0);
        } else {
            if (optionFields.length === 0) {
                replace([
                    {
                        opt_label: "A",
                        opt_text: "",
                        option_order: 1,
                        is_active: true
                    },
                    {
                        opt_label: "B",
                        opt_text: "",
                        option_order: 2,
                        is_active: true
                    }
                ]);
            }

            if (value === "single_choice") {
                setValue("min_selections", 1);
                setValue("max_selections", 1);
            } else {
                setValue("min_selections", 1);
                setValue(
                    "max_selections",
                    Math.max(1, optionFields.length || 2)
                );
            }
        }
    };

    const handleAddOption = () => {
        const nextIndex = optionFields.length;

        append({
            opt_label: makeOptionLabel(nextIndex),
            opt_text: "",
            option_order: nextIndex + 1,
            is_active: true
        });

        if (questionType === "multiple_choice") {
            setValue(
                "max_selections",
                Math.max(Number(maxSelections) || 1, nextIndex + 1)
            );
        }
    };

    const handleRemoveOption = (index) => {
        remove(index);

        const remainingCount = optionFields.length - 1;

        if (questionType === "multiple_choice") {
            setValue(
                "max_selections",
                Math.max(1, Math.min(
                    Number(maxSelections) || 1,
                    remainingCount
                ))
            );
        }
    };

    const onSubmit = async (formData) => {
        try {
            setSaving(true);
            setErrorMessage("");
            setSuccessMessage("");

            const isChoiceQuestion =
                formData.question_type === "single_choice" ||
                formData.question_type === "multiple_choice";

            const options = isChoiceQuestion
                ? (formData.options || []).map((option, index) => ({
                    opt_label: makeOptionLabel(index),
                    opt_text: String(option.opt_text || "").trim(),
                    option_order: index + 1,
                    is_active: true
                }))
                : [];

            if (isChoiceQuestion && options.length < 2) {
                setErrorMessage(
                    "Add at least two options for a choice question."
                );
                return;
            }

            if (isChoiceQuestion && options.some((option) => !option.opt_text)) {
                setErrorMessage("Please enter text for every option.");
                return;
            }

            const payload = {
                category_id: Number(formData.category_id),
                question_text: String(formData.question_text || "").trim(),
                question_type: formData.question_type,
                is_compulsory: Boolean(formData.is_compulsory),
                order_by: Number(formData.order_by || 0),
                min_selections: isChoiceQuestion
                    ? Number(formData.min_selections)
                    : 0,
                max_selections: isChoiceQuestion
                    ? Number(formData.max_selections)
                    : 0,
                options
            };

            if (
                formData.question_type === "single_choice" &&
                (payload.min_selections !== 1 || payload.max_selections !== 1)
            ) {
                setErrorMessage(
                    "Single-choice questions must have minimum and maximum selections set to 1."
                );
                return;
            }

            if (
                formData.question_type === "multiple_choice" &&
                (
                    payload.min_selections < 1 ||
                    payload.max_selections < payload.min_selections ||
                    payload.max_selections > options.length
                )
            ) {
                setErrorMessage(
                    "Check the minimum and maximum selections against the number of options."
                );
                return;
            }

            const response = editData
                ? await updateFeedbackQuestion(editData.id, payload)
                : await addFeedbackQuestion(payload);

            if (!response?.success) {
                setErrorMessage(
                    response?.message || "Unable to save feedback question."
                );
                return;
            }

            setShowModal(false);
            setEditData(null);
            resetForm();

            setSuccessMessage(
                editData
                    ? "Feedback question updated successfully."
                    : "Feedback question added successfully."
            );

            const nextParams = {
                ...tableParams,
                page: editData ? tableParams.page : 1
            };

            setTableParams(nextParams);
            await fetchQuestions(nextParams);
        } catch (error) {
            console.error("Save feedback question:", error);
            setErrorMessage(
                error.response?.data?.message ||
                "Unable to save feedback question."
            );
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm("Are you sure you want to delete this question?")) {
            return;
        }

        try {
            setErrorMessage("");
            setSuccessMessage("");

            const response = await deleteFeedbackQuestion(id);

            if (!response?.success) {
                setErrorMessage(
                    response?.message || "Unable to delete feedback question."
                );
                return;
            }

            setSuccessMessage("Feedback question deleted successfully.");

            const nextParams = {
                ...tableParams,
                page:
                    questions.length === 1 && tableParams.page > 1
                        ? tableParams.page - 1
                        : tableParams.page
            };

            setTableParams(nextParams);
            await fetchQuestions(nextParams);
        } catch (error) {
            console.error("Delete feedback question:", error);
            setErrorMessage(
                error.response?.data?.message ||
                "Unable to delete feedback question."
            );
        }
    };

    const columns = [
        { label: "Sr. No.", field: "sr_no" },
        {
            label: "Question",
            field: "question_text",
            sortable: true,
            filterable: true
        },
        {
            label: "Category",
            field: "category_name",
            sortable: true
        },
        {
            label: "Question Type",
            field: "question_type",
            sortable: true,
            filterable: true
        },
        { label: "Options", field: "options_count" },
        { label: "Compulsory", field: "compulsory" },
        {
            label: "Display Order",
            field: "order_by",
            sortable: true
        },
        { label: "Actions", field: "action" }
    ];

    const tableData = questions.map((question, index) => ({
        id: question.id,
        sr_no: (tableParams.page - 1) * tableParams.size + index + 1,
        question_text: question.question_text || "-",
        category_name: question.category_name || "-",
        question_type: question.question_type || "-",
        options_count: Array.isArray(question.options)
            ? question.options.length
            : 0,
        compulsory: Number(question.is_compulsory) ? "Yes" : "No",
        order_by: question.order_by ?? 0,
        action: (
            <div className="d-flex gap-2">
                <button
                    type="button"
                    className="btn btn-sm btn-warning"
                    onClick={() => handleEdit(question)}
                >
                    Edit
                </button>
                <button
                    type="button"
                    className="btn btn-sm btn-danger"
                    onClick={() => handleDelete(question.id)}
                >
                    Delete
                </button>
            </div>
        )
    }));

    return (
        <div className="container-fluid mt-4">
            <div className="d-flex justify-content-between align-items-center mb-3">
                <FormSection title="Feedback Question Master" />
                <button
                    type="button"
                    className="btn btn-primary"
                    onClick={handleAdd}
                >
                    Add Question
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
                    Loading feedback questions...
                </div>
            )}

            <DataTable
                title="Feedback Questions"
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
                title={editData ? "Edit Feedback Question" : "Add Feedback Question"}
                onClose={() => setShowModal(false)}
                classname="modal-lg"
                showBtn={false}
            >
                <form onSubmit={handleSubmit(onSubmit)}>
                    <div className="row">
                        <div className="col-md-6 mb-3">
                            <Controller
                                name="category_id"
                                control={control}
                                rules={{ required: "Please select a category." }}
                                render={({ field, fieldState }) => (
                                    <div>
                                        <label className="form-label">
                                            Category <span className="text-danger">*</span>
                                        </label>
                                        <select
                                            {...field}
                                            className="form-select"
                                        >
                                            <option value="">Select Category</option>
                                            {categories.map((category) => (
                                                <option
                                                    key={category.id}
                                                    value={String(category.id)}
                                                >
                                                    {category.category_name}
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

                        <div className="col-md-6 mb-3">
                            <Controller
                                name="question_type"
                                control={control}
                                rules={{ required: "Question type is required." }}
                                render={({ field, fieldState }) => (
                                    <div>
                                        <label className="form-label">
                                            Question Type <span className="text-danger">*</span>
                                        </label>
                                        <select
                                            className="form-select"
                                            value={field.value}
                                            onChange={(event) =>
                                                handleQuestionTypeChange(
                                                    event.target.value,
                                                    field.onChange
                                                )
                                            }
                                            onBlur={field.onBlur}
                                            name={field.name}
                                            ref={field.ref}
                                        >
                                            {QUESTION_TYPES.map((type) => (
                                                <option
                                                    key={type.value}
                                                    value={type.value}
                                                >
                                                    {type.label}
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
                                name="question_text"
                                control={control}
                                rules={{
                                    required: "Question text is required.",
                                    validate: (value) =>
                                        String(value || "").trim().length > 0 ||
                                        "Question text is required."
                                }}
                                render={({ field, fieldState }) => (
                                    <div>
                                        <label className="form-label">
                                            Question Text <span className="text-danger">*</span>
                                        </label>
                                        <textarea
                                            {...field}
                                            className="form-control"
                                            rows={3}
                                            placeholder="Enter your feedback question"
                                        />
                                        {fieldState.error && (
                                            <small className="text-danger">
                                                {fieldState.error.message}
                                            </small>
                                        )}
                                    </div>
                                )}
                            />
                        </div>

                        <div className="col-md-4 mb-3">
                            <Controller
                                name="order_by"
                                control={control}
                                rules={{
                                    required: "Display order is required.",
                                    validate: (value) =>
                                        Number.isInteger(Number(value)) &&
                                        Number(value) >= 0
                                            ? true
                                            : "Enter a non-negative whole number."
                                }}
                                render={({ field, fieldState }) => (
                                    <ControllerInput
                                        label="Display Order"
                                        type="number"
                                        {...field}
                                        error={fieldState.error?.message}
                                    />
                                )}
                            />
                        </div>

                        <div className="col-md-4 mb-3">
                            <Controller
                                name="is_compulsory"
                                control={control}
                                render={({ field }) => (
                                    <div className="form-check mt-4">
                                        <input
                                            id="is_compulsory"
                                            type="checkbox"
                                            className="form-check-input"
                                            checked={Boolean(field.value)}
                                            onChange={(event) =>
                                                field.onChange(event.target.checked)
                                            }
                                        />
                                        <label
                                            className="form-check-label"
                                            htmlFor="is_compulsory"
                                        >
                                            Compulsory Question
                                        </label>
                                    </div>
                                )}
                            />
                        </div>

                        {questionType === "multiple_choice" && (
                            <>
                                <div className="col-md-4 mb-3">
                                    <Controller
                                        name="min_selections"
                                        control={control}
                                        rules={{
                                            required: "Minimum selection is required.",
                                            validate: (value) =>
                                                Number.isInteger(Number(value)) &&
                                                Number(value) >= 1
                                                    ? true
                                                    : "Minimum must be at least 1."
                                        }}
                                        render={({ field, fieldState }) => (
                                            <ControllerInput
                                                label="Minimum Selections"
                                                type="number"
                                                {...field}
                                                error={fieldState.error?.message}
                                            />
                                        )}
                                    />
                                </div>

                                <div className="col-md-4 mb-3">
                                    <Controller
                                        name="max_selections"
                                        control={control}
                                        rules={{
                                            required: "Maximum selection is required.",
                                            validate: (value) =>
                                                Number.isInteger(Number(value)) &&
                                                Number(value) >= 1
                                                    ? true
                                                    : "Maximum must be at least 1."
                                        }}
                                        render={({ field, fieldState }) => (
                                            <ControllerInput
                                                label="Maximum Selections"
                                                type="number"
                                                {...field}
                                                error={fieldState.error?.message}
                                            />
                                        )}
                                    />
                                </div>
                            </>
                        )}
                    </div>

                    {questionType !== "text" && (
                        <div className="border rounded p-3 mb-3">
                            <div className="d-flex justify-content-between align-items-center mb-3">
                                <h6 className="mb-0">Question Options</h6>
                                <button
                                    type="button"
                                    className="btn btn-sm btn-primary"
                                    onClick={handleAddOption}
                                >
                                    + Add More Option
                                </button>
                            </div>

                            {optionFields.length === 0 && (
                                <p className="text-muted mb-0">
                                    Add at least two options for this question.
                                </p>
                            )}

                            {optionFields.map((option, index) => (
                                <div
                                    className="row align-items-center mb-2"
                                    key={option.id}
                                >
                                    <div className="col-md-2">
                                        <label className="form-label">
                                            Option {index + 1}
                                        </label>
                                        <input
                                            className="form-control"
                                            value={makeOptionLabel(index)}
                                            readOnly
                                        />
                                    </div>

                                    <div className="col-md-8">
                                        <Controller
                                            name={`options.${index}.opt_text`}
                                            control={control}
                                            rules={{
                                                required: "Option text is required.",
                                                validate: (value) =>
                                                    String(value || "").trim().length > 0 ||
                                                    "Option text is required."
                                            }}
                                            render={({ field, fieldState }) => (
                                                <>
                                                    <label className="form-label">
                                                        Option Text
                                                    </label>
                                                    <input
                                                        {...field}
                                                        className="form-control"
                                                        placeholder={`Enter option ${index + 1}`}
                                                        maxLength={500}
                                                    />
                                                    {fieldState.error && (
                                                        <small className="text-danger">
                                                            {fieldState.error.message}
                                                        </small>
                                                    )}
                                                </>
                                            )}
                                        />
                                    </div>

                                    <div className="col-md-2">
                                        <button
                                            type="button"
                                            className="btn btn-sm btn-outline-danger mt-4"
                                            onClick={() => handleRemoveOption(index)}
                                            disabled={optionFields.length <= 2}
                                            title={
                                                optionFields.length <= 2
                                                    ? "At least two options are required"
                                                    : "Remove option"
                                            }
                                        >
                                            Remove
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}

                    <div className="d-flex justify-content-end gap-2 mt-3">
                        <button
                            type="button"
                            className="btn btn-secondary"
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
                            {saving ? "Saving..." : editData ? "Update" : "Save"}
                        </button>
                    </div>
                </form>
            </Modal>
        </div>
    );
};

export default FeedbackQuestionMaster;
