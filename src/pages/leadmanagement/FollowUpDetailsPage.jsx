

import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";

import { Icon } from "@iconify/react/dist/iconify.js";

import axios from "axios";
import baseURL from "../../utils/baseUrl";
import "../../assets/css/mastercom.css";
import "../../assets/css/academicOfflineFeeReport.css";
import "../../assets/css/adminDashboard.css";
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

const getFollowUpLeads = async (params = {}) =>
    (await axios.get(`${FOLLOW_UPS_API}/leads`, requestConfig(params))).data;



const emptyForm = {

    type: "Call",

    discussion: "",

    response: "",

    status: "Completed",

    followup_at: "",

    next_followup_at: "",

};



const readList = (res) => {

    if (Array.isArray(res)) return res;

    if (Array.isArray(res?.data)) return res.data;

    if (Array.isArray(res?.data?.data)) return res.data.data;

    return [];

};



const dateTime = (value) => {

    if (!value) return "-";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "-";

    return date.toLocaleString("en-IN", {

        day: "2-digit",

        month: "short",

        year: "numeric",

        hour: "2-digit",

        minute: "2-digit",

    });

};



const dateTimeInput = () => {

    const d = new Date();

    const offset = d.getTimezoneOffset() * 60000;

    return new Date(d.getTime() - offset).toISOString().slice(0, 16);

};



