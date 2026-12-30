import { useEffect, useState } from "react";
import { Icon } from "@iconify/react/dist/iconify.js";
import axios from "axios";
import baseURL from "../../utils/baseUrl";
import "../../assets/css/mastercom.css";
import "../../assets/css/academicOfflineFeeReport.css";
import "../../assets/css/editdelete.css";
import "../../assets/css/leadManagement.css";

const FOLLOW_UPS_API = `${baseURL}/api/admin/leads/follow-ups`;

const requestConfig = (params = {}) => {
    const token = localStorage.getItem("token");
    const academicYearId =
        localStorage.getItem("academic_year_id") ||
        localStorage.getItem("academicYearId");
    return {
        headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
            ...(academicYearId ? { "X-Academic-Year-Id": academicYearId } : {}),
        },
        params: academicYearId ? { ...params, academic_year_id: academicYearId } : params,
    };
};

const getFollowUps = (params = {}) => axios.get(FOLLOW_UPS_API, requestConfig(params));

const createFollowUp = async (data) =>
    (await axios.post(FOLLOW_UPS_API, data, requestConfig())).data;

const updateFollowUp = async (id, data) =>
    (await axios.put(`${FOLLOW_UPS_API}/${id}`, data, requestConfig())).data;

const deleteFollowUp = async (id) =>
    (await axios.delete(`${FOLLOW_UPS_API}/${id}`, requestConfig())).data;

const completeFollowUp = async (id, data = {}) =>
    (await axios.patch(`${FOLLOW_UPS_API}/${id}/complete`, data, requestConfig())).data;

const getFollowUpLeads = async (params = {}) =>
    (await axios.get(`${FOLLOW_UPS_API}/leads`, requestConfig(params))).data;

const initialForm = {
    lead_id: "",
    followup_at: "",
    type: "Call",
    counselor_id: "",
    status: "Pending",
    discussion: "",
    response: "",
    next_followup_at: ""
};

