import SyllabusReportDataTable from "../../../components/SyllabusReportDataTable";
import baseURL from "../../../utils/baseUrl";

const boldCell = (value) => {
  const text =
    value === null || value === undefined || value === "" ? "—" : String(value);
  return `<span style="font-weight:500;font-size:0.95rem;color:#0f172a">${text}</span>`;
};

const SyllabusTrackingReportPage = () => {
  const columns = [
    {
      data: "term",
      name: "term",
      title: "Term",
      defaultContent: "",
      render: (data) => boldCell(data),
    },
    {
      data: "teacher",
      name: "teacher",
      title: "Teacher",
      defaultContent: "",
      render: (data) => boldCell(data),
    },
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
      data: "chapter_name",
      name: "chapter_name",
      title: "Chapter",
      defaultContent: "",
      render: (data) => boldCell(data),
    },
    {
      data: "total_lectures",
      name: "total_lectures",
      title: "Total Lectures",
      defaultContent: "",
      render: (data) => boldCell(data ?? 0),
    },
    {
      data: "topics",
      name: "topics",
      title: "Topics Covered",
      defaultContent: "",
      orderable: false,
      render: (data, type) => {
        if (type !== "display") return data || "";
        return data || "—";
      },
    },
    {
      data: "totalConsumed",
      name: "totalConsumed",
      title: "Consumed",
      defaultContent: "",
      render: (data) => boldCell(data ?? 0),
    },
    {
      data: "pending",
      name: "pending",
      title: "Pending",
      defaultContent: "",
      render: (data) => boldCell(data ?? 0),
    },
  ];

  return (
    <div>
      <SyllabusReportDataTable
        url={`${baseURL}/api/admin/get-syllabus-tracking-report`}
        columns={columns}
        headerText="Syllabus Tracking"
        variant="tracking"
      />
    </div>
  );
};

export default SyllabusTrackingReportPage;
