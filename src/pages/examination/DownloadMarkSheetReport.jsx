import React, { useMemo, useState } from "react";
import { Icon } from "@iconify/react/dist/iconify.js";
import { useSelector } from "react-redux";
import axios from "axios";
import baseURL from "../../utils/baseUrl";
import "../../assets/css/downloadMarksheet.css";

const BATCH_SIZE = 10;

const authHeaders = () => {
  const token = localStorage.getItem("token");
  return token ? { Authorization: `Bearer ${token}` } : {};
};

// `endpoint` is empty for buttons whose API is not implemented yet.
const REPORT_BUTTONS = [
  {
    label: "Download Marks and Grade Wise Marksheet",
    endpoint: "/api/result-mark-entry-lists/generate-result-pdf",
    from: "#6366f1",
    to: "#4338ca",
  },
  {
    label: "Download Only Grade Wise Marksheet",
    endpoint: "/api/result-mark-entry-lists/gradewise-result-pdf",
    from: "#f59e0b",
    to: "#d97706",
  },
  {
    label: "Download - Formative, Summative and Grand Total Grade Wise",
    endpoint: "/api/result-mark-entry-lists/formative-summative-total-grade-result-pdf",
    from: "#f43f5e",
    to: "#be123c",
  },
  {
    label: "Download Institute Report In Legal Paper Size",
    endpoint: "/api/result-mark-entry-lists/legal-paper-sized-report",
    from: "#10b981",
    to: "#047857",
  },
  { label: "New Download Marks and Grade Wise Marksheet", endpoint: "", from: "#8b5cf6", to: "#6d28d9" },
  {
    label: "Download Only Marks Institute Report In Legal Paper Size",
    endpoint: "/api/result-mark-entry-lists/marks-institute-legal-paper-sized-report",
    from: "#d946ef",
    to: "#a21caf",
  },
  { label: "Rank wise Report", endpoint: "", from: "#14b8a6", to: "#0f766e" },
  {
    label: "Subject wise Topper Report",
    endpoint: "/api/result-mark-entry-lists/subject-wise-topper-report",
    from: "#0f172a",
    to: "#334155",
  },
  {
    label: "Download Total Marks and Grade Wise Marksheet",
    endpoint: "/api/result-mark-entry-lists/total-mark-and-gradewise-report",
    from: "#0ea5e9",
    to: "#0369a1",
  },
  {
    label: "Download Marksheet for 2026-27 - 9th Standard (In CBSE Format)",
    endpoint: "",
    from: "#f97316",
    to: "#c2410c",
  },
  {
    label: "Download - Formative Total, Summative Total, Grand Total, Overall Grade",
    endpoint: "/api/result-mark-entry-lists/formative-summative-total-and-gradewise-report",
    from: "#ec4899",
    to: "#be185d",
  },
  {
    label: "Download Only Marks Institute Report In Legal Paper Size - 9th Standard (In CBSE Format)",
    endpoint: "",
    from: "#64748b",
    to: "#334155",
  },
];

const getFilenameFromHeaders = (headers, fallback) => {
  const disposition = headers?.["content-disposition"] || "";
  const match = /filename\*?=(?:UTF-8'')?"?([^";]+)"?/i.exec(disposition);
  return match ? decodeURIComponent(match[1]) : fallback;
};

