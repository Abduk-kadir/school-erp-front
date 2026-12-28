import { useEffect, useMemo, useRef, useState } from "react";
import $ from "jquery";
import "datatables.net-dt";
import axios from "axios";
import baseURL from "../utils/baseUrl";
import { Icon } from "@iconify/react/dist/iconify.js";
import "../assets/css/mastercom.css";
import "../assets/css/academicOfflineFeeReport.css";

const authHeaders = () => {
  const token = localStorage.getItem("token");
  return token ? { Authorization: `Bearer ${token}` } : {};
};

const listParams = { start: 0, length: 1000 };

const parseProgramSubjects = (payload) => {
  const list = Array.isArray(payload?.data) ? payload.data : [];
  const subjectMap = new Map();
  list.forEach((item) => {
    const subject = item?.subject;
    if (subject?.id && !subjectMap.has(subject.id)) {
      subjectMap.set(subject.id, subject);
    }
  });
  return Array.from(subjectMap.values());
};

const getDivisionsForClass = (classDivMap, classId) => {
  if (!classId) return [];
  const filtered = classDivMap.filter(
    (item) =>
      String(item.classid ?? item.classId ?? item.classInfo?.id) ===
      String(classId)
  );
  const divisionMap = new Map();
  filtered.forEach((item) => {
    const id = item.divisionInfo?.id ?? item.divisionid ?? item.divisionId;
    const name =
      item.divisionInfo?.division_name ??
      item.division_name ??
      item.division?.division_name ??
      "";
    if (id != null && !divisionMap.has(String(id))) {
      divisionMap.set(String(id), { id, division_name: name });
    }
  });
  return Array.from(divisionMap.values());
};

const normalizeList = (payload) => {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  return [];
};

const optionId = (item) => item?.id ?? item?.chapter_id ?? item?.topic_id;
const classLabel = (item) => item?.class_name || item?.name || "";
const termLabel = (item) => item?.term || item?.term_name || item?.name || "";
const divisionLabel = (item) =>
  item?.division || item?.division_name || item?.name || "";
const subjectLabel = (item) =>
  item?.subject_name || item?.value || item?.name || "";
const topicLabel = (item) =>
  item?.topic_title || item?.topic_name || item?.name || "";

const isoToDisplayDMY = (iso) => {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return "";
  const [y, m, d] = iso.split("-");
  return `${d}/${m}/${y}`;
};

const openNativeDatePicker = (inputEl) => {
  if (!inputEl) return;
  if (typeof inputEl.showPicker === "function") inputEl.showPicker();
  else inputEl.click();
};

