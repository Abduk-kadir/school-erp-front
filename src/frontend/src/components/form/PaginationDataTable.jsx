import React, { useEffect, useState } from "react";
import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import "jspdf-autotable";

const PaginationDataTable = ({
    title = "Data Table",
    columns = [],
    data = [],
    loading = false,

    searchable = true,

    serverSide = false,

    totalRows = 0,
    currentPage = 1,
    rowsPerPage = 10,

    rowsPerPageOptions = [10, 25, 50, 100, 500],

    onPageChange,
    onRowsPerPageChange,
    onSearch,
    onSort,
}) => {
    const [searchText, setSearchText] = useState("");
    const [sortField, setSortField] = useState("");
    const [sortDirection, setSortDirection] =
        useState("asc");

    const totalPages = Math.ceil(
        totalRows / rowsPerPage
    );

    useEffect(() => {
        const timer = setTimeout(() => {
            if (onSearch) {
                onSearch(searchText);
            }
        }, 500);

        return () => clearTimeout(timer);
    }, [searchText]);

    const handleSort = (field) => {
        let direction = "asc";

        if (
            sortField === field &&
            sortDirection === "asc"
        ) {
            direction = "desc";
        }

        setSortField(field);
        setSortDirection(direction);

        if (onSort) {
            onSort(field, direction);
        }
    };

    const exportExcel = () => {
        const worksheet = XLSX.utils.json_to_sheet(
            data.map((row) => {
                const obj = {};

                columns.forEach((col) => {
                    obj[col.label] =
                        row[col.field] ?? "";
                });

                return obj;
            })
        );

        const workbook = XLSX.utils.book_new();

        XLSX.utils.book_append_sheet(
            workbook,
            worksheet,
            "Report"
        );

        XLSX.writeFile(
            workbook,
            `${title.replace(/\s+/g, "_")}.xlsx`
        );
    };

    const exportPDF = () => {
        const doc = new jsPDF("landscape");

        doc.text(title, 14, 15);

        doc.autoTable({
            startY: 20,
            head: [columns.map((c) => c.label)],
            body: data.map((row) =>
                columns.map(
                    (c) => row[c.field] ?? ""
                )
            ),
            styles: {
                fontSize: 8,
            },
        });

        doc.save(
            `${title.replace(/\s+/g, "_")}.pdf`
        );
    };
    const renderPagination = () => {
        if (totalPages <= 1) return null;

        let pages = [];
        let startPage = Math.max(1, currentPage - 2);
        let endPage = Math.min(totalPages, currentPage + 2);

        if (currentPage <= 3) {
            endPage = Math.min(5, totalPages);
        }

        if (currentPage >= totalPages - 2) {
            startPage = Math.max(1, totalPages - 4);
        }

        if (startPage > 1) {
            pages.push(
                <li key="first" className="page-item">
                    <button
                        className="page-link"
                        onClick={() => onPageChange?.(1)}
                    >
                        1
                    </button>
                </li>
            );

            if (startPage > 2) {
                pages.push(
                    <li key="dots-start" className="page-item disabled">
                        <span className="page-link">...</span>
                    </li>
                );
            }
        }

        for (let i = startPage; i <= endPage; i++) {
            pages.push(
                <li
                    key={i}
                    className={`page-item ${
                        currentPage === i ? "active" : ""
                    }`}
                >
                    <button
                        className="page-link"
                        onClick={() => onPageChange?.(i)}
                    >
                        {i}
                    </button>
                </li>
            );
        }

        if (endPage < totalPages) {
            if (endPage < totalPages - 1) {
                pages.push(
                    <li key="dots-end" className="page-item disabled">
                        <span className="page-link">...</span>
                    </li>
                );
            }

            pages.push(
                <li key="last" className="page-item">
                    <button
                        className="page-link"
                        onClick={() =>
                            onPageChange?.(totalPages)
                        }
                    >
                        {totalPages}
                    </button>
                </li>
            );
        }

        return (
            <ul className="pagination pagination-sm mb-0">
                <li
                    className={`page-item ${
                        currentPage === 1 ? "disabled" : ""
                    }`}
                >
                    <button
                        className="page-link"
                        onClick={() =>
                            onPageChange?.(currentPage - 1)
                        }
                    >
                        &laquo;
                    </button>
                </li>

                {pages}

                <li
                    className={`page-item ${
                        currentPage === totalPages
                            ? "disabled"
                            : ""
                    }`}
                >
                    <button
                        className="page-link"
                        onClick={() =>
                            onPageChange?.(currentPage + 1)
                        }
                    >
                        &raquo;
                    </button>
                </li>
            </ul>
        );
    };

    return (
        <div className="card">
            <div className="card-body">
                <div className="d-flex justify-content-between align-items-center flex-wrap mb-3">
                    <h6 className="mb-0">{title}</h6>

                    <div className="d-flex gap-2">
                        <button
                            className="btn btn-success btn-sm"
                            onClick={exportExcel}
                        >
                            Excel
                        </button>

                        <button
                            className="btn btn-danger btn-sm"
                            onClick={exportPDF}
                        >
                            PDF
                        </button>
                    </div>
                </div>

                <div className="row mb-3">
                    <div className="col-md-3">
                        <select
                            className="form-select"
                            value={rowsPerPage}
                            onChange={(e) =>
                                onRowsPerPageChange?.(
                                    Number(
                                        e.target.value
                                    )
                                )
                            }
                        >
                            {rowsPerPageOptions.map(
                                (option) => (
                                    <option
                                        key={option}
                                        value={option}
                                    >
                                        {option}
                                    </option>
                                )
                            )}
                        </select>
                    </div>

                    {searchable && (
                        <div className="col-md-4 ms-auto">
                            <input
                                type="text"
                                className="form-control"
                                placeholder="Search..."
                                value={searchText}
                                onChange={(e) =>
                                    setSearchText(
                                        e.target.value
                                    )
                                }
                            />
                        </div>
                    )}
                </div>

                <div
                    className="table-responsive table-scroll"
                >
                    <table className="table bordered-table mb-0 dataTable">
                        <thead className="table-light">
                            <tr>
                                {columns.map((col) => (
                                    <th
                                        key={col.field}
                                        style={{
                                            cursor:
                                                col.sortable
                                                    ? "pointer"
                                                    : "default",
                                            whiteSpace:
                                                "nowrap",
                                        }}
                                        onClick={() =>
                                            col.sortable &&
                                            handleSort(
                                                col.field
                                            )
                                        }
                                    >
                                        {col.label}

                                        {sortField ===
                                            col.field && (
                                            <span>
                                                {sortDirection ===
                                                "asc"
                                                    ? " ▲"
                                                    : " ▼"}
                                            </span>
                                        )}
                                    </th>
                                ))}
                            </tr>
                        </thead>

                        <tbody>
                            {loading ? (
                                <tr>
                                    <td
                                        colSpan={
                                            columns.length
                                        }
                                        className="text-center py-5"
                                    >
                                        <div className="spinner-border text-primary" />
                                    </td>
                                </tr>
                            ) : data.length > 0 ? (
                                data.map(
                                    (
                                        row,
                                        rowIndex
                                    ) => (
                                        <tr
                                            key={
                                                row.id ||
                                                rowIndex
                                            }
                                        >
                                            {columns.map(
                                                (
                                                    col,
                                                    index
                                                ) => (
                                                    <td
                                                        key={
                                                            index
                                                        }
                                                    >
                                                        {col.render
                                                            ? col.render(
                                                                  row
                                                              )
                                                            : row[
                                                                  col
                                                                      .field
                                                              ] ??
                                                              "-"}
                                                    </td>
                                                )
                                            )}
                                        </tr>
                                    )
                                )
                            ) : (
                                <tr>
                                    <td
                                        colSpan={
                                            columns.length
                                        }
                                        className="text-center py-4"
                                    >
                                        No records found
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>

                <div className="d-flex flex-wrap justify-content-between align-items-center mt-3 gap-2">
                    <div>
                        Showing{" "}
                        <strong>
                            {totalRows === 0
                                ? 0
                                : (currentPage - 1) *
                                    rowsPerPage +
                                1}
                        </strong>
                        {" "}to{" "}
                        <strong>
                            {Math.min(
                                currentPage * rowsPerPage,
                                totalRows
                            )}
                        </strong>
                        {" "}of{" "}
                        <strong>{totalRows}</strong> entries
                    </div>

                    <nav>{renderPagination()}</nav>
                </div>
            </div>
        </div>
    );
};

export default PaginationDataTable;