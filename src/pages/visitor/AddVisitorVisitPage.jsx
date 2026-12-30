import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Formik, Form, Field, ErrorMessage } from "formik";
import * as Yup from "yup";
import { Icon } from "@iconify/react/dist/iconify.js";
import axios from "axios";
import baseURL from "../../utils/baseUrl";
import VisitorForm from "./VisitorForm";
import "../../assets/css/mastercom.css";

const VISITS_API = `${baseURL}/api/admin/visitor-visits`;

const authHeaders = () => {
  const token = localStorage.getItem("token");
  return {
    Accept: "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
};

const getCurrentDateTime = () => {
  const now = new Date();
  const localDate = new Date(now.getTime() - now.getTimezoneOffset() * 60000);
  return localDate.toISOString().slice(0, 16);
};

const emptyVisit = () => ({
  visitor_id: "",
  in_date_time: getCurrentDateTime(),
  to_meet: "",
  meeting_purpose: "",
  vehicle_number: "",
  gate_no: "",
  remarks: "",
});

const validationSchema = Yup.object({
  visitor_id: Yup.string().required("Please select a visitor."),
  in_date_time: Yup.string().required("Please select the entry date and time."),
  to_meet: Yup.string().required("Please select the person to meet."),
  meeting_purpose: Yup.string().trim().required("Please enter the meeting purpose."),
});

const fields = [
  {
    name: "in_date_time",
    label: "In Date & Time",
    type: "datetime-local",
    icon: "solar:calendar-mark-bold-duotone",
    required: true,
  },
  {
    name: "to_meet",
    label: "Person To Meet",
    type: "staff",
    placeholder: "Select Employee",
    icon: "solar:user-hand-up-bold-duotone",
    required: true,
  },
  {
    name: "meeting_purpose",
    label: "Meeting Purpose",
    placeholder: "Enter meeting purpose",
    maxLength: 255,
    icon: "solar:chat-round-dots-bold-duotone",
    required: true,
  },
  {
    name: "vehicle_number",
    label: "Vehicle Number",
    placeholder: "Vehicle number",
    maxLength: 50,
    icon: "solar:bus-bold-duotone",
  },
  {
    name: "gate_no",
    label: "Gate No.",
    placeholder: "Gate number",
    maxLength: 50,
    icon: "solar:home-2-bold-duotone",
  },
  {
    name: "remarks",
    label: "Remarks",
    placeholder: "Remarks",
    maxLength: 255,
    icon: "solar:notes-bold-duotone",
  },
];

const visitorLabel = (visitor) =>
  [visitor.fullname, visitor.company_name, visitor.mobile_no].filter(Boolean).join(" - ");

const staffLabel = (staff) =>
  [staff.firstname, staff.lastname, staff.surname].filter(Boolean).join(" ") ||
  staff.name ||
  `Staff ${staff.id}`;

const extractVisitors = (response) => {
  const rows =
    response?.visitors ??
    response?.data?.visitors ??
    response?.data?.data ??
    (Array.isArray(response?.data) ? response.data : []);
  return Array.isArray(rows) ? rows : [];
};

const AddVisitorVisitPage = () => {
  const [visitors, setVisitors] = useState([]);
  const [loadingVisitors, setLoadingVisitors] = useState(false);
  const [staffList, setStaffList] = useState([]);
  const [loadingStaff, setLoadingStaff] = useState(false);
  const [visitorSearch, setVisitorSearch] = useState("");
  const [visitorMenuOpen, setVisitorMenuOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const visitorPickerRef = useRef(null);
  const [showVisitorModal, setShowVisitorModal] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const formikRef = useRef(null);
  const [initialValues] = useState(emptyVisit);

  const fetchVisitors = async () => {
    const res = await axios.get(`${VISITS_API}/visitors`, { headers: authHeaders() });
    const response = res.data;
    if (response?.success === false || response?.status === false) {
      throw new Error(response.message || "Unable to load visitors.");
    }
    return extractVisitors(response);
  };

  const loadVisitors = useCallback(async () => {
    setLoadingVisitors(true);
    try {
      setVisitors(await fetchVisitors());
    } catch (error) {
      setVisitors([]);
      setErrorMsg(error.response?.data?.message || error.message);
    } finally {
      setLoadingVisitors(false);
    }
  }, []);

  useEffect(() => {
    loadVisitors();
  }, [loadVisitors]);

  useEffect(() => {
    const loadStaff = async () => {
      setLoadingStaff(true);
      try {
        const res = await axios.get(`${baseURL}/api/staff`, {
          params: { start: 0, length: 1000 },
          headers: authHeaders(),
        });
        const rows = Array.isArray(res.data) ? res.data : res.data?.data;
        setStaffList(Array.isArray(rows) ? rows : []);
      } catch (error) {
        setStaffList([]);
        setErrorMsg(error.response?.data?.message || "Unable to load employees.");
      } finally {
        setLoadingStaff(false);
      }
    };
    loadStaff();
  }, []);

  useEffect(() => {
    if (!visitorMenuOpen) return;
    const closeOnOutside = (event) => {
      if (!visitorPickerRef.current?.contains(event.target)) {
        setVisitorMenuOpen(false);
        setVisitorSearch("");
      }
    };
    document.addEventListener("mousedown", closeOnOutside);
    return () => document.removeEventListener("mousedown", closeOnOutside);
  }, [visitorMenuOpen]);

  const closeVisitorMenu = () => {
    setVisitorMenuOpen(false);
    setVisitorSearch("");
  };

  const selectVisitor = (visitor) => {
    formikRef.current?.setFieldValue("visitor_id", String(visitor.id));
    closeVisitorMenu();
  };

  const filteredVisitors = useMemo(() => {
    const keyword = visitorSearch.trim().toLowerCase();
    if (!keyword) return visitors;
    return visitors.filter((visitor) =>
      [visitor.fullname, visitor.company_name, visitor.mobile_no, visitor.email_id].some(
        (value) => String(value || "").toLowerCase().includes(keyword)
      )
    );
  }, [visitors, visitorSearch]);

  const handleVisitorSaved = async (response, data, message) => {
    let visitor =
      response?.visitor ||
      response?.data?.visitor ||
      response?.data?.data ||
      response?.data ||
      null;

    if (!visitor?.id) {
      const rows = await fetchVisitors();
      setVisitors(rows);
      visitor = rows.find((item) => String(item.mobile_no) === String(data.mobile_no));
    }

    if (!visitor?.id) {
      throw new Error(
        "Visitor was saved, but the visitor ID was not returned. Refresh the visitor list and select the visitor."
      );
    }

    setVisitors((previous) =>
      previous.some((item) => String(item.id) === String(visitor.id))
        ? previous.map((item) =>
            String(item.id) === String(visitor.id) ? { ...item, ...visitor } : item
          )
        : [visitor, ...previous]
    );
    setVisitorSearch("");
    formikRef.current?.setFieldValue("visitor_id", String(visitor.id));
    setShowVisitorModal(false);
    setErrorMsg("");
    setSuccessMsg(message);
  };

  const handleSubmit = async (values, { resetForm, setSubmitting }) => {
    setSuccessMsg("");
    setErrorMsg("");
    try {
      const payload = {
        ...values,
        visitor_id: Number(values.visitor_id),
        to_meet: Number(values.to_meet),
        meeting_purpose: values.meeting_purpose.trim(),
        vehicle_number: values.vehicle_number.trim(),
        gate_no: values.gate_no.trim(),
        remarks: values.remarks.trim(),
      };
      const res = await axios.post(VISITS_API, payload, { headers: authHeaders() });
      const response = res.data;
      if (response?.success !== true && response?.status !== true) {
        throw new Error(response?.message || "Unable to save visit.");
      }
      resetForm({ values: emptyVisit() });
      setVisitorSearch("");
      setSuccessMsg(response.message || "Visitor visit added successfully.");
    } catch (error) {
      setErrorMsg(error.response?.data?.message || error.message || "Unable to save visit.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <div className="chfi-wrapper mb-3">
        <div className="chfi-card">
          <div className="card-header">
            <div className="header-row justify-content-between w-100">
              <div className="header-row">
                <span className="header-icon">
                  <Icon icon="solar:clock-circle-bold-duotone" width="24" />
                </span>
                <div>
                  <h5 className="card-title">Add Visitor Visit</h5>
                </div>
              </div>
              <button
                type="button"
                className="chfi-modal-close"
                title="Refresh visitors"
                aria-label="Refresh visitors"
                disabled={loadingVisitors}
                onClick={() => {
                  setErrorMsg("");
                  loadVisitors();
                  formikRef.current?.setFieldValue("in_date_time", getCurrentDateTime());
                }}
              >
                <Icon icon="solar:refresh-bold-duotone" width="18" />
              </button>
            </div>
          </div>

          <div className="card-body">
            {successMsg && (
              <div className="alert alert-success alert-dismissible fade show" role="alert">
                {successMsg}
                <button type="button" className="btn-close" onClick={() => setSuccessMsg("")} />
              </div>
            )}
            {errorMsg && (
              <div className="alert alert-danger alert-dismissible fade show" role="alert">
                {errorMsg}
                <button type="button" className="btn-close" onClick={() => setErrorMsg("")} />
              </div>
            )}

            <div className="form-area">
              <Formik
                innerRef={formikRef}
                initialValues={initialValues}
                validationSchema={validationSchema}
                onSubmit={handleSubmit}
              >
                {({ isSubmitting, resetForm, values }) => {
                  const selected = visitors.find(
                    (item) => String(item.id) === String(values.visitor_id)
                  );
                  return (
                    <Form className="chfi-root dynamic-form">
                      <div className="field-row">
                        <label htmlFor="visitor_id" className="form-label">
                          <span className="label-dot" />
                          Visitor Name
                          <span className="text-danger"> *</span>
                        </label>
                        <div className="d-flex flex-column gap-2" style={{ minWidth: 0 }}>
                          <div className="d-flex align-items-center gap-2">
                            <div
                              ref={visitorPickerRef}
                              className="icon-field flex-grow-1"
                              style={{ minWidth: 0 }}
                            >
                              <span className="icon">
                                <Icon icon="solar:user-bold-duotone" width="18" />
                              </span>
                              <input
                                id="visitor_id"
                                type="text"
                                role="combobox"
                                aria-expanded={visitorMenuOpen}
                                aria-controls="visitor-options"
                                autoComplete="off"
                                className="form-control"
                                disabled={loadingVisitors}
                                placeholder={
                                  loadingVisitors
                                    ? "Loading visitors..."
                                    : selected && visitorMenuOpen
                                      ? visitorLabel(selected)
                                      : "Search visitor"
                                }
                                value={
                                  visitorMenuOpen
                                    ? visitorSearch
                                    : selected
                                      ? visitorLabel(selected)
                                      : ""
                                }
                                onFocus={() => {
                                  setActiveIndex(0);
                                  setVisitorMenuOpen(true);
                                }}
                                onClick={() => setVisitorMenuOpen(true)}
                                onChange={(e) => {
                                  setVisitorSearch(e.target.value);
                                  setActiveIndex(0);
                                  setVisitorMenuOpen(true);
                                }}
                                onKeyDown={(e) => {
                                  if (e.key === "ArrowDown" || e.key === "ArrowUp") {
                                    e.preventDefault();
                                    setVisitorMenuOpen(true);
                                    const step = e.key === "ArrowDown" ? 1 : -1;
                                    setActiveIndex((index) =>
                                      Math.max(
                                        0,
                                        Math.min(filteredVisitors.length - 1, index + step)
                                      )
                                    );
                                  } else if (e.key === "Enter") {
                                    e.preventDefault();
                                    if (visitorMenuOpen && filteredVisitors[activeIndex]) {
                                      selectVisitor(filteredVisitors[activeIndex]);
                                    }
                                  } else if (e.key === "Escape" || e.key === "Tab") {
                                    closeVisitorMenu();
                                  }
                                }}
                              />
                              {visitorMenuOpen && (
                                <ul
                                  id="visitor-options"
                                  role="listbox"
                                  className="dropdown-menu show w-100 mt-1"
                                  style={{ maxHeight: 240, overflowY: "auto" }}
                                >
                                  {filteredVisitors.length === 0 ? (
                                    <li className="dropdown-item-text text-muted small">
                                      No visitors found
                                    </li>
                                  ) : (
                                    filteredVisitors.map((visitor, index) => (
                                      <li
                                        key={visitor.id}
                                        role="option"
                                        aria-selected={String(visitor.id) === String(values.visitor_id)}
                                      >
                                        <button
                                          type="button"
                                          tabIndex={-1}
                                          className={`dropdown-item text-wrap small ${
                                            index === activeIndex ? "active" : ""
                                          }`}
                                          onMouseEnter={() => setActiveIndex(index)}
                                          onClick={() => selectVisitor(visitor)}
                                        >
                                          {visitorLabel(visitor)}
                                        </button>
                                      </li>
                                    ))
                                  )}
                                </ul>
                              )}
                            </div>
                            <button
                              type="button"
                              className="btn-icon btn-icon-add"
                              title="Add Visitor"
                              aria-label="Add Visitor"
                              onClick={() => setShowVisitorModal(true)}
                            >
                              <Icon icon="solar:user-plus-bold-duotone" width="20" />
                            </button>
                          </div>
                          {!loadingVisitors && visitors.length === 0 && (
                            <small className="text-danger">
                              No visitors available. Use the add visitor button to create one.
                            </small>
                          )}
                        </div>
                        <ErrorMessage
                          name="visitor_id"
                          component="div"
                          className="text-danger field-error"
                        />
                      </div>

                      {fields.map((field) => (
                        <div className="field-row" key={field.name}>
                          <label htmlFor={field.name} className="form-label">
                            <span className="label-dot" />
                            {field.label}
                            {field.required && <span className="text-danger"> *</span>}
                          </label>
                          <div className="icon-field">
                            <span className="icon">
                              <Icon icon={field.icon} width="18" />
                            </span>
                            {field.type === "staff" ? (
                              <Field
                                as="select"
                                id={field.name}
                                name={field.name}
                                className="form-select"
                                disabled={loadingStaff}
                              >
                                <option value="">
                                  {loadingStaff ? "Loading employees..." : field.placeholder}
                                </option>
                                {staffList.map((staff) => (
                                  <option key={staff.id} value={staff.id}>
                                    {staffLabel(staff)}
                                  </option>
                                ))}
                              </Field>
                            ) : (
                              <Field
                                id={field.name}
                                type={field.type || "text"}
                                name={field.name}
                                maxLength={field.maxLength}
                                placeholder={field.placeholder}
                                className="form-control"
                              />
                            )}
                          </div>
                          <ErrorMessage
                            name={field.name}
                            component="div"
                            className="text-danger field-error"
                          />
                        </div>
                      ))}

                      <div className="actions">
                        <button
                          type="button"
                          className="btn btn-reset"
                          disabled={isSubmitting}
                          onClick={() => {
                            resetForm({ values: emptyVisit() });
                            setVisitorSearch("");
                            setSuccessMsg("");
                            setErrorMsg("");
                          }}
                        >
                          <Icon icon="solar:restart-bold-duotone" width="16" />
                          Reset
                        </button>
                        <button
                          type="submit"
                          className="btn btn-submit"
                          disabled={isSubmitting || loadingVisitors}
                        >
                          {isSubmitting ? (
                            <>
                              <Icon icon="line-md:loading-loop" width="16" />
                              Submitting...
                            </>
                          ) : (
                            <>
                              <Icon icon="solar:check-circle-bold-duotone" width="18" />
                              Save Visit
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

      {showVisitorModal && (
        <>
          <div className="chfi-modal-backdrop" onClick={() => setShowVisitorModal(false)} />
          <div
            className="chfi-modal-wrap"
            role="dialog"
            aria-modal="true"
            aria-labelledby="add-visitor-title"
          >
            <div className="chfi-wrapper chfi-modal">
              <div className="chfi-card">
                <div className="card-header">
                  <div className="header-row">
                    <span className="header-icon">
                      <Icon icon="solar:user-plus-bold-duotone" width="22" />
                    </span>
                    <div className="flex-grow-1">
                      <h5 id="add-visitor-title" className="card-title">
                        Add New Visitor
                      </h5>
                    </div>
                    <button
                      type="button"
                      className="chfi-modal-close"
                      onClick={() => setShowVisitorModal(false)}
                      aria-label="Close"
                    >
                      <Icon icon="solar:close-circle-bold" width="20" />
                    </button>
                  </div>
                </div>
                <div className="card-body">
                  <VisitorForm
                    cancelLabel="Cancel"
                    onCancel={() => setShowVisitorModal(false)}
                    onSaved={handleVisitorSaved}
                  />
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default AddVisitorVisitPage;
