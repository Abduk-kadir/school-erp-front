import SyllabusReportDataTable from "../../../components/SyllabusReportDataTable";
import baseURL from "../../../utils/baseUrl";

const boldCell = (value) => {
  const text =
    value === null || value === undefined || value === "" ? "—" : String(value);
  return `<span style="font-weight:500;font-size:0.95rem;color:#0f172a">${text}</span>`;
};

const SyllabusSummaryReportPage = () => {
  const columns = [
    {
      data: "class",
      name: "class",
      title: "Class",
      defaultContent: "",
      render: (data) => boldCell(data),
    },
    {
      data: "division",
      name: "division",
      title: "Division",
      defaultContent: "",
      render: (data) => boldCell(data),
    },
    {
      data: "subject_name",
      name: "subject_name",
      title: "Subject",
      defaultContent: "",
      render: (data) => boldCell(data),
    },
    {
      data: "total_lecture_assigned",
      name: "total_lecture_assigned",
      title: "Lectures Assigned / Consumed / Pending",
      defaultContent: "",
      render: (data, type, row) => {
        const assigned = Number(row.total_lecture_assigned) || 0;
        const consumed = Number(row.lecture_consumed) || 0;
        const pending = Number(row.pending_lectures) || 0;
        if (type !== "display") return assigned;
        return `
          <div>
            <div style="color:#15803d;font-weight:600">${assigned}</div>
            <div style="color:#7c3aed;font-weight:600">${consumed}</div>
            <div style="color:${pending > 0 ? "#dc2626" : "#15803d"};font-weight:600">${pending}</div>
          </div>
        `;
      },
    },
    {
      data: "total_assigned_topics",
      name: "total_assigned_topics",
      title: "Topics Assigned / Taught / Pending",
      defaultContent: "",
      orderable: false,
      render: (data, type, row) => {
        const total = Number(row.total_assigned_topics) || 0;
        const taught = Number(row.total_topic_taught) || 0;
        const pending = Math.max(0, total - taught);
        const taughtPercent = total > 0 ? Math.round((taught / total) * 100) : 0;
        const pendingPercent = total > 0 ? Math.round((pending / total) * 100) : 0;
        if (type !== "display") return total;
        return `
          <div>
            <div style="color:#15803d;font-weight:600">${total}</div>
            <div style="color:#7c3aed;font-weight:600">${taught} (${taughtPercent}%)</div>
            <div style="color:#dc2626;font-weight:600">${pending} (${pendingPercent}%)</div>
          </div>
        `;
      },
    },
  ];

  return (
    <div>
      <SyllabusReportDataTable
        url={`${baseURL}/api/admin/get-syllabus-summary-report`}
        columns={columns}
        headerText="Syllabus Summary"
        variant="summary"
      />
    </div>
  );
};

export default SyllabusSummaryReportPage;
