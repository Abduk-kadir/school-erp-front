/* eslint-disable react/prop-types */
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Formik, Form, Field, ErrorMessage } from "formik";
import * as Yup from "yup";
import { Icon } from "@iconify/react/dist/iconify.js";
import axios from "axios";
import baseURL from "../../utils/baseUrl";
import "../../assets/css/mastercom.css";
import "../../assets/css/academicOfflineFeeReport.css";
import "../../assets/css/editdelete.css";
import "../../assets/css/ticketManagement.css";

const statuses = ["Open", "Pending", "Resolved", "Closed"];

const ADMIN_VIEW = {
  apiBase: `${baseURL}/api/admin/ticket`,
  listPath: "/dashboard/ticket-management/ticket-list",
  dashboardPath: "",
  student: false,
};
const STUDENT_VIEW = {
  apiBase: `${baseURL}/api/student/ticket`,
  listPath: "/studentdashboard/ticket-list",
  dashboardPath: "/studentdashboard",
  student: true,
};

const authHeaders = () => {
  const token = localStorage.getItem("token");
  return token ? { Authorization: `Bearer ${token}` } : {};
};

const validationSchema = Yup.object({
  message: Yup.string().trim().required("Reply is required"),
});

const formatDateTime = (value) => {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
};

const fullName = (person) =>
  [
    person?.student_first_name ?? person?.first_name ?? person?.firstname,
    person?.student_last_name ?? person?.last_name ?? person?.surname,
  ]
    .filter(Boolean)
    .join(" ") ||
  person?.name ||
  "";

