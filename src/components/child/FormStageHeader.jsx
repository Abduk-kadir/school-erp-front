/* eslint-disable react/prop-types */
import { useEffect, useState } from "react";
import axios from "axios";
import DOMPurify from "dompurify";
import { Icon } from "@iconify/react/dist/iconify.js";
import baseURL from "../../utils/baseUrl";
import "../../assets/css/formheaderfooter.css";

const buildLogoUrl = (path) => {
  if (!path) return "";
  const trimmed = String(path).trim();
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  const base = String(baseURL).replace(/\/$/, "");
  return `${base}${trimmed.startsWith("/") ? trimmed : `/${trimmed}`}`;
};

/**
 * Shared page header for the 10-stage admission form.
 * `children` is rendered on the right of the blue banner (e.g. a Logout button).
 */
const FormStageHeader = ({
  title = "Admission Form",
  subtitle = "",
  currentStep,
  totalSteps = 10,
  regNo,
  children,
}) => {
  const [institute, setInstitute] = useState(null);
  const [logoFailed, setLogoFailed] = useState(false);
  const [instructionHtml, setInstructionHtml] = useState("");

  useEffect(() => {
    let active = true;
    axios
      .get(`${baseURL}/api/institute`)
      .then(({ data }) => {
        if (active) setInstitute(data?.data?.[0] || null);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    axios
      .get(`${baseURL}/api/form-instructions`)
      .then(({ data }) => {
        if (!active) return;
        const first = Array.isArray(data?.data) ? data.data[0] : null;
        const raw = first?.instruction || "";
        const clean = DOMPurify.sanitize(raw);
        const text = clean.replace(/<[^>]*>/g, " ").replace(/&nbsp;/gi, " ").trim();
        setInstructionHtml(text ? clean : "");
      })
      .catch(() => {
        if (active) setInstructionHtml("");
      });
    return () => {
      active = false;
    };
  }, []);

  const logoUrl = buildLogoUrl(institute?.logo);
  const step = Number(currentStep);
  const hasStep = step >= 1 && step <= totalSteps;
  const progress = hasStep ? Math.round((step / totalSteps) * 100) : 0;
  const instituteName = institute?.name || "Welcome to our Institute";

  return (
    <header className="fsh">
      <div className="fsh-banner">
        <Icon icon="mdi:school-outline" className="fsh-banner-art" aria-hidden="true" />
        <div className="form-stage-container fsh-banner-inner">
          <div className="fsh-heading">
            <span className="fsh-logo">
              {logoUrl && !logoFailed ? (
                <img
                  src={logoUrl}
                  alt={`${instituteName} logo`}
                  onError={() => setLogoFailed(true)}
                />
              ) : (
                <Icon icon="mdi:school" width="34" />
              )}
            </span>
            <div className="fsh-heading-text">
              <p className="fsh-institute">{instituteName}</p>
              {hasStep && (
                <span className="fsh-eyebrow">
                  Step {step} of {totalSteps}
                </span>
              )}
              <h1 className="fsh-title">{title}</h1>
              {subtitle && <p className="fsh-subtitle">{subtitle}</p>}
            </div>
          </div>

          <div className="fsh-banner-side">
            <div className="fsh-banner-actions">
              {regNo ? (
                <span className="fsh-chip">
                  <Icon icon="mdi:card-account-details-outline" width="18" />
                  Reg. No: <strong>{regNo}</strong>
                </span>
              ) : (
                <span className="fsh-chip fsh-chip--optional">
                  <Icon icon="mdi:book-education-outline" width="18" />
                  Student Admission
                </span>
              )}
              {children}
            </div>

            {hasStep && (
              <div className="fsh-progress">
                <div className="fsh-progress-meta">
                  <span>Form progress</span>
                  <strong>{progress}%</strong>
                </div>
                <div
                  className="fsh-progress-track"
                  role="progressbar"
                  aria-label="Admission form progress"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={progress}
                >
                  <div className="fsh-progress-fill" style={{ width: `${progress}%` }} />
                </div>
              </div>
            )}
          </div>
        </div>

        {instructionHtml && (
          <div className="form-stage-container fsh-instruction-wrap">
            <aside className="fsh-instruction" aria-label="Admission form instructions">
              <div className="fsh-instruction-label">
                <Icon icon="mdi:text-box-check-outline" width="18" />
                Instructions
              </div>
              <div
                className="fsh-instruction-body"
                dangerouslySetInnerHTML={{ __html: instructionHtml }}
              />
            </aside>
          </div>
        )}
      </div>
    </header>
  );
};

export default FormStageHeader;
