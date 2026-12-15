import { useEffect, useRef, useState, useMemo, useCallback } from "react";
import axios from "axios";
import { Icon } from "@iconify/react/dist/iconify.js";
import baseURL from "../../../utils/baseUrl";
import Loader from "../../../helper/Loader";
import "../../../assets/css/mastercom.css";
import "../../../assets/css/studentBulkUpdate.css";

const normalizeColumns = (cols) => {
  if (!Array.isArray(cols) || cols.length === 0) return [];
  if (typeof cols[0] === "string") {
    return cols.map((c) => ({
      key: c,
      label: c.replace(/_/g, " ").replace(/\b\w/g, (ch) => ch.toUpperCase()),
    }));
  }
  return cols.map((c) => ({
    key: c.name || c.key || c.column_name,
    label:
      c.label ||
      c.name ||
      c.column_name ||
      String(c.name || c.key || "").replace(/_/g, " "),
  }));
};

const isClassKey = (key) => String(key).toLowerCase() === "class";
const isDivisionKey = (key) => String(key).toLowerCase() === "division";
const isCastKey = (key) => String(key).toLowerCase() === "cast";
const isGenderKey = (key) => String(key).toLowerCase() === "gender";
const isStudentTypeKey = (key) => {
  const k = String(key).toLowerCase();
  return k === "student_type" || k === "studenttype";
};

const findGender = (genders, raw) => {
  if (raw == null || raw === "") return null;
  const text = String(raw).toLowerCase();
  return (
    genders.find(
      (g) =>
        String(g.id) === String(raw) ||
        String(g.gender_name || "").toLowerCase() === text
    ) || null
  );
};

const findStudentType = (studentTypes, raw) => {
  if (raw == null || raw === "") return null;
  const text = String(raw).toLowerCase();
  return (
    studentTypes.find(
      (t) =>
        String(t.id) === String(raw) ||
        String(t.studenttype || "").toLowerCase() === text
    ) || null
  );
};

const getDisplayValue = (
  student,
  key,
  castes = [],
  genders = [],
  studentTypes = []
) => {
  if (isClassKey(key)) {
    return (
      student.classInfo?.class_name ??
      student.class_name ??
      student.class ??
      ""
    );
  }
  if (isDivisionKey(key)) {
    return (
      student.divisionInfo?.division_name ??
      student.division_name ??
      student.division ??
      ""
    );
  }
  if (isCastKey(key)) {
    const castId = student.cast ?? student.cast_id;
    const cast = castes.find(
      (c) => String(c.id) === String(castId) || String(c.value) === String(castId)
    );
    return cast?.value ?? student.cast ?? "";
  }
  if (isGenderKey(key)) {
    const gender = findGender(genders, student.gender ?? student.gender_id);
    return gender?.gender_name ?? student.gender ?? "";
  }
  if (isStudentTypeKey(key)) {
    const type = findStudentType(
      studentTypes,
      student.student_type ?? student.studenttype ?? student.studenttypeInfo?.id
    );
    return (
      type?.studenttype ??
      student.studenttypeInfo?.studenttype ??
      student.student_type ??
      student.studenttype ??
      ""
    );
  }
  const value = student?.[key];
  return value == null ? "" : value;
};

