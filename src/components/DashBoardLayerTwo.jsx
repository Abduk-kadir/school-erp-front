import { Link } from "react-router-dom";
import { Icon } from "@iconify/react/dist/iconify.js";
import { useState, useEffect, useRef } from "react";
import axios from "axios";
import baseURL from "../utils/baseUrl";
import DocumentViewer from "./child/DocumentViewer";
import "../assets/css/studentParentDashboard.css";

const DASHBOARD_CARDS = [
  {
    slug: "dues-fees",
    label: "Dues fees",
    icon: "solar:wallet-money-bold-duotone",
    accent: "spd-accent-emerald",
  },
  {
    slug: "attendance",
    label: "Attendance",
    icon: "solar:clipboard-check-bold-duotone",
    accent: "spd-accent-sky",
  },
  {
    slug: "student-diary",
    label: "Diary",
    icon: "solar:notebook-bookmark-bold-duotone",
    accent: "spd-accent-rose",
    statKey: "diarystat",
  },
  {
    slug: "notification",
    label: "Notification",
    icon: "solar:bell-bing-bold-duotone",
    accent: "spd-accent-violet",
    statKey: "notificationstat",
  },
  {
    slug: "timetable",
    label: "TimeTable",
    icon: "solar:calendar-mark-bold-duotone",
    accent: "spd-accent-amber",
    statKey: "timetablestat",
  },
  {
    slug: "assignment",
    label: "Assignment",
    icon: "solar:document-text-bold-duotone",
    accent: "spd-accent-lime",
    statKey: "assignmentstat",
  },
  {
    slug: "notes",
    label: "Notes",
    icon: "solar:notebook-bold-duotone",
    accent: "spd-accent-cyan",
    statKey: "notesstat",
  },
  {
    slug: "ticket-list",
    label: "Tickets",
    icon: "solar:ticket-bold-duotone",
    accent: "spd-accent-fuchsia",
  },
  {
    slug: "create-ticket",
    label: "Create Ticket",
    icon: "solar:pen-new-square-bold-duotone",
    accent: "spd-accent-pink",
  },
  {
    slug: "event",
    label: "Event",
    icon: "solar:calendar-date-bold-duotone",
    accent: "spd-accent-orange",
    statKey: "eventstat",
  },
  {
    slug: "holiday",
    label: "Holiday",
    icon: "solar:sun-bold-duotone",
    accent: "spd-accent-teal",
    statKey: "holidaystat",
  },
  {
    slug: "periodic-test",
    label: "PeriodicTest",
    icon: "solar:checklist-bold-duotone",
    accent: "spd-accent-violet",
    statKey: "preodicteststat",
  },
  {
    slug: "about-school",
    label: "About School",
    icon: "solar:buildings-2-bold-duotone",
    accent: "spd-accent-slate",
  },
  {
    slug: "profile",
    label: "Profile",
    icon: "solar:user-circle-bold-duotone",
    accent: "spd-accent-indigo",
  },
  {
    slug: "emergency-contact",
    label: "Emergency call to Institute",
    icon: "solar:phone-calling-bold-duotone",
    accent: "spd-accent-red",
  },
];

