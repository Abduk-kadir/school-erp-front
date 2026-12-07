import React, { useEffect, useState } from "react";
import { Icon } from "@iconify/react/dist/iconify.js";
import axios from "axios";
import baseURL from "../../utils/baseUrl";
import "../../assets/css/mastercom.css";
import "../../assets/css/examination.css";

const authHeaders = () => {
  const token = localStorage.getItem("token");
  return token ? { Authorization: `Bearer ${token}` } : {};
};

const WorkingdayAssignmentEditModal = ({ show, onClose, row = null, onSaved }) => {
  const [monthOptions, setMonthOptions] = useState([]);
  const [selectedMonths, setSelectedMonths] = useState([]);
  const [saving, setSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (!show || !row) return;

    setSuccessMsg("");
    setErrorMsg("");

    axios
      .get(`${baseURL}/api/months`, {
        params: { start: 0, length: 1000 },
        headers: authHeaders(),
      })
      .then(({ data }) => {
        const rows = Array.isArray(data?.data) ? data.data : [];
        const options = rows.map((item) => ({
          id: String(item.id),
          label: item.month_name,
        }));
        setMonthOptions(options);

        const fromRow = Array.isArray(row.months) ? row.months : [];
        const nextSelected = fromRow
          .map((item) => {
            if (item == null) return "";
            if (typeof item === "object") {
              return String(item.month_id ?? item.id ?? "");
            }
            const byId = options.find((opt) => String(opt.id) === String(item));
            if (byId) return byId.id;
            const byName = options.find(
              (opt) => String(opt.label).toLowerCase() === String(item).toLowerCase()
            );
            return byName?.id || "";
          })
          .filter(Boolean);
        setSelectedMonths([...new Set(nextSelected)]);
      })
      .catch((err) => {
        setMonthOptions([]);
        setSelectedMonths([]);
        setErrorMsg(err.response?.data?.message || err.message || "Failed to load months");
      });
  }, [show, row]);

  if (!show || !row) return null;

  const examName = row.scheme?.examNameInfo?.exam_name ?? "—";
  const className = row.classInfo?.class_name ?? "—";
  const termName = row.termInfo?.term_name ?? "—";
  const availableMonths = monthOptions.filter((month) => !selectedMonths.includes(String(month.id)));
  const getMonthLabel = (monthId) =>
    monthOptions.find((month) => String(month.id) === String(monthId))?.label || monthId;

  const handleAddMonth = (e) => {
    const value = String(e.target.value || "");
    if (!value || selectedMonths.includes(value)) return;
    setSelectedMonths((prev) => [...prev, value]);
    setErrorMsg("");
    e.target.value = "";
  };

  const handleRemoveMonth = (monthId) => {
    setSelectedMonths((prev) => prev.filter((item) => item !== String(monthId)));
  };

  const handleUpdate = async () => {
    setSuccessMsg("");
    setErrorMsg("");

    if (!selectedMonths.length) {
      setErrorMsg("Please select at least one month.");
      return;
    }

    const examSchemeId = row.exam_scheme_id ?? row.scheme?.id;
    const classId = row.class_id ?? row.classInfo?.id;
    const termId = row.term_id ?? row.termInfo?.id;

    if (!examSchemeId || !classId || !termId) {
      setErrorMsg("Exam scheme, class or term is missing on this record.");
      return;
    }

    const payload = {
      exam_scheme_id: Number(examSchemeId),
      class_id: Number(classId),
      term_id: Number(termId),
      assignments: selectedMonths.map((monthId) => ({ month_id: Number(monthId) })),
    };

    console.log("Update working day assignment payload:", payload);
    setSaving(true);
    try {
      const { data } = await axios.put(`${baseURL}/api/working-day-assignments`, payload, {
        headers: authHeaders(),
      });
      if (data?.success === false) {
        setErrorMsg(data?.message || "Failed to update working day assignment");
        return;
      }
      setSuccessMsg(data?.message || "Working day assignment updated successfully");
      onSaved?.(payload);
    } catch (err) {
      setErrorMsg(err.response?.data?.message || err.message || "Failed to update working day assignment");
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <div className="chfi-modal-backdrop" onClick={onClose} />
      <div
        className="chfi-modal-wrap"
        role="dialog"
        aria-modal="true"
        aria-labelledby="working-day-assignment-edit-title"
      >
        <div className="chfi-wrapper chfi-modal" style={{ width: "min(720px, 100%)" }}>
          <div className="chfi-card adr-card">
            <div className="card-header">
              <div className="header-row">
                <span className="header-icon">
                  <Icon icon="solar:pen-new-square-bold-duotone" width="22" />
                </span>
                <div>
                  <h5 id="working-day-assignment-edit-title" className="card-title">
                    Edit Working Day Assignment
                  </h5>
                  <p className="card-subtitle mb-0">Update months for this exam, class and term</p>
                </div>
                <button type="button" className="chfi-modal-close" onClick={onClose} aria-label="Close">
                  <Icon icon="solar:close-circle-bold" width="20" />
                </button>
              </div>
            </div>

            <div className="card-body">
              {successMsg && (
                <div className="adr-alert adr-alert-success" role="alert">
                  <Icon icon="solar:check-circle-bold-duotone" width="18" />
                  <span>{successMsg}</span>
                  <button type="button" className="btn-close ms-auto" onClick={() => setSuccessMsg("")} />
                </div>
              )}

              {errorMsg && (
                <div className="adr-alert adr-alert-danger" role="alert">
                  <Icon icon="solar:danger-triangle-bold-duotone" width="18" />
                  <span>{errorMsg}</span>
                  <button type="button" className="btn-close ms-auto" onClick={() => setErrorMsg("")} />
                </div>
              )}

              <div className="adr-result" style={{ borderTop: "none", marginTop: 0, paddingTop: 0 }}>
                <div className="adr-student">
                  <div className="adr-student-title">
                    <Icon icon="solar:document-text-bold-duotone" width="16" />
                    Assignment Details
                  </div>
                  <div className="adr-student-lines">
                    <div>exam - {examName}</div>
                    <div>class - {className}</div>
                    <div>term - {termName}</div>
                  </div>
                </div>

                <div className="form-area">
                  <div className="chfi-root">
                    <div className="field-row">
                      <label className="form-label mb-1">
                        Month
                        <span className="text-danger"> *</span>
                      </label>
                      <div className="chip-select-box has-icon">
                        <span className="chip-select-icon">
                          <Icon icon="solar:calendar-bold-duotone" width="16" />
                        </span>
                        {selectedMonths.map((monthId) => (
                          <span className="chip-item" key={monthId}>
                            {getMonthLabel(monthId)}
                            <button
                              type="button"
                              className="chip-remove"
                              onClick={() => handleRemoveMonth(monthId)}
                            >
                              <Icon icon="solar:close-square-bold" width="14" />
                            </button>
                          </span>
                        ))}
                        <select className="chip-select-input" onChange={handleAddMonth} value="">
                          <option value="">+ Select Month</option>
                          {availableMonths.map((month) => (
                            <option key={month.id} value={month.id}>
                              {month.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="adr-save-row">
                  <button
                    type="button"
                    className="adr-save-btn"
                    onClick={handleUpdate}
                    disabled={saving}
                  >
                    {saving ? (
                      <>
                        <Icon icon="line-md:loading-loop" width="16" />
                        Updating...
                      </>
                    ) : (
                      <>
                        <Icon icon="solar:diskette-bold-duotone" width="18" />
                        Update Assignment
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default WorkingdayAssignmentEditModal;
