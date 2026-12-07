import React, { useState, useEffect, useRef } from "react";
import { Icon } from "@iconify/react/dist/iconify.js";
import axios from "axios";
import baseURL from "../../utils/baseUrl";
import downloadWorkingDayExcel from "../../utils/downloadWorkingDayExcel";
import "../../assets/css/mastercom.css";
import "../../assets/css/examination.css";

const authHeaders = () => {
  const token = localStorage.getItem("token");
  return token ? { Authorization: `Bearer ${token}` } : {};
};

const WorkingDayImportAndExportPage = () => {
  const [exam, setExam] = useState([]);
  const [examSchemes, setExamSchemes] = useState([]);
  const [classdivisionmap, setClassDivisionMap] = useState([]);
  const [classlist, setClassList] = useState([]);
  const [termList, setTermList] = useState([]);
  const [divisionList, setDivisionList] = useState([]);

  const [selectedExam, setSelectedExam] = useState("");
  const [selectedClass, setSelectedClass] = useState("");
  const [selectedTerm, setSelectedTerm] = useState("");
  const [selectedDivision, setSelectedDivision] = useState("");
  const [examschemid, setExamSchemid] = useState(null);
  const [excelFile, setExcelFile] = useState(null);
  const [exporting, setExporting] = useState(false);
  const [importing, setImporting] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const fileInputRef = useRef(null);

  useEffect(() => {
    Promise.allSettled([
      axios.get(`${baseURL}/api/exam-names`),
      axios.get(`${baseURL}/api/class-div-map-masters`),
    ]).then(([examResponse, classDivisionResponse]) => {
      setExam(examResponse.value?.data?.data || []);
      setClassDivisionMap(classDivisionResponse.value?.data?.data || []);
    });
  }, []);

  const handleExamChange = async (e) => {
    const examId = e.target.value;
    setSelectedExam(examId);
    setSelectedClass("");
    setSelectedTerm("");
    setSelectedDivision("");
    setExamSchemid(null);
    setExamSchemes([]);
    setClassList([]);
    setTermList([]);
    setDivisionList([]);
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
    setSelectedDivision("");
    setExamSchemid(null);
    setErrorMsg("");

    if (!classId) {
      setTermList([]);
      setDivisionList([]);
      return;
    }

    const filterTerms = examSchemes.filter((item) => item.classInfo?.id == classId);
    setTermList(filterTerms.map((item) => ({ id: item.termInfo?.id, term_name: item.termInfo?.term_name })));

    const division = classdivisionmap.filter((item) => item.classInfo?.id == classId);
    setDivisionList(
      division.map((item) => ({ id: item.divisionInfo?.id, division_name: item.divisionInfo?.division_name }))
    );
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

  const resolveExamSchemeId = () =>
    examschemid ??
    examSchemes.find(
      (item) =>
        item.exam_name_id == selectedExam &&
        item.classInfo?.id == selectedClass &&
        item.termInfo?.id == selectedTerm
    )?.id ??
    null;

  const buildPayload = () => {
    const missing = [
      [selectedExam, "Exam"],
      [selectedClass, "Class"],
      [selectedTerm, "Term"],
      [selectedDivision, "Division"],
    ]
      .filter(([value]) => !value)
      .map(([, label]) => label);

    if (missing.length) {
      setErrorMsg(`Please select ${missing.join(", ")}`);
      return null;
    }

    const examSchemeId = resolveExamSchemeId();
    if (!examSchemeId) {
      setErrorMsg("No exam scheme found for the selected exam, class and term.");
      return null;
    }

    return {
      exam_scheme_id: examSchemeId,
      class_id: selectedClass,
      term_id: selectedTerm,
      division_id: selectedDivision,
    };
  };

  const handleExport = async () => {
    setErrorMsg("");
    setSuccessMsg("");
    const payload = buildPayload();
    if (!payload) return;

    console.log("Working Day Export payload:", payload);
    setExporting(true);
    try {
      const [{ data: assignmentData }, { data: studentData }, attendanceResponse] = await Promise.all([
        axios.get(`${baseURL}/api/working-day-assignments`, {
          params: {
            exam_scheme_id: payload.exam_scheme_id,
            class_id: payload.class_id,
            term_id: payload.term_id,
            start: 0,
            length: 10,
          },
          headers: authHeaders(),
        }),
        axios.get(`${baseURL}/api/parmanent-personal-information`, {
          params: {
            class: payload.class_id,
            divison: payload.division_id,
            start: 0,
            length: 10000,
          },
          headers: authHeaders(),
        }),
        axios
          .get(`${baseURL}/api/result-attendances`, {
            params: {
              exam_scheme_id: payload.exam_scheme_id,
              class_id: payload.class_id,
              division_id: payload.division_id,
              start: 0,
              length: 10000,
            },
            headers: authHeaders(),
          })
          .catch((err) => {
            console.error("Failed to load existing result attendances", err);
            return { data: { data: [] } };
          }),
      ]);

      const assignment = Array.isArray(assignmentData?.data) ? assignmentData.data[0] : null;
      const months = Array.isArray(assignment?.months) ? assignment.months : [];
      if (!months.length) {
        setErrorMsg("No working day months found for the selected exam, class and term.");
        return;
      }

      const students = Array.isArray(studentData?.data) ? studentData.data : [];
      if (!students.length) {
        setErrorMsg("No students found for the selected class and division.");
        return;
      }

      const attendanceRows = Array.isArray(attendanceResponse?.data?.data)
        ? attendanceResponse.data.data
        : [];

      const examName = exam.find((item) => String(item.id) === String(selectedExam))?.exam_name || "";
      const className = classlist.find((item) => String(item.id) === String(selectedClass))?.class_name || "";
      const divisionName =
        divisionList.find((item) => String(item.id) === String(selectedDivision))?.division_name || "";
      const termName = termList.find((item) => String(item.id) === String(selectedTerm))?.term_name || "";

      await downloadWorkingDayExcel({
        students,
        months,
        attendanceRows,
        examName,
        className,
        divisionName,
        termName,
      });
    } catch (err) {
      console.error("Failed to export working day excel", err);
      setErrorMsg(err.response?.data?.message || err.message || "Failed to export working day excel");
    } finally {
      setExporting(false);
    }
  };

  const handleImport = async () => {
    setErrorMsg("");
    setSuccessMsg("");
    const payload = buildPayload();
    if (!payload) return;

    if (!excelFile) {
      setErrorMsg("Please choose an Excel file to import.");
      return;
    }

    if (!/\.xlsx$/i.test(excelFile.name) && !/\.xls$/i.test(excelFile.name)) {
      setErrorMsg("Please choose an .xlsx or .xls file.");
      return;
    }

    const formData = new FormData();
    formData.append("file", excelFile);
    formData.append("exam_scheme_id", payload.exam_scheme_id);
    formData.append("class_id", payload.class_id);
    formData.append("term_id", payload.term_id);
    formData.append("division_id", payload.division_id);

    console.log("Working Day Import payload:", {
      ...payload,
      file_name: excelFile.name,
      file_size: excelFile.size,
      file_type: excelFile.type,
    });

    setImporting(true);
    try {
      const { data } = await axios.post(`${baseURL}/api/result-attendances`, formData, {
        headers: authHeaders(),
      });
      if (data?.success === false) {
        setErrorMsg(data?.message || "Failed to import working day attendance");
        return;
      }
      setSuccessMsg(data?.message || "Working day attendance imported successfully");
      setExcelFile(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
    } catch (err) {
      console.error("Failed to import working day attendance", err);
      setErrorMsg(err.response?.data?.message || err.message || "Failed to import working day attendance");
    } finally {
      setImporting(false);
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0] || null;
    setExcelFile(file);
    setErrorMsg("");
  };

  const fields = [
    {
      id: "working-day-ie-exam",
      label: "Exam",
      required: true,
      icon: "solar:document-text-bold-duotone",
      value: selectedExam,
      onChange: handleExamChange,
      placeholder: "Select Exam",
      options: exam.map((item) => ({ value: item.id, label: item.exam_name })),
    },
    {
      id: "working-day-ie-class",
      label: "Class",
      required: true,
      icon: "solar:square-academic-cap-bold-duotone",
      value: selectedClass,
      onChange: handleChangeClass,
      placeholder: "Select Class",
      options: classlist.map((item) => ({ value: item.id, label: item.class_name })),
    },
    {
      id: "working-day-ie-term",
      label: "Term",
      required: true,
      icon: "solar:calendar-bold-duotone",
      value: selectedTerm,
      onChange: handleChangeTerm,
      placeholder: "Select Term",
      options: termList.map((item) => ({ value: item.id, label: item.term_name })),
    },
    {
      id: "working-day-ie-division",
      label: "Division",
      required: true,
      icon: "solar:users-group-rounded-bold-duotone",
      value: selectedDivision,
      onChange: (e) => {
        setSelectedDivision(e.target.value);
        setErrorMsg("");
      },
      placeholder: "Select Division",
      options: divisionList.map((item) => ({ value: item.id, label: item.division_name })),
    },
  ];

  return (
    <div className="chfi-wrapper mb-3">
      <div className="chfi-card">
        <div className="card-header">
          <div className="header-row">
            <span className="header-icon">
              <Icon icon="solar:import-bold-duotone" width="22" />
            </span>
            <div>
              <h5 className="card-title">Working Day Import And Export</h5>
              <p className="card-subtitle mb-0">Select filters once, then export or import Excel</p>
            </div>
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
            <form
              className="chfi-root dynamic-form"
              onSubmit={(e) => {
                e.preventDefault();
              }}
            >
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
                <label htmlFor="working-day-ie-excel" className="form-label">
                  <span className="label-dot" />
                  Excel File
                  <span className="text-danger"> *</span>
                  <span className="text-muted ms-1" style={{ fontWeight: 400, fontSize: "0.85em" }}>
                    (required for Import)
                  </span>
                </label>
                <div className="icon-field">
                  <span className="icon">
                    <Icon icon="solar:file-download-bold-duotone" width="18" />
                  </span>
                  <input
                    ref={fileInputRef}
                    id="working-day-ie-excel"
                    type="file"
                    className="form-control"
                    accept=".xlsx,.xls,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel"
                    onChange={handleFileChange}
                  />
                </div>
              </div>

              <div className="actions">
                <button
                  type="button"
                  className="btn btn-submit"
                  onClick={handleExport}
                  disabled={exporting || importing}
                >
                  {exporting ? (
                    <>
                      <Icon icon="line-md:loading-loop" width="16" />
                      Exporting...
                    </>
                  ) : (
                    <>
                      <Icon icon="solar:download-minimalistic-bold-duotone" width="18" />
                      Export
                    </>
                  )}
                </button>
                <button
                  type="button"
                  className="btn btn-submit"
                  onClick={handleImport}
                  disabled={exporting || importing}
                >
                  {importing ? (
                    <>
                      <Icon icon="line-md:loading-loop" width="16" />
                      Importing...
                    </>
                  ) : (
                    <>
                      <Icon icon="solar:upload-minimalistic-bold-duotone" width="18" />
                      Import
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default WorkingDayImportAndExportPage;
