import React, { useState, useEffect } from "react";
import { Icon } from "@iconify/react/dist/iconify.js";
import axios from "axios";
import baseURL from "../../utils/baseUrl";
import "../../assets/css/mastercom.css";
import "../../assets/css/examination.css";
import GenericTableDataLayer from "../../components/GenericTable";
import WorkingdayAssignmentEditModal from "../../components/child/WorkingdayAssignmentEditModal";

const authHeaders = () => {
  const token = localStorage.getItem("token");
  return token ? { Authorization: `Bearer ${token}` } : {};
};

const WorkingDayAssignmentMaster = () => {
  const [exam, setExam] = useState([]);
  const [examSchemes, setExamSchemes] = useState([]);
  const [classlist, setClassList] = useState([]);
  const [termList, setTermList] = useState([]);
  const [monthOptions, setMonthOptions] = useState([]);

  const [selectedExam, setSelectedExam] = useState("");
  const [selectedClass, setSelectedClass] = useState("");
  const [selectedTerm, setSelectedTerm] = useState("");
  const [selectedMonths, setSelectedMonths] = useState([]);
  const [examschemid, setExamSchemid] = useState(null);
  const [saving, setSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [editRow, setEditRow] = useState(null);

  useEffect(() => {
    Promise.allSettled([
      axios.get(`${baseURL}/api/exam-names`),
      axios.get(`${baseURL}/api/months`, {
        params: { start: 0, length: 1000 },
        headers: authHeaders(),
      }),
    ]).then(([examResponse, monthsResponse]) => {
      if (examResponse.status === "fulfilled") {
        setExam(examResponse.value?.data?.data || []);
      } else {
        console.error("Failed to load exams", examResponse.reason);
        setErrorMsg(examResponse.reason?.response?.data?.message || "Failed to load exams");
      }

      if (monthsResponse.status === "fulfilled") {
        const rows = Array.isArray(monthsResponse.value?.data?.data)
          ? monthsResponse.value.data.data
          : [];
        setMonthOptions(
          rows.map((row) => ({
            id: String(row.id),
            label: row.month_name,
          }))
        );
      } else {
        console.error("Failed to load months", monthsResponse.reason);
        setErrorMsg(monthsResponse.reason?.response?.data?.message || "Failed to load months");
      }
    });
  }, []);

  const handleExamChange = async (e) => {
    const examId = e.target.value;
    setSelectedExam(examId);
    setSelectedClass("");
    setSelectedTerm("");
    setSelectedMonths([]);
    setExamSchemid(null);
    setExamSchemes([]);
    setClassList([]);
    setTermList([]);
    setErrorMsg("");

    if (!examId) return;

    try {
      const { data } = await axios.get(`${baseURL}/api/exam-schemes/exam-name/${examId}`);
      setExamSchemes(data?.data || []);
      const filterClass = (data?.data || []).map((item) => ({
        id: item.classInfo?.id,
        class_name: item.classInfo?.class_name,
      }));
      setClassList([...new Map(filterClass.map((item) => [item.id, item])).values()]);
    } catch (err) {
      console.error("Failed to load exam schemes", err);
      setErrorMsg(err.response?.data?.message || "Failed to load exam schemes");
    }
  };

  const handleChangeClass = (e) => {
    const classId = e.target.value;
    setSelectedClass(classId);
    setSelectedTerm("");
    setSelectedMonths([]);
    setExamSchemid(null);
    setErrorMsg("");

    if (!classId) {
      setTermList([]);
      return;
    }

    const filterTerms = examSchemes.filter((item) => item.classInfo?.id == classId);
    setTermList(filterTerms.map((item) => ({ id: item.termInfo?.id, term_name: item.termInfo?.term_name })));
  };

  const handleChangeTerm = (e) => {
    const termId = e.target.value;
    setSelectedTerm(termId);
    setErrorMsg("");
    setExamSchemid(
      examSchemes.find(
        (item) =>
          item.exam_name_id == selectedExam && item.classInfo?.id == selectedClass && item.termInfo?.id == termId
      )?.id ?? null
    );
  };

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

  const getMonthLabel = (monthId) =>
    monthOptions.find((month) => String(month.id) === String(monthId))?.label || monthId;


  const resolveExamSchemeId = () =>
    examschemid ??
    examSchemes.find(
      (item) =>
        item.exam_name_id == selectedExam &&
        item.classInfo?.id == selectedClass &&
        item.termInfo?.id == selectedTerm
    )?.id ??
    null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");

    const missing = [
      [selectedExam, "Exam"],
      [selectedClass, "Class"],
      [selectedTerm, "Term"],
      [selectedMonths.length ? selectedMonths : "", "Month"],
    ]
      .filter(([value]) => !value)
      .map(([, label]) => label);

    if (missing.length) {
      setErrorMsg(`Please select ${missing.join(", ")}`);
      return;
    }

    const examSchemeId = resolveExamSchemeId();
    if (!examSchemeId) {
      setErrorMsg("No exam scheme found for the selected exam, class and term.");
      return;
    }

    const payload = {
      exam_scheme_id: Number(examSchemeId),
      class_id: Number(selectedClass),
      term_id: Number(selectedTerm),
      assignments: selectedMonths.map((monthId) => ({ month_id: Number(monthId) })),
    };

    console.log("Working Day Assignment payload:", payload);
    setSaving(true);
    try {
      const { data } = await axios.post(`${baseURL}/api/working-day-assignments`, payload, {
        headers: authHeaders(),
      });
      if (data?.success === false) {
        setErrorMsg(data?.message || "Failed to save working day assignment");
        return;
      }
      setSuccessMsg(data?.message || "Working day assignment saved successfully");
    } catch (err) {
      setErrorMsg(err.response?.data?.message || err.message || "Failed to save working day assignment");
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => {
    setSelectedExam("");
    setSelectedClass("");
    setSelectedTerm("");
    setSelectedMonths([]);
    setExamSchemid(null);
    setExamSchemes([]);
    setClassList([]);
    setTermList([]);
    setSuccessMsg("");
    setErrorMsg("");
  };
  const handleEdit = (id, row) => {
    console.log("Edit working day assignment:", id);
    console.log("row is:", row);
    if (!row) return;
    setEditRow(row);
  };

  const fields = [
    {
      id: "working-day-exam",
      label: "Exam",
      required: true,
      icon: "solar:document-text-bold-duotone",
      value: selectedExam,
      onChange: handleExamChange,
      placeholder: "Select Exam",
      options: exam.map((item) => ({ value: item.id, label: item.exam_name })),
    },
    {
      id: "working-day-class",
      label: "Class",
      required: true,
      icon: "solar:square-academic-cap-bold-duotone",
      value: selectedClass,
      onChange: handleChangeClass,
      placeholder: "Select Class",
      options: classlist.map((item) => ({ value: item.id, label: item.class_name })),
    },
    {
      id: "working-day-term",
      label: "Term",
      required: true,
      icon: "solar:calendar-bold-duotone",
      value: selectedTerm,
      onChange: handleChangeTerm,
      placeholder: "Select Term",
      options: termList.map((item) => ({ value: item.id, label: item.term_name })),
    },
  ];

  const availableMonths = monthOptions.filter((month) => !selectedMonths.includes(String(month.id)));

  return (
    <div className="chfi-wrapper adr-page mb-3">
      <div className="chfi-card adr-card">
        <div className="card-header">
          <div className="header-row">
            <span className="header-icon">
              <Icon icon="solar:calendar-mark-bold-duotone" width="22" />
            </span>
            <div>
              <h5 className="card-title">Working Day Assignment Master</h5>
              <p className="card-subtitle mb-0">Select exam, class, term and months</p>
            </div>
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

          <div className="form-area">
            <form className="chfi-root dynamic-form" onSubmit={handleSubmit}>
              {fields.map((field) => (
                <div key={field.id} className="field-row">
                  <label htmlFor={field.id} className="form-label">
                    <span className="label-dot" />
                    {field.label}
                    {field.required && <span className="text-danger"> *</span>}
                  </label>
                  <div className="icon-field">
                    <span className="icon">
                      <Icon icon={field.icon} width="18" />
                    </span>
                    <select id={field.id} className="form-select" value={field.value} onChange={field.onChange}>
                      <option value="">{field.placeholder}</option>
                      {field.options.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              ))}

              <div className="field-row">
                <label className="form-label mb-1">
                  <span className="label-dot" />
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
                      <button type="button" className="chip-remove" onClick={() => handleRemoveMonth(monthId)}>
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

              <div className="actions">
                <button type="button" className="btn btn-reset" onClick={handleReset} disabled={saving}>
                  <Icon icon="solar:restart-bold-duotone" width="16" />
                  Reset
                </button>
                <button type="submit" className="btn btn-submit" disabled={saving}>
                  {saving ? (
                    <>
                      <Icon icon="line-md:loading-loop" width="16" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Icon icon="solar:diskette-bold-duotone" width="18" />
                      Submit
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>


        </div>
        <GenericTableDataLayer
        pageName="Working Day Assignment Master"
        url={`${baseURL}/api/working-day-assignments`}
        columns={[
          
          { data: "scheme.examNameInfo.exam_name", name: "exam_name", title: "Exam Name" },
          { data: "classInfo.class_name", name: "class_name", title: "Class Name" },
          { data: "termInfo.term_name", name: "term_name", title: "Term Name" },
          {
            data: null,
            name: "months",
            title: "Months",
            orderable: false,
            searchable: false,
            render: (data, type, row) =>
              (row.months || [])
                .map((month) => (typeof month === "object" ? month?.month_name : month))
                .filter(Boolean)
                .join("<br/>") || "-",
          },
          {
            data: null,
            title: "Actions",
            orderable: false,
            searchable: false,
            render: (data, type, row) => {
              return `
                <div class="table-action-group">
                  <button type="button" class="table-action-btn table-action-edit" data-id="${row.id}" title="Edit Division">Edit</button>
                  
                </div>
              `;
            },
          },
        ]}
        onEdit={handleEdit}
        />

        <WorkingdayAssignmentEditModal
          show={!!editRow}
          onClose={() => setEditRow(null)}
          row={editRow}
        />
      </div>
    </div>
  );
};

export default WorkingDayAssignmentMaster;
