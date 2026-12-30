import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Icon } from "@iconify/react/dist/iconify.js";
import $ from "jquery";
import "datatables.net-dt";
import axios from "axios";
import baseURL from "../../utils/baseUrl";
import "../../assets/css/mastercom.css";
import "../../assets/css/academicOfflineFeeReport.css";
import "../../assets/css/editdelete.css";
import "../../assets/css/leadManagement.css";

const LEADS_API = `${baseURL}/api/admin/leads`;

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
        params: academicYearId
            ? { ...params, academic_year_id: params.academic_year_id ?? academicYearId }
            : params,
    };
};

const getLeads = (params = {}) =>
    axios.get(
        LEADS_API,
        requestConfig({
            ...params,
            next_followup_from: params.next_followup_from || undefined,
            next_followup_to: params.next_followup_to || undefined,
        })
    );

const createLead = async (data) => (await axios.post(LEADS_API, data, requestConfig())).data;

const updateLead = async (id, data) =>
    (await axios.put(`${LEADS_API}/${id}`, data, requestConfig())).data;

const deleteLead = async (id) =>
    (await axios.delete(`${LEADS_API}/${id}`, requestConfig())).data;

const checkDuplicateMobile = async (mobile, exclude_id = 0) =>
    (await axios.get(`${LEADS_API}/check-mobile`, requestConfig({ mobile, exclude_id }))).data;

const getLeadStatuses = async () => (await axios.get(`${LEADS_API}/statuses`, requestConfig())).data;
const getLeadSources = async () => (await axios.get(`${LEADS_API}/sources`, requestConfig())).data;
const getLeadClasses = async () => (await axios.get(`${LEADS_API}/classes`, requestConfig())).data;
const getLeadCounselors = async () =>
    (await axios.get(`${LEADS_API}/counselors`, requestConfig())).data;

const createFollowUp = async (data) =>
    (await axios.post(`${LEADS_API}/follow-ups`, data, requestConfig())).data;

const initialForm = {
    student_name: "",
    date_of_birth: "",
    gender: "",
    class_id: "",
    previous_school: "",
    parent_name: "",
    parent_relation: "",
    mobile: "",
    alternate_mobile: "",
    whatsapp: "",
    mother_mobile: "",
    mother_whatsapp: "",
    email: "",
    address: "",
    city: "",
    lead_source_id: "",
    status_id: "",
    priority: "Medium",
    counselor_id: "",
    enquiry_date: "",
    campus_visit_at: "",
    remarks: "",
};

const initialFollowUp = {
    lead_id: "",
    followup_at: "",
    type: "Call",
    counselor_id: "",
    status: "Pending",
    discussion: "",
    response: "",
    next_followup_at: "",
};

const getResponseData = (response) => {
    if (Array.isArray(response)) return response;
    if (Array.isArray(response?.data)) return response.data;
    if (Array.isArray(response?.data?.data)) return response.data.data;
    if (Array.isArray(response?.data?.rows)) return response.data.rows;
    if (Array.isArray(response?.data?.results)) return response.data.results;
    if (Array.isArray(response?.leads)) return response.leads;
    return [];
};

const readSavedLead = (result) => {
    if (result?.data && !Array.isArray(result.data) && result.data.id) {
        return result.data;
    }
    if (result?.lead?.id) return result.lead;
    if (result?.id) return result;
    return null;
};

const localDateTime = (date = new Date()) => {
    const pad = (n) => String(n).padStart(2, "0");

    return (
        `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}` +
        `T${pad(date.getHours())}:${pad(date.getMinutes())}`
    );
};

const todayString = () => localDateTime().substring(0, 10);

const dateValue = (value, dateOnly = false) => {
    if (!value) return "";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return String(value).substring(0, dateOnly ? 10 : 16);
    }

    const pad = (n) => String(n).padStart(2, "0");
    const result =
        `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

    if (dateOnly) return result;

    return `${result}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

const escapeHtml = (value) =>
    String(value ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");

const formatDateTime = (value) => {
    if (!value) return "Not scheduled";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "Not scheduled";

    return date.toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });
};

const getLeadNextDate = (lead) =>
    lead.next_followup_at ||
    lead.next_follow_up_at ||
    lead.next_follow_up_date ||
    lead.nextFollowupAt ||
    lead.latest_followup?.next_followup_at ||
    lead.latest_followup?.next_follow_up_at ||
    null;

