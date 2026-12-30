/* eslint-disable react/prop-types */
import { useEffect, useRef, useState } from "react";
import { Formik, Form, Field, ErrorMessage } from "formik";
import * as Yup from "yup";
import { Icon } from "@iconify/react/dist/iconify.js";
import axios from "axios";
import baseURL from "../../utils/baseUrl";
import "../../assets/css/mastercom.css";
import "../../assets/css/ticketManagement.css";

const TICKET_API = `${baseURL}/api/admin/ticket`;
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

const emptyValues = {
  category_id: "",
  class_id: "",
  division_id: "",
  regi_id: "",
  subject: "",
  message: "",
};

const validationSchema = Yup.object({
  category_id: Yup.string().required("Select Category"),
  class_id: Yup.string().required("Select Class"),
  regi_id: Yup.string().required("Select Student"),
  subject: Yup.string().trim().required("Subject is required"),
  message: Yup.string().trim().required("Message is required"),
});

const FieldRow = ({ id, name, label, required, children }) => (
  <div className="field-row">
    <label htmlFor={id} className="form-label">
      <span className="label-dot" />
      {label}
      {required && <span className="text-danger"> *</span>}
    </label>
    {children}
    {name && <ErrorMessage name={name} component="div" className="text-danger field-error" />}
  </div>
);

const IconField = ({ icon, children }) => (
  <div className="icon-field">
    <span className="icon">
      <Icon icon={icon} width="18" />
    </span>
    {children}
  </div>
);