const MultiChipSelect = ({
  label,
  options,
  selected = [],
  onChange,
  optionLabel,
  getOptionId = (o) => o?.key ?? o?.id ?? "",
  icon,
  disabled = false,
}) => {
  const selectedIds = (selected || []).filter(Boolean).map(String);
  const available = options.filter(
    (o) => !selectedIds.includes(String(getOptionId(o)))
  );

  const handleAdd = (e) => {
    const val = e.target.value;
    if (!val || selectedIds.includes(String(val))) return;
    onChange([...selectedIds, String(val)]);
    e.target.value = "";
  };

  const handleRemove = (val) => {
    onChange(selectedIds.filter((v) => v !== String(val)));
  };

  const getLabel = (id) => {
    const opt = options.find((o) => String(getOptionId(o)) === String(id));
    return opt ? optionLabel(opt) : id;
  };

  return (
    <div className="sbu-filter-field sbu-chip-field">
      <label className="form-label">
        <span className="label-dot" />
        {label}
      </label>
      <div className={`chip-select-box${icon ? " has-icon" : ""}`}>
        {icon && (
          <span className="chip-select-icon">
            <Icon icon={icon} width="16" />
          </span>
        )}
        {selectedIds.map((val) => (
          <span className="chip-item" key={val}>
            {getLabel(val)}
            <button
              type="button"
              className="chip-remove"
              onClick={() => handleRemove(val)}
              aria-label={`Remove ${getLabel(val)}`}
            >
              <Icon icon="solar:close-square-bold" width="14" />
            </button>
          </span>
        ))}
        <select
          className="chip-select-input"
          onChange={handleAdd}
          value=""
          disabled={disabled}
        >
          <option value="">+ Add</option>
          {available.map((o) => (
            <option key={getOptionId(o)} value={getOptionId(o)}>
              {optionLabel(o)}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
};

const BulkStudentUpdate = () => {
  const [classes, setClasses] = useState([]);
  const [divisions, setDivisions] = useState([]);
  const [castes, setCastes] = useState([]);
  const [genders, setGenders] = useState([]);
  const [studentTypes, setStudentTypes] = useState([]);
  const [students, setStudents] = useState([]);
  const [editableColumns, setEditableColumns] = useState([]);
  const [loading, setLoading] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [loadError, setLoadError] = useState(null);
  const [hasSearched, setHasSearched] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  const [selectedClass, setSelectedClass] = useState("");
  const [selectedDivision, setSelectedDivision] = useState("");
  const [selectedStudents, setSelectedStudents] = useState([]);
  const [fixedFieldKeys, setFixedFieldKeys] = useState([]);
  const [updateFieldKeys, setUpdateFieldKeys] = useState([]);

  const [editedData, setEditedData] = useState({});

  const columnMap = useMemo(() => {
    const map = {};
    editableColumns.forEach((col) => {
      map[col.key] = col;
    });
    return map;
  }, [editableColumns]);

  const fixedColumns = useMemo(
    () =>
      fixedFieldKeys
        .map((key) => columnMap[key])
        .filter(Boolean),
    [fixedFieldKeys, columnMap]
  );

  const updateColumns = useMemo(
    () =>
      updateFieldKeys
        .map((key) => columnMap[key])
        .filter(Boolean),
    [updateFieldKeys, columnMap]
  );

  const tableColumns = useMemo(
    () => [
      ...fixedColumns.map((col) => ({ ...col, mode: "fixed" })),
      ...updateColumns.map((col) => ({ ...col, mode: "update" })),
    ],
    [fixedColumns, updateColumns]
  );

  const fixedOptions = useMemo(
    () =>
      editableColumns.filter((col) => !updateFieldKeys.includes(col.key)),
    [editableColumns, updateFieldKeys]
  );

  const updateOptions = useMemo(
    () =>
      editableColumns.filter((col) => !fixedFieldKeys.includes(col.key)),
    [editableColumns, fixedFieldKeys]
  );

  const headerCheckboxRef = useRef(null);
  const allSelected =
    students.length > 0 && selectedStudents.length === students.length;
  const someSelected = selectedStudents.length > 0 && !allSelected;

  useEffect(() => {
    const el = headerCheckboxRef.current;
    if (el) el.indeterminate = someSelected;
  }, [someSelected]);

  useEffect(() => {
    let cancelled = false;
    const fetchInitialData = async () => {
      setLoadError(null);
      try {
        const [classRes, divRes, castRes, genderRes, studentTypeRes, colRes] =
          await Promise.all([
            axios.get(`${baseURL}/api/classes`),
            axios.get(`${baseURL}/api/divisions`),
            axios.get(`${baseURL}/api/castes`),
            axios.get(`${baseURL}/api/genders`),
            axios.get(`${baseURL}/api/studenttypes`),
            axios.get(`${baseURL}/api/parmanent-personal-information/columns`),
          ]);
        if (cancelled) return;
        setClasses(classRes?.data?.data || classRes?.data || []);
        setDivisions(divRes?.data?.data || divRes?.data || []);
        setCastes(castRes?.data?.data || castRes?.data || []);
        setGenders(genderRes?.data?.data || genderRes?.data || []);
        setStudentTypes(
          studentTypeRes?.data?.data || studentTypeRes?.data || []
        );
        setEditableColumns(
          normalizeColumns(colRes?.data?.data || colRes?.data || [])
        );
      } catch {
        if (!cancelled)
          setLoadError("Could not load filters. Please refresh the page.");
      }
    };
    fetchInitialData();
    return () => {
      cancelled = true;
    };
  }, []);

  const pruneEditedData = useCallback((allowedKeys) => {
    setEditedData((edits) => {
      const cleaned = {};
      Object.entries(edits).forEach(([regNo, fields]) => {
        const next = {};
        Object.entries(fields || {}).forEach(([key, value]) => {
          if (allowedKeys.includes(key)) next[key] = value;
        });
        if (Object.keys(next).length > 0) cleaned[regNo] = next;
      });
      return cleaned;
    });
  }, []);

  const handleFixedFieldsChange = (nextKeys) => {
    setFixedFieldKeys(nextKeys);
    setUpdateFieldKeys((prev) => prev.filter((k) => !nextKeys.includes(k)));
  };

  const handleUpdateFieldsChange = (nextKeys) => {
    setUpdateFieldKeys(nextKeys);
    setFixedFieldKeys((prev) => prev.filter((k) => !nextKeys.includes(k)));
    pruneEditedData(nextKeys);
  };

  const handleSearch = async () => {
    setSuccessMsg("");
    setErrorMsg("");
    if (!selectedClass && !selectedDivision) {
      setErrorMsg("Please select at least a class or division.");
      return;
    }
    if (fixedFieldKeys.length === 0 && updateFieldKeys.length === 0) {
      setErrorMsg("Please select at least one fixed or update field.");
      return;
    }
    setLoading(true);
    setHasSearched(true);
    try {
      const params = {};
      if (selectedClass) params.class = selectedClass;
      if (selectedDivision) params.division = selectedDivision;

      const res = await axios.get(
        `${baseURL}/api/parmanent-personal-information`,
        { params }
      );
      const data = res?.data?.data || [];
      setStudents(data);
      setSelectedStudents([]);
      setEditedData({});
    } catch {
      setStudents([]);
      setErrorMsg("Could not load students. Try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleSelectAll = (e) => {
    const checked = e.target.checked;
    setSelectedStudents(checked ? students.map((s) => s.id) : []);
  };

  const handleSelectStudent = (id) => {
    setSelectedStudents((prev) =>
      prev.includes(id) ? prev.filter((sid) => sid !== id) : [...prev, id]
    );
  };

  const handleFieldChange = (regNo, fieldKey, value) => {
    setEditedData((prev) => ({
      ...prev,
      [regNo]: { ...prev[regNo], [fieldKey]: value },
    }));
  };

  const getEditableValue = (student, key) => {
    const edited = editedData[student.reg_no]?.[key];
    if (edited !== undefined) return edited;
    if (isClassKey(key)) return student.class ?? "";
    if (isDivisionKey(key)) return student.division ?? "";
    if (isCastKey(key)) return student.cast ?? student.cast_id ?? "";
    if (isGenderKey(key)) {
      const gender = findGender(genders, student.gender ?? student.gender_id);
      return gender?.id ?? student.gender ?? "";
    }
    if (isStudentTypeKey(key)) {
      const type = findStudentType(
        studentTypes,
        student.student_type ?? student.studenttype ?? student.studenttypeInfo?.id
      );
      return type?.id ?? student.student_type ?? student.studenttype ?? "";
    }
    return student[key] ?? "";
  };

  const handleBulkUpdate = async () => {
    setSuccessMsg("");
    setErrorMsg("");
    if (selectedStudents.length === 0) {
      setErrorMsg("Please select at least one student.");
      return;
    }
    if (updateFieldKeys.length === 0) {
      setErrorMsg("Please select at least one update field.");
      return;
    }

    const records = selectedStudents
      .map((id) => {
        const student = students.find((s) => s.id === id);
        if (!student) return null;
        const edits = editedData[student.reg_no];
        if (!edits) return null;
        const record = { reg_no: student.reg_no };
        updateFieldKeys.forEach((key) => {
          const val = edits[key];
          if (val !== "" && val != null) record[key] = val;
        });
        if (Object.keys(record).length <= 1) return null;
        return record;
      })
      .filter(Boolean);

    if (records.length === 0) {
      setErrorMsg("Enter at least one value for the selected students.");
      return;
    }

    if (!window.confirm(`Update ${records.length} student record(s)?`)) return;

    setUpdating(true);
    try {
      await axios.put(
        `${baseURL}/api/parmanent-personal-information/bulk-update`,
        { records }
      );
      setEditedData({});
      await handleSearch();
      setSuccessMsg("Students updated successfully.");
    } catch (err) {
      console.error("Bulk update failed", err);
      const msg =
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        err?.message ||
        "Update failed. Please try again.";
      setErrorMsg(
        typeof msg === "string" ? msg : "Update failed. Please try again."
      );
    } finally {
      setUpdating(false);
    }
  };

  const showEmptyAfterSearch =
    hasSearched && !loading && students.length === 0;

  const renderUpdateCell = (student, col) => {
    const value = getEditableValue(student, col.key);

    if (isClassKey(col.key)) {
      return (
        <select
          className="sbu-cell-input sbu-cell-select"
          value={value === null || value === undefined ? "" : String(value)}
          onChange={(e) =>
            handleFieldChange(student.reg_no, col.key, e.target.value)
          }
        >
          <option value="">Select</option>
          {classes.map((c) => (
            <option key={c?.id ?? c?.class_name} value={String(c?.id ?? "")}>
              {c?.class_name}
            </option>
          ))}
        </select>
      );
    }

    if (isDivisionKey(col.key)) {
      return (
        <select
          className="sbu-cell-input sbu-cell-select"
          value={value === null || value === undefined ? "" : String(value)}
          onChange={(e) =>
            handleFieldChange(student.reg_no, col.key, e.target.value)
          }
        >
          <option value="">Select</option>
          {divisions.map((d) => (
            <option
              key={d?.id ?? d?.division_name}
              value={String(d?.id ?? "")}
            >
              {d?.division_name}
            </option>
          ))}
        </select>
      );
    }

    if (isCastKey(col.key)) {
      return (
        <select
          className="sbu-cell-input sbu-cell-select"
          value={value === null || value === undefined ? "" : String(value)}
          onChange={(e) =>
            handleFieldChange(student.reg_no, col.key, e.target.value)
          }
        >
          <option value="">Select</option>
          {castes.map((c) => (
            <option key={c?.id ?? c?.value} value={String(c?.id ?? "")}>
              {c?.value}
            </option>
          ))}
        </select>
      );
    }

    if (isGenderKey(col.key)) {
      return (
        <select
          className="sbu-cell-input sbu-cell-select"
          value={value === null || value === undefined ? "" : String(value)}
          onChange={(e) =>
            handleFieldChange(student.reg_no, col.key, e.target.value)
          }
        >
          <option value="">Select</option>
          {genders.map((g) => (
            <option
              key={g?.id ?? g?.gender_name}
              value={String(g?.id ?? "")}
            >
              {g?.gender_name}
            </option>
          ))}
        </select>
      );
    }

    if (isStudentTypeKey(col.key)) {
      return (
        <select
          className="sbu-cell-input sbu-cell-select"
          value={value === null || value === undefined ? "" : String(value)}
          onChange={(e) =>
            handleFieldChange(student.reg_no, col.key, e.target.value)
          }
        >
          <option value="">Select</option>
          {studentTypes.map((t) => (
            <option
              key={t?.id ?? t?.studenttype}
              value={String(t?.id ?? "")}
            >
              {t?.studenttype}
            </option>
          ))}
        </select>
      );
    }

    return (
      <input
        type="text"
        className="sbu-cell-input"
        placeholder={col.label}
        value={value}
        onChange={(e) =>
          handleFieldChange(student.reg_no, col.key, e.target.value)
        }
      />
    );
  };

  return (
    <div className="chfi-wrapper sbu-page d-flex flex-column gap-3 pb-2">
      {loadError && (
        <section className="chfi-card" aria-label="Load error">
          <div className="card-body py-3">
            <p className="text-danger small mb-0 d-flex align-items-center gap-2">
              <Icon icon="solar:danger-triangle-bold-duotone" width="18" />
              {loadError}
            </p>
          </div>
        </section>
      )}

      <section className="chfi-card" aria-label="Find students">
        <div className="card-header">
          <div className="header-row">
            <span className="header-icon">
              <Icon icon="solar:filter-bold-duotone" width="22" />
            </span>
            <div>
              <h5 className="card-title">Student Details Bulk Update</h5>
            </div>
          </div>
        </div>
        <div className="card-body">
          <div className="chfi-root sbu-filter-grid sbu-filter-grid--fields">
            <div className="sbu-filter-field">
              <label className="form-label">
                <span className="label-dot" />
                Class Name
              </label>
              <div className="icon-field">
                <span className="icon">
                  <Icon
                    icon="solar:square-academic-cap-bold-duotone"
                    width="18"
                  />
                </span>
                <select
                  className="form-select"
                  value={selectedClass}
                  onChange={(e) => setSelectedClass(e.target.value)}
                >
                  <option value="">All classes</option>
                  {classes.map((c) => (
                    <option key={c?.id ?? c?.class_name} value={c?.id ?? ""}>
                      {c?.class_name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="sbu-filter-field">
              <label className="form-label">
                <span className="label-dot" />
                Division Name
              </label>
              <div className="icon-field">
                <span className="icon">
                  <Icon icon="solar:widget-bold-duotone" width="18" />
                </span>
                <select
                  className="form-select"
                  value={selectedDivision}
                  onChange={(e) => setSelectedDivision(e.target.value)}
                >
                  <option value="">All divisions</option>
                  {divisions.map((d) => (
                    <option
                      key={d?.id ?? d?.division_name}
                      value={d?.id ?? ""}
                    >
                      {d?.division_name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <MultiChipSelect
              label="Fixed Fields"
              options={fixedOptions}
              selected={fixedFieldKeys}
              onChange={handleFixedFieldsChange}
              getOptionId={(o) => o.key}
              optionLabel={(o) => o.label}
              icon="solar:lock-keyhole-bold-duotone"
            />

            <MultiChipSelect
              label="Updates Fields"
              options={updateOptions}
              selected={updateFieldKeys}
              onChange={handleUpdateFieldsChange}
              getOptionId={(o) => o.key}
              optionLabel={(o) => o.label}
              icon="solar:pen-new-square-bold-duotone"
            />

            <div className="sbu-filter-field sbu-filter-action">
              <button
                type="button"
                className="btn-submit"
                onClick={handleSearch}
                disabled={loading}
              >
                {loading ? (
                  <>
                    <Icon icon="line-md:loading-loop" width="16" />
                    Loading...
                  </>
                ) : (
                  <>
                    <Icon icon="solar:magnifer-bold-duotone" width="18" />
                    Search
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </section>

      {(successMsg || errorMsg) && (
        <div className="sbu-table-alerts">
          {successMsg && (
            <div
              className="alert alert-success alert-dismissible fade show mb-0"
              role="alert"
            >
              {successMsg}
              <button
                type="button"
                className="btn-close"
                onClick={() => setSuccessMsg("")}
              />
            </div>
          )}
          {errorMsg && (
            <div
              className="alert alert-danger alert-dismissible fade show mb-0"
              role="alert"
            >
              {errorMsg}
              <button
                type="button"
                className="btn-close"
                onClick={() => setErrorMsg("")}
              />
            </div>
          )}
        </div>
      )}

      {loading && students.length === 0 && hasSearched && (
        <section className="chfi-card" aria-label="Loading students">
          <div className="card-body">
            <Loader message="Loading students..." />
          </div>
        </section>
      )}

      {students.length > 0 && (
        <section
          className="chfi-card sbu-table-card"
          aria-label="Bulk student update table"
        >
          <div className="card-header">
            <div className="sbu-table-header">
              <div className="header-row" style={{ gap: 8, minWidth: 0 }}>
                <span className="header-icon">
                  <Icon
                    icon="solar:users-group-rounded-bold-duotone"
                    width="22"
                  />
                </span>
                <div className="min-w-0">
                  <h5 className="card-title">Edit &amp; Update</h5>
                  <div className="sbu-stat-group">
                    <span className="sbu-stat-pill">{students.length} loaded</span>
                    <span className="sbu-stat-pill">
                      {selectedStudents.length} selected
                    </span>
                    <span className="sbu-stat-pill">
                      {fixedColumns.length} fixed
                    </span>
                    <span className="sbu-stat-pill">
                      {updateColumns.length} update
                    </span>
                  </div>
                </div>
              </div>
              <button
                type="button"
                className="sbu-save-btn"
                onClick={handleBulkUpdate}
                disabled={
                  updating ||
                  selectedStudents.length === 0 ||
                  updateFieldKeys.length === 0
                }
              >
                {updating ? (
                  <>
                    <Icon icon="line-md:loading-loop" width="16" />
                    Updating...
                  </>
                ) : (
                  <>
                    <Icon icon="solar:diskette-bold-duotone" width="18" />
                    Save
                  </>
                )}
              </button>
            </div>
          </div>
          <div className="card-body">
            {tableColumns.length === 0 ? (
              <p className="sbu-column-hint mb-0">
                Select fixed and/or update fields above, then search again to
                build the table.
              </p>
            ) : (
              <>
                {updating && <Loader message="Updating students..." />}
                <div className="sbu-table-wrap">
                  <table className="table sbu-table mb-0 align-middle">
                    <thead>
                      <tr>
                        <th scope="col" className="sbu-check-col">
                          <input
                            ref={headerCheckboxRef}
                            type="checkbox"
                            className="form-check-input"
                            checked={allSelected}
                            onChange={handleSelectAll}
                            aria-label="Select all rows"
                          />
                        </th>
                        {tableColumns.map((col) => (
                          <th key={`${col.mode}-${col.key}`} scope="col">
                            {col.label}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {students.map((student) => {
                        const isSelected = selectedStudents.includes(
                          student.id
                        );
                        return (
                          <tr
                            key={student.id}
                            className={
                              isSelected ? "table-success" : undefined
                            }
                          >
                            <td className="sbu-check-col">
                              <input
                                type="checkbox"
                                className="form-check-input"
                                checked={isSelected}
                                onChange={() =>
                                  handleSelectStudent(student.id)
                                }
                                aria-label={`Select ${student.reg_no}`}
                              />
                            </td>
                            {tableColumns.map((col) => (
                              <td key={`${col.mode}-${col.key}`}>
                                {col.mode === "fixed" ? (
                                  <span className="sbu-fixed-cell">
                                    {String(
                                      getDisplayValue(
                                        student,
                                        col.key,
                                        castes,
                                        genders,
                                        studentTypes
                                      ) ?? ""
                                    )}
                                  </span>
                                ) : (
                                  renderUpdateCell(student, col)
                                )}
                              </td>
                            ))}
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>
        </section>
      )}

      {showEmptyAfterSearch && (
        <section className="chfi-card" aria-label="No students found">
          <div className="card-body sbu-empty-state">
            <Icon
              icon="solar:users-group-rounded-bold-duotone"
              width="40"
              className="mb-2"
            />
            <p>No students match this filter.</p>
            <p className="mt-1">Try different class or division options.</p>
          </div>
        </section>
      )}
    </div>
  );
};

export default BulkStudentUpdate;