const Leads = () => {
    const navigate = useNavigate();
    const [leads, setLeads] = useState([]);
    const [statuses, setStatuses] = useState([]);
    const [sources, setSources] = useState([]);
    const [classes, setClasses] = useState([]);
    const [counselors, setCounselors] = useState([]);

    const [loading, setLoading] = useState(false);
    const [dropdownLoading, setDropdownLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [checkingMobile, setCheckingMobile] = useState(false);

    const [error, setError] = useState("");
    const [mobileError, setMobileError] = useState("");
    const [followUpError, setFollowUpError] = useState("");
    const [successMessage, setSuccessMessage] = useState("");

    const [search, setSearch] = useState("");
    const [filterStatus, setFilterStatus] = useState("");
    const [filterPriority, setFilterPriority] = useState("");
    const [filterCounselor, setFilterCounselor] = useState("");
    const [filterFollowUp, setFilterFollowUp] = useState("");

    const [showModal, setShowModal] = useState(false);
    const [showFollowUpModal, setShowFollowUpModal] = useState(false);

    const [editingId, setEditingId] = useState(null);
    const [form, setForm] = useState(initialForm);
    const [followUpForm, setFollowUpForm] = useState(initialFollowUp);


    const [nextFollowupFrom, setNextFollowupFrom] = useState("");
    const [nextFollowupTo, setNextFollowupTo] = useState("");
    const [appliedFilters, setAppliedFilters] = useState({
        status: "",
        priority: "",
        counselor: "",
        followUp: "",
        from: "",
        to: "",
    });
    const tableRef = useRef(null);
    const datatableRef = useRef(null);
    const leadsRef = useRef([]);
    const helpersRef = useRef({});
    const actionsRef = useRef({});
    const setupTableRef = useRef(() => {});

    const todayFollowUpCount = useMemo(() => {
        const today = todayString();

        return leads.filter((lead) => {
            const followUp = lead.latest_followup;

            if (!followUp || !followUp.next_followup_at) {
                return false;
            }

            const nextFollowUpDate = dateValue(
                followUp.next_followup_at,
                true
            );

            return (
                nextFollowUpDate === today &&
                String(followUp.status || "").toLowerCase() !== "cancelled"
            );
        }).length;
    }, [leads]);

    const totalNewLeads = useMemo(() => {
        const today = todayString();

        return leads.filter((lead) => {
            const createdDate = dateValue(lead.created_at, true);

            const statusName = String(
                lead.status?.name || lead.status_name || ""
            ).trim().toLowerCase();

            const statusCode = String(
                lead.status?.code || lead.status_code || ""
            ).trim().toUpperCase();

            const isNewLead =
                statusName === "new" || statusCode === "NEW";

            return createdDate === today && isNewLead;
        }).length;
    }, [leads]);

    const loadLeads = async (overrides = {}) => {
        try {
            setLoading(true);
            setError("");

            const params = {
                search,
                page: 1,
                limit: 100,
                next_followup_from: appliedFilters.from,
                next_followup_to: appliedFilters.to,
                ...overrides,
            };

            const response = await getLeads(params);
            const result = response.data;
            const rows = Array.isArray(result?.data)
                ? result.data
                : getResponseData(result);

            setLeads(rows);
            return rows;
        } catch (error) {
            console.error("Error loading leads:", error);
            setError(
                error.response?.data?.message || "Failed to load leads"
            );
            return [];
        } finally {
            setLoading(false);
        }
    };

    const loadDropdowns = async () => {
        try {
            setDropdownLoading(true);

            const [
                statusResponse,
                sourceResponse,
                classResponse,
                counselorResponse,
            ] = await Promise.all([
                getLeadStatuses(),
                getLeadSources(),
                getLeadClasses(),
                getLeadCounselors(),
            ]);

            setStatuses(getResponseData(statusResponse));
            setSources(getResponseData(sourceResponse));
            setClasses(getResponseData(classResponse));
            setCounselors(getResponseData(counselorResponse));
        } catch (err) {
            console.error(err);
            setError(
                err?.response?.data?.message ||
                "Unable to load lead form data."
            );
        } finally {
            setDropdownLoading(false);
        }
    };

    useEffect(() => {
        loadLeads();
        loadDropdowns();
    }, []);

    const getStatusName = (lead) =>
        lead.status?.name || lead.status_name || "-";

    const getSourceName = (lead) =>
        lead.source?.name || lead.source_name || "-";

    const getClassName = (lead) => {
        const selectedClass = classes.find(
            (item) =>
                String(item.id) ===
                String(lead.class_id || lead.applyingClass?.id)
        );

        return (
            lead.applyingClass?.class ||
            lead.applyingClass?.name ||
            selectedClass?.class ||
            selectedClass?.name ||
            "-"
        );
    };

    const getCounselorName = (lead) => {
        const counselor = lead.counselor ||
            counselors.find(
                (item) =>
                    String(item.id) === String(lead.counselor_id)
            );

        if (!counselor) return "-";

        return (
            counselor.name ||
            [counselor.first_name, counselor.last_name]
                .filter(Boolean)
                .join(" ") ||
            "-"
        );
    };

    const getStatusClass = (status) => {
        switch (String(status || "").toLowerCase()) {
            case "new":
                return "bg-primary-subtle text-primary-main";
            case "contacted":
                return "bg-info-subtle text-info-main";
            case "qualified":
                return "bg-warning-subtle text-warning-main";
            case "converted":
                return "bg-success-subtle text-success-main";
            case "lost":
                return "bg-danger-subtle text-danger-main";
            default:
                return "bg-secondary-subtle text-secondary-main";
        }
    };

    const getFollowUpDateClass = (lead) => {
        const value = getLeadNextDate(lead);

        if (!value) return "text-secondary-light";

        const date = new Date(value);
        if (Number.isNaN(date.getTime())) return "text-secondary-light";

        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const followUpDay = new Date(date);
        followUpDay.setHours(0, 0, 0, 0);

        if (followUpDay < today) return "text-danger fw-semibold";
        if (followUpDay.getTime() === today.getTime()) {
            return "text-warning fw-semibold";
        }

        return "text-success-main";
    };

    const filteredLeads = useMemo(() => {
        return leads.filter((lead) => {
            const status = String(getStatusName(lead)).toLowerCase();
            const priority = String(lead.priority || "Medium").toLowerCase();

            const counselorId = String(
                lead.counselor_id || lead.counselor?.id || ""
            );

            const value = getLeadNextDate(lead);
            const nextDate = value ? new Date(value) : null;

            const validDate =
                nextDate && !Number.isNaN(nextDate.getTime());

            const today = new Date();
            today.setHours(0, 0, 0, 0);

            const followupDay = validDate
                ? new Date(nextDate)
                : null;

            if (followupDay) {
                followupDay.setHours(0, 0, 0, 0);
            }

            let matchesFollowUp = true;

            if (appliedFilters.followUp === "scheduled") {
                matchesFollowUp = Boolean(validDate);
            } else if (appliedFilters.followUp === "not_scheduled") {
                matchesFollowUp = !validDate;
            } else if (appliedFilters.followUp === "overdue") {
                matchesFollowUp =
                    Boolean(validDate) && followupDay < today;
            } else if (appliedFilters.followUp === "today") {
                matchesFollowUp =
                    Boolean(validDate) &&
                    followupDay.getTime() === today.getTime();
            } else if (appliedFilters.followUp === "upcoming") {
                matchesFollowUp =
                    Boolean(validDate) && followupDay > today;
            }

            const nextDateString = validDate
                ? [
                    nextDate.getFullYear(),
                    String(nextDate.getMonth() + 1).padStart(2, "0"),
                    String(nextDate.getDate()).padStart(2, "0"),
                ].join("-")
                : "";

            const matchesDateFrom =
                !appliedFilters.from ||
                (nextDateString && nextDateString >= appliedFilters.from);

            const matchesDateTo =
                !appliedFilters.to ||
                (nextDateString && nextDateString <= appliedFilters.to);

            return (
                (!appliedFilters.status ||
                    status === appliedFilters.status.toLowerCase()) &&
                (!appliedFilters.priority ||
                    priority === appliedFilters.priority.toLowerCase()) &&
                (!appliedFilters.counselor ||
                    counselorId === String(appliedFilters.counselor)) &&
                matchesFollowUp &&
                Boolean(matchesDateFrom) &&
                Boolean(matchesDateTo)
            );
        });
    }, [
        leads,
        classes,
        counselors,
        appliedFilters,
    ]);

    leadsRef.current = filteredLeads;
    helpersRef.current = {
        getClassName,
        getSourceName,
        getCounselorName,
        getStatusName,
        getStatusClass,
        getFollowUpDateClass,
    };

    const drawLeadsTable = (rows, resetView = false) => {
        const tableEl = tableRef.current;
        if (!tableEl) return;

        const tableReady =
            datatableRef.current &&
            (!$.fn.dataTable?.isDataTable || $.fn.dataTable.isDataTable(tableEl));

        if (!tableReady) {
            setupTableRef.current();
        }

        const api = datatableRef.current;
        if (!api) return;

        const nextRows = Array.isArray(rows) ? rows : [];
        api.clear();
        if (nextRows.length) api.rows.add(nextRows);
        if (resetView) {
            api.search("");
            api.page(0);
            const searchInput = tableEl
                .closest(".dataTables_wrapper, .dt-container")
                ?.querySelector(".dataTables_filter input, .dt-search input");
            if (searchInput) searchInput.value = "";
        }
        api.draw(false);
    };

    useEffect(() => {
        const setupLeadsTable = () => {
        if (!tableRef.current) return;

        const $table = $(tableRef.current);
        $table.off("click", "[data-lead-action]");
        datatableRef.current = $table.DataTable({
            pageLength: 10,
            lengthMenu: [10, 25, 50, 100],
            ordering: true,
            autoWidth: false,
            destroy: true,
            data: leadsRef.current,
            language: {
                emptyTable: "No data available in table",
                zeroRecords: "No data available in table",
            },
            drawCallback: function () {
                const cell = tableRef.current?.querySelector("td.dt-empty");
                if (!cell || cell.querySelector(".lm-empty-message")) return;
                const message = document.createElement("span");
                message.className = "lm-empty-message";
                message.textContent = cell.textContent;
                cell.textContent = "";
                cell.appendChild(message);
            },
            columns: [
                {
                    data: null,
                    orderable: false,
                    render: (_data, _type, _row, meta) =>
                        meta.settings._iDisplayStart + meta.row + 1,
                },
                {
                    data: "lead_no",
                    defaultContent: "-",
                    render: (data, _type, row) => escapeHtml(data || `#${row.id}`),
                },
                {
                    data: "student_name",
                    defaultContent: "-",
                    render: (data, _type, row) => `
                        <div class="d-flex align-items-center gap-2">
                            <div class="lm-avatar">${escapeHtml((data || "S").charAt(0).toUpperCase())}</div>
                            <div>
                                <div class="fw-semibold">${escapeHtml(data || "-")}</div>
                                <small class="text-secondary-light fw-semibold">${escapeHtml(row.gender || "-")}</small>
                            </div>
                        </div>`,
                },
                {
                    data: "parent_name",
                    defaultContent: "-",
                    render: (_data, _type, row) => `
                        <div class="fw-semibold">${escapeHtml(row.parent_name || "-")}</div>
                        <small class="fw-semibold">${escapeHtml(row.mobile || "-")}</small><br/>
                        <small class="fw-semibold">${escapeHtml(row.mother_mobile || "-")}</small>`,
                },
                {
                    data: "whatsapp",
                    defaultContent: "-",
                    render: (_data, _type, row) => `
                        <small class="fw-semibold">${escapeHtml(row.whatsapp || "-")}</small><br/>
                        <small class="fw-semibold">${escapeHtml(row.mother_whatsapp || "-")}</small>`,
                },
                {
                    data: null,
                    render: (_data, _type, row) => `
                        <div class="fw-semibold">${escapeHtml(helpersRef.current.getClassName(row))}</div>
                        <small class="text-secondary-light fw-semibold">${escapeHtml(helpersRef.current.getSourceName(row))}</small>`,
                },
                {
                    data: "priority",
                    defaultContent: "Medium",
                    render: (data) => {
                        const priority = String(data || "Medium");
                        const tone =
                            priority.toLowerCase() === "high"
                                ? "bg-danger-subtle text-danger-main"
                                : priority.toLowerCase() === "low"
                                    ? "bg-secondary-subtle text-secondary-main"
                                    : "bg-warning-subtle text-warning-main";
                        return `<span class="badge rounded-pill px-3 py-2 ${tone} fw-semibold">${escapeHtml(priority)}</span>`;
                    },
                },
                {
                    data: null,
                    render: (_data, _type, row) => escapeHtml(helpersRef.current.getCounselorName(row)),
                },
                {
                    data: null,
                    render: (_data, _type, row) => {
                        const status = helpersRef.current.getStatusName(row);
                        return `<span class="badge rounded-pill px-3 py-2 fw-semibold ${helpersRef.current.getStatusClass(status)}">${escapeHtml(status)}</span>`;
                    },
                },
                {
                    data: null,
                    render: (_data, _type, row) =>
                        `<div class="${helpersRef.current.getFollowUpDateClass(row)}">${escapeHtml(formatDateTime(getLeadNextDate(row)))}</div>`,
                },
                {
                    data: null,
                    render: (_data, _type, row) =>
                        escapeHtml(
                            [row.latest_followup?.counselor?.first_name, row.latest_followup?.counselor?.last_name]
                                .filter(Boolean)
                                .join(" ") || "-"
                        ),
                },
                {
                    data: null,
                    render: (_data, _type, row) =>
                        escapeHtml(formatDateTime(row.latest_followup?.followup_at)),
                },
                {
                    data: null,
                    orderable: false,
                    searchable: false,
                    className: "text-center",
                    render: (_data, _type, row) => `
                        <div class="table-action-group">
                            <button type="button" class="table-action-btn lm-action-followup lm-icon-only" data-lead-action="followup" data-id="${row.id}" title="Add follow-up" aria-label="Add follow-up"></button>
                            <button type="button" class="table-action-btn table-action-view-document lm-icon-only" data-lead-action="view" data-id="${row.id}" title="View Details follow-up" aria-label="View Details follow-up"></button>
                            <button type="button" class="table-action-btn table-action-edit lm-icon-only" data-lead-action="edit" data-id="${row.id}" title="Edit lead" aria-label="Edit lead"></button>
                        </div>`,
                },
            ],
        });

        $table.on("click", "[data-lead-action]", function () {
            const id = this.getAttribute("data-id");
            const lead = leadsRef.current.find((item) => String(item.id) === String(id));
            if (!lead) return;
            const action = this.getAttribute("data-lead-action");
            if (action === "followup") actionsRef.current.openFollowUpModal(lead);
            else if (action === "view") actionsRef.current.openViewDetailsModal(lead);
            else if (action === "edit") actionsRef.current.openEditModal(lead);
        });
        };

        setupTableRef.current = setupLeadsTable;
        setupLeadsTable();

        return () => {
            const tableEl = tableRef.current;
            if (tableEl) $(tableEl).off("click", "[data-lead-action]");
            datatableRef.current?.destroy();
            datatableRef.current = null;
            setupTableRef.current = () => {};
        };
    }, []);

    useEffect(() => {
        drawLeadsTable(filteredLeads);
    }, [filteredLeads, classes, counselors]);

    const getDefaultStatusId = () => {
        const newStatus = statuses.find(
            (status) => String(status.code || "").toUpperCase() === "NEW"
        );
        return newStatus?.id || "";
    };

    const openAddModal = () => {
        setEditingId(null);
        setForm({
            ...initialForm,
            status_id: getDefaultStatusId(),
            enquiry_date: todayString(),
        });
        setError("");
        setMobileError("");
        setShowModal(true);
    };
    const openViewDetailsModal = (lead) => {
        if (!lead?.id) {
            console.error("Lead ID is missing:", lead);
            return;
        }

        navigate("/dashboard/lead-management/follow-up-details", {
            state: { lead },
        });
    };
    const openEditModal = (lead) => {
        setEditingId(lead.id);

        setForm({
            student_name: lead.student_name || "",
            date_of_birth: dateValue(lead.date_of_birth, true),
            gender: lead.gender || "",
            class_id: lead.class_id || lead.applyingClass?.id || "",
            previous_school: lead.previous_school || "",
            parent_name: lead.parent_name || "",
            parent_relation: lead.parent_relation || "",
            mobile: lead.mobile || "",
            alternate_mobile: lead.alternate_mobile || "",
            whatsapp: lead.whatsapp || "",

            mother_mobile: lead.mother_mobile || "",
            mother_whatsapp: lead.mother_whatsapp || "",

            email: lead.email || "",
            address: lead.address || "",
            city: lead.city || "",
            lead_source_id: lead.lead_source_id || lead.source?.id || "",
            status_id: lead.status_id || lead.status?.id || "",
            priority: lead.priority || "Medium",
            counselor_id: lead.counselor_id || lead.counselor?.id || "",
            enquiry_date: dateValue(lead.enquiry_date, true),
            campus_visit_at: dateValue(lead.campus_visit_at),
            remarks: lead.remarks || "",
        });

        setError("");
        setMobileError("");
        setShowModal(true);
    };

    const closeLeadModal = () => {
        if (saving) return;
        setShowModal(false);
        setEditingId(null);
        setForm(initialForm);
        setMobileError("");
    };

    const handleChange = (event) => {
        const { name, value } = event.target;

        setForm((previous) => ({
            ...previous,
            [name]: value,
        }));

        if (name === "mobile") setMobileError("");
    };

    const handleMobileBlur = async () => {
        const mobile = String(form.mobile || "").trim();

        if (!mobile || mobile.length < 10) return;

        try {
            setCheckingMobile(true);
            setMobileError("");

            const response = await checkDuplicateMobile(
                mobile,
                editingId || ""
            );

            const data = response?.data || response;

            if (data?.duplicate) {
                setMobileError(
                    data.message ||
                    "A lead already exists with this mobile number."
                );
            }
        } catch (err) {
            console.error(err);
        } finally {
            setCheckingMobile(false);
        }
    };

    const handleLeadSubmit = async (event) => {
        event.preventDefault();

        if (mobileError || checkingMobile) return;

        try {
            setSaving(true);
            setError("");

            const payload = {
                student_name: form.student_name.trim(),
                date_of_birth: form.date_of_birth || null,
                gender: form.gender || null,
                class_id: form.class_id || null,
                previous_school: form.previous_school || null,
                parent_name: form.parent_name.trim(),
                parent_relation: form.parent_relation || null,
                mobile: form.mobile.trim(),
                alternate_mobile: form.alternate_mobile || null,
                whatsapp: form.whatsapp || null,

                mother_mobile: form.mother_mobile || "",
                mother_whatsapp: form.mother_whatsapp || "",

                email: form.email || null,
                address: form.address || null,
                city: form.city || null,
                lead_source_id: form.lead_source_id || null,
                status_id: form.status_id || null,
                priority: form.priority || "Medium",
                counselor_id: form.counselor_id || null,
                enquiry_date: form.enquiry_date || null,
                campus_visit_at: form.campus_visit_at || null,
                remarks: form.remarks || null,
            };

            const wasEditing = Boolean(editingId);
            const saved = wasEditing
                ? await updateLead(editingId, payload)
                : await createLead(payload);

            setShowModal(false);
            setEditingId(null);
            setForm(initialForm);
            setSuccessMessage(
                wasEditing
                    ? "Lead updated successfully."
                    : "Lead created successfully."
            );

            if (!wasEditing) {
                const createdLead = readSavedLead(saved);
                if (createdLead) {
                    setLeads((previous) => [
                        createdLead,
                        ...previous.filter(
                            (lead) => String(lead.id) !== String(createdLead.id)
                        ),
                    ]);
                }

                resetFilters();

                const rows = await loadLeads({
                    search: "",
                    next_followup_from: "",
                    next_followup_to: "",
                });
                drawLeadsTable(rows, true);
            } else {
                const rows = await loadLeads();
                drawLeadsTable(rows);
            }
        } catch (err) {
            console.error(err);

            if (err?.response?.status === 409) {
                setMobileError(
                    err?.response?.data?.message ||
                    "A lead already exists with this mobile number."
                );
            } else {
                setError(
                    err?.response?.data?.message ||
                    "Unable to save lead."
                );
            }
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm("Are you sure you want to delete this lead?")) {
            return;
        }

        try {
            setLoading(true);
            setError("");
            await deleteLead(id);
            setSuccessMessage("Lead deleted successfully.");
            const rows = await loadLeads();
            drawLeadsTable(rows);
        } catch (err) {
            console.error(err);
            setError(
                err?.response?.data?.message ||
                "Unable to delete lead."
            );
        } finally {
            setLoading(false);
        }
    };

    const openFollowUpModal = (lead = null) => {
        const now = localDateTime();

        setFollowUpForm({
            ...initialFollowUp,
            lead_id: lead?.id ? String(lead.id) : "",
            counselor_id: lead?.counselor_id
                ? String(lead.counselor_id)
                : "",
            followup_at: now,
        });

        setFollowUpError("");
        setError("");
        setShowFollowUpModal(true);
    };

    const closeFollowUpModal = () => {
        if (saving) return;
        setShowFollowUpModal(false);
        setFollowUpForm(initialFollowUp);
        setFollowUpError("");
    };

    const handleFollowUpChange = (event) => {
        const { name, value } = event.target;

        setFollowUpForm((previous) => ({
            ...previous,
            [name]: value,
        }));
    };

    const handleFollowUpSubmit = async (event) => {
        event.preventDefault();

        if (!followUpForm.lead_id) {
            setFollowUpError("Please select a lead.");
            return;
        }

        if (!followUpForm.followup_at) {
            setFollowUpError("Please select the follow-up date and time.");
            return;
        }

        try {
            setSaving(true);
            setFollowUpError("");

            const payload = {
                lead_id: Number(followUpForm.lead_id),
                followup_at: followUpForm.followup_at,
                type: followUpForm.type,
                counselor_id: followUpForm.counselor_id
                    ? Number(followUpForm.counselor_id)
                    : null,
                status: followUpForm.status,
                discussion: followUpForm.discussion.trim() || null,
                response: followUpForm.response.trim() || null,
                next_followup_at: followUpForm.next_followup_at || null,
            };

            await createFollowUp(payload);

            setShowFollowUpModal(false);
            setFollowUpForm(initialFollowUp);
            setSuccessMessage("Follow-up saved successfully.");

            const rows = await loadLeads();
            drawLeadsTable(rows);
        } catch (err) {
            console.error(err);
            setFollowUpError(
                err?.response?.data?.message ||
                "Unable to save follow-up. Please check the API and required fields."
            );
        } finally {
            setSaving(false);
        }
    };

    const resetFilters = () => {
        setFilterStatus("");
        setFilterPriority("");
        setFilterCounselor("");
        setFilterFollowUp("");
        setSearch("");
        setNextFollowupFrom("");
        setNextFollowupTo("");
        setAppliedFilters({
            status: "",
            priority: "",
            counselor: "",
            followUp: "",
            from: "",
            to: "",
        });
    };

    const applyFilters = async () => {
        const nextApplied = {
            status: filterStatus,
            priority: filterPriority,
            counselor: filterCounselor,
            followUp: filterFollowUp,
            from: nextFollowupFrom,
            to: nextFollowupTo,
        };

        setAppliedFilters(nextApplied);
        await loadLeads({
            next_followup_from: nextApplied.from,
            next_followup_to: nextApplied.to,
        });
    };

    const selectedFollowUpLead = leads.find(
        (lead) => String(lead.id) === String(followUpForm.lead_id)
    );

    const renderField = (
        label,
        name,
        type = "text",
        required = false,
        options = null,
        placeholder = ""
    ) => (
        <div className="col-md-4" key={name}>
            <label className="form-label fw-semibold">
                {label}
                {required && <span className="text-danger ms-1">*</span>}
            </label>

            {options ? (
                <select
                    name={name}
                    className="form-select"
                    value={form[name]}
                    onChange={handleChange}
                    required={required}
                    disabled={dropdownLoading && options === classes}
                >
                    <option value="">Select {label.toLowerCase()}</option>
                    {options.map((option) => (
                        <option key={option.id} value={option.id}>
                            {option.label}
                        </option>
                    ))}
                </select>
            ) : (
                <input
                    type={type}
                    name={name}
                    className={`form-control ${
                        name === "mobile" && mobileError ? "is-invalid" : ""
                    }`}
                    value={form[name]}
                    onChange={handleChange}
                    onBlur={name === "mobile" ? handleMobileBlur : undefined}
                    placeholder={placeholder || `Enter ${label.toLowerCase()}`}
                    required={required}
                />
            )}

            {name === "mobile" && checkingMobile && (
                <small className="text-secondary-light">Checking mobile...</small>
            )}

            {name === "mobile" && mobileError && (
                <div className="text-danger small mt-1">{mobileError}</div>
            )}
        </div>
    );

    actionsRef.current = {
        openFollowUpModal,
        openViewDetailsModal,
        openEditModal,
    };

    return (
        <div className="row gy-3 chfi-wrapper lead-management">
            <div className="col-12">
                <div className="lm-summary-grid">
                    <div className="lm-summary-card">
                        <div className="lm-summary-head">Today's Total Follow Up</div>
                        <div className="lm-summary-body">
                            <h4 className="lm-summary-value">{todayFollowUpCount}</h4>
                        </div>
                    </div>
                    <div className="lm-summary-card">
                        <div className="lm-summary-head">Today's Total New Leads</div>
                        <div className="lm-summary-body">
                            <h4 className="lm-summary-value">{totalNewLeads}</h4>
                        </div>
                    </div>
                </div>
            </div>

            {error && (
                <div className="col-12" key="lead-error">
                    <div className="alert alert-danger alert-dismissible">
                        {error}
                        <button
                            type="button"
                            className="btn-close"
                            onClick={() => setError("")}
                        />
                    </div>
                </div>
            )}

            {successMessage && (
                <div className="col-12" key="lead-success">
                    <div className="alert alert-success alert-dismissible">
                        {successMessage}
                        <button
                            type="button"
                            className="btn-close"
                            onClick={() => setSuccessMessage("")}
                        />
                    </div>
                </div>
            )}

            <div className="col-12" key="lead-table-card">
                <div className="card chfi-card">
                    <div className="card-header">
                        <div className="header-row">
                            <span className="header-icon">
                                <Icon icon="lucide:list" />
                            </span>
                            <h6 className="card-title">Lead List</h6>
                            <button
                                type="button"
                                className="export-btn lm-header-primary lm-card-add"
                                onClick={openAddModal}
                            >
                                <Icon icon="lucide:plus" />
                                Add Lead
                            </button>
                        </div>
                    </div>
                    <div className="card-body">
                        <div className="lm-filter-panel">
                        <div className="row g-3 align-items-end">
                            <div className="col-xl-4 col-md-6">
                                <label className="form-label">Lead Status</label>
                                <select
                                    className="form-select"
                                    value={filterStatus}
                                    onChange={(event) =>
                                        setFilterStatus(event.target.value)
                                    }
                                >
                                    <option value="">All Statuses</option>
                                    {statuses.map((status) => (
                                        <option key={status.id} value={status.name}>
                                            {status.name}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="col-xl-4 col-md-6">
                                <label className="form-label">Priority</label>
                                <select
                                    className="form-select"
                                    value={filterPriority}
                                    onChange={(event) =>
                                        setFilterPriority(event.target.value)
                                    }
                                >
                                    <option value="">All Priorities</option>
                                    <option value="High">High</option>
                                    <option value="Medium">Medium</option>
                                    <option value="Low">Low</option>
                                </select>
                            </div>

                            <div className="col-xl-4 col-md-6">
                                <label className="form-label">Counselor</label>
                                <select
                                    className="form-select"
                                    value={filterCounselor}
                                    onChange={(event) =>
                                        setFilterCounselor(event.target.value)
                                    }
                                >
                                    <option value="">All Counselors</option>
                                    {counselors.map((counselor) => (
                                        <option
                                            key={counselor.id}
                                            value={counselor.id}
                                        >
                                            {counselor.first_name} {counselor.last_name}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            
                            
                                <div className="col-lg-4 col-md-6">
                                    <label className="form-label">
                                        Next Follow-up Date From
                                    </label>
                                    <input
                                        type="date"
                                        className="form-control"
                                        value={nextFollowupFrom}
                                        max={nextFollowupTo || undefined}
                                        onChange={(e) =>
                                            setNextFollowupFrom(e.target.value)
                                        }
                                    />
                                </div>

                                <div className="col-lg-4 col-md-6">
                                    <label className="form-label">
                                        Next Follow-up Date To
                                    </label>
                                    <input
                                        type="date"
                                        className="form-control"
                                        value={nextFollowupTo}
                                        min={nextFollowupFrom || undefined}
                                        onChange={(e) =>
                                            setNextFollowupTo(e.target.value)
                                        }
                                    />
                                </div>

                                <div className="col-lg-4 col-md-12 d-flex gap-2">
                                    <button
                                        type="button"
                                        className="btn-submit"
                                        onClick={applyFilters}
                                        disabled={loading}
                                    >
                                        <Icon
                                            icon="mdi:filter-outline"
                                            className="me-1"
                                        />
                                        Apply Filter
                                    </button>
                                </div>

                        </div>
                        </div>

                        <div className="report-table-wrap">
                            <table
                                ref={tableRef}
                                className="table report-table mb-0"
                                style={{ width: "100%" }}
                            >
                                <thead>
                                    <tr>
                                        <th>#</th>
                                        <th>Lead No.</th>
                                        <th>Student</th>
                                        <th>Parent / Mobile / Mother Mobile</th>
                                        <th>Whatsapp / Mother Whatsapp</th>
                                        <th>Class / Source</th>
                                        <th>Priority</th>
                                        <th>Counselor</th>
                                        <th>Status</th>
                                        <th>Next Follow-up</th>
                                        <th>Last Follow-up Counselor</th>
                                        <th>Last Follow-up Date</th>
                                        <th className="text-center">Actions</th>
                                    </tr>
                                </thead>
                            </table>
                        </div>
                    </div>
                </div>
            </div>

            {/* ADD / EDIT LEAD MODAL */}
            {showModal && (
                <div
                    className="modal fade show d-block"
                    tabIndex="-1"
                    style={{ backgroundColor: "rgba(0,0,0,.5)" }}
                    onMouseDown={(event) => {
                        if (event.target === event.currentTarget) {
                            closeLeadModal();
                        }
                    }}
                >
                    <div className="modal-dialog modal-dialog-centered modal-xl modal-dialog-scrollable">
                        <div
                            className="modal-content"
                            onMouseDown={(event) => event.stopPropagation()}
                        >
                            <div className="modal-header">
                                <div>
                                    <h6 className="modal-title mb-1">
                                        {editingId ? "Edit Lead" : "Add Lead"}
                                    </h6>
                                    <small className="text-secondary-light">
                                        Student enquiry and admission details
                                    </small>
                                </div>

                                <button
                                    type="button"
                                    className="btn-close"
                                    onClick={closeLeadModal}
                                    disabled={saving}
                                />
                            </div>

                            <form onSubmit={handleLeadSubmit}>
                                <div className="modal-body">
                                    <div className="lm-form-section">
                                    <h6 className="mb-3">
                                        <Icon icon="lucide:user-round" className="me-2 text-primary" />
                                        Student Information
                                    </h6>

                                    <div className="row g-3">
                                        {renderField("Student Name", "student_name", "text", true)}
                                        {renderField("Date of Birth", "date_of_birth", "date")}
                                        <div className="col-md-4">
                                            <label className="form-label fw-semibold">Gender</label>
                                            <select
                                                className="form-select"
                                                name="gender"
                                                value={form.gender}
                                                onChange={handleChange}
                                            >
                                                <option value="">Select gender</option>
                                                <option value="Male">Male</option>
                                                <option value="Female">Female</option>
                                                <option value="Other">Other</option>
                                            </select>
                                        </div>

                                        {renderField(
                                            "Applying Class",
                                            "class_id",
                                            "text",
                                            false,
                                            classes.map((item) => ({
                                                id: item.id,
                                                label: item.class || item.name,
                                            }))
                                        )}
                                        {renderField("Previous School", "previous_school")}
                                    </div>

                                    </div>

                                    <div className="lm-form-section">
                                    <h6 className="mb-3">
                                        <Icon icon="lucide:users" className="me-2 text-primary" />
                                        Parent / Guardian Information
                                    </h6>

                                    <div className="row g-3">
                                        {renderField("Parent Name", "parent_name", "text", true)}

                                        <div className="col-md-4">
                                            <label className="form-label fw-semibold">Parent Relation</label>
                                            <select
                                                className="form-select"
                                                name="parent_relation"
                                                value={form.parent_relation}
                                                onChange={handleChange}
                                            >
                                                <option value="">Select relation</option>
                                                <option value="Father">Father</option>
                                                <option value="Mother">Mother</option>
                                                <option value="Guardian">Guardian</option>
                                                <option value="Other">Other</option>
                                            </select>
                                        </div>

                                        {renderField("Mobile", "mobile", "tel", true, null, "Enter mobile number")}
                                        {renderField("Alternate Mobile", "alternate_mobile", "tel")}
                                        {renderField("WhatsApp", "whatsapp", "tel")}

                                        {renderField("Mother Mobile Number", "mother_mobile", "tel")}
                                        {renderField("Mother WhatsApp", "mother_whatsapp", "tel")}

                                        {renderField("Email", "email", "email")}
                                    </div>

                                    </div>

                                    <div className="lm-form-section">
                                    <h6 className="mb-3">
                                        <Icon icon="lucide:map-pin" className="me-2 text-primary" />
                                        Address
                                    </h6>

                                    <div className="row g-3">
                                        <div className="col-md-8">
                                            <label className="form-label fw-semibold">Address</label>
                                            <textarea
                                                className="form-control"
                                                rows="2"
                                                name="address"
                                                value={form.address}
                                                onChange={handleChange}
                                                placeholder="Enter address"
                                            />
                                        </div>
                                        {renderField("City", "city")}
                                    </div>

                                    </div>

                                    <div className="lm-form-section">
                                    <h6 className="mb-3">
                                        <Icon icon="lucide:target" className="me-2 text-primary" />
                                        Lead Information
                                    </h6>

                                    <div className="row g-3">
                                        {renderField(
                                            "Lead Source",
                                            "lead_source_id",
                                            "text",
                                            false,
                                            sources.map((item) => ({
                                                id: item.id,
                                                label: item.name,
                                            }))
                                        )}

                                        {renderField(
                                            "Status",
                                            "status_id",
                                            "text",
                                            false,
                                            statuses.map((item) => ({
                                                id: item.id,
                                                label: item.name,
                                            }))
                                        )}

                                        <div className="col-md-4">
                                            <label className="form-label fw-semibold">Priority</label>
                                            <select
                                                className="form-select"
                                                name="priority"
                                                value={form.priority}
                                                onChange={handleChange}
                                            >
                                                <option value="Low">Low</option>
                                                <option value="Medium">Medium</option>
                                                <option value="High">High</option>
                                            </select>
                                        </div>

                                        {renderField(
                                            "Counselor",
                                            "counselor_id",
                                            "text",
                                            false,
                                            counselors.map((item) => ({
                                                id: item.id,
                                                label:
                                                    item.name ||
                                                    [item.first_name, item.last_name]
                                                        .filter(Boolean)
                                                        .join(" "),
                                            }))
                                        )}

                                        {renderField("Enquiry Date", "enquiry_date", "date")}
                                        {renderField("Campus Visit", "campus_visit_at", "datetime-local")}

                                        <div className="col-12">
                                            <label className="form-label fw-semibold">Remarks</label>
                                            <textarea
                                                className="form-control"
                                                rows="3"
                                                name="remarks"
                                                value={form.remarks}
                                                onChange={handleChange}
                                                placeholder="Enter remarks"
                                            />
                                        </div>
                                    </div>
                                    </div>
                                </div>
                                    <div className="modal-footer">
                                        <button
                                            type="button"
                                            className="btn btn-outline-secondary"
                                            onClick={closeLeadModal}
                                            disabled={saving}
                                        >
                                            Cancel
                                        </button>

                                        <button
                                            type="submit"
                                            className="btn btn-primary"
                                            disabled={saving || checkingMobile || Boolean(mobileError)}
                                        >
                                            {saving ? (
                                                <>
                                                    <span className="spinner-border spinner-border-sm me-2" />
                                                    Saving...
                                                </>
                                            ) : (
                                                <>
                                                    <Icon icon="lucide:save" className="me-1" />
                                                    {editingId ? "Update Lead" : "Save Lead"}
                                                </>
                                            )}
                                        </button>
                                    </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}

            {/* ADD FOLLOW-UP MODAL */}
            {showFollowUpModal && (
                <div
                    className="modal fade show d-block"
                    tabIndex="-1"
                    style={{ backgroundColor: "rgba(0,0,0,.5)" }}
                    onMouseDown={(event) => {
                        if (event.target === event.currentTarget) {
                            closeFollowUpModal();
                        }
                    }}
                >
                    <div className="modal-dialog modal-dialog-centered modal-lg modal-dialog-scrollable">
                        <div
                            className="modal-content"
                            onMouseDown={(event) => event.stopPropagation()}
                        >
                            <div className="modal-header">
                                <div>
                                    <h6 className="modal-title mb-1">
                                        <Icon
                                            icon="lucide:calendar-plus"
                                            className="me-2 text-primary"
                                        />
                                        Add New Follow-up
                                    </h6>
                                    <small className="text-secondary-light">
                                        Record the discussion and schedule the next contact.
                                    </small>
                                </div>

                                <button
                                    type="button"
                                    className="btn-close"
                                    onClick={closeFollowUpModal}
                                    disabled={saving}
                                />
                            </div>

                            <form onSubmit={handleFollowUpSubmit}>
                                <div className="modal-body">
                                    {followUpError && (
                                        <div className="alert alert-danger">
                                            {followUpError}
                                        </div>
                                    )}

                                    <div className="row g-3">
                                        <div className="col-12">
                                            <label
                                                htmlFor="followup-student-name"
                                                className="form-label fw-semibold"
                                            >
                                                Select Lead <span className="text-danger">*</span>
                                            </label>

                                            <input
                                                id="followup-student-name"
                                                type="text"
                                                className="form-control"
                                                value={
                                                    selectedFollowUpLead
                                                        ? `${selectedFollowUpLead.lead_no ? `${selectedFollowUpLead.lead_no} - ` : ""}${selectedFollowUpLead.student_name || ""} | ${selectedFollowUpLead.parent_name || "No parent"} | ${selectedFollowUpLead.mobile || "No mobile"}`
                                                        : ""
                                                }
                                                readOnly
                                            />

                                            {followUpForm.lead_id && (
                                                <small className="text-secondary-light d-block mt-2">
                                                    Selected lead:{" "}
                                                    {selectedFollowUpLead?.student_name || ""}
                                                </small>
                                            )}
                                        </div>

                                        <div className="col-md-6">
                                            <label className="form-label fw-semibold">
                                                Follow-up Date & Time <span className="text-danger">*</span>
                                            </label>
                                            <input
                                                type="datetime-local"
                                                className="form-control"
                                                name="followup_at"
                                                value={followUpForm.followup_at}
                                                onChange={handleFollowUpChange}
                                                required
                                            />
                                        </div>

                                        <div className="col-md-6">
                                            <label className="form-label fw-semibold">Follow-up Type</label>
                                            <select
                                                className="form-select"
                                                name="type"
                                                value={followUpForm.type}
                                                onChange={handleFollowUpChange}
                                                required
                                            >
                                                <option value="Call">Call</option>
                                                <option value="WhatsApp">WhatsApp</option>
                                                <option value="Email">Email</option>
                                                <option value="Visit">Visit</option>
                                            </select>
                                        </div>

                                        <div className="col-md-6">
                                            <label className="form-label fw-semibold">Counselor</label>
                                            <select
                                                className="form-select"
                                                name="counselor_id"
                                                value={followUpForm.counselor_id}
                                                onChange={handleFollowUpChange}
                                            >
                                                <option value="">Select counselor</option>
                                                {counselors.map((counselor) => (
                                                    <option key={counselor.id} value={counselor.id}>
                                                        {counselor.name ||
                                                            [counselor.first_name, counselor.last_name]
                                                                .filter(Boolean)
                                                                .join(" ")}
                                                    </option>
                                                ))}
                                            </select>
                                        </div>

                                        <div className="col-md-6">
                                            <label className="form-label fw-semibold">Status</label>
                                            <select
                                                className="form-select"
                                                name="status"
                                                value={followUpForm.status}
                                                onChange={handleFollowUpChange}
                                            >
                                                <option value="Pending">Pending</option>
                                                <option value="Completed">Completed</option>
                                                <option value="Cancelled">Cancelled</option>
                                            </select>
                                        </div>

                                        <div className="col-12">
                                            <label className="form-label fw-semibold">
                                                Discussion / Notes
                                            </label>
                                            <textarea
                                                className="form-control"
                                                rows="3"
                                                name="discussion"
                                                value={followUpForm.discussion}
                                                onChange={handleFollowUpChange}
                                                placeholder="What was discussed with the parent or student?"
                                            />
                                        </div>

                                        <div className="col-12">
                                            <label className="form-label fw-semibold">
                                                Parent / Student Response
                                            </label>
                                            <textarea
                                                className="form-control"
                                                rows="2"
                                                name="response"
                                                value={followUpForm.response}
                                                onChange={handleFollowUpChange}
                                                placeholder="Enter response, interest level or concerns"
                                            />
                                        </div>

                                        <div className="col-12">
                                            <label className="form-label fw-semibold">
                                                Next Follow-up Date & Time
                                            </label>
                                            <input
                                                type="datetime-local"
                                                className="form-control"
                                                name="next_followup_at"
                                                value={followUpForm.next_followup_at}
                                                min={followUpForm.followup_at || undefined}
                                                onChange={handleFollowUpChange}
                                            />
                                            <small className="text-secondary-light">
                                                Leave blank if another follow-up is not required.
                                            </small>
                                        </div>
                                    </div>
                                </div>
                                    <div className="modal-footer">
                                        <button
                                            type="button"
                                            className="btn btn-outline-secondary"
                                            onClick={closeFollowUpModal}
                                            disabled={saving}
                                        >
                                            Cancel
                                        </button>

                                        <button
                                            type="submit"
                                            className="btn btn-primary"
                                            disabled={saving}
                                        >
                                            {saving ? (
                                                <>
                                                    <span className="spinner-border spinner-border-sm me-2" />
                                                    Saving...
                                                </>
                                            ) : (
                                                <>
                                                    <Icon icon="lucide:check-circle" className="me-1" />
                                                    Save Follow-up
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

export default Leads;