const FollowUpDetails = () => {
    const location = useLocation();
    const navigate = useNavigate();

    const [search, setSearch] = useState("");

    const [leads, setLeads] = useState([]);

    const [selectedLead, setSelectedLead] = useState(null);

    const [followUps, setFollowUps] = useState([]);

    const [form, setForm] = useState({

        ...emptyForm,

        followup_at: dateTimeInput(),

    });



    const [showForm, setShowForm] = useState(false);

    const [loadingLeads, setLoadingLeads] = useState(false);

    const [loadingHistory, setLoadingHistory] = useState(false);

    const [saving, setSaving] = useState(false);

    const [error, setError] = useState("");

    const [notice, setNotice] = useState("");



    const loadLeads = async (e) => {

        e?.preventDefault();

        if (!search.trim()) {

            setError("Enter a student name, lead number or mobile number.");

            return;

        }



        try {

            setLoadingLeads(true);

            setError("");

            setNotice("");

            setSelectedLead(null);

            setFollowUps([]);



            const res = await getFollowUpLeads({

                search: search.trim(),

                page: 1,

                limit: 50,

            });



            setLeads(readList(res));

            if (!readList(res).length) {

                setNotice("No matching leads found.");

            }

        } catch (err) {

            setError(

                err?.response?.data?.message || "Unable to search leads."

            );

        } finally {

            setLoadingLeads(false);

        }

    };



    const selectLead = async (lead) => {

        setSelectedLead(lead);

        setLeads([]);

        setSearch(

            `${lead.lead_no || `Lead #${lead.id}`} - ${lead.student_name || ""}`

        );

        setError("");

        setNotice("");

        setLoadingHistory(true);

        setFollowUps([]);



        try {

            const res = await getFollowUps({

                lead_id: lead.id,

                page: 1,

                limit: 500,

            });



            const history = readList(res).filter(

                (item) =>

                    String(item.lead_id ?? item.lead?.id) === String(lead.id)

            );



            history.sort(

                (a, b) =>

                    new Date(a.followup_at || a.createdAt || 0) -

                    new Date(b.followup_at || b.createdAt || 0)

            );



            setFollowUps(history);

        } catch (err) {

            setError(

                err?.response?.data?.message ||

                    "Unable to load this lead's follow-up history."

            );

        } finally {

            setLoadingHistory(false);

        }

    };



    useEffect(() => {
        const lead = location.state?.lead;
        if (lead?.id) {
            selectLead(lead);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [location.state?.lead]);

    const updateForm = (e) => {

        setForm((prev) => ({

            ...prev,

            [e.target.name]: e.target.value,

        }));

    };



    const openNewFollowUp = () => {

        setError("");

        setNotice("");

        setForm({

            ...emptyForm,

            followup_at: dateTimeInput(),

        });

        setShowForm(true);

    };



    const saveFollowUp = async (e) => {

        e.preventDefault();



        if (!selectedLead) {

            setError("Please select a lead first.");

            return;

        }



        if (!form.discussion.trim()) {

            setError("Please enter the discussion details.");

            return;

        }



        try {

            setSaving(true);

            setError("");



            await createFollowUp({

                lead_id: selectedLead.id,

                type: form.type,

                status: form.status,

                followup_at: form.followup_at

                    ? new Date(form.followup_at).toISOString()

                    : new Date().toISOString(),

                discussion: form.discussion.trim(),

                response: form.response.trim() || null,

                next_followup_at: form.next_followup_at

                    ? new Date(form.next_followup_at).toISOString()

                    : null,

            });



            setShowForm(false);

            setNotice("Follow-up saved successfully.");

            await selectLead(selectedLead);

        } catch (err) {

            setError(

                err?.response?.data?.message || "Unable to save follow-up."

            );

        } finally {

            setSaving(false);

        }

    };



    const latest = followUps.length

        ? followUps[followUps.length - 1]

        : null;



    const nextFollowUp = [...followUps]

        .filter(

            (item) =>

                item.next_followup_at &&

                new Date(item.next_followup_at) >= new Date() &&

                String(item.status).toLowerCase() !== "cancelled"

        )

        .sort(

            (a, b) =>

                new Date(a.next_followup_at) -

                new Date(b.next_followup_at)

        )[0];



    const statusClass = (status) => {

        const value = String(status || "Pending").toLowerCase();

        if (value === "completed") return "fud-status fud-completed";

        if (value === "cancelled") return "fud-status fud-cancelled";

        return "fud-status fud-pending";

    };



    const typeIcon = (type) => {

        const icons = {

            Call: "lucide:phone",

            WhatsApp: "lucide:message-circle",

            Email: "lucide:mail",

            Visit: "lucide:map-pin",

        };

        return icons[type] || "lucide:messages-square";

    };



    return (

        <div className="row gy-3 chfi-wrapper followup-details-page lead-management">
            <div className="col-12">
                <div className="lm-page-header">
                    <div className="lm-page-heading">
                        <span className="lm-page-icon">
                            <Icon icon="lucide:messages-square" />
                        </span>
                        <div>
                            <h5 className="lm-page-title">Follow-Up Details</h5>
                            <p className="lm-page-subtitle">
                                View the complete counselling and communication history of a lead.
                            </p>
                        </div>
                    </div>
                    <div className="lm-page-actions">
                        {selectedLead && (
                            <button
                                className="export-btn lm-header-primary"
                                onClick={openNewFollowUp}
                                type="button"
                            >
                                <Icon icon="lucide:plus" />
                                Add Follow-Up
                            </button>
                        )}
                        <button
                            type="button"
                            className="export-btn"
                            onClick={() => navigate(-1)}
                            title="Go back to previous page"
                        >
                            <Icon icon="lucide:arrow-left" />
                            Back
                        </button>
                    </div>
                </div>
            </div>

            <div className="col-12">
                <div className="card chfi-card">
                    <div className="card-header">
                        <div className="header-row">
                            <span className="header-icon">
                                <Icon icon="lucide:search" />
                            </span>
                            <h6 className="card-title">Search Lead</h6>
                        </div>
                    </div>
                    <div className="card-body">
                    <form

                        onSubmit={loadLeads}

                        className="row align-items-end g-3"

                    >

                        <div className="col-lg-9">

                            <label className="form-label fw-semibold">

                                Search Lead

                            </label>

                            <div className="lm-search-field">
                                <Icon icon="lucide:search" className="lm-search-icon" />
                                <input
                                    className="form-control"

                                    value={search}

                                    onChange={(e) => setSearch(e.target.value)}

                                    placeholder="Enter student name, lead number or mobile..."

                                />

                            </div>

                        </div>

                        <div className="col-lg-3">

                            <button

                                type="submit"

                                disabled={loadingLeads}

                                className="btn-submit w-100"

                            >

                                <Icon

                                    icon={

                                        loadingLeads

                                            ? "lucide:loader-circle"

                                            : "lucide:search"

                                    }

                                />

                                {loadingLeads ? "Searching..." : "Search Lead"}

                            </button>

                        </div>

                    </form>



                    {leads.length > 0 && (

                        <div className="fud-lead-results mt-3">

                            <div className="text-secondary-light small mb-2">

                                Select a lead to view its conversation history

                            </div>

                            {leads.map((lead) => (

                                <button

                                    type="button"

                                    key={lead.id}

                                    className="fud-lead-result"

                                    onClick={() => selectLead(lead)}

                                >

                                    <div className="fud-avatar">

                                        {(lead.student_name || "S")

                                            .charAt(0)

                                            .toUpperCase()}

                                    </div>

                                    <div className="text-start flex-grow-1">

                                        <div className="fw-semibold">

                                            {lead.student_name || "Unnamed Student"}

                                        </div>

                                        <div className="text-secondary-light small">

                                            {lead.lead_no || `Lead #${lead.id}`}

                                            {" · "}

                                            {lead.parent_name || "Parent not specified"}

                                            {" · "}

                                            {lead.mobile || "No mobile"}

                                        </div>

                                    </div>

                                    <Icon

                                        icon="lucide:chevron-right"

                                        className="text-secondary-light"

                                    />

                                </button>

                            ))}

                        </div>

                    )}



                    {notice && (

                        <div className="alert alert-success mt-3 mb-0">

                            {notice}

                        </div>

                    )}

                    {error && (

                        <div className="alert alert-danger mt-3 mb-0">

                            {error}

                        </div>

                    )}

                    </div>
                </div>

            </div>



            {selectedLead && (

                <>

                    <div className="col-12">

                        <div className="card chfi-card">
                            <div className="card-header">
                                <div className="header-row">
                                    <span className="header-icon"><Icon icon="lucide:user-round" /></span>
                                    <h6 className="card-title">Lead Information</h6>
                                </div>
                            </div>
                            <div className="card-body">

                            <div className="d-flex flex-wrap align-items-start justify-content-between gap-3">

                                <div className="d-flex align-items-center gap-3">

                                    <div className="fud-profile-avatar">

                                        {(selectedLead.student_name || "S")

                                            .charAt(0)

                                            .toUpperCase()}

                                    </div>

                                    <div>

                                        <h5 className="mb-1">

                                            {selectedLead.student_name || "Unnamed Student"}

                                        </h5>

                                        <div className="text-secondary-light small">

                                            {selectedLead.lead_no || `Lead #${selectedLead.id}`}

                                        </div>

                                        <div className="mt-2">

                                            <span className="fud-info-chip">

                                                <Icon icon="lucide:user-round" />

                                                {selectedLead.parent_name || "Parent not specified"}

                                            </span>

                                            <span className="fud-info-chip">

                                                <Icon icon="lucide:phone" />

                                                {selectedLead.mobile || "No mobile"}

                                            </span>

                                        </div>

                                    </div>

                                </div>

                                <button

                                    type="button"

                                    className="btn btn-outline-secondary btn-sm"

                                    onClick={() => {

                                        setSelectedLead(null);

                                        setFollowUps([]);

                                        setSearch("");

                                        setNotice("");

                                        setError("");

                                    }}

                                >

                                    Change Lead

                                </button>

                            </div>



                            <div className="row g-3 mt-3">

                                <div className="col-md-4">

                                    <div className="fud-summary-box">

                                        <div className="text-secondary-light small">

                                            Total Interactions

                                        </div>

                                        <h4 className="mb-0 mt-1">

                                            {followUps.length}

                                        </h4>

                                    </div>

                                </div>

                                <div className="col-md-4">

                                    <div className="fud-summary-box">

                                        <div className="text-secondary-light small">

                                            Completed

                                        </div>

                                        <h4 className="mb-0 mt-1 text-success">

                                            {followUps.filter(

                                                (f) =>

                                                    String(f.status).toLowerCase() ===

                                                    "completed"

                                            ).length}

                                        </h4>

                                    </div>

                                </div>

                                <div className="col-md-4">

                                    <div className="fud-summary-box">

                                        <div className="text-secondary-light small">

                                            Next Scheduled Follow-Up

                                        </div>

                                        <div className="fw-semibold mt-2">

                                            {nextFollowUp

                                                ? dateTime(nextFollowUp.next_followup_at)

                                                : "Not scheduled"}

                                        </div>

                                    </div>

                                </div>

                            </div>

                            </div>
                        </div>

                    </div>



                    <div className="col-12">

                        <div className="card chfi-card fud-conversation-card">
                            <div className="card-header">
                                <div className="header-row">
                                    <span className="header-icon">
                                        <Icon icon="lucide:messages-square" />
                                    </span>
                                    <h6 className="card-title">Conversation History</h6>
                                    <span className="lm-card-subtitle">
                                        All recorded discussions and responses
                                    </span>
                                    <span className="fud-count">
                                        {followUps.length} interaction
                                        {followUps.length === 1 ? "" : "s"}
                                    </span>
                                </div>
                            </div>
                            <div className="fud-timeline">

                                {loadingHistory ? (

                                    <div className="text-center py-5">

                                        <span className="spinner-border text-primary" />

                                        <p className="text-secondary-light mt-3 mb-0">

                                            Loading conversation history...

                                        </p>

                                    </div>

                                ) : followUps.length === 0 ? (

                                    <div className="text-center py-5">

                                        <div className="fud-empty-icon">

                                            <Icon icon="lucide:messages-square" />

                                        </div>

                                        <h6 className="mt-3">

                                            No follow-up history yet

                                        </h6>

                                        <p className="text-secondary-light mb-3">

                                            Start recording discussions with this

                                            student or parent.

                                        </p>

                                        <button

                                            type="button"

                                            className="btn btn-primary btn-sm"

                                            onClick={openNewFollowUp}

                                        >

                                            <Icon icon="lucide:plus" className="me-1" />

                                            Record First Follow-Up

                                        </button>

                                    </div>

                                ) : (

                                    followUps.map((item, index) => (

                                        <div className="fud-timeline-item" key={item.id}>

                                            <div className="fud-timeline-rail">

                                                <div className="fud-timeline-dot">

                                                    <Icon icon={typeIcon(item.type)} />

                                                </div>

                                                {index < followUps.length - 1 && (

                                                    <div className="fud-timeline-line" />

                                                )}

                                            </div>



                                            <div className="fud-message">

                                                <div className="d-flex flex-wrap justify-content-between align-items-start gap-2">

                                                    <div>

                                                        <h6 className="mb-1">

                                                            {item.type || "Call"} Follow-Up

                                                        </h6>

                                                        <div className="text-secondary-light small">

                                                            <Icon

                                                                icon="lucide:calendar-clock"

                                                                className="me-1"

                                                            />

                                                            {dateTime(item.followup_at)}

                                                        </div>

                                                    </div>

                                                    <span className={statusClass(item.status)}>

                                                        {item.status || "Pending"}

                                                    </span>

                                                </div>



                                                <div className="fud-chat-bubble fud-discussion mt-3">

                                                    <div className="fud-bubble-label">

                                                        <Icon icon="lucide:message-square" />

                                                        Discussion

                                                    </div>

                                                    <div className="fud-message-text">

                                                        {item.discussion || "No discussion recorded."}

                                                    </div>

                                                </div>



                                                <div className="fud-chat-bubble fud-response mt-2">

                                                    <div className="fud-bubble-label">

                                                        <Icon icon="lucide:reply" />

                                                        Student / Parent Response

                                                    </div>

                                                    <div className="fud-message-text">

                                                        {item.response || "No response recorded."}

                                                    </div>

                                                </div>



                                                <div className="fud-message-footer">

                                                    <span>
                                                        <Icon icon="lucide:user-round" />
                                                        {item.counselor?.first_name || "Counselor not specified"}
                                                        {" "}
                                                        {item.counselor?.last_name || ""}
                                                    </span>
                                                    {item.next_followup_at && (
                                                        <span>
                                                            <Icon icon="lucide:calendar-plus" />
                                                            Next: {dateTime(item.next_followup_at)}
                                                        </span>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>
                            {latest && (
                                <div className="fud-last-activity">
                                    <Icon icon="lucide:history" />

                                    Latest recorded interaction:{" "}

                                    <strong>{dateTime(latest.followup_at)}</strong>

                                </div>

                            )}

                        </div>

                    </div>

                </>

            )}



            {showForm && selectedLead && (

                <div

                    className="modal fade show d-block fud-modal-backdrop"

                    tabIndex="-1"

                    onMouseDown={(e) => {

                        if (e.target === e.currentTarget && !saving) {

                            setShowForm(false);

                        }

                    }}

                >

                    <div className="modal-dialog modal-dialog-centered modal-lg">

                        <div

                            className="modal-content"

                            onMouseDown={(e) => e.stopPropagation()}

                        >

                            <form onSubmit={saveFollowUp}>

                                <div className="modal-header">

                                    <div>

                                        <h6 className="modal-title mb-1">

                                            Record Follow-Up

                                        </h6>

                                        <div className="text-secondary-light small">

                                            {selectedLead.student_name} ·{" "}

                                            {selectedLead.lead_no || `Lead #${selectedLead.id}`}

                                        </div>

                                    </div>

                                    <button

                                        type="button"

                                        className="btn-close"

                                        disabled={saving}

                                        onClick={() => setShowForm(false)}

                                    />

                                </div>



                                <div className="modal-body">

                                    {error && (

                                        <div className="alert alert-danger">

                                            {error}

                                        </div>

                                    )}

                                    <div className="row g-3">

                                        <div className="col-md-6">

                                            <label className="form-label">

                                                Follow-Up Type

                                            </label>

                                            <select

                                                className="form-select"

                                                name="type"

                                                value={form.type}

                                                onChange={updateForm}

                                            >

                                                <option>Call</option>

                                                <option>WhatsApp</option>

                                                <option>Email</option>

                                                <option>Visit</option>

                                            </select>

                                        </div>

                                        <div className="col-md-6">

                                            <label className="form-label">

                                                Status

                                            </label>

                                            <select

                                                className="form-select"

                                                name="status"

                                                value={form.status}

                                                onChange={updateForm}

                                            >

                                                <option>Completed</option>

                                                <option>Pending</option>

                                                <option>Cancelled</option>

                                            </select>

                                        </div>

                                        <div className="col-md-6">

                                            <label className="form-label">

                                                Follow-Up Date & Time

                                            </label>

                                            <input

                                                type="datetime-local"

                                                className="form-control"

                                                name="followup_at"

                                                value={form.followup_at}

                                                onChange={updateForm}

                                                required

                                            />

                                        </div>

                                        <div className="col-md-6">

                                            <label className="form-label">

                                                Next Follow-Up (Optional)

                                            </label>

                                            <input

                                                type="datetime-local"

                                                className="form-control"

                                                name="next_followup_at"

                                                value={form.next_followup_at}

                                                onChange={updateForm}

                                            />

                                        </div>

                                        <div className="col-12">

                                            <label className="form-label">

                                                Discussion *

                                            </label>

                                            <textarea

                                                className="form-control"

                                                name="discussion"

                                                rows="4"

                                                value={form.discussion}

                                                onChange={updateForm}

                                                placeholder="What did the counselor discuss with the parent or student?"

                                                required

                                            />

                                        </div>

                                        <div className="col-12">

                                            <label className="form-label">

                                                Student / Parent Response

                                            </label>

                                            <textarea

                                                className="form-control"

                                                name="response"

                                                rows="3"

                                                value={form.response}

                                                onChange={updateForm}

                                                placeholder="Record the response, concerns, interest or decision..."

                                            />

                                        </div>

                                    </div>

                                </div>



                                <div className="modal-footer">

                                    <button

                                        type="button"

                                        className="btn btn-outline-secondary"

                                        disabled={saving}

                                        onClick={() => setShowForm(false)}

                                    >

                                        Cancel

                                    </button>

                                    <button

                                        type="submit"

                                        className="btn btn-primary"

                                        disabled={saving}

                                    >

                                        {saving ? "Saving..." : "Save Follow-Up"}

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



export default FollowUpDetails;