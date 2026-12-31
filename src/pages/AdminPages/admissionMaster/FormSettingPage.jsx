import { useEffect, useMemo, useState } from "react";
import DepartmentAndDesignation from "../../../components/child/master/DepartmentAndDesignation";
import GenericTableDataLayer from "../../../components/GenericTable";
import axios from "axios";
import baseURL from "../../../utils/baseUrl";

const authHeaders = () => {
  const token = localStorage.getItem("token");
  return token ? { Authorization: `Bearer ${token}` } : {};
};

const emptyValues = {
  classid: "",
  registrationandadmission: "",
  admission: "",
  fromdate: "",
  todate: "",
};

const booleanOptions = [
  { value: "true", label: "True" },
  { value: "false", label: "False" },
];

const toBoolean = (value) =>
  value === true || value === "true" || value === 1 || value === "1";

const toApiDateTime = (value) => {
  if (!value) return "";
  const normalized = String(value).replace("T", " ");
  return normalized.length === 16 ? `${normalized}:00` : normalized;
};

const formatDisplayDateTime = (value) => {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  const pad = (num) => String(num).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
};

const yesNo = (value) =>
  value === true || value === 1 || value === "1" || value === "true" ? "Yes" : "No";

const FormSettingPage = () => {
  const [initialValues, setInitialValues] = useState(emptyValues);
  const [successMsg, setSuccessMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [tableRefreshKey, setTableRefreshKey] = useState(0);
  const [classes, setClasses] = useState([]);

  useEffect(() => {
    axios
      .get(`${baseURL}/api/classes`, { headers: authHeaders() })
      .then(({ data }) => {
        setClasses(Array.isArray(data?.data) ? data.data : []);
      })
      .catch((err) => {
        console.error("Failed to load classes", err);
        setClasses([]);
      });
  }, []);

  const initialFields = useMemo(
    () => [
      {
        name: "classid",
        label: "Class",
        type: "select",
        required: true,
        icon: "solar:square-academic-cap-bold-duotone",
        options: classes.map((item) => ({
          label: item.class_name,
          value: String(item.id),
        })),
      },
      {
        name: "registrationandadmission",
        label: "Registration and Admission",
        type: "select",
        required: true,
        icon: "solar:clipboard-check-bold-duotone",
        options: booleanOptions,
      },
      {
        name: "admission",
        label: "Admission",
        type: "select",
        required: true,
        icon: "solar:check-circle-bold-duotone",
        options: booleanOptions,
      },
      {
        name: "fromdate",
        label: "From Date",
        type: "datetime-local",
        required: true,
        icon: "solar:calendar-mark-bold-duotone",
      },
      {
        name: "todate",
        label: "To Date",
        type: "datetime-local",
        required: true,
        icon: "solar:calendar-mark-bold-duotone",
      },
    ],
    [classes]
  );

  const handleSubmit = async (values) => {
    setSuccessMsg("");
    setErrorMsg("");
    try {
      const payload = {
        classid: Number(values.classid),
        registrationandadmission: toBoolean(values.registrationandadmission),
        admission: toBoolean(values.admission),
        fromdate: toApiDateTime(values.fromdate),
        todate: toApiDateTime(values.todate),
      };
      await axios.post(`${baseURL}/api/admission-form-settings`, payload, {
        headers: authHeaders(),
      });
      setSuccessMsg("Form setting added successfully!");
      setInitialValues(emptyValues);
      setTableRefreshKey((prev) => prev + 1);
    } catch (error) {
      setErrorMsg(error.response?.data?.message || "Something went wrong");
    }
  };

  const handleReset = () => {
    setInitialValues(emptyValues);
    setTableRefreshKey((prev) => prev + 1);
  };

  const handleDelete = async (id, table) => {
    const ok = window.confirm("Are you sure you want to delete this record?");
    if (!ok) return;
    try {
      await axios.delete(`${baseURL}/api/admission-form-settings/${id}`, {
        headers: authHeaders(),
      });
      alert("Form setting is deleted successfully");
      table.ajax.reload();
    } catch (error) {
      alert(error.response?.data?.message || error.message);
    }
  };

  const handleEdit = () => {};

  return (
    <div>
      <DepartmentAndDesignation
        initialFields={initialFields}
        initialValues={initialValues}
        onSubmit={handleSubmit}
        submitButtonText="Save"
        resetButtonText="Reset"
        handleReset={handleReset}
        successMsg={successMsg}
        errorMsg={errorMsg}
        setSuccessMsg={setSuccessMsg}
        setErrorMsg={setErrorMsg}
        cardTitle="Form Setting"
        cardIcon="solar:settings-bold-duotone"
      />
      <GenericTableDataLayer
        key={tableRefreshKey}
        url={`${baseURL}/api/admission-form-settings`}
        columns={[
          { data: "id", name: "id", title: "ID" },
          {
            data: "class.class_name",
            name: "class_name",
            title: "Class",
            defaultContent: "-",
          },
          {
            data: "registrationandadmission",
            name: "registrationandadmission",
            title: "Registration and Admission",
            render: (data, type) => (type !== "display" ? data : yesNo(data)),
          },
          {
            data: "admission",
            name: "admission",
            title: "Admission",
            render: (data, type) => (type !== "display" ? data : yesNo(data)),
          },
          {
            data: "fromdate",
            name: "fromdate",
            title: "From Date",
            render: (data, type) =>
              type !== "display" ? data : formatDisplayDateTime(data),
          },
          {
            data: "todate",
            name: "todate",
            title: "To Date",
            render: (data, type) =>
              type !== "display" ? data : formatDisplayDateTime(data),
          },
          {
            data: null,
            title: "Actions",
            orderable: false,
            searchable: false,
            render: (data, type, row) => {
              return `
                <div class="table-action-group">
                  <button type="button" class="table-action-btn table-action-edit" data-id="${row.id}" title="Edit Form Setting">Edit</button>
                  <button type="button" class="table-action-btn table-action-delete" data-id="${row.id}" title="Delete Form Setting">Delete</button>
                </div>
              `;
            },
          },
        ]}
        pageName="Form Settings"
        onEdit={handleEdit}
        onDelete={handleDelete}
      />
    </div>
  );
};

export default FormSettingPage;
