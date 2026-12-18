import React from 'react'
import AllTypeNotficationDataTable from '../../../components/AllTypeNotficationDataTable'
import baseURL from '../../../utils/baseUrl'

/** Show createdAt like 16/12/2026 from "2026-12-16T11:32:01.000Z" */
const formatCreatedAtDate = (value) => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  const day = String(date.getDate()).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const year = date.getFullYear();
  return `${day}/${month}/${year}`;
};

/** Match Class Master / report-table body cells */
const boldCell = (value) => {
  const text =
    value === null || value === undefined || value === "" ? "—" : String(value);
  return `<span style="font-weight:500;font-size:0.95rem;color:#0f172a">${text}</span>`;
};

const NotesReportPage = () => {
  const notesColumns = [
    {
      data: "id",
      title: "ID",
      render: (data) => boldCell(data),
    },
    {
      data: "batch_name",
      title: "Batch",
      render: (data) => boldCell(data),
    },
    {
      data: "class_name",
      title: "Class",
      render: (data) => boldCell(data),
    },
    {
      data: "division_name",
      title: "Division",
      render: (data) => boldCell(data),
    },
    {
      data: "subject_name",
      title: "Subject",
      defaultContent: "",
      render: (data) => boldCell(data),
    },
    {
      data: "topic",
      title: "Topic",
      defaultContent: "",
      render: (data) => boldCell(data),
    },
    {
      data: "chapter",
      title: "Chapter",
      defaultContent: "",
      render: (data) => boldCell(data),
    },
    {
      data: "staff_name",
      title: "Teacher",
      defaultContent: "",
      render: (data) => boldCell(data),
    },
    {
      data: "createdAt",
      title: "Date",
      defaultContent: "—",
      render: (data) => boldCell(formatCreatedAtDate(data)),
    },
    {
      data: null,
      title: "Actions",
      orderable: false,
      searchable: false,
      render: (data, type, row) => {
        return `
          <div class="table-action-group">
            <button type="button" class="table-action-btn table-action-view-document" data-id="${row.id}" title="View document">View</button>
            <button type="button" class="table-action-btn table-action-download-document" data-id="${row.id}" title="Download document">Download</button>
          </div>
        `;
      },
    },
  ];

  return (
    <div>
      <AllTypeNotficationDataTable
        url={`${baseURL}/api/notes`}
        columns={notesColumns}
        pdfUrl={`${baseURL}/api/notes/pdf`}
        excelUrl={`${baseURL}/api/notes/excel`}
        headerText="Notes"
      />
    </div>
  );
};

export default NotesReportPage;
