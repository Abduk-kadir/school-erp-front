import React, { useEffect, useMemo, useRef, useState } from "react";
import { Icon } from "@iconify/react/dist/iconify.js";
import axios from "axios";
import baseURL from "../../utils/baseUrl";
import "../../assets/css/mastercom.css";
import "../../assets/css/academicOfflineFeeReport.css";
import "../../assets/css/examination.css";

const authHeaders = () => {
  const token = localStorage.getItem("token");
  return token ? { Authorization: `Bearer ${token}` } : {};
};

const studentDisplayName = (s) =>
  [s?.first_name, s?.last_name, s?.father_name]
    .map((part) => String(part ?? "").trim())
    .filter(Boolean)
    .join(" ");

const DescriptiveRemarkEditModal = ({
  show,
  onClose,
  row = null,
  examSchemeId = null,
  onSaved,
}) => {
  const [remarks, setRemarks] = useState([]);
  const [selectedRemarkIds, setSelectedRemarkIds] = useState([]);
  const [sequences, setSequences] = useState({});
  const [loadingRemarks, setLoadingRemarks] = useState(false);
  const [saving, setSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const selectAllRef = useRef(null);

  const resolvedSchemeId = useMemo(() => {
    if (examSchemeId != null && examSchemeId !== "") return Number(examSchemeId);
    const fromAssigned = (row?.assigned_remarks || []).find((item) => item?.exam_scheme_id != null);
    return fromAssigned?.exam_scheme_id != null ? Number(fromAssigned.exam_scheme_id) : null;
  }, [examSchemeId, row]);

  const sequenceOptions = useMemo(
    () => Array.from({ length: remarks.length }, (_, i) => i + 1),
    [remarks.length]
  );

  const usedSequencesByRemark = useMemo(() => {
    const used = {};
    Object.entries(sequences).forEach(([remarkId, seq]) => {
      if (seq !== "" && seq != null) used[Number(seq)] = Number(remarkId);
    });
    return used;
  }, [sequences]);

  const allSelected = useMemo(
    () => remarks.length > 0 && selectedRemarkIds.length === remarks.length,
    [remarks, selectedRemarkIds]
  );
  const someSelected = selectedRemarkIds.length > 0 && !allSelected;

  useEffect(() => {
    if (selectAllRef.current) {
      selectAllRef.current.indeterminate = someSelected;
    }
  }, [someSelected]);

  useEffect(() => {
    if (!show || !row) return;

    let cancelled = false;
    setSuccessMsg("");
    setErrorMsg("");
    setLoadingRemarks(true);

    axios
      .get(`${baseURL}/api/descriptive-remarks`, {
        params: { start: 0, length: 1000 },
        headers: authHeaders(),
      })
      .then(({ data }) => {
        if (cancelled) return;
        const remarkRows = (Array.isArray(data?.data) ? data.data : []).map((item) => ({
          ...item,
          id: Number(item.id),
        }));
        setRemarks(remarkRows);

        const assigned = Array.isArray(row.assigned_remarks) ? row.assigned_remarks : [];
        const nextSelected = [];
        const nextSequences = {};
        remarkRows.forEach((item) => {
          nextSequences[item.id] = "";
        });
        assigned.forEach((item) => {
          const remarkId = Number(item.remark_id ?? item.id);
          if (!Number.isFinite(remarkId)) return;
          if (nextSequences[remarkId] === undefined) return;
          nextSelected.push(remarkId);
          nextSequences[remarkId] =
            item.sequence === "" || item.sequence == null ? "" : Number(item.sequence);
        });
        setSelectedRemarkIds([...new Set(nextSelected)]);
        setSequences(nextSequences);
      })
      .catch((err) => {
        if (cancelled) return;
        setRemarks([]);
        setSelectedRemarkIds([]);
        setSequences({});
        setErrorMsg(err.response?.data?.message || err.message || "Failed to load descriptive remarks");
      })
      .finally(() => {
        if (!cancelled) setLoadingRemarks(false);
      });

    return () => {
      cancelled = true;
    };
  }, [show, row]);

  if (!show || !row) return null;

  const toggleSelectAll = (checked) => {
    setSelectedRemarkIds(checked ? remarks.map((item) => Number(item.id)) : []);
  };

  const toggleRemark = (remarkId, checked) => {
    const id = Number(remarkId);
    setSelectedRemarkIds((prev) =>
      checked ? [...new Set([...prev, id])] : prev.filter((item) => item !== id)
    );
  };

  const setSequence = (remarkId, value) => {
    const nextValue = value === "" ? "" : Number(value);
    setSequences((prev) => {
      const next = { ...prev };
      if (nextValue !== "") {
        Object.keys(next).forEach((id) => {
          if (Number(id) !== Number(remarkId) && Number(next[id]) === nextValue) {
            next[id] = "";
          }
        });
      }
      next[remarkId] = nextValue;
      return next;
    });
  };

  const handleSaveRemarks = async () => {
    setSuccessMsg("");
    setErrorMsg("");

    if (!row?.reg_no) {
      setErrorMsg("Student registration number is missing.");
      return;
    }
    if (!resolvedSchemeId) {
      setErrorMsg("Exam scheme is missing.");
      return;
    }
    if (!selectedRemarkIds.length) {
      setErrorMsg("Please select at least one descriptive remark.");
      return;
    }

    const maxSequence = remarks.length;
    const selectedSequences = [];
    for (const remarkId of selectedRemarkIds) {
      const seq = sequences[remarkId];
      if (seq === "" || seq == null) {
        setErrorMsg("Please select sequence for all checked descriptive remarks.");
        return;
      }
      const seqNum = Number(seq);
      if (!Number.isFinite(seqNum) || seqNum < 1 || seqNum > maxSequence) {
        setErrorMsg(`Sequence must be between 1 and ${maxSequence}.`);
        return;
      }
      if (selectedSequences.includes(seqNum)) {
        setErrorMsg("Sequence should not be the same for two descriptive remarks.");
        return;
      }
      selectedSequences.push(seqNum);
    }

    const payload = {
      exam_scheme_id: Number(resolvedSchemeId),
      reg_no: row.reg_no,
      remarks: selectedRemarkIds.map((remarkId) => ({
        remark_id: remarkId,
        sequence: Number(sequences[remarkId]),
      })),
    };

    console.log("Update remark payload:", payload);
    setSaving(true);
    try {
      const { data } = await axios.put(`${baseURL}/api/assign-descriptive-remarks`, payload, {
        headers: authHeaders(),
      });
      if (data?.success === false) {
        setErrorMsg(data?.message || "Failed to update descriptive remarks");
        return;
      }
      setSuccessMsg(data?.message || "Descriptive remarks updated successfully");
      onSaved?.(payload);
    } catch (err) {
      setErrorMsg(err.response?.data?.message || err.message || "Failed to update descriptive remarks");
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <div className="chfi-modal-backdrop" onClick={onClose} />
      <div className="chfi-modal-wrap" role="dialog" aria-modal="true" aria-labelledby="descriptive-remark-edit-title">
        <div className="chfi-wrapper chfi-modal" style={{ width: "min(960px, 100%)" }}>
          <div className="chfi-card adr-card">
            <div className="card-header">
              <div className="header-row">
                <span className="header-icon">
                  <Icon icon="solar:pen-new-square-bold-duotone" width="22" />
                </span>
                <div>
                  <h5 id="descriptive-remark-edit-title" className="card-title">
                    Edit Result Descriptive Remark
                  </h5>
                  <p className="card-subtitle mb-0">Update selected remarks and sequence for this student</p>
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

              <div className="adr-result">
                <div className="adr-student">
                  <div className="adr-student-title">
                    <Icon icon="solar:user-bold-duotone" width="16" />
                    Student Details
                  </div>
                  <div className="adr-student-lines">
                    <div>reg_no - {row.reg_no ?? "—"}</div>
                    <div>name - {studentDisplayName(row) || "—"}</div>
                    <div>student_id: {row.id ?? "—"}</div>
                  </div>
                </div>

                <div className="report-table-wrap adr-table-full">
                  <table className="table report-table mb-0">
                    <thead>
                      <tr>
                        <th style={{ width: 52 }} className="text-center">
                          <input
                            ref={selectAllRef}
                            type="checkbox"
                            className="form-check-input m-0"
                            checked={allSelected}
                            onChange={(e) => toggleSelectAll(e.target.checked)}
                            disabled={loadingRemarks || !remarks.length}
                            title="Select all"
                            aria-label="Select all remarks"
                          />
                        </th>
                        <th style={{ width: 70 }}>Sr No</th>
                        <th>Descriptive Remark</th>
                        <th style={{ width: 140 }}>Sequence</th>
                      </tr>
                    </thead>
                    <tbody>
                      {loadingRemarks ? (
                        <tr>
                          <td colSpan={4} className="text-center text-muted py-3">
                            Loading descriptive remarks...
                          </td>
                        </tr>
                      ) : remarks.length === 0 ? (
                        <tr>
                          <td colSpan={4} className="text-center text-muted py-3">
                            No descriptive remarks found.
                          </td>
                        </tr>
                      ) : (
                        remarks.map((item, index) => {
                          const remarkId = Number(item.id);
                          const checked = selectedRemarkIds.includes(remarkId);
                          return (
                            <tr key={remarkId}>
                              <td className="text-center">
                                <input
                                  type="checkbox"
                                  className="form-check-input m-0"
                                  checked={checked}
                                  onChange={(e) => toggleRemark(remarkId, e.target.checked)}
                                  title="Select remark"
                                  aria-label={`Select remark ${remarkId}`}
                                />
                              </td>
                              <td>{index + 1}</td>
                              <td className="adr-remark-cell">{item.remark}</td>
                              <td>
                                <select
                                  className="form-select form-select-sm"
                                  value={sequences[remarkId] ?? ""}
                                  onChange={(e) => setSequence(remarkId, e.target.value)}
                                >
                                  <option value="">Select sequence</option>
                                  {sequenceOptions.map((n) => {
                                    const takenBy = usedSequencesByRemark[n];
                                    const disabled = takenBy != null && takenBy !== remarkId;
                                    return (
                                      <option key={n} value={n} disabled={disabled}>
                                        {n}
                                        {disabled ? " (used)" : ""}
                                      </option>
                                    );
                                  })}
                                </select>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>

                <div className="adr-save-row">
                  <button
                    type="button"
                    className="adr-save-btn"
                    onClick={handleSaveRemarks}
                    disabled={saving || loadingRemarks || !remarks.length}
                  >
                    {saving ? (
                      <>
                        <Icon icon="line-md:loading-loop" width="16" />
                        Updating...
                      </>
                    ) : (
                      <>
                        <Icon icon="solar:diskette-bold-duotone" width="18" />
                        Update Remark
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

export default DescriptiveRemarkEditModal;