const FollowUps = () => {
    const [followUps, setFollowUps] = useState([]);

    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [completing, setCompleting] = useState(false);

    const [error, setError] = useState("");

    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("");
    const [typeFilter, setTypeFilter] = useState("");

    const [showModal, setShowModal] = useState(false);
    const [editingId, setEditingId] = useState(null);

    const [form, setForm] = useState(initialForm);

    const [leads, setLeads] = useState([]);
    const [leadSearch, setLeadSearch] = useState("");
    const [leadLoading, setLeadLoading] = useState(false);

    const getResponseData = (response) => {
        if (Array.isArray(response)) {
            return response;
        }

        if (Array.isArray(response?.data)) {
            return response.data;
        }

        if (Array.isArray(response?.data?.data)) {
            return response.data.data;
        }

        return [];
    };

    const getToday = () => {
        const date = new Date();

        const year = date.getFullYear();

        const month = String(
            date.getMonth() + 1
        ).padStart(2, "0");

        const day = String(
            date.getDate()
        ).padStart(2, "0");

        return `${year}-${month}-${day}`;
    };

    const getCurrentTime = () => {
        const date = new Date();

        const hours = String(
            date.getHours()
        ).padStart(2, "0");

        const minutes = String(
            date.getMinutes()
        ).padStart(2, "0");

        return `${hours}:${minutes}`;
    };

    const formatDateTimeInput = (value) => {
        if (!value) {
            return "";
        }

        const date = new Date(value);

        if (Number.isNaN(date.getTime())) {
            return "";
        }

        const year =
            date.getFullYear();

        const month = String(
            date.getMonth() + 1
        ).padStart(2, "0");

        const day = String(
            date.getDate()
        ).padStart(2, "0");

        const hours = String(
            date.getHours()
        ).padStart(2, "0");

        const minutes = String(
            date.getMinutes()
        ).padStart(2, "0");

        return `${year}-${month}-${day}T${hours}:${minutes}`;
    };

    const formatDisplayDateTime = (value) => {
        if (!value) {
            return "-";
        }

        const date = new Date(value);

        if (Number.isNaN(date.getTime())) {
            return "-";
        }

        const day = String(
            date.getDate()
        ).padStart(2, "0");

        const month = String(
            date.getMonth() + 1
        ).padStart(2, "0");

        const year =
            date.getFullYear();

        const hours = String(
            date.getHours()
        ).padStart(2, "0");

        const minutes = String(
            date.getMinutes()
        ).padStart(2, "0");

        return `${day}-${month}-${year} ${hours}:${minutes}`;
    };

    const loadLeads = async (
        searchValue = ""
    ) => {
        try {
            setLeadLoading(true);

            const response =
                await getFollowUpLeads({
                    search: searchValue,
                    page: 1,
                    limit: 50
                });

            setLeads(
                getResponseData(response)
            );
        } catch (err) {
            console.error(err);

            setError(
                err?.response?.data?.message ||
                    "Unable to load leads."
            );
        } finally {
            setLeadLoading(false);
        }
    };

    const loadFollowUps = async () => {
        try {
            setLoading(true);
            setError("");

            const response =
                await getFollowUps({
                    search,
                    status: statusFilter,
                    type: typeFilter,
                    page: 1,
                    limit: 100
                });

            setFollowUps(
                getResponseData(response)
            );
        } catch (err) {
            console.error(err);

            setError(
                err?.response?.data?.message ||
                    "Unable to load follow-ups."
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadFollowUps();
        loadLeads();
    }, []);

    const handleChange = (e) => {
        const {
            name,
            value
        } = e.target;

        setForm((previous) => ({
            ...previous,
            [name]: value
        }));
    };

    const openAddModal = () => {
        setEditingId(null);

        setForm({
            ...initialForm,
            followup_at:
                `${getToday()}T${getCurrentTime()}`
        });

        setLeadSearch("");
        loadLeads("");

        setError("");
        setShowModal(true);
    };

    const openEditModal = (followUp) => {
        setEditingId(
            followUp.id
        );

        setForm({
            lead_id:
                followUp.lead_id ||
                followUp.lead?.id ||
                "",

            followup_at:
                formatDateTimeInput(
                    followUp.followup_at
                ),

            type:
                followUp.type ||
                "Call",

            counselor_id:
                followUp.counselor_id ||
                "",

            status:
                followUp.status ||
                "Pending",

            discussion:
                followUp.discussion ||
                "",

            response:
                followUp.response ||
                "",

            next_followup_at:
                formatDateTimeInput(
                    followUp.next_followup_at
                )
        });

        const lead =
            leads.find(
                (item) =>
                    String(item.id) ===
                    String(
                        followUp.lead_id ||
                            followUp.lead?.id
                    )
            );

        setLeadSearch(
            lead
                ? `${lead.lead_no || ""} - ${lead.student_name || ""} - ${lead.mobile || ""}`
                : followUp.lead?.student_name ||
                      ""
        );

        setError("");
        setShowModal(true);
    };

    const closeModal = () => {
        if (saving) {
            return;
        }

        setShowModal(false);
        setEditingId(null);
        setForm(initialForm);
        setLeadSearch("");
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!form.lead_id) {
            setError(
                "Please select a lead."
            );
            return;
        }

        if (!form.followup_at) {
            setError(
                "Follow-up date and time is required."
            );
            return;
        }

        try {
            setSaving(true);
            setError("");

            const payload = {
                lead_id:
                    form.lead_id,

                followup_at:
                    form.followup_at
                        ? new Date(
                              form.followup_at
                          ).toISOString()
                        : null,

                type:
                    form.type ||
                    "Call",

                counselor_id:
                    form.counselor_id ||
                    null,

                status:
                    form.status ||
                    "Pending",

                discussion:
                    form.discussion ||
                    null,

                response:
                    form.response ||
                    null,

                next_followup_at:
                    form.next_followup_at
                        ? new Date(
                              form.next_followup_at
                          ).toISOString()
                        : null
            };

            if (editingId) {
                await updateFollowUp(
                    editingId,
                    payload
                );
            } else {
                await createFollowUp(
                    payload
                );
            }

            setShowModal(false);
            setEditingId(null);
            setForm(initialForm);
            setLeadSearch("");

            await loadFollowUps();
        } catch (err) {
            console.error(err);

            setError(
                err?.response?.data?.message ||
                    "Unable to save follow-up."
            );
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (
        id
    ) => {
        const confirmed =
            window.confirm(
                "Are you sure you want to delete this follow-up?"
            );

        if (!confirmed) {
            return;
        }

        try {
            setLoading(true);
            setError("");

            await deleteFollowUp(id);

            await loadFollowUps();
        } catch (err) {
            console.error(err);

            setError(
                err?.response?.data?.message ||
                    "Unable to delete follow-up."
            );
        } finally {
            setLoading(false);
        }
    };

    const handleComplete = async (
        id
    ) => {
        const confirmed =
            window.confirm(
                "Mark this follow-up as completed?"
            );

        if (!confirmed) {
            return;
        }

        try {
            setCompleting(true);
            setError("");

            await completeFollowUp(
                id,
                {
                    completed_at:
                        new Date().toISOString()
                }
            );

            await loadFollowUps();
        } catch (err) {
            console.error(err);

            setError(
                err?.response?.data?.message ||
                    "Unable to complete follow-up."
            );
        } finally {
            setCompleting(false);
        }
    };

    const handleSearch = async (
        e
    ) => {
        e.preventDefault();

        await loadFollowUps();
    };

    const getLeadName = (
        followUp
    ) => {
        return (
            followUp.lead?.student_name ||
            followUp.student_name ||
            "-"
        );
    };

    const getLeadNo = (
        followUp
    ) => {
        return (
            followUp.lead?.lead_no ||
            followUp.lead_no ||
            "-"
        );
    };

    const getParentName = (
        followUp
    ) => {
        return (
            followUp.lead?.parent_name ||
            followUp.parent_name ||
            "-"
        );
    };

    const getMobile = (
        followUp
    ) => {
        return (
            followUp.lead?.mobile ||
            followUp.mobile ||
            "-"
        );
    };

    const getStatusClass = (
        status
    ) => {
        switch (
            String(
                status || ""
            ).toLowerCase()
        ) {
            case "pending":
                return "bg-warning-subtle text-warning-main";

            case "completed":
                return "bg-success-subtle text-success-main";

            case "cancelled":
                return "bg-danger-subtle text-danger-main";

            default:
                return "bg-secondary-subtle text-secondary-main";
        }
    };

    const getTypeClass = (
        type
    ) => {
        switch (type) {
            case "Call":
                return "bg-primary-subtle text-primary-main";

            case "WhatsApp":
                return "bg-success-subtle text-success-main";

            case "Email":
                return "bg-info-subtle text-info-main";

            case "Visit":
                return "bg-warning-subtle text-warning-main";

            default:
                return "bg-secondary-subtle text-secondary-main";
        }
    };

    const getStats = () => {
        const today =
            getToday();

        const total =
            followUps.length;

        const pending =
            followUps.filter(
                (item) =>
                    String(
                        item.status || ""
                    ).toLowerCase() ===
                    "pending"
            ).length;

        const completed =
            followUps.filter(
                (item) =>
                    String(
                        item.status || ""
                    ).toLowerCase() ===
                    "completed"
            ).length;

        const overdue =
            followUps.filter(
                (item) => {
                    if (
                        String(
                            item.status || ""
                        ).toLowerCase() !==
                        "pending"
                    ) {
                        return false;
                    }

                    if (
                        !item.followup_at
                    ) {
                        return false;
                    }

                    const value =
                        String(
                            item.followup_at
                        ).substring(
                            0,
                            10
                        );

                    return value < today;
                }
            ).length;

        return {
            total,
            pending,
            completed,
            overdue
        };
    };

    const stats =
        getStats();

    return (
        <div className="row gy-3 chfi-wrapper lead-management">

            {/* ================= ERROR ================= */}

            {error && (
                <div className="col-12">

                    <div className="alert alert-danger d-flex align-items-center gap-2 mb-0">

                        <i className="ri-error-warning-line"></i>

                        <span>
                            {error}
                        </span>

                    </div>

                </div>
            )}

            {/* ================= STATS ================= */}

            <div className="col-12">
                <div className="lm-summary-grid lm-summary-grid-four">
                    {[
                        { label: "Total Follow-Ups", value: stats.total },
                        { label: "Pending", value: stats.pending },
                        { label: "Completed", value: stats.completed },
                        { label: "Overdue", value: stats.overdue },
                    ].map((item) => (
                        <div key={item.label} className="lm-summary-card">
                            <div className="lm-summary-head">{item.label}</div>
                            <div className="lm-summary-body">
                                <h4 className="lm-summary-value">{item.value}</h4>
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            {/* ================= LIST ================= */}

            <div className="col-12">

                <div className="card chfi-card">
                    <div className="card-header">
                        <div className="header-row">
                            <span className="header-icon">
                                <Icon icon="lucide:list" />
                            </span>
                            <h6 className="card-title">Follow-Up List</h6>
                            <button
                                type="button"
                                className="export-btn lm-header-primary lm-card-add"
                                onClick={openAddModal}
                            >
                                <Icon icon="lucide:plus" />
                                Add Follow-Up
                            </button>
                        </div>
                    </div>

                    <div className="card-body">
                        <div className="lm-filter-panel">
                            <form onSubmit={handleSearch} className="lm-search-bar">
                                <div className="lm-search-field">
                                    <Icon icon="lucide:search" className="lm-search-icon" />
                                    <input
                                        type="text"
                                        className="form-control"
                                        placeholder="Search lead, parent, mobile..."
                                        value={search}
                                        onChange={(e) => setSearch(e.target.value)}
                                    />
                                </div>

                                <select
                                    className="form-select lm-filter-select"
                                    value={
                                        statusFilter
                                    }
                                    onChange={(
                                        e
                                    ) =>
                                        setStatusFilter(
                                            e
                                                .target
                                                .value
                                        )
                                    }
                                >

                                    <option value="">
                                        All Status
                                    </option>

                                    <option value="Pending">
                                        Pending
                                    </option>

                                    <option value="Completed">
                                        Completed
                                    </option>

                                    <option value="Cancelled">
                                        Cancelled
                                    </option>

                                </select>

                                <select
                                    className="form-select lm-filter-select"
                                    value={
                                        typeFilter
                                    }
                                    onChange={(
                                        e
                                    ) =>
                                        setTypeFilter(
                                            e
                                                .target
                                                .value
                                        )
                                    }
                                >

                                    <option value="">
                                        All Types
                                    </option>

                                    <option value="Call">
                                        Call
                                    </option>

                                    <option value="WhatsApp">
                                        WhatsApp
                                    </option>

                                    <option value="Email">
                                        Email
                                    </option>

                                    <option value="Visit">
                                        Visit
                                    </option>

                                </select>

                                <button
                                    type="submit"
                                    className="btn-submit"
                                >
                                    <Icon icon="lucide:search" />
                                    Search
                                </button>

                            </form>

                        </div>

                        <div className="report-table-wrap">

                            <table className="table report-table mb-0">

                                <thead>

                                    <tr>

                                        <th>
                                            #
                                        </th>

                                        <th>
                                            Lead
                                        </th>

                                        <th>
                                            Parent
                                        </th>

                                        <th>
                                            Mobile
                                        </th>

                                        <th>
                                            Follow-Up
                                        </th>

                                        <th>
                                            Type
                                        </th>

                                        <th>
                                            Status
                                        </th>

                                        <th>
                                            Discussion
                                        </th>

                                        <th>
                                            Next Follow-Up
                                        </th>

                                        <th className="text-center">
                                            Action
                                        </th>

                                    </tr>

                                </thead>

                                <tbody>

                                    {loading ? (
                                        <tr>

                                            <td
                                                colSpan="10"
                                                className="text-center lm-empty-cell"
                                            >

                                                <div className="d-flex flex-column align-items-center gap-2">

                                                    <span
                                                        className="spinner-border text-primary"
                                                        role="status"
                                                    ></span>

                                                    <span className="text-secondary-light">
                                                        Loading follow-ups...
                                                    </span>

                                                </div>

                                            </td>

                                        </tr>
                                    ) : followUps.length ===
                                      0 ? (
                                        <tr>

                                            <td
                                                colSpan="10"
                                                className="text-center lm-empty-cell"
                                            >

                                                <div className="d-flex flex-column align-items-center">

                                                    <div className="lm-empty-icon">

                                                        <i className="ri-phone-line fs-4"></i>

                                                    </div>

                                                    <h6 className="mb-1">
                                                        No follow-ups found
                                                    </h6>

                                                    <p className="text-secondary-light mb-16">
                                                        Start by adding
                                                        a new lead
                                                        follow-up.
                                                    </p>

                                                    <button
                                                        type="button"
                                                        className="btn btn-primary btn-sm"
                                                        onClick={
                                                            openAddModal
                                                        }
                                                    >

                                                        <i className="ri-add-line me-1"></i>

                                                        Add Follow-Up

                                                    </button>

                                                </div>

                                            </td>

                                        </tr>
                                    ) : (
                                        followUps.map(
                                            (
                                                followUp,
                                                index
                                            ) => {

                                                const status =
                                                    followUp.status ||
                                                    "Pending";

                                                return (
                                                    <tr
                                                        key={
                                                            followUp.id
                                                        }
                                                    >

                                                        <td>
                                                            {
                                                                index +
                                                                1
                                                            }
                                                        </td>

                                                        <td>

                                                            <div className="d-flex align-items-center gap-12">

                                                                <div className="lm-avatar">

                                                                    {(
                                                                        getLeadName(
                                                                            followUp
                                                                        ) ||
                                                                        "S"
                                                                    )
                                                                        .charAt(
                                                                            0
                                                                        )
                                                                        .toUpperCase()}

                                                                </div>

                                                                <div>

                                                                    <h6 className="text-md mb-0">
                                                                        {
                                                                            getLeadName(
                                                                                followUp
                                                                            )
                                                                        }
                                                                    </h6>

                                                                    <span className="text-sm text-secondary-light">
                                                                        {
                                                                            getLeadNo(
                                                                                followUp
                                                                            )
                                                                        }
                                                                    </span>

                                                                </div>

                                                            </div>

                                                        </td>

                                                        <td>
                                                            {
                                                                getParentName(
                                                                    followUp
                                                                )
                                                            }
                                                        </td>

                                                        <td>
                                                            {
                                                                getMobile(
                                                                    followUp
                                                                )
                                                            }
                                                        </td>

                                                        <td>

                                                            <div className="fw-semibold">
                                                                {
                                                                    formatDisplayDateTime(
                                                                        followUp.followup_at
                                                                    )
                                                                }
                                                            </div>

                                                        </td>

                                                        <td>

                                                            <span
                                                                className={`badge ${getTypeClass(
                                                                    followUp.type
                                                                )} px-12 py-4 rounded-pill`}
                                                            >
                                                                {
                                                                    followUp.type ||
                                                                    "Call"
                                                                }
                                                            </span>

                                                        </td>

                                                        <td>

                                                            <span
                                                                className={`badge ${getStatusClass(
                                                                    status
                                                                )} px-12 py-4 rounded-pill`}
                                                            >
                                                                {
                                                                    status
                                                                }
                                                            </span>

                                                        </td>

                                                        <td>

                                                            <span
                                                                className="text-sm"
                                                                title={
                                                                    followUp.discussion ||
                                                                    ""
                                                                }
                                                            >
                                                                {
                                                                    followUp.discussion
                                                                        ? String(
                                                                              followUp.discussion
                                                                          ).length >
                                                                          45
                                                                            ? `${String(
                                                                                  followUp.discussion
                                                                              ).substring(
                                                                                  0,
                                                                                  45
                                                                              )}...`
                                                                            : followUp.discussion
                                                                        : "-"
                                                                }
                                                            </span>

                                                        </td>

                                                        <td>

                                                            {
                                                                followUp.next_followup_at
                                                                    ? formatDisplayDateTime(
                                                                          followUp.next_followup_at
                                                                      )
                                                                    : "-"
                                                            }

                                                        </td>

                                                        <td>

                                                            <div className="table-action-group lm-actions">

                                                                {String(
                                                                    status
                                                                ).toLowerCase() ===
                                                                    "pending" && (
                                                                    <button
                                                                        type="button"
                                                                        className="table-action-btn lm-action-complete"
                                                                        title="Complete"
                                                                        onClick={() =>
                                                                            handleComplete(
                                                                                followUp.id
                                                                            )
                                                                        }
                                                                        disabled={
                                                                            completing
                                                                        }
                                                                    >
                                                                        Complete
                                                                    </button>
                                                                )}

                                                                <button
                                                                    type="button"
                                                                    className="table-action-btn table-action-edit"
                                                                    title="Edit"
                                                                    onClick={() =>
                                                                        openEditModal(
                                                                            followUp
                                                                        )
                                                                    }
                                                                >
                                                                    Edit
                                                                </button>

                                                                <button
                                                                    type="button"
                                                                    className="table-action-btn table-action-delete"
                                                                    title="Delete"
                                                                    onClick={() =>
                                                                        handleDelete(
                                                                            followUp.id
                                                                        )
                                                                    }
                                                                >
                                                                    Delete
                                                                </button>

                                                            </div>

                                                        </td>

                                                    </tr>
                                                );
                                            }
                                        )
                                    )}

                                </tbody>

                            </table>

                        </div>

                    </div>

                </div>

            </div>

            {/* ================= MODAL ================= */}

            {showModal && (
                <div
                    className="modal fade show d-block"
                    tabIndex="-1"
                    style={{
                        backgroundColor:
                            "rgba(0, 0, 0, 0.5)"
                    }}
                    onMouseDown={(e) => {

                        if (
                            e.target ===
                            e.currentTarget
                        ) {
                            closeModal();
                        }

                    }}
                >

                    <div className="modal-dialog modal-dialog-centered modal-lg">

                        <div
                            className="modal-content"
                            onMouseDown={(e) =>
                                e.stopPropagation()
                            }
                        >

                            <div className="modal-header">

                                <div>

                                    <h6 className="modal-title mb-1">

                                        {editingId
                                            ? "Edit Follow-Up"
                                            : "Add Follow-Up"}

                                    </h6>

                                    <span className="text-secondary-light text-sm">
                                        Follow-up activity
                                        information
                                    </span>

                                </div>

                                <button
                                    type="button"
                                    className="btn-close"
                                    onClick={
                                        closeModal
                                    }
                                    disabled={
                                        saving
                                    }
                                ></button>

                            </div>

                            <form
                                onSubmit={
                                    handleSubmit
                                }
                            >

                                <div className="modal-body">

                                    {/* ================= LEAD ================= */}

                                    <div className="lm-form-section">

                                        <h6 className="mb-16">

                                            <i className="ri-user-line text-primary-main me-2"></i>

                                            Lead Information

                                        </h6>

                                        <div className="row gy-20">

                                            <div className="col-md-12">

                                                <label className="form-label fw-semibold">
                                                    Lead
                                                    <span className="text-danger ms-1">
                                                        *
                                                    </span>
                                                </label>

                                                <div className="position-relative">

                                                    <input
                                                        type="text"
                                                        className="form-control"
                                                        placeholder="Search student, lead number or mobile..."
                                                        value={
                                                            leadSearch
                                                        }
                                                        onChange={async (
                                                            e
                                                        ) => {

                                                            const value =
                                                                e
                                                                    .target
                                                                    .value;

                                                            setLeadSearch(
                                                                value
                                                            );

                                                            if (
                                                                value.length >=
                                                                2
                                                            ) {
                                                                await loadLeads(
                                                                    value
                                                                );
                                                            } else if (
                                                                value.length ===
                                                                0
                                                            ) {
                                                                await loadLeads(
                                                                    ""
                                                                );
                                                            }

                                                        }}
                                                    />

                                                    {leadLoading && (
                                                        <span className="position-absolute top-50 end-0 translate-middle-y me-16">

                                                            <span className="spinner-border spinner-border-sm text-primary"></span>

                                                        </span>
                                                    )}

                                                </div>

                                                <div className="mt-8">

                                                    <select
                                                        name="lead_id"
                                                        className="form-select"
                                                        value={
                                                            form.lead_id
                                                        }
                                                        onChange={(
                                                            e
                                                        ) => {

                                                            const selectedId =
                                                                e
                                                                    .target
                                                                    .value;

                                                            setForm(
                                                                (
                                                                    previous
                                                                ) => ({
                                                                    ...previous,
                                                                    lead_id:
                                                                        selectedId
                                                                })
                                                            );

                                                            const selectedLead =
                                                                leads.find(
                                                                    (
                                                                        item
                                                                    ) =>
                                                                        String(
                                                                            item.id
                                                                        ) ===
                                                                        String(
                                                                            selectedId
                                                                        )
                                                                );

                                                            if (
                                                                selectedLead
                                                            ) {

                                                                setLeadSearch(
                                                                    `${selectedLead.lead_no || ""} - ${selectedLead.student_name || ""} - ${selectedLead.mobile || ""}`
                                                                );

                                                            }

                                                        }}
                                                        required
                                                    >

                                                        <option value="">
                                                            Select Lead
                                                        </option>

                                                        {leads.map(
                                                            (
                                                                lead
                                                            ) => (
                                                                <option
                                                                    key={
                                                                        lead.id
                                                                    }
                                                                    value={
                                                                        lead.id
                                                                    }
                                                                >
                                                                    {
                                                                        lead.lead_no ||
                                                                        `Lead #${lead.id}`
                                                                    }
                                                                    {" - "}
                                                                    {
                                                                        lead.student_name ||
                                                                        "-"
                                                                    }
                                                                    {" - "}
                                                                    {
                                                                        lead.mobile ||
                                                                        "-"
                                                                    }
                                                                </option>
                                                            )
                                                        )}

                                                    </select>

                                                </div>

                                                {form.lead_id && (
                                                    <div className="mt-8 text-sm text-success-main">

                                                        <i className="ri-checkbox-circle-line me-1"></i>

                                                        Lead selected successfully.

                                                    </div>
                                                )}

                                            </div>

                                        </div>

                                    </div>

                                    

                                    {/* ================= FOLLOW UP ================= */}

                                    <div className="lm-form-section">

                                        <h6 className="mb-16">

                                            <i className="ri-phone-line text-primary-main me-2"></i>

                                            Follow-Up Information

                                        </h6>

                                        <div className="row gy-20">

                                            <div className="col-md-6">

                                                <label className="form-label fw-semibold">
                                                    Follow-Up Date & Time
                                                    <span className="text-danger ms-1">
                                                        *
                                                    </span>
                                                </label>

                                                <input
                                                    type="datetime-local"
                                                    name="followup_at"
                                                    className="form-control"
                                                    value={
                                                        form.followup_at
                                                    }
                                                    onChange={
                                                        handleChange
                                                    }
                                                    required
                                                />

                                            </div>

                                            <div className="col-md-6">

                                                <label className="form-label fw-semibold">
                                                    Follow-Up Type
                                                </label>

                                                <select
                                                    name="type"
                                                    className="form-select"
                                                    value={
                                                        form.type
                                                    }
                                                    onChange={
                                                        handleChange
                                                    }
                                                >

                                                    <option value="Call">
                                                        Call
                                                    </option>

                                                    <option value="WhatsApp">
                                                        WhatsApp
                                                    </option>

                                                    <option value="Email">
                                                        Email
                                                    </option>

                                                    <option value="Visit">
                                                        Visit
                                                    </option>

                                                </select>

                                            </div>

                                            <div className="col-md-6">

                                                <label className="form-label fw-semibold">
                                                    Status
                                                </label>

                                                <select
                                                    name="status"
                                                    className="form-select"
                                                    value={
                                                        form.status
                                                    }
                                                    onChange={
                                                        handleChange
                                                    }
                                                >

                                                    <option value="Pending">
                                                        Pending
                                                    </option>

                                                    <option value="Completed">
                                                        Completed
                                                    </option>

                                                    <option value="Cancelled">
                                                        Cancelled
                                                    </option>

                                                </select>

                                            </div>

                                            <div className="col-md-6">

                                                <label className="form-label fw-semibold">
                                                    Next Follow-Up
                                                </label>

                                                <input
                                                    type="datetime-local"
                                                    name="next_followup_at"
                                                    className="form-control"
                                                    value={
                                                        form.next_followup_at
                                                    }
                                                    onChange={
                                                        handleChange
                                                    }
                                                />

                                            </div>

                                        </div>

                                    </div>

                                    

                                    {/* ================= DISCUSSION ================= */}

                                    <div className="lm-form-section">

                                        <h6 className="mb-16">

                                            <i className="ri-chat-3-line text-primary-main me-2"></i>

                                            Discussion

                                        </h6>

                                        <textarea
                                            name="discussion"
                                            className="form-control"
                                            value={
                                                form.discussion
                                            }
                                            onChange={
                                                handleChange
                                            }
                                            placeholder="Enter discussion details"
                                            rows="4"
                                        ></textarea>

                                    </div>

                                    {/* ================= RESPONSE ================= */}

                                    <div className="lm-form-section">

                                        <h6 className="mb-16">

                                            <i className="ri-reply-line text-primary-main me-2"></i>

                                            Response

                                        </h6>

                                        <textarea
                                            name="response"
                                            className="form-control"
                                            value={
                                                form.response
                                            }
                                            onChange={
                                                handleChange
                                            }
                                            placeholder="Enter lead / parent response"
                                            rows="4"
                                        ></textarea>

                                    </div>

                                </div>

                                <div className="modal-footer">

                                    <button
                                        type="button"
                                        className="btn btn-outline-secondary"
                                        onClick={
                                            closeModal
                                        }
                                        disabled={
                                            saving
                                        }
                                    >
                                        Cancel
                                    </button>

                                    <button
                                        type="submit"
                                        className="btn btn-primary d-flex align-items-center gap-2"
                                        disabled={
                                            saving
                                        }
                                    >

                                        {saving ? (
                                            <>

                                                <span
                                                    className="spinner-border spinner-border-sm"
                                                    role="status"
                                                ></span>

                                                Saving...

                                            </>
                                        ) : (
                                            <>

                                                <i className="ri-save-line"></i>

                                                {editingId
                                                    ? "Update Follow-Up"
                                                    : "Save Follow-Up"}

                                            </>
                                        )}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};
export default FollowUps;