const getStudentPhotoUrl = (photoUrl) => {
  if (!photoUrl) return null;
  if (/^https?:\/\//i.test(photoUrl)) return photoUrl;
  if (photoUrl.startsWith("/")) return `${baseURL}${photoUrl}`;
  return `${baseURL}/uploads/students/photoandsignature/${photoUrl}`;
};

const getSiblingDisplayName = (sibling) =>
  [sibling?.first_name, sibling?.last_name].filter(Boolean).join(" ") ||
  `Reg ${sibling?.reg_no ?? "—"}`;

const DashBoardLayerTwo = () => {
  const [student, setStudent] = useState(null);
  const [school, setSchool] = useState(null);
  const [dashboardStats, setDashboardStats] = useState(null);
  const [siblings, setSiblings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [photoViewerUrl, setPhotoViewerUrl] = useState(null);
  const [showSiblingMenu, setShowSiblingMenu] = useState(false);
  const [activeRegNo, setActiveRegNo] = useState(
    () => localStorage.getItem("reg_no") || ""
  );
  const switchMenuRef = useRef(null);

  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (
        switchMenuRef.current &&
        !switchMenuRef.current.contains(event.target)
      ) {
        setShowSiblingMenu(false);
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  useEffect(() => {
    const reg_no = activeRegNo || localStorage.getItem("reg_no");
    const token = localStorage.getItem("token");

    if (!reg_no) {
      setLoading(false);
      setSiblings([]);
      return;
    }

    const headers = token ? { Authorization: `Bearer ${token}` } : {};

    const loadDashboard = async () => {
      setLoading(true);
      setShowSiblingMenu(false);
      setSiblings([]);

      try {
        const studentRes = await axios.get(
          `${baseURL}/api/parmanent-personal-information/reg/${reg_no}`,
          { headers }
        );
        const studentData = studentRes?.data?.data ?? null;
        setStudent(studentData);

        const classId = studentData?.class;
        if (classId != null) {
          const schoolRes = await axios.get(
            `${baseURL}/api/classwise-institute`,
            { params: { classid: classId }, headers }
          );
          const firstSchool = schoolRes?.data?.data?.[0] ?? null;
          setSchool(firstSchool);
        } else {
          setSchool(null);
        }

        const contactNumber = studentData?.contact_number;
        if (contactNumber) {
          try {
            const siblingsRes = await axios.get(
              `${baseURL}/api/parmanent-personal-information/email/${contactNumber}`,
              { headers }
            );
            const siblingList = Array.isArray(siblingsRes?.data?.data)
              ? siblingsRes.data.data
              : [];
            setSiblings(siblingList);
          } catch (siblingError) {
            console.error("Failed to load sibling students", siblingError);
            setSiblings([]);
          }
        } else {
          setSiblings([]);
        }
      } catch (error) {
        console.error("Failed to load student dashboard header", error);
        setStudent(null);
        setSchool(null);
        setSiblings([]);
      } finally {
        setLoading(false);
      }

      try {
        const statsRes = await axios.get(
          `${baseURL}/api/student-dashboard/${reg_no}`,
          { headers }
        );
        setDashboardStats(statsRes?.data?.data ?? null);
      } catch (error) {
        console.error("Failed to load student dashboard stats", error);
        setDashboardStats(null);
      }
    };

    loadDashboard();
  }, [activeRegNo]);

  const handleSwitchStudent = (siblingRegNo) => {
    if (siblingRegNo == null || String(siblingRegNo) === String(activeRegNo)) {
      setShowSiblingMenu(false);
      return;
    }

    localStorage.setItem("reg_no", String(siblingRegNo));
    setActiveRegNo(String(siblingRegNo));
    setShowSiblingMenu(false);
  };

  const studentName = student
    ? [student.first_name, student.last_name].filter(Boolean).join(" ")
    : "";
  const classLabel =
    student?.class_name || student?.classInfo?.class_name || "—";
  const divisionLabel =
    student?.division_name || student?.divisionInfo?.division_name || "—";
  const photoUrl = getStudentPhotoUrl(student?.photo_url);
  const canSwitchStudent = siblings.length > 1;
  const switchableSiblings = siblings.filter(
    (sibling) => String(sibling?.reg_no) !== String(activeRegNo)
  );

  return (
    <section className="student-parent-dashboard">
      <header className="student-parent-dashboard__header student-dash-profile">
        <div className="student-dash-profile__school">
          <p className="student-dash-profile__school-name">
            {loading
              ? "Loading…"
              : school?.school_name || "School name unavailable"}
          </p>
        </div>

        <div className="student-dash-profile__student">
          <div className="student-dash-profile__name-row">
            <p className="student-dash-profile__student-name">
              {loading ? "Loading student…" : studentName || "Student"}
            </p>

            {canSwitchStudent && (
              <div
                className="student-dash-profile__switch"
                ref={switchMenuRef}
              >
                <button
                  type="button"
                  className="student-dash-profile__switch-btn"
                  onClick={() => setShowSiblingMenu((open) => !open)}
                  aria-expanded={showSiblingMenu}
                  aria-haspopup="listbox"
                >
                  <Icon
                    icon="solar:users-group-rounded-bold-duotone"
                    className="student-dash-profile__switch-icon"
                  />
                  <span>Switch Student</span>
                  <Icon
                    icon={
                      showSiblingMenu
                        ? "solar:alt-arrow-up-linear"
                        : "solar:alt-arrow-down-linear"
                    }
                    className="student-dash-profile__switch-caret"
                    aria-hidden
                  />
                </button>

                {showSiblingMenu && (
                  <ul
                    className="student-dash-profile__switch-menu"
                    role="listbox"
                    aria-label="Sibling students"
                  >
                    {switchableSiblings.map((sibling) => (
                      <li key={sibling.id ?? sibling.reg_no}>
                        <button
                          type="button"
                          className="student-dash-profile__switch-option"
                          onClick={() => handleSwitchStudent(sibling.reg_no)}
                        >
                          {getSiblingDisplayName(sibling)}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>

          <div className="student-dash-profile__meta">
            <p className="student-dash-profile__meta-row">
              <Icon
                icon="solar:card-bold-duotone"
                className="student-dash-profile__meta-icon"
                aria-hidden
              />
              <span>Reg No: {student?.reg_no ?? "—"}</span>
            </p>
            <p className="student-dash-profile__meta-row">
              <Icon
                icon="solar:square-academic-cap-bold-duotone"
                className="student-dash-profile__meta-icon"
                aria-hidden
              />
              <span>
                Class: {classLabel} - {divisionLabel}
              </span>
            </p>
          </div>

          <button
            type="button"
            className="student-dash-profile__photo-btn"
            disabled={!photoUrl}
            onClick={() => photoUrl && setPhotoViewerUrl(photoUrl)}
            title={photoUrl ? "View photo" : "No photo available"}
          >
            <Icon
              icon="solar:gallery-bold-duotone"
              className="student-dash-profile__photo-icon"
            />
            <span>View photo</span>
          </button>
        </div>
      </header>

      <div className="student-parent-dashboard__grid">
        {DASHBOARD_CARDS.map(({ slug, label, icon, accent, statKey }) => {
          const hasStat = Boolean(statKey);
          const statValue = hasStat
            ? dashboardStats?.[statKey] ?? 0
            : null;

          return (
            <Link
              key={slug}
              to={slug}
              className={`student-parent-card ${accent}`}
            >
              <div className="student-parent-card__top">
                <div className="student-parent-card__icon-wrap">
                  <Icon icon={icon} aria-hidden />
                </div>
                {hasStat && (
                  <div className="student-parent-card__stat-block">
                    <span className="student-parent-card__stat">{statValue}</span>
                  </div>
                )}
              </div>
              <p className="student-parent-card__label">{label}</p>
            </Link>
          );
        })}
      </div>

      <DocumentViewer
        url={photoViewerUrl}
        show={!!photoViewerUrl}
        onClose={() => setPhotoViewerUrl(null)}
      />
    </section>
  );
};

export default DashBoardLayerTwo;
