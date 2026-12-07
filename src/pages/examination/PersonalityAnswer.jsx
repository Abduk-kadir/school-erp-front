import React, { useEffect, useMemo, useState } from "react";
import DepartmentAndDesignation from "../../components/child/master/DepartmentAndDesignation";
import GenericTableDataLayer from "../../components/GenericTable";
import axios from "axios";
import baseURL from "../../utils/baseUrl";

const authHeaders = () => {
  const token = localStorage.getItem("token");
  return token ? { Authorization: `Bearer ${token}` } : {};
};

const emptyValues = {
  answer: "",
  class_id: "",
  sequence: "",
};

const PersonalityAnswer = () => {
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

  const sequenceOptions = useMemo(
    () =>
      Array.from({ length: classes.length }, (_, i) => ({
        label: String(i + 1),
        value: String(i + 1),
      })),
    [classes.length]
  );

  const initialFields = useMemo(
    () => [
      {
        name: "answer",
        label: "Answer",
        type: "text",
        required: true,
        placeholder: "Enter answer",
        icon: "solar:text-bold-duotone",
      },
      {
        name: "class_id",
        label: "Class",
        type: "select",
        required: true,
        placeholder: "Select Class",
        icon: "solar:square-academic-cap-bold-duotone",
        options: classes.map((item) => ({
          label: item.class_name,
          value: String(item.id),
        })),
      },
      {
        name: "sequence",
        label: "Sequence",
        type: "select",
        required: true,
        placeholder: "Select Sequence",
        icon: "solar:sort-by-alphabet-bold-duotone",
        options: sequenceOptions,
      },
    ],
    [classes, sequenceOptions]
  );

  const handleSubmit = async (values) => {
    setSuccessMsg("");
    setErrorMsg("");
    try {
      const payload = {
        answer: values.answer,
        class_id: Number(values.class_id),
        sequence: Number(values.sequence),
      };
      await axios.post(`${baseURL}/api/personality-answers`, payload, {
        headers: authHeaders(),
      });
      setSuccessMsg("Personality answer added successfully!");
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
      await axios.delete(`${baseURL}/api/personality-answers/${id}`, {
        headers: authHeaders(),
      });
      alert("Personality answer is deleted successfully");
      table.ajax.reload();
    } catch (error) {
      alert(error.response?.data?.message || error.message);
    }
  };

  const handleEdit = (id) => {
    console.log("Edit personality answer:", id);
  };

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
        cardTitle="Personality answer"
        cardIcon="solar:square-academic-cap-bold-duotone"
      />
      <GenericTableDataLayer
        key={tableRefreshKey}
        url={`${baseURL}/api/personality-answers`}
        columns={[
          { data: "id", name: "id", title: "ID" },
          { data: "answer", name: "answer", title: "Answer" },
          {
            data: "classInfo.class_name",
            name: "class_name",
            title: "Class",
            defaultContent: "-",
          },
          { data: "sequence", name: "sequence", title: "Sequence" },
          {
            data: null,
            title: "Actions",
            orderable: false,
            searchable: false,
            render: (data, type, row) => {
              return `
                <div class="table-action-group">
                  <button type="button" class="table-action-btn table-action-edit" data-id="${row.id}" title="Edit Personality answer">Edit</button>
                  <button type="button" class="table-action-btn table-action-delete" data-id="${row.id}" title="Delete Personality answer">Delete</button>
                </div>
              `;
            },
          },
        ]}
        pageName="Personality answers"
        onEdit={handleEdit}
        onDelete={handleDelete}
      />
    </div>
  );
};

export default PersonalityAnswer;
