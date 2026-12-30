
import React, { useCallback, useEffect, useState } from "react";
import { useForm, Controller } from "react-hook-form";
import Modal from "../../../components/form/Modal";
import ControllerInput from "../../../components/form/ControllerInput";
import DataTable from "../../../components/form/ServerSideDataTable";
import FormSection from "../../../components/form/FormSection";
import AlertMessage from "../../../components/form/AlertMessage";
import {
    getFeedbackCategories,
    addFeedbackCategory,
    updateFeedbackCategory,
    deleteFeedbackCategory
} from "../../../api/feedback.js";

const DEFAULT_FORM = {
    category_name: "",
    order_by: 0
};

const FeedbackCategoryMaster = () => {
    const { control, handleSubmit, reset } = useForm({
        defaultValues: DEFAULT_FORM
    });

    const [categories, setCategories] = useState([]);
    const [showModal, setShowModal] = useState(false);
    const [editData, setEditData] = useState(null);
    const [errorMessage, setErrorMessage] = useState("");
    const [successMessage, setSuccessMessage] = useState("");
    const [loading, setLoading] = useState(false);
    const [total, setTotal] = useState(0);

    const [tableParams, setTableParams] = useState({
        page: 1,
        size: 10,
        search: "",
        sortField: "order_by",
        sortOrder: "asc",
        filters: {}
    });

    const fetchCategories = useCallback(async (params) => {
        try {
            setLoading(true);
            setErrorMessage("");

            const response = await getFeedbackCategories({
                page: params.page,
                size: params.size,
                search: params.search,
                sortField: params.sortField,
                sortOrder: params.sortOrder,
                filters: JSON.stringify(params.filters || {})
            });

            if (response?.success && Array.isArray(response.data)) {
                setCategories(response.data);
                setTotal(Number(response.total) || 0);
            } else {
                setCategories([]);
                setTotal(0);
                setErrorMessage(
                    response?.message ||
                    "Failed to fetch feedback categories."
                );
            }
        } catch (error) {
            console.error("Fetch feedback categories:", error);
            setCategories([]);
            setTotal(0);
            setErrorMessage(
                error.response?.data?.message ||
                "Failed to fetch feedback categories."
            );
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchCategories(tableParams);
    }, [fetchCategories, tableParams]);

    const handleTableChange = (params) => {
        setTableParams((previous) => ({
            ...previous,
            ...params,
            page: params.page ?? previous.page,
            size: params.size ?? previous.size,
            filters: params.filters ?? previous.filters
        }));
    };

    const refreshCategories = async () => {
        await fetchCategories(tableParams);
    };

    const handleAdd = () => {
        setEditData(null);
        reset(DEFAULT_FORM);
        setErrorMessage("");
        setShowModal(true);
    };

    const handleEdit = (category) => {
        setEditData(category);
        reset({
            category_name: category.category_name || "",
            order_by: category.order_by ?? 0
        });
        setErrorMessage("");
        setShowModal(true);
    };

    const onSubmit = async (formData) => {
        try {
            setErrorMessage("");
            setSuccessMessage("");

            const payload = {
                category_name: String(formData.category_name || "").trim(),
                order_by: Number(formData.order_by ?? 0)
            };

            const response = editData
                ? await updateFeedbackCategory(editData.id, payload)
                : await addFeedbackCategory(payload);

            if (response?.success === false) {
                setErrorMessage(
                    response.message || "Failed to save feedback category."
                );
                return;
            }

            setShowModal(false);
            setEditData(null);
            reset(DEFAULT_FORM);

            setSuccessMessage(
                editData
                    ? "Feedback category updated successfully."
                    : "Feedback category added successfully."
            );

            // Return to the first page after adding a new record.
            const nextParams = {
                ...tableParams,
                page: editData ? tableParams.page : 1
            };

            setTableParams(nextParams);
            await fetchCategories(nextParams);
        } catch (error) {
            console.error("Save feedback category:", error);
            setErrorMessage(
                error.response?.data?.message ||
                "Failed to save feedback category."
            );
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm("Are you sure you want to delete this category?")) {
            return;
        }

        try {
            setErrorMessage("");
            setSuccessMessage("");

            const response = await deleteFeedbackCategory(id);

            if (response?.success === false) {
                setErrorMessage(
                    response.message || "Failed to delete feedback category."
                );
                return;
            }

            setSuccessMessage("Feedback category deleted successfully.");

            // If the last row on the page was deleted, go back one page.
            const nextPage =
                categories.length === 1 && tableParams.page > 1
                    ? tableParams.page - 1
                    : tableParams.page;

            const nextParams = {
                ...tableParams,
                page: nextPage
            };

            setTableParams(nextParams);
            await fetchCategories(nextParams);
        } catch (error) {
            console.error("Delete feedback category:", error);
            setErrorMessage(
                error.response?.data?.message ||
                "Failed to delete feedback category."
            );
        }
    };

    return (
        <div className="container mt-4">
            <div className="d-flex justify-content-between align-items-center mb-3">
                <FormSection title="Feedback Category Master" />

                <button
                    type="button"
                    className="btn btn-primary"
                    onClick={handleAdd}
                >
                    Add Category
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
                    Loading feedback categories...
                </div>
            )}

            <DataTable
                title="Feedback Categories"
                columns={[
                    { label: "Sr. No.", field: "sr_no" },
                    {
                        label: "Category Name",
                        field: "category_name",
                        sortable: true,
                        filterable: true
                    },
                    {
                        label: "Display Order",
                        field: "order_by",
                        sortable: true,
                        filterable: true
                    },
                    { label: "Actions", field: "action" }
                ]}
                data={categories.map((category, index) => ({
                    id: category.id,
                    sr_no:
                        (tableParams.page - 1) * tableParams.size +
                        index +
                        1,
                    category_name: category.category_name || "-",
                    order_by: category.order_by ?? 0,
                    action: (
                        <div className="d-flex gap-2">
                            <button
                                type="button"
                                className="btn btn-sm btn-warning"
                                onClick={() => handleEdit(category)}
                            >
                                Edit
                            </button>

                            <button
                                type="button"
                                className="btn btn-sm btn-danger"
                                onClick={() => handleDelete(category.id)}
                            >
                                Delete
                            </button>
                        </div>
                    )
                }))}
                serverSide={true}
                total={total}
                page={tableParams.page}
                size={tableParams.size}
                searchable={true}
                exportable={false}
                rowsPerPageOptions={[10, 25, 50, 100, 500]}
                onChange={handleTableChange}
            />

            <Modal
                show={showModal}
                title={
                    editData
                        ? "Edit Feedback Category"
                        : "Add Feedback Category"
                }
                onClose={() => setShowModal(false)}
                classname="modal-lg"
                showBtn={false}
            >
                <form onSubmit={handleSubmit(onSubmit)}>
                    <div className="row">
                        <div className="col-md-8">
                            <Controller
                                name="category_name"
                                control={control}
                                rules={{
                                    required: "Category name is required",
                                    validate: (value) =>
                                        String(value || "").trim().length > 0 ||
                                        "Category name is required",
                                    maxLength: {
                                        value: 100,
                                        message:
                                            "Category name cannot exceed 100 characters"
                                    }
                                }}
                                render={({ field, fieldState }) => (
                                    <ControllerInput
                                        label="Category Name"
                                        {...field}
                                        error={fieldState.error?.message}
                                    />
                                )}
                            />
                        </div>

                        <div className="col-md-4">
                            <Controller
                                name="order_by"
                                control={control}
                                rules={{
                                    required: "Display order is required",
                                    validate: (value) =>
                                        (
                                            Number.isInteger(Number(value)) &&
                                            Number(value) >= 0 &&
                                            Number(value) <= 4294967295
                                        ) ||
                                        "Enter a valid non-negative display order"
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
                    </div>

                    <div className="mt-3 text-end">
                        <button
                            className="btn btn-secondary me-2"
                            type="button"
                            onClick={() => setShowModal(false)}
                        >
                            Cancel
                        </button>

                        <button
                            className="btn btn-success"
                            type="submit"
                        >
                            {editData ? "Update" : "Save"}
                        </button>
                    </div>
                </form>
            </Modal>
        </div>
    );
};

export default FeedbackCategoryMaster;