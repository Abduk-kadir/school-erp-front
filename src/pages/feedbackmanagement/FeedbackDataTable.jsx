/* eslint-disable react/prop-types */
import { useEffect, useRef, useState } from "react";
import $ from "jquery";
import "datatables.net-dt";
import { Icon } from "@iconify/react/dist/iconify.js";
import axios from "axios";
import "../../assets/css/mastercom.css";
import "../../assets/css/academicOfflineFeeReport.css";
import "../../assets/css/editdelete.css";
import "../../assets/css/feedbackManagement.css";

const getAcademicYearId = () =>
  localStorage.getItem("academic_year_id") || localStorage.getItem("academicYearId");

const authHeaders = (withAcademicYear) => {
  const token = localStorage.getItem("token");
  const academicYearId = withAcademicYear ? getAcademicYearId() : "";
  return {
    Accept: "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(academicYearId ? { "X-Academic-Year-Id": academicYearId } : {}),
  };
};

const unwrapRows = (payload) => {
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data?.data)) return payload.data.data;
  if (Array.isArray(payload?.rows)) return payload.rows;
  return [];
};

const readTotal = (payload, rows) => {
  const nested = payload?.data && !Array.isArray(payload.data) ? payload.data : payload;
  return (
    Number(
      nested?.total ??
        nested?.recordsFiltered ??
        nested?.totalRecords ??
        nested?.total_records ??
        nested?.count ??
        payload?.total ??
        payload?.recordsFiltered
    ) || rows.length
  );
};

const emptyMessage = '<span class="fm-empty-message">No data available in table</span>';