const SyllabusReportDataTable = ({
  url,
  columns,
  headerText,
  variant = "tracking",
}) => {
  const tableRef = useRef(null);
  const datatableRef = useRef(null);
  const nativeDateRef = useRef(null);

  const [classes, setClasses] = useState([]);
  const [terms, setTerms] = useState([]);
  const [classDivMap, setClassDivMap] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [chapters, setChapters] = useState([]);
  const [topics, setTopics] = useState([]);

  const [classFilter, setClassFilter] = useState("");
  const [divisionFilter, setDivisionFilter] = useState("");
  const [termFilter, setTermFilter] = useState("");
  const [subjectFilter, setSubjectFilter] = useState("");
  const [chapterFilter, setChapterFilter] = useState("");
  const [topicFilter, setTopicFilter] = useState("");
  const [lectureDate, setLectureDate] = useState("");

  const divisions = getDivisionsForClass(classDivMap, classFilter);

  const classFilterRef = useRef("");
  const divisionFilterRef = useRef("");
  const termFilterRef = useRef("");
  const subjectFilterRef = useRef("");
  const chapterFilterRef = useRef("");
  const topicFilterRef = useRef("");
  const lectureDateRef = useRef("");

  useEffect(() => {
    classFilterRef.current = classFilter;
  }, [classFilter]);
  useEffect(() => {
    divisionFilterRef.current = divisionFilter;
  }, [divisionFilter]);
  useEffect(() => {
    termFilterRef.current = termFilter;
  }, [termFilter]);
  useEffect(() => {
    subjectFilterRef.current = subjectFilter;
  }, [subjectFilter]);
  useEffect(() => {
    chapterFilterRef.current = chapterFilter;
  }, [chapterFilter]);
  useEffect(() => {
    topicFilterRef.current = topicFilter;
  }, [topicFilter]);
  useEffect(() => {
    lectureDateRef.current = lectureDate;
  }, [lectureDate]);

  useEffect(() => {
    const fetchBaseOptions = async () => {
      try {
        const requests = [
          axios.get(`${baseURL}/api/classes`, {
            params: listParams,
            headers: authHeaders(),
          }),
          axios.get(`${baseURL}/api/class-div-map-masters`, {
            params: listParams,
            headers: authHeaders(),
          }),
        ];
        if (variant === "tracking") {
          requests.push(
            axios.get(`${baseURL}/api/terms`, {
              params: listParams,
              headers: authHeaders(),
            })
          );
        }
        const responses = await Promise.all(requests);
        setClasses(normalizeList(responses[0]?.data));
        setClassDivMap(normalizeList(responses[1]?.data));
        if (variant === "tracking") {
          setTerms(normalizeList(responses[2]?.data));
        }
      } catch (err) {
        console.error("Failed to load filter options", err);
      }
    };
    fetchBaseOptions();
  }, [variant]);

  useEffect(() => {
    const fetchSubjects = async () => {
      setDivisionFilter("");
      setTermFilter("");
      setSubjectFilter("");
      setChapterFilter("");
      setTopicFilter("");
      if (!classFilter) {
        setSubjects([]);
        return;
      }
      try {
        const res = await axios.get(`${baseURL}/api/program-subjects`, {
          params: { classId: classFilter },
          headers: authHeaders(),
        });
        const mapped = parseProgramSubjects(res?.data);
        if (mapped.length > 0) {
          setSubjects(mapped);
          return;
        }
        const allRes = await axios.get(`${baseURL}/api/subjects`, {
          params: listParams,
          headers: authHeaders(),
        });
        setSubjects(normalizeList(allRes?.data));
      } catch (err) {
        console.error("Failed to load class filters", err);
        setSubjects([]);
      }
    };
    fetchSubjects();
  }, [classFilter]);

  useEffect(() => {
    const fetchChapters = async () => {
      if (
        variant !== "tracking" ||
        !classFilter ||
        !divisionFilter ||
        !termFilter ||
        !subjectFilter
      ) {
        setChapters([]);
        setChapterFilter("");
        return;
      }
      try {
        const res = await axios.get(
          `${baseURL}/api/common/get-chapters-list/${classFilter}/${divisionFilter}/${termFilter}/${subjectFilter}`,
          { headers: authHeaders() }
        );
        setChapters(normalizeList(res?.data));
      } catch (err) {
        console.error("Failed to load chapters", err);
        setChapters([]);
      }
    };
    fetchChapters();
  }, [variant, classFilter, divisionFilter, termFilter, subjectFilter]);

  useEffect(() => {
    const fetchTopics = async () => {
      if (variant !== "tracking" || !chapterFilter) {
        setTopics([]);
        setTopicFilter("");
        return;
      }
      try {
        const res = await axios.get(
          `${baseURL}/api/common/get-topics-list/${chapterFilter}`,
          { headers: authHeaders() }
        );
        setTopics(normalizeList(res?.data));
      } catch (err) {
        console.error("Failed to load topics", err);
        setTopics([]);
      }
    };
    fetchTopics();
  }, [variant, chapterFilter]);

  const mappedColumns = useMemo(() => columns, [columns]);

  const handleFilter = () => {
    if (datatableRef.current) {
      datatableRef.current.draw();
    }
  };

  const handleReset = () => {
    setClassFilter("");
    setDivisionFilter("");
    setTermFilter("");
    setSubjectFilter("");
    setChapterFilter("");
    setTopicFilter("");
    setLectureDate("");
    classFilterRef.current = "";
    divisionFilterRef.current = "";
    termFilterRef.current = "";
    subjectFilterRef.current = "";
    chapterFilterRef.current = "";
    topicFilterRef.current = "";
    lectureDateRef.current = "";
    if (datatableRef.current) {
      datatableRef.current.draw();
    }
  };

  useEffect(() => {
    if (!tableRef.current) return;

    datatableRef.current = $(tableRef.current).DataTable({
      pageLength: 10,
      processing: true,
      serverSide: true,
      destroy: true,
      ajax: {
        url,
        type: "GET",
        data: (d) => {
          const orderIndex = d.order?.[0]?.column ?? 0;
          const orderDir = d.order?.[0]?.dir || "asc";
          const column = mappedColumns[orderIndex] || {};
          const sortField = column.name || column.data || "";
          const searchValue =
            typeof d.search === "object" ? d.search?.value || "" : d.search || "";

          d.search = searchValue;
          d.class_id = classFilterRef.current;
          d.division_id = divisionFilterRef.current;
          d.subject_id = subjectFilterRef.current;

          if (variant === "tracking") {
            d.term_id = termFilterRef.current;
            d.chapter_id = chapterFilterRef.current;
            d.topic_id = topicFilterRef.current;
            d.lecture_date = lectureDateRef.current;
            d.sortField = typeof sortField === "string" ? sortField : "";
            d.sortDirection = orderDir;
          } else {
            d.orderColumn = typeof sortField === "string" ? sortField : "class";
            d.orderDir = String(orderDir).toUpperCase();
          }
        },
        dataSrc: (json) => {
          const rows = json?.data || [];
          if (variant !== "tracking") return rows;
          return rows.map((row) => {
            if (!Array.isArray(row)) return row;
            return {
              term: row[0],
              teacher: row[1],
              class: row[2],
              division: row[3],
              subject_name: row[4],
              chapter_name: row[5],
              total_lectures: row[6],
              topics: row[7],
              totalConsumed: row[8],
              pending: row[9],
            };
          });
        },
      },
      columns: mappedColumns,
      headerCallback: function (thead) {
        $(thead).find("th").css("white-space", "nowrap");
      },
    });

    return () => {
      if (datatableRef.current) {
        datatableRef.current.destroy(true);
      }
    };
  }, [url, mappedColumns, variant]);

  return (
    <div className="fee-report-scope d-flex flex-column gap-4 pb-2">
      <div className="chfi-wrapper">
        <section className="chfi-card" aria-label="Report filters">
          <div className="card-header">
            <div className="header-row">
              <span className="header-icon">
                <Icon icon="solar:filter-bold-duotone" width="22" />
              </span>
              <div>
                <h5 className="card-title">Filter {headerText} report</h5>
              </div>
            </div>
          </div>

          <div className="card-body">
            <div className="report-filter-grid">
              <div className="report-filter-field">
                <label className="form-label">
                  <span className="label-dot" />
                  Class
                </label>
                <div className="icon-field">
                  <span className="icon">
                    <Icon icon="solar:square-academic-cap-bold-duotone" width="18" />
                  </span>
                  <select
                    className="form-select"
                    value={classFilter}
                    onChange={(e) => setClassFilter(e.target.value)}
                  >
                    <option value="">All</option>
                    {classes.map((item) => (
                      <option key={optionId(item)} value={optionId(item)}>
                        {classLabel(item)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="report-filter-field">
                <label className="form-label">
                  <span className="label-dot" />
                  Division
                </label>
                <div className="icon-field">
                  <span className="icon">
                    <Icon icon="solar:widget-bold-duotone" width="18" />
                  </span>
                  <select
                    className="form-select"
                    value={divisionFilter}
                    onChange={(e) => setDivisionFilter(e.target.value)}
                  >
                    <option value="">All</option>
                    {divisions.map((item) => (
                      <option key={optionId(item)} value={optionId(item)}>
                        {divisionLabel(item)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {variant === "tracking" && (
                <div className="report-filter-field">
                  <label className="form-label">
                    <span className="label-dot" />
                    Term
                  </label>
                  <div className="icon-field">
                    <span className="icon">
                      <Icon icon="solar:calendar-bold-duotone" width="18" />
                    </span>
                    <select
                      className="form-select"
                      value={termFilter}
                      onChange={(e) => setTermFilter(e.target.value)}
                    >
                      <option value="">All</option>
                        {terms.map((item) => (
                          <option key={optionId(item)} value={optionId(item)}>
                            {termLabel(item)}
                          </option>
                        ))}
                    </select>
                  </div>
                </div>
              )}

              <div className="report-filter-field">
                <label className="form-label">
                  <span className="label-dot" />
                  Subject
                </label>
                <div className="icon-field">
                  <span className="icon">
                    <Icon icon="solar:book-2-bold-duotone" width="18" />
                  </span>
                  <select
                    className="form-select"
                    value={subjectFilter}
                    onChange={(e) => setSubjectFilter(e.target.value)}
                  >
                    <option value="">All</option>
                    {subjects.map((item) => (
                      <option key={optionId(item)} value={optionId(item)}>
                        {subjectLabel(item)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {variant === "tracking" && (
                <>
                  <div className="report-filter-field">
                    <label className="form-label">
                      <span className="label-dot" />
                      Chapter
                    </label>
                    <div className="icon-field">
                      <span className="icon">
                        <Icon icon="solar:bookmark-bold-duotone" width="18" />
                      </span>
                      <select
                        className="form-select"
                        value={chapterFilter}
                        onChange={(e) => setChapterFilter(e.target.value)}
                      >
                        <option value="">All</option>
                        {chapters.map((item) => (
                          <option key={optionId(item)} value={optionId(item)}>
                            {item.chapter_name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="report-filter-field">
                    <label className="form-label">
                      <span className="label-dot" />
                      Topic
                    </label>
                    <div className="icon-field">
                      <span className="icon">
                        <Icon icon="solar:notebook-bookmark-bold-duotone" width="18" />
                      </span>
                      <select
                        className="form-select"
                        value={topicFilter}
                        onChange={(e) => setTopicFilter(e.target.value)}
                      >
                        <option value="">All</option>
                        {topics.map((item) => (
                          <option key={optionId(item)} value={optionId(item)}>
                            {topicLabel(item)}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="report-filter-field">
                    <label className="form-label">
                      <span className="label-dot" />
                      Lecture Date
                    </label>
                    <div className="icon-field report-date-dmy">
                      <span className="icon">
                        <Icon icon="solar:calendar-mark-bold-duotone" width="18" />
                      </span>
                      <input
                        className="form-control"
                        type="text"
                        readOnly
                        value={lectureDate ? isoToDisplayDMY(lectureDate) : "Select Date"}
                        onClick={() => openNativeDatePicker(nativeDateRef.current)}
                      />
                      <input
                        ref={nativeDateRef}
                        className="report-date-native"
                        type="date"
                        value={lectureDate}
                        tabIndex={-1}
                        aria-hidden="true"
                        onChange={(e) => setLectureDate(e.target.value)}
                      />
                    </div>
                  </div>
                </>
              )}

              <div className="report-filter-field report-filter-action">
                <div className="d-flex gap-2">
                  <button
                    type="button"
                    className="btn-submit chfi-root"
                    onClick={handleFilter}
                  >
                    <Icon icon="solar:magnifer-bold-duotone" width="18" />
                    Apply filters
                  </button>
                  <button
                    type="button"
                    className="btn btn-reset chfi-root"
                    onClick={handleReset}
                  >
                    <Icon icon="solar:restart-bold-duotone" width="16" />
                    Reset
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>

      <div className="chfi-wrapper">
        <section className="chfi-card report-table-card" aria-label="Report table">
          <div className="card-header">
            <div className="header-row">
              <span className="header-icon">
                <Icon icon="solar:document-text-bold-duotone" width="22" />
              </span>
              <div>
                <h5 className="card-title">{headerText} report</h5>
              </div>
            </div>
          </div>
          <div className="card-body">
            <div className="report-table-wrap">
              <table
                className="table report-table mb-0"
                ref={tableRef}
                style={{ width: "100%" }}
              />
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};

export default SyllabusReportDataTable;
