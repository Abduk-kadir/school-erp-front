import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Formik, Form, Field, ErrorMessage } from "formik";
import * as Yup from "yup";
import { Icon } from "@iconify/react/dist/iconify.js";
import axios from "axios";
import baseURL from "../../../utils/baseUrl";
import "../../../assets/css/mastercom.css";
import "../../../assets/css/academicOfflineFeeReport.css";
import "../../../assets/css/ticketManagement.css";

const STUDENT_TICKET_API = `${baseURL}/api/student/ticket`;
const STUDENT_TICKET_LIST = "/studentdashboard/ticket-list";
const ACCEPT = ".jpg,.jpeg,.png,.pdf,.doc,.docx";

const authHeaders = () => {
  const token = localStorage.getItem("token");
  return {
    Accept: "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
};

const normalizeList = (payload) => {
  const list = payload?.data ?? payload;
  return Array.isArray(list) ? list : [];
};

const emptyValues = { category_id: "", subject: "", message: "" };

const validationSchema = Yup.object({
  category_id: Yup.string().required("Select Category"),
  subject: Yup.string().trim().required("Subject is required"),
  message: Yup.string().trim().required("Message is required"),
});

const FieldRow = ({ id, name, label, children }) => (
  <div className="field-row">
    <label htmlFor={id} className="form-label">
      <span className="label-dot" />
      {label}
      <span className="text-danger"> *</span>
    </label>
    {children}
    <ErrorMessage name={name} component="div" className="text-danger field-error" />
  </div>
);

const StudentCreateTicket = () => {
  const navigate = useNavigate();
  const [categories, setCategories] = useState([]);
  const [attachments, setAttachments] = useState([]);
  const [fileError, setFileError] = useState("");
  const [dragging, setDragging] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const fileInputRef = useRef(null);

  useEffect(() => {
    axios
      .get(`${STUDENT_TICKET_API}/category/dropdown`, { headers: authHeaders() })
      .then((res) => setCategories(normalizeList(res.data)))
      .catch((error) =>
        setErrorMsg(error.response?.data?.message || "Unable to load ticket categories.")
      );
  }, []);

  const addFiles = (fileList) => {
    const files = [...fileList];
    if (fileInputRef.current) fileInputRef.current.value = "";
    if (files.length === 0) return;
    const allowed = ACCEPT.split(",");
    if (files.some((file) => !allowed.some((ext) => file.name.toLowerCase().endsWith(ext)))) {
      setFileError("Only JPG, PNG, PDF, DOC and DOCX files are allowed.");
      return;
    }
    if (attachments.length + files.length > 3) {
      setFileError("Maximum 3 attachments allowed.");
      return;
    }
    setFileError("");
    setAttachments([...attachments, ...files]);
  };

  const clearForm = (resetForm) => {
    resetForm();
    setAttachments([]);
    setFileError("");
  };

  const handleSubmit = async (values, { resetForm, setSubmitting }) => {
    setSuccessMsg("");
    setErrorMsg("");
    const formData = new FormData();
    formData.append("category_id", values.category_id);
    formData.append("subject", values.subject);
    formData.append("message", values.message);
    attachments.forEach((file) => formData.append("attachments[]", file));
    try {
      const res = await axios.post(`${STUDENT_TICKET_API}/create`, formData, {
        headers: { ...authHeaders(), "Content-Type": "multipart/form-data" },
      });
      if (res.data?.success === false) throw new Error(res.data.message || "Something went wrong.");
      setSuccessMsg(res.data?.message || "Ticket created successfully.");
      clearForm(resetForm);
    } catch (error) {
      setErrorMsg(error.response?.data?.message || error.message || "Something went wrong.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="ticket-management d-flex flex-column gap-3">
      <div className="tm-student-nav chfi-wrapper">
        <Link to="/studentdashboard" className="tm-student-link">
          <Icon icon="solar:arrow-left-linear" width="16" />
          Dashboard
        </Link>
        <Link to={STUDENT_TICKET_LIST} className="tm-student-link">
          <Icon icon="solar:ticket-bold-duotone" width="16" />
          Ticket List
        </Link>
      </div>

      <div className="chfi-wrapper">
        <div className="chfi-card">
          <div className="card-header">
            <div className="header-row">
              <span className="header-icon">
                <Icon icon="solar:ticket-bold-duotone" width="24" />
              </span>
              <div>
                <h5 className="card-title">Create Ticket</h5>
              </div>
            </div>
          </div>

          <div className="card-body">
            {successMsg && (
              <div className="alert alert-success alert-dismissible fade show" role="alert">
                <span>
                  {successMsg}{" "}
                  <button
                    type="button"
                    className="btn btn-link btn-sm p-0 align-baseline"
                    onClick={() => navigate(STUDENT_TICKET_LIST)}
                  >
                    View Ticket List
                  </button>
                </span>
                <button type="button" className="btn-close" aria-label="Close" onClick={() => setSuccessMsg("")} />
              </div>
            )}
            {errorMsg && (
              <div className="alert alert-danger alert-dismissible fade show" role="alert">
                {errorMsg}
                <button type="button" className="btn-close" aria-label="Close" onClick={() => setErrorMsg("")} />
              </div>
            )}

            <div className="form-area">
              <Formik initialValues={emptyValues} validationSchema={validationSchema} onSubmit={handleSubmit}>
                {({ isSubmitting, resetForm }) => (
                  <Form className="chfi-root dynamic-form">
                    <FieldRow id="ticket_category" name="category_id" label="Ticket Category">
                      <div className="icon-field">
                        <span className="icon">
                          <Icon icon="solar:tag-bold-duotone" width="18" />
                        </span>
                        <Field as="select" id="ticket_category" name="category_id" className="form-select">
                          <option value="">Select Category</option>
                          {categories.map((item) => (
                            <option key={item.id} value={item.id}>
                              {item.name}
                            </option>
                          ))}
                        </Field>
                      </div>
                    </FieldRow>

                    <FieldRow id="ticket_subject" name="subject" label="Subject">
                      <div className="icon-field">
                        <span className="icon">
                          <Icon icon="solar:pen-new-square-bold-duotone" width="18" />
                        </span>
                        <Field
                          id="ticket_subject"
                          name="subject"
                          placeholder="Enter Subject"
                          className="form-control"
                        />
                      </div>
                    </FieldRow>

                    <FieldRow id="ticket_message" name="message" label="Message">
                      <Field
                        as="textarea"
                        id="ticket_message"
                        name="message"
                        rows={5}
                        placeholder="Enter Message"
                        className="form-control"
                      />
                    </FieldRow>

                    <div className="field-row">
                      <span className="form-label">
                        <span className="label-dot" />
                        Attachments
                      </span>
                      <div>
                        <button
                          type="button"
                          className={`tm-dropzone ${dragging ? "is-dragging" : ""}`}
                          onClick={() => fileInputRef.current?.click()}
                          onDragOver={(e) => {
                            e.preventDefault();
                            setDragging(true);
                          }}
                          onDragLeave={() => setDragging(false)}
                          onDrop={(e) => {
                            e.preventDefault();
                            setDragging(false);
                            addFiles(e.dataTransfer.files);
                          }}
                        >
                          <Icon icon="solar:cloud-upload-bold-duotone" width="36" />
                          <strong>Drag &amp; drop files here or click to browse</strong>
                          <small>Maximum 3 files (JPG, PNG, PDF, DOC, DOCX)</small>
                        </button>
                        <input
                          ref={fileInputRef}
                          type="file"
                          multiple
                          hidden
                          accept={ACCEPT}
                          onChange={(e) => addFiles(e.target.files)}
                        />
                        {fileError && <div className="text-danger small mt-1">{fileError}</div>}
                        {attachments.map((file, index) => (
                          <div className="tm-file" key={`${file.name}-${index}`}>
                            <span className="tm-file-name">
                              <Icon icon="solar:document-text-bold-duotone" width="20" />
                              <span className="text-truncate">{file.name}</span>
                              <small className="text-muted text-nowrap">
                                {(file.size / 1024).toFixed(1)} KB
                              </small>
                            </span>
                            <button
                              type="button"
                              className="tm-file-remove"
                              aria-label={`Remove ${file.name}`}
                              onClick={() => {
                                setFileError("");
                                setAttachments(attachments.filter((_, i) => i !== index));
                              }}
                            >
                              <Icon icon="solar:close-circle-bold" width="20" />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="actions">
                      <button
                        type="button"
                        className="btn btn-reset"
                        disabled={isSubmitting}
                        onClick={() => {
                          setSuccessMsg("");
                          setErrorMsg("");
                          clearForm(resetForm);
                        }}
                      >
                        <Icon icon="solar:restart-bold-duotone" width="16" />
                        Reset
                      </button>
                      <button type="submit" className="btn btn-submit" disabled={isSubmitting}>
                        {isSubmitting ? (
                          <>
                            <Icon icon="line-md:loading-loop" width="16" />
                            Saving...
                          </>
                        ) : (
                          <>
                            <Icon icon="solar:check-circle-bold-duotone" width="18" />
                            Create Ticket
                          </>
                        )}
                      </button>
                    </div>
                  </Form>
                )}
              </Formik>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default StudentCreateTicket;