const StudentSelect = ({ options, value, disabled, loading, onChange, onBlur }) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const selected = options.find((option) => option.value === value);
  const term = query.trim().toLowerCase();
  const visible = term ? options.filter((o) => o.label.toLowerCase().includes(term)) : options;

  const show = () => {
    setQuery("");
    setActiveIndex(0);
    setOpen(true);
  };
  const choose = (option) => {
    onChange(option.value);
    setOpen(false);
  };

  const handleKeyDown = (e) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!open) return show();
      const step = e.key === "ArrowDown" ? 1 : -1;
      setActiveIndex((i) => Math.max(0, Math.min(visible.length - 1, i + step)));
    } else if (e.key === "Enter" && open) {
      e.preventDefault();
      if (visible[activeIndex]) choose(visible[activeIndex]);
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  };

  return (
    <div className="tm-combo">
      <IconField icon="solar:user-id-bold-duotone">
        <input
          id="ticket_student"
          className="form-control"
          role="combobox"
          aria-expanded={open}
          aria-controls="ticket_student_menu"
          autoComplete="off"
          disabled={disabled}
          placeholder={loading ? "Loading students..." : open && selected ? selected.label : "Select Student"}
          value={open ? query : selected?.label || ""}
          onFocus={show}
          onClick={() => !open && show()}
          onBlur={() => {
            setOpen(false);
            onBlur();
          }}
          onChange={(e) => {
            setQuery(e.target.value);
            setActiveIndex(0);
            setOpen(true);
          }}
          onKeyDown={handleKeyDown}
        />
      </IconField>
      {open && (
        <ul id="ticket_student_menu" className="tm-combo-menu" role="listbox">
          {visible.length === 0 && (
            <li className="tm-combo-empty">{loading ? "Loading..." : "No students found"}</li>
          )}
          {visible.map((option, index) => (
            <li
              key={option.value}
              role="option"
              aria-selected={option.value === value}
              className={index === activeIndex ? "is-active" : ""}
              onMouseEnter={() => setActiveIndex(index)}
              onMouseDown={(e) => {
                e.preventDefault();
                choose(option);
              }}
            >
              {option.label}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

const CreateTicketPage = () => {
  const [categories, setCategories] = useState([]);
  const [classes, setClasses] = useState([]);
  const [students, setStudents] = useState([]);
  const [loadingStudents, setLoadingStudents] = useState(false);
  const [attachments, setAttachments] = useState([]);
  const [fileError, setFileError] = useState("");
  const [dragging, setDragging] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const fileInputRef = useRef(null);
  const classRequest = useRef(0);
  const studentRequest = useRef(0);

  useEffect(() => {
    axios
      .get(`${TICKET_API}/category/dropdown`, { headers: authHeaders() })
      .then((res) => setCategories(normalizeList(res.data)))
      .catch((error) =>
        setErrorMsg(error.response?.data?.message || "Unable to load ticket categories.")
      );
  }, []);

  const loadStudents = async (classId, divisionId = "") => {
    const requestId = ++studentRequest.current;
    setStudents([]);
    if (!classId) {
      setLoadingStudents(false);
      return;
    }
    setLoadingStudents(true);
    try {
      const res = await axios.get(`${baseURL}/api/parmanent-personal-information`, {
        headers: authHeaders(),
        params: {
          class: classId,
          ...(divisionId ? { division: divisionId } : {}),
          start: 0,
          length: 10000,
        },
      });
      if (requestId !== studentRequest.current) return;
      setStudents(
        normalizeList(res.data)
          .filter((item) => item.id != null && item.id !== "")
          .map((item) => ({
            value: String(item.id),
            label: `${[item.first_name, item.last_name].filter(Boolean).join(" ")} (${item.reg_no})`.trim(),
          }))
      );
    } catch {
      if (requestId === studentRequest.current) setStudents([]);
    } finally {
      if (requestId === studentRequest.current) setLoadingStudents(false);
    }
  };

  const loadClasses = async (categoryId) => {
    const requestId = ++classRequest.current;
    setClasses([]);
    loadStudents("");
    if (!categoryId) return;
    try {
      const res = await axios.get(`${TICKET_API}/category/${categoryId}/classes`, {
        headers: authHeaders(),
      });
      if (requestId === classRequest.current) setClasses(normalizeList(res.data));
    } catch {
      if (requestId === classRequest.current) setClasses([]);
    }
  };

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
      setFileError("Maximum 3 attachments allowed");
      return;
    }
    setFileError("");
    setAttachments([...attachments, ...files]);
  };

  const clearForm = (resetForm) => {
    resetForm();
    loadClasses("");
    setAttachments([]);
    setFileError("");
  };

  const handleSubmit = async (values, { resetForm, setSubmitting }) => {
    setSuccessMsg("");
    setErrorMsg("");
    const formData = new FormData();
    Object.keys(emptyValues).forEach((key) => formData.append(key, values[key]));
    attachments.forEach((file) => formData.append("attachments[]", file));
    try {
      const res = await axios.post(`${TICKET_API}/create`, formData, {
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
    <div className="ticket-management chfi-wrapper">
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
              {successMsg}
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
              {({ isSubmitting, values, setValues, setFieldValue, setFieldTouched, resetForm }) => {
                const divisions =
                  classes.find((item) => String(item.class_id) === values.class_id)?.divisions || [];
                return (
                  <Form className="chfi-root dynamic-form">
                    <FieldRow id="ticket_category" name="category_id" label="Ticket Category" required>
                      <IconField icon="solar:tag-bold-duotone">
                        <Field
                          as="select"
                          id="ticket_category"
                          name="category_id"
                          className="form-select"
                          onChange={(e) => {
                            setValues({ ...values, category_id: e.target.value, class_id: "", division_id: "", regi_id: "" });
                            loadClasses(e.target.value);
                          }}
                        >
                          <option value="">Select Category</option>
                          {categories.map((item) => (
                            <option key={item.id} value={item.id}>
                              {item.name}
                            </option>
                          ))}
                        </Field>
                      </IconField>
                    </FieldRow>

                    <FieldRow id="ticket_class" name="class_id" label="Class" required>
                      <IconField icon="solar:square-academic-cap-bold-duotone">
                        <Field
                          as="select"
                          id="ticket_class"
                          name="class_id"
                          className="form-select"
                          disabled={!values.category_id}
                          onChange={(e) => {
                            setValues({ ...values, class_id: e.target.value, division_id: "", regi_id: "" });
                            loadStudents(e.target.value);
                          }}
                        >
                          <option value="">Select Class</option>
                          {classes.map((item) => (
                            <option key={item.class_id} value={item.class_id}>
                              {item.class_name}
                            </option>
                          ))}
                        </Field>
                      </IconField>
                    </FieldRow>

                    <FieldRow id="ticket_division" label="Division">
                      <IconField icon="solar:widget-bold-duotone">
                        <Field
                          as="select"
                          id="ticket_division"
                          name="division_id"
                          className="form-select"
                          disabled={!values.class_id}
                          onChange={(e) => {
                            setValues({ ...values, division_id: e.target.value, regi_id: "" });
                            loadStudents(values.class_id, e.target.value);
                          }}
                        >
                          <option value="">All Division</option>
                          {divisions.map((item) => (
                            <option key={item.division_id} value={item.division_id}>
                              {item.division_name}
                            </option>
                          ))}
                        </Field>
                      </IconField>
                    </FieldRow>

                    <FieldRow id="ticket_student" name="regi_id" label="Student" required>
                      <StudentSelect
                        options={students}
                        value={values.regi_id}
                        disabled={!values.class_id}
                        loading={loadingStudents}
                        onChange={(value) => setFieldValue("regi_id", value)}
                        onBlur={() => setFieldTouched("regi_id", true)}
                      />
                    </FieldRow>

                    <FieldRow id="ticket_subject" name="subject" label="Subject" required>
                      <IconField icon="solar:pen-new-square-bold-duotone">
                        <Field
                          id="ticket_subject"
                          name="subject"
                          placeholder="Enter Subject"
                          className="form-control"
                        />
                      </IconField>
                    </FieldRow>

                    <FieldRow id="ticket_message" name="message" label="Message" required>
                      <Field
                        as="textarea"
                        id="ticket_message"
                        name="message"
                        rows={5}
                        placeholder="Enter Message"
                        className="form-control"
                      />
                    </FieldRow>

                    <FieldRow label="Attachments">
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
                    </FieldRow>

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
                );
              }}
            </Formik>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CreateTicketPage;
