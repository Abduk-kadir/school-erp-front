/* eslint-disable react/prop-types */
import { useEffect, useRef, useState } from "react";
import $ from "jquery";
import "datatables.net-dt";
import { Icon } from "@iconify/react/dist/iconify.js";
import axios from "axios";
import "../../assets/css/mastercom.css";
import "../../assets/css/academicOfflineFeeReport.css";
import "../../assets/css/editdelete.css";
import "../../assets/css/ticketManagement.css";

const authHeaders = () => {
  const token = localStorage.getItem("token");
  return {
    Accept: "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
};

const isoToDisplayDMY = (iso) => {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return "Select Date";
  const [y, m, d] = iso.split("-");
  return `${d}/${m}/${y}`;
};

const openNativeDatePicker = (inputEl) => {
  if (!inputEl) return;
  if (typeof inputEl.showPicker === "function") inputEl.showPicker();
  else inputEl.click();
};

const emptyMessage = '<span class="tm-empty-message">No data available in table</span>';

const FilterField = ({ field, values, onChange }) => {
  const nativeRef = useRef(null);
  const { name, label, icon, type, placeholder, options = [], min, max } = field;
  const value = values[name] || "";

  return (
    <div className="report-filter-field">
      <label className="form-label">
        <span className="label-dot" />
        {label}
      </label>
      {type === "date" ? (
        <div className="icon-field report-date-dmy">
          <span className="icon">
            <Icon icon="solar:calendar-mark-bold-duotone" width="18" />
          </span>
          <input
            className="form-control"
            type="text"
            readOnly
            aria-label={label}
            value={isoToDisplayDMY(value)}
            onClick={() => openNativeDatePicker(nativeRef.current)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                openNativeDatePicker(nativeRef.current);
              } else if (e.key === "Backspace" || e.key === "Delete") {
                onChange(name, "");
              }
            }}
          />
          <input
            ref={nativeRef}
            className="report-date-native"
            type="date"
            name={name}
            value={value}
            min={(min && values[min]) || undefined}
            max={(max && values[max]) || undefined}
            tabIndex={-1}
            aria-hidden="true"
            onChange={(e) => onChange(name, e.target.value)}
          />
        </div>
      ) : (
        <div className="icon-field">
          <span className="icon">
            <Icon icon={icon} width="18" />
          </span>
          <select
            className="form-select"
            name={name}
            aria-label={label}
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
      )}
    </div>
  );
};

/**
 * Server-side table for the ticket APIs.
 * Each column: { title, sortField?, wrap?, render(row) } where render returns safe HTML.
 */
const TicketDataTable = ({
  url,
  title,
  icon = "solar:document-text-bold-duotone",
  columns,
  defaultSort = "id",
  filters = [],
  fixedParams = {},
  errorText = "Unable to load data.",
  onAction,
  onLoaded,
  reloadKey = 0,
  notice,
  onClearNotice,
  headerAction,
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
    if (draft.from_date && draft.to_date && draft.from_date > draft.to_date) {
      setError("From date cannot be after To date.");
      return;
    }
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
      order: sortIndex >= 0 ? [[sortIndex, "desc"]] : [],
      language: { emptyTable: emptyMessage, zeroRecords: emptyMessage },
      columns: columns.map((col) => ({
        title: col.title,
        data: null,
        orderable: Boolean(col.sortField),
        orderSequence: ["asc", "desc"],
        className: col.wrap ? "tm-wrap" : "",
        render: (_data, _type, row) => col.render(row),
      })),
      ajax: async (d, callback) => {
        const order = d.order?.[0];
        try {
          const res = await axios.get(url, {
            headers: authHeaders(),
            params: {
              draw: d.draw,
              start: d.start,
              length: d.length,
              search: d.search?.value || "",
              sortField: columns[order?.column]?.sortField || defaultSort,
              sortDirection: order?.dir || "desc",
              ...appliedRef.current,
              ...fixedParams,
            },
          });
          if (!active) return;
          const result = res.data || {};
          if (result.success === false) throw new Error(result.message || errorText);
          const rows = Array.isArray(result.data) ? result.data : [];
          const total = Number(result.recordsFiltered) || 0;
          setError("");
          propsRef.current.onLoaded?.(result);
          callback({
            draw: d.draw,
            recordsTotal: Number(result.recordsTotal) || total,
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
          setError(err.response?.data?.message || errorText);
          propsRef.current.onLoaded?.({});
          callback({ draw: d.draw, recordsTotal: 0, recordsFiltered: 0, data: [] });
        }
      },
    });

    $table.on("click", "[data-ticket-action]", function (event) {
      if (event.ctrlKey || event.metaKey || event.shiftKey) return;
      event.preventDefault();
      const row = datatableRef.current?.row($(this).closest("tr")).data();
      if (row) propsRef.current.onAction?.(this.getAttribute("data-ticket-action"), row);
    });

    return () => {
      active = false;
      $table.off("click", "[data-ticket-action]");
      datatableRef.current?.destroy();
      datatableRef.current = null;
    };
    // Columns and fixed params are module-level constants.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [url]);

  useEffect(() => {
    if (reloadKey > 0) datatableRef.current?.ajax.reload(null, false);
  }, [reloadKey]);

  return (
    <>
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
              {headerAction && (
                <div className="tm-header-actions">
                  <button
                    type="button"
                    className="export-btn tm-header-add"
                    onClick={headerAction.onClick}
                  >
                    <Icon icon="lucide:plus" width="16" />
                    {headerAction.label}
                  </button>
                </div>
              )}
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

export default TicketDataTable;