const FilterField = ({ field, values, onChange }) => {
  const { name, label, icon, placeholder, options = [] } = field;
  const value = values[name] || "";

  return (
    <div className="report-filter-field">
      <label className="form-label">
        <span className="label-dot" />
        {label}
      </label>
      <div className="icon-field">
        <span className="icon">
          <Icon icon={icon} width="18" />
        </span>
        <select
          className="form-select"
          name={name}
          value={value}
          onChange={(e) => onChange(name, e.target.value)}
        >
          <option value="">{placeholder}</option>
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
};

/**
 * Server-side table for feedback APIs that use page/size/search/sortField/sortOrder/filters.
 * Each column: { title, sortField?, wrap?, render(row) } where render returns safe HTML.
 */
const FeedbackDataTable = ({
  url,
  title,
  icon = "solar:document-text-bold-duotone",
  columns,
  defaultSort = "id",
  defaultOrder = "desc",
  filters = [],
  withAcademicYear = false,
  errorText = "Unable to load data.",
  onAction,
  onLoaded,
  reloadKey = 0,
  notice,
  onClearNotice,
}) => {
  const tableRef = useRef(null);
  const datatableRef = useRef(null);
  const propsRef = useRef({ onAction, onLoaded });
  const [initialFilters] = useState(() =>
    Object.fromEntries(filters.map((field) => [field.name, ""]))
  );
  const [draft, setDraft] = useState(initialFilters);
  const appliedRef = useRef(initialFilters);
  const [error, setError] = useState("");

  useEffect(() => {
    propsRef.current = { onAction, onLoaded };
  }, [onAction, onLoaded]);

  const updateFilter = (name, value) => setDraft((current) => ({ ...current, [name]: value }));

  const handleFilter = (event) => {
    event.preventDefault();
    setError("");
    appliedRef.current = { ...draft };
    datatableRef.current?.ajax.reload();
  };

  useEffect(() => {
    if (!tableRef.current) return;
    const $table = $(tableRef.current);
    let active = true;
    const sortIndex = columns.findIndex((col) => col.sortField === defaultSort);

    datatableRef.current = $table.DataTable({
      pageLength: 10,
      lengthMenu: [10, 25, 50, 100],
      processing: true,
      serverSide: true,
      searchDelay: 500,
      autoWidth: false,
      destroy: true,
      order: sortIndex >= 0 ? [[sortIndex, defaultOrder]] : [],
      language: { emptyTable: emptyMessage, zeroRecords: emptyMessage },
      columns: columns.map((col) => ({
        title: col.title,
        data: null,
        orderable: Boolean(col.sortField),
        orderSequence: ["asc", "desc"],
        className: col.wrap ? "fm-wrap" : "",
        render: (_data, _type, row) => col.render(row),
      })),
      ajax: async (d, callback) => {
        const order = d.order?.[0];
        const size = d.length || 10;
        const page = Math.floor((d.start || 0) / size) + 1;
        const appliedFilters = Object.fromEntries(
          Object.entries(appliedRef.current || {}).filter(([, value]) => value !== "")
        );
        try {
          const academicYearId = withAcademicYear ? getAcademicYearId() : "";
          const res = await axios.get(url, {
            headers: authHeaders(withAcademicYear),
            params: {
              page,
              size,
              search: d.search?.value || "",
              sortField: columns[order?.column]?.sortField || defaultSort,
              sortOrder: order?.dir || defaultOrder,
              filters: JSON.stringify(appliedFilters),
              ...(academicYearId ? { academic_year_id: academicYearId } : {}),
            },
          });
          if (!active) return;
          const result = res.data || {};
          if (result.success === false) throw new Error(result.message || errorText);
          const rows = unwrapRows(result);
          const total = readTotal(result, rows);
          setError("");
          propsRef.current.onLoaded?.(result);
          callback({
            draw: d.draw,
            recordsTotal: total,
            recordsFiltered: total,
            data: rows,
          });
          if (rows.length === 0 && d.start > 0 && total > 0) {
            setTimeout(() =>
              datatableRef.current?.page(Math.ceil(total / d.length) - 1).draw(false)
            );
          }
        } catch (err) {
          if (!active) return;
          setError(err.response?.data?.message || err.message || errorText);
          propsRef.current.onLoaded?.({});
          callback({ draw: d.draw, recordsTotal: 0, recordsFiltered: 0, data: [] });
        }
      },
    });

    $table.on("click", "[data-feedback-action]", function (event) {
      if (event.ctrlKey || event.metaKey || event.shiftKey) return;
      event.preventDefault();
      const row = datatableRef.current?.row($(this).closest("tr")).data();
      if (row) propsRef.current.onAction?.(this.getAttribute("data-feedback-action"), row);
    });

    return () => {
      active = false;
      $table.off("click", "[data-feedback-action]");
      datatableRef.current?.destroy();
      datatableRef.current = null;
    };
    // Columns and filter config are module-level constants.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [url]);

  useEffect(() => {
    if (reloadKey > 0) datatableRef.current?.ajax.reload(null, false);
  }, [reloadKey]);

  return (
    <>
      {filters.length > 0 && (
        <div className="chfi-wrapper">
          <section className="chfi-card" aria-label="Search filters">
            <div className="card-header">
              <div className="header-row">
                <span className="header-icon">
                  <Icon icon="solar:filter-bold-duotone" width="22" />
                </span>
                <div>
                  <h5 className="card-title">Search Filters</h5>
                </div>
              </div>
            </div>
            <div className="card-body">
              <form className="report-filter-grid" onSubmit={handleFilter}>
                {filters.map((field) => (
                  <FilterField key={field.name} field={field} values={draft} onChange={updateFilter} />
                ))}
                <div className="report-filter-field report-filter-action">
                  <div className="d-flex gap-2">
                    <button type="submit" className="btn-submit chfi-root">
                      <Icon icon="solar:magnifer-bold-duotone" width="18" />
                      Apply Filter
                    </button>
                  </div>
                </div>
              </form>
            </div>
          </section>
        </div>
      )}

      <div className="chfi-wrapper">
        <section className="chfi-card report-table-card" aria-label={title}>
          <div className="card-header">
            <div className="header-row">
              <span className="header-icon">
                <Icon icon={icon} width="22" />
              </span>
              <div>
                <h5 className="card-title">{title}</h5>
              </div>
            </div>
          </div>
          <div className="card-body">
            {error && (
              <div className="alert alert-danger alert-dismissible fade show" role="alert">
                {error}
                <button type="button" className="btn-close" aria-label="Close" onClick={() => setError("")} />
              </div>
            )}
            {notice && (
              <div className={`alert alert-${notice.type} alert-dismissible fade show`} role="alert">
                {notice.text}
                <button type="button" className="btn-close" aria-label="Close" onClick={onClearNotice} />
              </div>
            )}
            <div className="report-table-wrap">
              <table className="table report-table mb-0" ref={tableRef} style={{ width: "100%" }} />
            </div>
          </div>
        </section>
      </div>
    </>
  );
};

export default FeedbackDataTable;