const DownloadMarkSheetReport = () => {
  const [studentCount, setStudentCount] = useState(100);
  const [loadingKey, setLoadingKey] = useState(null);
  const [errorMsg, setErrorMsg] = useState("");
  const [pdfLink, setPdfLink] = useState(null);
  const reportvalue = useSelector((state) => state.reportEntry.reportvalue);

  const ranges = useMemo(() => {
    const total = Number(studentCount) || 0;
    const rows = [];
    for (let start = 0; start < total; start += BATCH_SIZE) {
      rows.push({ start, end: Math.min(start + BATCH_SIZE, total) });
    }
    return rows;
  }, [studentCount]);

  const handleDownload = async (button, key) => {
    setErrorMsg("");

    if (!button.endpoint) {
      console.log("Endpoint not implemented yet for:", button.label);
      return;
    }
    if (!reportvalue) {
      setErrorMsg("Please select exam, class, term and division from the Report page first.");
      return;
    }

    const payload = {
      exam_scheme_id: Number(reportvalue.exam_scheme_id),
      class_id: Number(reportvalue.class_id),
      term_id: Number(reportvalue.term_id),
      division_id: Number(reportvalue.division_id),
    };

    console.log(`${button.label} payload:`, payload);

    setPdfLink(null);
    setLoadingKey(key);
    try {
      const { data, headers } = await axios.post(`${baseURL}${button.endpoint}`, payload, {
        headers: authHeaders(),
        responseType: "blob",
      });

      if (data?.type?.includes("application/json")) {
        const json = JSON.parse(await data.text());
        throw new Error(json?.message || "Failed to generate report");
      }

      const pdfBlob = new Blob([data], { type: "application/pdf" });
      const href = window.URL.createObjectURL(pdfBlob);
      setTimeout(() => window.URL.revokeObjectURL(href), 10 * 60 * 1000);

      // The browser's PDF viewer in the new tab has its own download button.
      const pdfTab = window.open(href, "_blank");
      if (!pdfTab) {
        // Popup blocked (the request took a while): let the user open it with one click.
        setPdfLink({
          href,
          filename: getFilenameFromHeaders(headers, `marksheet-${Date.now()}.pdf`),
        });
      }
    } catch (err) {
      let message = err?.message || "Failed to generate report";
      if (err?.response?.data instanceof Blob) {
        try {
          const json = JSON.parse(await err.response.data.text());
          message = json?.message || message;
        } catch {
          // keep default message
        }
      } else if (err?.response?.data?.message) {
        message = err.response.data.message;
      }
      setErrorMsg(message);
    } finally {
      setLoadingKey(null);
    }
  };

  return (
    <div>
      {loadingKey !== null && (
        <div className="dms-loader" role="status" aria-live="polite">
          <div className="dms-loader-box">
            <Icon icon="line-md:loading-loop" width="42" />
            <span>Generating PDF, please wait...</span>
          </div>
        </div>
      )}

      {errorMsg && (
        <div className="alert alert-danger alert-dismissible fade show" role="alert">
          {errorMsg}
          <button type="button" className="btn-close" onClick={() => setErrorMsg("")} />
        </div>
      )}

      {pdfLink && (
        <div className="alert alert-success alert-dismissible fade show" role="alert">
          PDF is ready.{" "}
          <a href={pdfLink.href} target="_blank" rel="noopener noreferrer" className="alert-link">
            Open PDF in new tab
          </a>
          <button type="button" className="btn-close" onClick={() => setPdfLink(null)} />
        </div>
      )}

      <div className="dms-page">
        <table className="dms-table">
          <thead>
            <tr>
              <th className="dms-col-sr">SR</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {ranges.map(({ start, end }) => (
              <tr key={start}>
                <td className="dms-range">
                  {start}-{end}
                </td>
                <td>
                  <div className="dms-buttons">
                    {REPORT_BUTTONS.map((button) => {
                      const key = `${start}-${button.label}`;
                      const isLoading = loadingKey === key;
                      return (
                        <button
                          key={key}
                          type="button"
                          className="dms-btn"
                          style={{ "--dms-from": button.from, "--dms-to": button.to }}
                          onClick={() => handleDownload(button, key)}
                          disabled={loadingKey !== null}
                        >
                          <Icon
                            icon={
                              isLoading
                                ? "line-md:loading-loop"
                                : "solar:download-minimalistic-bold-duotone"
                            }
                            width="16"
                          />
                          <span>{button.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default DownloadMarkSheetReport;
