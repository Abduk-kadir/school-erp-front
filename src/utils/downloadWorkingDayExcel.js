import ExcelJS from "exceljs/dist/exceljs.min.js";

const HEADER_FILL = "FFE8EEF9";
const HEADER_END = 2;

const FIXED_COLUMNS = [
  { key: "reg_no", title: "RegNo", width: 16 },
  { key: "name", title: "Student Name", width: 34, align: "left" },
  { key: "class", title: "Class", width: 14 },
  { key: "division", title: "Division", width: 16 },
  { key: "roll_number", title: "RollNo", width: 12 },
];

const MONTH_SUB_HEADERS = ["Present Days", "Working Days"];

const thinBorder = {
  top: { style: "thin" },
  left: { style: "thin" },
  bottom: { style: "thin" },
  right: { style: "thin" },
};

const safeName = (value) =>
  String(value ?? "")
    .trim()
    .replace(/[\\/:*?"<>|]+/g, "_")
    .replace(/\s+/g, "_")
    .slice(0, 40);

const studentDisplayName = (student) =>
  [student?.first_name, student?.last_name, student?.father_name]
    .map((part) => String(part ?? "").trim())
    .filter(Boolean)
    .join(" ");

const styleHeaderCell = (cell) => {
  cell.font = { bold: true };
  cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: HEADER_FILL } };
  cell.alignment = { horizontal: "center", vertical: "middle", wrapText: true };
  cell.border = thinBorder;
  cell.protection = { locked: true };
};

const triggerDownload = (buffer, fileName) => {
  const blob = new Blob([buffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  const href = window.URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = href;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(href);
};

/**
 * Working Day Excel:
 * - Fixed locked columns: RegNo, Student Name, Class, Division, RollNo
 * - Dynamic month headers from working-day-assignments months[]
 * - Each month has fixed subheaders: Present Days, Working Days
 */
const attendanceKey = (regNo, monthId) => `${String(regNo)}::${String(monthId)}`;

const buildAttendanceMap = (attendanceRows = []) => {
  const map = new Map();
  (Array.isArray(attendanceRows) ? attendanceRows : []).forEach((row) => {
    if (row?.reg_no == null || row?.month_id == null) return;
    map.set(attendanceKey(row.reg_no, row.month_id), {
      present_day: row.present_day ?? "",
      working_day: row.working_day ?? "",
    });
  });
  return map;
};

const downloadWorkingDayExcel = async ({
  students = [],
  months = [],
  attendanceRows = [],
  examName = "",
  className = "",
  divisionName = "",
  termName = "",
} = {}) => {
  const monthList = (Array.isArray(months) ? months : [])
    .map((month) => {
      if (month == null) return null;
      if (typeof month === "object") {
        const name = String(month.month_name ?? "").trim();
        if (!name) return null;
        return {
          id: month.id ?? null,
          month_name: name,
        };
      }
      const name = String(month).trim();
      return name ? { id: null, month_name: name } : null;
    })
    .filter(Boolean);

  const attendanceMap = buildAttendanceMap(attendanceRows);

  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Working Days", {
    views: [{ state: "frozen", ySplit: HEADER_END }],
  });

  const fixedCount = FIXED_COLUMNS.length;

  const topHeader = sheet.getRow(1);
  const subHeader = sheet.getRow(2);
  topHeader.height = 22;
  subHeader.height = 22;

  FIXED_COLUMNS.forEach((col, index) => {
    const colNumber = index + 1;
    sheet.mergeCells(1, colNumber, 2, colNumber);
    const cell = sheet.getCell(1, colNumber);
    cell.value = col.title;
    styleHeaderCell(cell);
    styleHeaderCell(sheet.getCell(2, colNumber));
    sheet.getColumn(colNumber).width = col.width;
  });

  monthList.forEach((month, monthIndex) => {
    const startCol = fixedCount + monthIndex * MONTH_SUB_HEADERS.length + 1;
    const endCol = startCol + MONTH_SUB_HEADERS.length - 1;

    sheet.mergeCells(1, startCol, 1, endCol);
    const monthCell = sheet.getCell(1, startCol);
    monthCell.value = month.month_name;
    styleHeaderCell(monthCell);
    styleHeaderCell(sheet.getCell(1, endCol));

    MONTH_SUB_HEADERS.forEach((subTitle, subIndex) => {
      const colNumber = startCol + subIndex;
      const cell = sheet.getCell(2, colNumber);
      cell.value = subTitle;
      styleHeaderCell(cell);
      sheet.getColumn(colNumber).width = 14;
    });
  });

  students.forEach((student, index) => {
    const rowNumber = HEADER_END + 1 + index;
    const row = sheet.getRow(rowNumber);
    const values = {
      reg_no: student?.reg_no ?? "",
      name: studentDisplayName(student) || "",
      class: student?.classInfo?.class_name ?? className ?? "",
      division: student?.divisionInfo?.division_name ?? divisionName ?? "",
      roll_number: student?.rollnumber ?? "",
    };

    FIXED_COLUMNS.forEach((col, colIndex) => {
      const cell = row.getCell(colIndex + 1);
      cell.value = values[col.key];
      cell.alignment = {
        horizontal: col.align || "center",
        vertical: "middle",
      };
      cell.border = thinBorder;
      cell.protection = { locked: true };
    });

    monthList.forEach((month, monthIndex) => {
      const startCol = fixedCount + monthIndex * MONTH_SUB_HEADERS.length + 1;
      const saved =
        month.id != null ? attendanceMap.get(attendanceKey(student?.reg_no, month.id)) : null;

      const presentCell = row.getCell(startCol);
      presentCell.value = saved?.present_day ?? "";
      presentCell.alignment = { horizontal: "center", vertical: "middle" };
      presentCell.border = thinBorder;
      presentCell.protection = { locked: false };

      const workingCell = row.getCell(startCol + 1);
      workingCell.value = saved?.working_day ?? "";
      workingCell.alignment = { horizontal: "center", vertical: "middle" };
      workingCell.border = thinBorder;
      workingCell.protection = { locked: false };
    });
  });

  await sheet.protect("", {
    selectLockedCells: true,
    selectUnlockedCells: true,
    formatColumns: true,
    formatRows: true,
  });

  const fileName = `${[
    examName,
    className,
    divisionName,
    termName,
    "Working_Days",
  ]
    .filter(Boolean)
    .map(safeName)
    .join("_") || "Working_Days"}.xlsx`;

  const buffer = await workbook.xlsx.writeBuffer();
  triggerDownload(buffer, fileName);
  return { fileName, studentCount: students.length, months: monthList };
};

export default downloadWorkingDayExcel;