const getFileUrl = (url) => {
  if (!url) return "";
  if (/^https?:\/\//i.test(url)) return url;
  return `${baseURL}${url.startsWith("/") ? "" : "/"}${url}`;
};

const getFileType = (file) => {
  if (file?.mime_type?.startsWith("image/")) return "image";
  if (file?.mime_type === "application/pdf") return "pdf";
  return "other";
};

// Ticket API file routes need the auth header, so they are fetched as blobs.
const isProtectedFile = (url) => url.startsWith(`${baseURL}/api/`);

const fetchFile = async (url, mimeType) => {
  const res = await axios.get(url, { headers: authHeaders(), responseType: "blob" });
  return URL.createObjectURL(new Blob([res.data], { type: mimeType || res.data.type }));
};

const StatusPill = ({ status }) => (
  <span className={`tm-pill ${statuses.includes(status) ? `tm-pill-${status.toLowerCase()}` : ""}`}>
    {status || "-"}
  </span>
);

const Card = ({ title, icon, actions, children, bodyClass = "card-body" }) => (
  <section className="chfi-card" aria-label={title}>
    <div className="card-header">
      <div className="header-row">
        <span className="header-icon">
          <Icon icon={icon} width="22" />
        </span>
        <div>
          <h5 className="card-title">{title}</h5>
        </div>
        {actions && <div className="tm-header-actions">{actions}</div>}
      </div>
    </div>
    <div className={bodyClass}>{children}</div>
  </section>
);

const InfoList = ({ rows }) => (
  <dl className="tm-info">
    {rows.map(([label, value]) => (
      <div className="tm-info-row" key={label}>
        <dt>{label}</dt>
        <dd>{value || "-"}</dd>
      </div>
    ))}
  </dl>
);

const TicketDetailsPage = ({ view = "admin" }) => {
  const { apiBase: TICKET_API, listPath: LIST_PATH, dashboardPath, student } =
    view === "student" ? STUDENT_VIEW : ADMIN_VIEW;
  const { id } = useParams();
  const navigate = useNavigate();
  const chatRef = useRef(null);
  const fileInputRef = useRef(null);
  const [loading, setLoading] = useState(true);
  const [closing, setClosing] = useState(false);
  const [ticket, setTicket] = useState(null);
  const [messages, setMessages] = useState([]);
  const [files, setFiles] = useState([]);
  const [fileError, setFileError] = useState("");
  const [notice, setNotice] = useState(null);
  const [preview, setPreview] = useState(null);

  const fetchTicket = useCallback(async () => {
    try {
      const { data } = await axios.get(`${TICKET_API}/view/${id}`, { headers: authHeaders() });
      if (!data?.success) throw new Error(data?.message || "Unable to load ticket.");
      setTicket(data.ticket || null);
      setMessages(Array.isArray(data.messages) ? data.messages : []);
    } catch (error) {
      setNotice({
        type: "danger",
        text: error.response?.data?.message || error.message || "Unable to load ticket.",
      });
    } finally {
      setLoading(false);
    }
  }, [id, TICKET_API]);

  useEffect(() => {
    setLoading(true);
    setTicket(null);
    setMessages([]);
    setNotice(null);
    setFiles([]);
    setFileError("");
    setPreview(null);
    fetchTicket();
  }, [fetchTicket]);

  useEffect(() => {
    if (chatRef.current) chatRef.current.scrollTop = chatRef.current.scrollHeight;
  }, [messages, loading]);

  const previewUrl = preview?.url;
  useEffect(
    () => () => {
      if (previewUrl?.startsWith("blob:")) URL.revokeObjectURL(previewUrl);
    },
    [previewUrl]
  );

  const viewFile = async (file) => {
    const type = getFileType(file);
    const url = getFileUrl(file.view_url);
    if (type === "other" || !isProtectedFile(url)) {
      setPreview({ file, type: url ? type : "other", url });
      return;
    }
    try {
      setPreview({ file, type, url: await fetchFile(url, file.mime_type) });
    } catch {
      setNotice({ type: "danger", text: "Unable to open attachment." });
    }
  };

  const downloadFile = async (file) => {
    const url = getFileUrl(file.download_url);
    if (!url) {
      setNotice({ type: "danger", text: "Download link is not available." });
      return;
    }
    if (!isProtectedFile(url)) {
      window.open(url, "_blank", "noopener,noreferrer");
      return;
    }
    try {
      const href = await fetchFile(url, file.mime_type);
      const link = document.createElement("a");
      link.href = href;
      link.download = file.original_name || "attachment";
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(href), 1000);
    } catch {
      setPreview(null);
      setNotice({ type: "danger", text: "Unable to download attachment." });
    }
  };

  const addFiles = (e) => {
    const picked = [...e.target.files];
    e.target.value = "";
    if (files.length + picked.length > 3) {
      setFileError("Maximum 3 attachments allowed.");
      return;
    }
    setFileError("");
    setFiles([...files, ...picked]);
  };

  const handleReply = async (values, { resetForm, setSubmitting }) => {
    setNotice(null);
    const formData = new FormData();
    formData.append("ticket_id", ticket.id);
    formData.append("message", values.message);
    files.forEach((file) => formData.append("attachments[]", file));
    try {
      const { data } = await axios.post(`${TICKET_API}/reply`, formData, {
        headers: { ...authHeaders(), "Content-Type": "multipart/form-data" },
      });
      if (data?.success === false) throw new Error(data.message || "Unable to send reply.");
      resetForm();
      setFiles([]);
      setFileError("");
      setNotice({ type: "success", text: data?.message || "Reply sent successfully." });
      await fetchTicket();
    } catch (error) {
      setNotice({
        type: "danger",
        text: error.response?.data?.message || (error.response ? "" : error.message) || "Unable to send reply.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const closeTicket = async () => {
    if (!window.confirm("Are you sure you want to close this ticket?")) return;
    setNotice(null);
    setClosing(true);
    try {
      const { data } = await axios.put(`${TICKET_API}/close/${ticket.id}`, {}, { headers: authHeaders() });
      if (data?.success === false) throw new Error(data.message || "Unable to close ticket.");
      setNotice({ type: "success", text: data?.message || "Ticket closed successfully." });
      await fetchTicket();
      if (data?.status) {
        setTicket((prev) => ({
          ...prev,
          status: data.status,
          closed_by: data.closed_by,
          closed_at: data.closed_at,
        }));
      }
    } catch (error) {
      setNotice({
        type: "danger",
        text: error.response?.data?.message || "Unable to close ticket.",
      });
    } finally {
      setClosing(false);
    }
  };

  if (loading) {
    return (
      <div className="text-center py-5">
        <div className="spinner-border text-primary" role="status" />
        <div className="mt-3">Loading Ticket...</div>
      </div>
    );
  }

  const noticeBox = notice && (
    <div className={`alert alert-${notice.type} alert-dismissible fade show mb-0`} role="alert">
      {notice.text}
      <button type="button" className="btn-close" aria-label="Close" onClick={() => setNotice(null)} />
    </div>
  );

  return (
    <div className="ticket-management d-flex flex-column gap-4 pb-2">
      {student && (
        <div className="tm-student-nav chfi-wrapper">
          <Link to={dashboardPath} className="tm-student-link">
            <Icon icon="solar:arrow-left-linear" width="16" />
            Dashboard
          </Link>
          <Link to={LIST_PATH} className="tm-student-link">
            <Icon icon="solar:ticket-bold-duotone" width="16" />
            Ticket List
          </Link>
        </div>
      )}
      <div className="chfi-wrapper">
      <Card
        title={ticket ? `Ticket # ${ticket.ticket_no}` : "Ticket Details"}
        icon="solar:ticket-bold-duotone"
        actions={
          <>
            <button type="button" className="export-btn" onClick={() => navigate(LIST_PATH)}>
              <Icon icon="solar:arrow-left-linear" width="16" />
              Back
            </button>
            {ticket && ticket.status !== "Closed" && (
              <button
                type="button"
                className="export-btn tm-header-add"
                disabled={closing}
                onClick={closeTicket}
              >
                <Icon icon="solar:lock-keyhole-bold" width="16" />
                {closing ? "Closing..." : "Close Ticket"}
              </button>
            )}
          </>
        }
      >
        {ticket ? (
          <div className="d-flex flex-wrap justify-content-between align-items-center gap-3">
            <div>
              <h6 className="tm-subject">{ticket.subject}</h6>
              {student && (
                <p className="text-muted small mb-2">
                  View your ticket conversation, attachments and replies from the institute.
                </p>
              )}
              <div className="d-flex flex-wrap gap-2">
                {ticket.category?.name && (
                  <span className="tm-pill tm-pill-info">{ticket.category.name}</span>
                )}
                <StatusPill status={ticket.status} />
              </div>
            </div>
            <div className="small">
              <div className="text-muted">Created On</div>
              <div className="fw-semibold">{formatDateTime(ticket.created_at)}</div>
            </div>
          </div>
        ) : (
          noticeBox || <p className="mb-0 text-muted">Ticket not found.</p>
        )}
      </Card>
      </div>

      {ticket && (
        <div className="chfi-wrapper">
        <div className="row g-4">
          <div className="col-xl-4 d-flex flex-column gap-4">
            <Card title="Student" icon="solar:user-id-bold-duotone">
              <div className="d-flex align-items-center gap-3 mb-3">
                <span className="tm-avatar tm-avatar-lg">
                  <Icon icon="solar:user-bold" width="28" />
                </span>
                <div>
                  <h6 className="mb-1 fw-bold">{fullName(ticket.student) || "Student"}</h6>
                  <div className="text-muted small">
                    Admission No: {ticket.student?.regi_id || ticket.student?.reg_no || "-"}
                  </div>
                </div>
              </div>
              <InfoList
                rows={[
                  ["Class", ticket.class?.class || ticket.class?.class_name],
                  ["Division", ticket.division?.division || ticket.division?.division_name || "All"],
                  ["Category", ticket.category?.name],
                  ["Status", <StatusPill key="status" status={ticket.status} />],
                ]}
              />
            </Card>

            <Card title={student ? "Ticket Details" : "Ticket Information"} icon="solar:info-circle-bold-duotone">
              <InfoList
                rows={[
                  ["Ticket No", ticket.ticket_no],
                  ["Subject", ticket.subject],
                  [
                    student ? "Institute Representative" : "Assigned To",
                    ticket.assignedUsers?.map(fullName).join(", ") ||
                      (student ? "Awaiting Assignment" : "Not Assigned"),
                  ],
                  ...(student ? [] : [["Created By", fullName(ticket.createdUser)]]),
                  ["Created", formatDateTime(ticket.created_at)],
                  ["Last Updated", formatDateTime(ticket.last_reply_date || ticket.updated_at || ticket.created_at)],
                ]}
              />
            </Card>
          </div>

          <div className="col-xl-8">
            <Card
              title="Conversation"
              icon="solar:chat-round-dots-bold-duotone"
              bodyClass=""
              actions={<span className="tm-header-count">{messages.length} Messages</span>}
            >
              <div className="tm-chat" ref={chatRef}>
                {messages.length === 0 && (
                  <div className="text-center text-muted py-5">
                    <p className={student ? "mb-1 fw-semibold" : "mb-0"}>
                      {student ? "No replies yet." : "No conversation found."}
                    </p>
                    {student && <p className="mb-0">Start the conversation by sending your first message.</p>}
                  </div>
                )}
                {messages.map((msg) => {
                  const isStudent = msg.sender_type === "Student";
                  const own = student ? isStudent : !isStudent;
                  return (
                    <div key={msg.id} className={`tm-msg ${own ? "is-own" : ""}`}>
                      <span className={`tm-avatar ${isStudent ? "" : "tm-avatar-staff"}`}>
                        <Icon
                          icon={isStudent ? "solar:square-academic-cap-bold" : "solar:headphones-round-bold"}
                          width="18"
                        />
                      </span>
                      <div className="tm-msg-wrap">
                        <div className="tm-msg-bubble">
                          <div className="tm-msg-head">
                            <strong>{student && isStudent ? "You" : msg.sender_name}</strong>
                            <small className="text-muted">
                              {student ? (isStudent ? "Student" : "Institute Support") : msg.sender_type}
                            </small>
                          </div>
                          <div className="tm-msg-text">{msg.message}</div>
                          {msg.attachments?.map((file, index) => (
                            <div className="tm-file" key={index}>
                              <span className="tm-file-name" title={file.original_name}>
                                <Icon icon="solar:paperclip-linear" width="16" />
                                <span className="text-truncate">{file.original_name}</span>
                              </span>
                              <span className="table-action-group flex-nowrap">
                                <button
                                  type="button"
                                  className="table-action-btn table-action-view-document"
                                  title="View"
                                  aria-label="View attachment"
                                  onClick={() => viewFile(file)}
                                />
                                <button
                                  type="button"
                                  className="table-action-btn tm-action-download"
                                  title="Download"
                                  aria-label="Download attachment"
                                  onClick={() => downloadFile(file)}
                                />
                              </span>
                            </div>
                          ))}
                        </div>
                        <div className="tm-msg-time">{formatDateTime(msg.created_at)}</div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="tm-reply d-flex flex-column gap-3">
                {noticeBox}
                {ticket.status === "Closed" && (
                  <div className="alert alert-warning mb-0">
                    {student
                      ? "This ticket has been closed. If you send another reply, it will automatically reopen and notify the institute support team."
                      : "This ticket is closed. Sending a reply will automatically reopen it."}
                  </div>
                )}
                <Formik
                  initialValues={{ message: "" }}
                  validationSchema={validationSchema}
                  onSubmit={handleReply}
                >
                  {({ isSubmitting }) => (
                    <Form className="chfi-root dynamic-form">
                      <div className="field-row chfi-field-full">
                        <label htmlFor="ticket_reply" className="form-label">
                          <span className="label-dot" />
                          Reply
                          <span className="text-danger"> *</span>
                        </label>
                        <Field
                          as="textarea"
                          id="ticket_reply"
                          name="message"
                          rows={4}
                          placeholder={student ? "Write your message here..." : "Type your reply..."}
                          className="form-control"
                        />
                        <ErrorMessage name="message" component="div" className="text-danger field-error" />
                      </div>
                      <div className="field-row chfi-field-full">
                        <label htmlFor="ticket_reply_files" className="form-label">
                          <span className="label-dot" />
                          {student ? "Attachments Ready to Upload" : "Attachments"}
                        </label>
                        <div>
                          <input
                            ref={fileInputRef}
                            id="ticket_reply_files"
                            type="file"
                            multiple
                            className="form-control"
                            accept=".jpg,.jpeg,.png,.pdf,.doc,.docx,.xls,.xlsx"
                            onChange={addFiles}
                          />
                          {fileError && <div className="text-danger small mt-1">{fileError}</div>}
                          {files.map((file, index) => (
                            <div className="tm-file" key={`${file.name}-${index}`}>
                              <span className="tm-file-name">
                                <Icon icon="solar:paperclip-linear" width="16" />
                                <span className="text-truncate">{file.name}</span>
                              </span>
                              <button
                                type="button"
                                className="tm-file-remove"
                                aria-label={`Remove ${file.name}`}
                                onClick={() => {
                                  setFileError("");
                                  setFiles(files.filter((_, i) => i !== index));
                                }}
                              >
                                <Icon icon="solar:close-circle-bold" width="20" />
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                      <div className="actions">
                        <button type="submit" className="btn btn-submit" disabled={isSubmitting}>
                          <Icon
                            icon={isSubmitting ? "line-md:loading-loop" : "solar:plain-2-bold"}
                            width="16"
                          />
                          {student && ticket.status === "Closed"
                            ? isSubmitting
                              ? "Sending..."
                              : "Reply & Reopen Ticket"
                            : isSubmitting
                              ? "Sending..."
                              : "Send Reply"}
                        </button>
                      </div>
                    </Form>
                  )}
                </Formik>
              </div>
            </Card>
          </div>
        </div>
        </div>
      )}

      {preview &&
        createPortal(
          <>
            <div className="chfi-modal-backdrop" onClick={() => setPreview(null)} />
            <div className="chfi-modal-wrap" role="dialog" aria-modal="true" aria-labelledby="tm-preview-title">
              <div className="chfi-wrapper chfi-modal tm-preview-modal">
                <div className="chfi-card">
                  <div className="card-header">
                    <div className="header-row">
                      <span className="header-icon">
                        <Icon icon="solar:document-text-bold-duotone" width="22" />
                      </span>
                      <div className="flex-grow-1 text-truncate">
                        <h5 id="tm-preview-title" className="card-title text-truncate">
                          {preview.file.original_name}
                        </h5>
                      </div>
                      <button
                        type="button"
                        className="chfi-modal-close"
                        aria-label="Close"
                        onClick={() => setPreview(null)}
                      >
                        <Icon icon="solar:close-circle-bold" width="20" />
                      </button>
                    </div>
                  </div>
                  <div className="card-body text-center">
                    {preview.type === "image" && <img src={preview.url} alt={preview.file.original_name} />}
                    {preview.type === "pdf" && <iframe src={preview.url} title="PDF Preview" />}
                    {preview.type === "other" && (
                      <div className="py-4 chfi-root">
                        <Icon icon="solar:file-bold-duotone" width="64" className="text-primary" />
                        <h6 className="my-3">Preview is not available</h6>
                        <button
                          type="button"
                          className="btn btn-submit"
                          onClick={() => downloadFile(preview.file)}
                        >
                          Download File
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </>,
          document.body
        )}
    </div>
  );
};

export default TicketDetailsPage;
