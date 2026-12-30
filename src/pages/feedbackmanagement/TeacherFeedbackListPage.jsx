import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Icon } from "@iconify/react/dist/iconify.js";
import axios from "axios";
import baseURL from "../../utils/baseUrl";
import "../../assets/css/mastercom.css";
import "../../assets/css/academicOfflineFeeReport.css";
import "../../assets/css/editdelete.css";
import "../../assets/css/feedbackManagement.css";

const LIST_API = `${baseURL}/api/admin/get-teacher-feedback`;

const authHeaders = () => {
  const token = localStorage.getItem("token");
  return {
    Accept: "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
};

const formatDate = (value) => {
  if (!value) return "-";
  const normalizedValue = String(value).replace(" ", "T");
  const match = normalizedValue.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?/);
  if (!match) return "-";
  const [, year, month, day, hour, minute] = match;
  const date = new Date(Number(year), Number(month) - 1, Number(day), Number(hour), Number(minute));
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

const statusClass = (status) => {
  const value = String(status || "").toLowerCase();
  if (value === "live") return "fm-pill-live";
  if (value === "upcoming") return "fm-pill-upcoming";
  if (value === "completed") return "fm-pill-info";
  if (value === "expired") return "fm-pill-expired";
  return "fm-pill-unavailable";
};

const TeacherFeedbackListPage = () => {
  const navigate = useNavigate();
  const [feedbackList, setFeedbackList] = useState([]);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [search, setSearch] = useState("");

  const fetchFeedback = useCallback(async () => {
    try {
      setLoading(true);
      setErrorMsg("");
      const response = await axios.get(LIST_API, { headers: authHeaders() });
      if (response.data?.success && Array.isArray(response.data.data)) {
        setFeedbackList(response.data.data);
      } else {
        setFeedbackList([]);
        setErrorMsg(response.data?.message || "Failed to load teacher feedback forms.");
      }
    } catch (error) {
      setFeedbackList([]);
      setErrorMsg(error.response?.data?.message || "Unable to load teacher feedback forms.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchFeedback();
  }, [fetchFeedback]);

  const rows = useMemo(() => {
    const query = search.trim().toLowerCase();
    const statusOrder = { live: 1, upcoming: 2, completed: 3, expired: 4, unavailable: 5 };
    return feedbackList
      .filter((item) => {
        if (!query) return true;
        return [item.feedback_name, item.subject_name, item.teacher_name, item.status, item.description]
          .join(" ")
          .toLowerCase()
          .includes(query);
      })
      .sort((a, b) => {
        const statusDifference =
          (statusOrder[String(a.status || "unavailable").toLowerCase()] ?? 5) -
          (statusOrder[String(b.status || "unavailable").toLowerCase()] ?? 5);
        if (statusDifference !== 0) return statusDifference;
        return new Date(String(a.start_at || "").replace(" ", "T")).getTime() -
          new Date(String(b.start_at || "").replace(" ", "T")).getTime();
      });
  }, [feedbackList, search]);

  const handleStartFeedback = (item) => {
    if (String(item.status || "").toLowerCase() !== "live" || item.can_start !== true) {
      setErrorMsg("This feedback is not currently available. Please refresh.");
      return;
    }
    sessionStorage.setItem(
      `teacher_feedback_state_${item.form_id}`,
      JSON.stringify({
        formId: item.form_id,
        assignmentId: item.assignment_id,
        questionIds: item.question_ids,
        feedback: item,
      })
    );
    navigate(`/dashboard/feedback-management/teacher-feedback/${item.form_id}/instructions`, {
      state: {
        formId: item.form_id,
        assignmentId: item.assignment_id,
        questionIds: item.question_ids,
        feedback: item,
      },
    });
  };

  return (
    <div className="feedback-management fee-report-scope d-flex flex-column gap-4 pb-2">
      <div className="chfi-wrapper">
        <section className="chfi-card report-table-card">
          <div className="card-header">
            <div className="header-row">
              <span className="header-icon">
                <Icon icon="solar:clipboard-list-bold-duotone" width="22" />
              </span>
              <div>
                <h5 className="card-title">Teacher Feedback Forms</h5>
              </div>
              <div className="fm-header-actions">
                <button type="button" className="btn btn-submit" onClick={fetchFeedback} disabled={loading}>
                  Refresh
                </button>
              </div>
            </div>
          </div>
          <div className="card-body">
            {errorMsg && (
              <div className="alert alert-danger alert-dismissible fade show" role="alert">
                {errorMsg}
                <button type="button" className="btn-close" aria-label="Close" onClick={() => setErrorMsg("")} />
              </div>
            )}
            <div className="mb-3">
              <input
                className="form-control"
                placeholder="Search feedback"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>
            {loading ? (
              <div className="text-muted">Loading teacher feedback forms...</div>
            ) : (
              <div className="report-table-wrap">
                <table className="table report-table mb-0">
                  <thead>
                    <tr>
                      <th>Sr. No.</th>
                      <th>Feedback Form</th>
                      <th>Subject</th>
                      <th>Teacher</th>
                      <th>Start At</th>
                      <th>End At</th>
                      <th>Status</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.length === 0 ? (
                      <tr>
                        <td colSpan={8}>No data available in table</td>
                      </tr>
                    ) : (
                      rows.map((item, index) => {
                        const status = String(item.status || "unavailable").toLowerCase();
                        const canStart = status === "live" && item.can_start === true && !item.submitted;
                        return (
                          <tr key={item.assignment_id ?? `${item.form_id}-${index}`}>
                            <td>{index + 1}</td>
                            <td>{item.feedback_name || "Feedback Form"}</td>
                            <td>{item.subject_name || "-"}</td>
                            <td>{item.teacher_name || "-"}</td>
                            <td>{formatDate(item.start_at)}</td>
                            <td>{formatDate(item.end_at)}</td>
                            <td>
                              <span className={`fm-pill ${statusClass(status)}`}>{status}</span>
                            </td>
                            <td>
                              {item.submitted || status === "completed" ? (
                                <button type="button" className="btn btn-sm btn-secondary" disabled>
                                  Submitted
                                </button>
                              ) : canStart ? (
                                <button type="button" className="btn btn-sm btn-success" onClick={() => handleStartFeedback(item)}>
                                  Start Feedback
                                </button>
                              ) : (
                                <button type="button" className="btn btn-sm btn-secondary" disabled>
                                  {status === "upcoming" ? "Not Started" : status === "expired" ? "Closed" : "Unavailable"}
                                </button>
                              )}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};

export default TeacherFeedbackListPage;
