import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Icon } from "@iconify/react/dist/iconify.js";
import axios from "axios";
import baseURL from "../../utils/baseUrl";
import "../../assets/css/mastercom.css";

const authHeaders = () => {
  const token = localStorage.getItem("token");
  return {
    Accept: "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
};

const cards = [
  {
    key: "total",
    label: "Total Tickets",
    note: "Total tickets created",
    icon: "solar:ticket-bold-duotone",
    accent: "adm-kpi-accent-blue",
  },
  {
    key: "open",
    label: "Open Tickets",
    note: "Open, Pending & Resolved",
    icon: "solar:folder-open-bold-duotone",
    accent: "adm-kpi-accent-sky",
  },
  {
    key: "closed",
    label: "Closed Tickets",
    note: "Successfully closed tickets",
    icon: "solar:lock-keyhole-bold-duotone",
    accent: "adm-kpi-accent-amber",
  },
];

const styles = `
  .adm-dash .adm-panel .chfi-card .card-body.ticket-summary-body { padding: 10px 12px; font-size: 0.85rem; }
  .adm-dash .ticket-summary-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; }
  .adm-dash .ticket-summary-grid .adm-kpi-card { display: block; min-height: 0; padding: 10px 14px; color: inherit; text-decoration: none; }
  .adm-dash .ticket-summary-grid .adm-kpi-label { margin-bottom: 2px; font-size: 0.85rem; }
  .adm-dash .ticket-summary-grid .adm-kpi-value { font-size: 1.2rem; font-weight: 700; }
  .adm-dash .ticket-summary-grid .adm-kpi-icon { width: 38px; height: 38px; border-radius: 10px; }
  .ticket-summary-note { color: #475569; font-size: 0.78rem; }
  @media (max-width: 767.98px) { .adm-dash .ticket-summary-grid { grid-template-columns: 1fr; } }
`;

const TicketSummaryView = () => {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(false);

  const loadSummary = useCallback(async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${baseURL}/api/admin/ticket/dashboard-count`, {
        headers: authHeaders(),
      });
      setSummary(res.data?.data || null);
    } catch (error) {
      console.error(error);
      setSummary(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSummary();
  }, [loadSummary]);

  return (
    <div className="adm-panel">
      <style>{styles}</style>
      <div className="chfi-card">
        <div className="card-header">
          <div className="header-row">
            <span className="header-icon">
              <Icon icon="solar:ticket-bold-duotone" width="16" />
            </span>
            <div>
              <h5 className="card-title">Ticket Dashboard</h5>
            </div>
            <div className="header-meta">
              <button
                type="button"
                className="chfi-modal-close"
                style={{ width: 28, height: 28 }}
                title="Refresh"
                aria-label="Refresh"
                disabled={loading}
                onClick={loadSummary}
              >
                <Icon icon="solar:refresh-bold-duotone" width="16" />
              </button>
            </div>
          </div>
        </div>
        <div className="card-body ticket-summary-body">
          <div className="ticket-summary-grid">
            {cards.map((card) => (
              <Link
                key={card.key}
                to="/dashboard/ticket-management/ticket-list"
                className={`adm-kpi-card ${card.accent}`}
              >
                <div className="adm-kpi-inner">
                  <div>
                    <p className="adm-kpi-label">{card.label}</p>
                    <h6 className="adm-kpi-value">{summary ? summary[card.key] ?? 0 : "-"}</h6>
                    <div className="ticket-summary-note">{card.note}</div>
                  </div>
                  <span className="adm-kpi-icon" aria-hidden="true">
                    <Icon icon={card.icon} width="20" height="20" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default TicketSummaryView;
