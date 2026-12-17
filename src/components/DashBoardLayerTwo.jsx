import { Link } from "react-router-dom";
import { Icon } from "@iconify/react/dist/iconify.js";
import { useState, useEffect } from "react";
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
    slug: "event",
    label: "Event",
    icon: "solar:calendar-date-bold-duotone",
    accent: "spd-accent-orange",
    statKey: "eventstat",
  },
  {
    slug: "holiday",
    label: "Holiday",
    icon: "solar:palms-bold-duotone",
    accent: "spd-accent-teal",
    statKey: "holidaystat",
  },
  {
    slug: "periodic-test",
    label: "PeriodicTest",
    icon: "solar:checklist-bold-duotone",
    accent: "spd-accent-violet",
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

const DashBoardLayerTwo = () => {
  const [student, setStudent] = useState(null);
  const [school, setSchool] = useState(null);
  const [dashboardStats, setDashboardStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [photoViewerUrl, setPhotoViewerUrl] = useState(null);

  useEffect(() => {
    const reg_no = localStorage.getItem("reg_no");
    const token = localStorage.getItem("token");

    if (!reg_no) {
      setLoading(false);
      return;
    }

    const headers = token ? { Authorization: `Bearer ${token}` } : {};

    const loadDashboard = async () => {
      setLoading(true);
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
      } catch (error) {
        console.error("Failed to load student dashboard header", error);
        setStudent(null);
        setSchool(null);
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
  }, []);

  const studentName = student
    ? [student.first_name, student.last_name].filter(Boolean).join(" ")
    : "";
  const classLabel =
    student?.class_name || student?.classInfo?.class_name || "—";
  const divisionLabel =
    student?.division_name || student?.divisionInfo?.division_name || "—";
  const photoUrl = getStudentPhotoUrl(student?.photo_url);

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
          <div className="student-dash-profile__student-main">
            <p className="student-dash-profile__student-name">
              {loading ? "Loading student…" : studentName || "Student"}
            </p>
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
