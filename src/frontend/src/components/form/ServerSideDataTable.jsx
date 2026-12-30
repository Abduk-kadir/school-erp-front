
import React, { useEffect, useMemo, useState } from "react";
import * as XLSX from "xlsx";

const ServerSideDataTable = ({
    title,
    columns = [],
    data = [],
    filters = {},
    rowsPerPageOptions = [10, 25, 50, 100],
    searchable = true,
    exportable = false,
    serverSide = false,
    total = 0,
    page = 1,
    size = 10,
    onChange = () => {}
}) => {
    const [search, setSearch] = useState("");
    const [currentPage, setCurrentPage] = useState(1);
    const [sortField, setSortField] = useState("");
    const [sortOrder, setSortOrder] = useState("asc");
    const [rowsPerPage, setRowsPerPage] = useState(rowsPerPageOptions[0]);
    const [columnFilters, setColumnFilters] = useState({});

    useEffect(() => {
        if (serverSide) {
            setCurrentPage(page);
            setRowsPerPage(size);
        }
    }, [page, size, serverSide]);

    useEffect(() => {
        if (serverSide) {
            setSearch("");
            setColumnFilters({});
            setSortField("");
            setSortOrder("asc");
        }
    }, [serverSide]);

    const getTextFromCell = (cell) => {
        if (cell === null || cell === undefined) return "";

        if (typeof cell === "string" || typeof cell === "number") {
            return String(cell);
        }

        if (React.isValidElement(cell)) {
            return getTextFromCell(cell.props?.children);
        }

        if (Array.isArray(cell)) {
            return cell.map(getTextFromCell).join(" ");
        }

        return "";
    };

    const emitChange = (extra = {}) => {
        if (!serverSide) return;

        onChange({
            page: extra.page ?? currentPage,
            size: extra.size ?? rowsPerPage,
            sortField: extra.sortField ?? sortField,
            sortOrder: extra.sortOrder ?? sortOrder,
            search: extra.search ?? search,
            filters: extra.filters ?? columnFilters
        });
    };

    const handleSort = (field) => {
        const nextOrder =
            sortField === field && sortOrder === "asc" ? "desc" : "asc";

        setSortField(field);
        setSortOrder(nextOrder);
        setCurrentPage(1);

        emitChange({
            page: 1,
            sortField: field,
            sortOrder: nextOrder
        });
    };

    const handleSearch = (value) => {
        setSearch(value);
        setCurrentPage(1);
        emitChange({ page: 1, search: value });
    };

    const handleColumnFilter = (field, value) => {
        const nextFilters = {
            ...columnFilters,
            [field]: value
        };

        if (!value) {
            delete nextFilters[field];
        }

        setColumnFilters(nextFilters);
        setCurrentPage(1);

        emitChange({
            page: 1,
            filters: nextFilters
        });
    };

    const filteredData = useMemo(() => {
        if (serverSide) return data;

        let result = [...data];

        Object.entries(columnFilters).forEach(([field, value]) => {
            if (value) {
                result = result.filter((row) =>
                    getTextFromCell(row[field])
                        .toLowerCase()
                        .includes(value.toLowerCase())
                );
            }
        });

        if (search) {
            result = result.filter((row) =>
                Object.values(row)
                    .map(getTextFromCell)
                    .join(" ")
                    .toLowerCase()
                    .includes(search.toLowerCase())
            );
        }

        if (sortField) {
            result.sort((a, b) => {
                const aValue = getTextFromCell(a[sortField]);
                const bValue = getTextFromCell(b[sortField]);

                const aNumber = Number(aValue);
                const bNumber = Number(bValue);

                let comparison;

                if (
                    aValue.trim() !== "" &&
                    bValue.trim() !== "" &&
                    Number.isFinite(aNumber) &&
                    Number.isFinite(bNumber)
                ) {
                    comparison = aNumber - bNumber;
                } else {
                    comparison = aValue.localeCompare(bValue, undefined, {
                        numeric: true,
                        sensitivity: "base"
                    });
                }

                return sortOrder === "asc" ? comparison : -comparison;
            });
        }

        return result;
    }, [data, search, sortField, sortOrder, columnFilters, serverSide]);

    const totalPages = Math.max(
        1,
        serverSide
            ? Math.ceil(total / Number(rowsPerPage))
            : rowsPerPage === "All"
                ? 1
                : Math.ceil(filteredData.length / Number(rowsPerPage))
    );

    const currentData = serverSide
        ? data
        : rowsPerPage === "All"
            ? filteredData
            : filteredData.slice(
                (currentPage - 1) * Number(rowsPerPage),
                currentPage * Number(rowsPerPage)
            );

    const renderSortIcon = (field) => {
        if (sortField !== field) return "↕";
        return sortOrder === "asc" ? "↑" : "↓";
    };

    const exportToExcel = () => {
        const exportData = currentData.map((row) => {
            const output = {};

            columns.forEach((column) => {
                if (column.field !== "action") {
                    output[column.label] = getTextFromCell(
                        row[column.field]
                    );
                }
            });

            return output;
        });

        const worksheet = XLSX.utils.json_to_sheet(exportData);
        const workbook = XLSX.utils.book_new();

        XLSX.utils.book_append_sheet(workbook, worksheet, "Data");

        XLSX.writeFile(workbook, `${title || "Data"}.xlsx`);
    };

    const changePage = (nextPage) => {
        if (nextPage < 1 || nextPage > totalPages) return;

        setCurrentPage(nextPage);
        emitChange({ page: nextPage });
    };

    return (
        <div className="card basic-data-table">
            {title && (
                <div className="card-header d-flex justify-content-between align-items-center">
                    <h5 className="card-title mb-0">{title}</h5>
                </div>
            )}

            <div className="card-body">
                <div className="d-flex flex-wrap gap-2 mb-3">
                    <select
                        className="form-select w-auto"
                        value={rowsPerPage}
                        onChange={(event) => {
                            const value =
                                event.target.value === "All"
                                    ? "All"
                                    : Number(event.target.value);

                            setRowsPerPage(value);
                            setCurrentPage(1);
                            emitChange({ page: 1, size: value });
                        }}
                    >
                        {rowsPerPageOptions.map((option) => (
                            <option key={option} value={option}>
                                {option}
                            </option>
                        ))}
                    </select>

                    {exportable && (
                        <button
                            type="button"
                            className="btn btn-success btn-sm"
                            onClick={exportToExcel}
                        >
                            Export Excel
                        </button>
                    )}

                    {searchable && (
                        <input
                            type="search"
                            className="form-control w-auto ms-auto"
                            placeholder="Search..."
                            value={search}
                            onChange={(event) =>
                                handleSearch(event.target.value)
                            }
                        />
                    )}
                </div>

                <div className="table-responsive">
                    <table className="table bordered-table">
                        <thead>
                            <tr>
                                {columns.map((column) => (
                                    <th
                                        key={column.field}
                                        onClick={() =>
                                            column.sortable &&
                                            handleSort(column.field)
                                        }
                                        style={{
                                            cursor: column.sortable
                                                ? "pointer"
                                                : "default",
                                            whiteSpace: "nowrap"
                                        }}
                                    >
                                        {column.label}{" "}
                                        {column.sortable &&
                                            renderSortIcon(column.field)}
                                    </th>
                                ))}
                            </tr>

                            <tr>
                                {columns.map((column) => (
                                    <th key={column.field}>
                                        {column.filterable ? (
                                            <input
                                                type="text"
                                                className="form-control form-control-sm"
                                                placeholder={`Filter ${column.label}`}
                                                value={
                                                    columnFilters[column.field] ||
                                                    filters[column.field] ||
                                                    ""
                                                }
                                                onChange={(event) =>
                                                    handleColumnFilter(
                                                        column.field,
                                                        event.target.value
                                                    )
                                                }
                                            />
                                        ) : null}
                                    </th>
                                ))}
                            </tr>
                        </thead>

                        <tbody>
                            {currentData.length > 0 ? (
                                currentData.map((row, index) => (
                                    <tr key={row.id ?? index}>
                                        {columns.map((column) => (
                                            <td key={column.field}>
                                                {column.render
                                                    ? column.render(row)
                                                    : row[column.field]}
                                            </td>
                                        ))}
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td
                                        colSpan={columns.length}
                                        className="text-center py-4"
                                    >
                                        {serverSide && total === 0
                                            ? "No records found"
                                            : "No records found"}
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>

                {totalPages > 1 && (
                    <nav className="mt-3">
                        <ul className="pagination justify-content-end flex-wrap">
                            <li
                                className={`page-item ${
                                    currentPage <= 1 ? "disabled" : ""
                                }`}
                            >
                                <button
                                    type="button"
                                    className="page-link"
                                    disabled={currentPage <= 1}
                                    onClick={() =>
                                        changePage(currentPage - 1)
                                    }
                                >
                                    Previous
                                </button>
                            </li>

                            {Array.from(
                                { length: totalPages },
                                (_, index) => index + 1
                            ).map((pageNumber) => (
                                <li
                                    key={pageNumber}
                                    className={`page-item ${
                                        currentPage === pageNumber
                                            ? "active"
                                            : ""
                                    }`}
                                >
                                    <button
                                        type="button"
                                        className="page-link"
                                        onClick={() =>
                                            changePage(pageNumber)
                                        }
                                    >
                                        {pageNumber}
                                    </button>
                                </li>
                            ))}

                            <li
                                className={`page-item ${
                                    currentPage >= totalPages
                                        ? "disabled"
                                        : ""
                                }`}
                            >
                                <button
                                    type="button"
                                    className="page-link"
                                    disabled={currentPage >= totalPages}
                                    onClick={() =>
                                        changePage(currentPage + 1)
                                    }
                                >
                                    Next
                                </button>
                            </li>
                        </ul>
                    </nav>
                )}

                <div className="text-muted small mt-2">
                    Total records: {serverSide ? total : filteredData.length}
                </div>
            </div>
        </div>
    );
};

export default ServerSideDataTable;
