import React from "react";
import DepartmentAndDesignation from "../../components/child/master/DepartmentAndDesignation";
import GenericTableDataLayer from "../../components/GenericTable";
import axios from "axios";
import baseURL from "../../utils/baseUrl";
import { useState } from "react";

const authHeaders = () => {
  const token = localStorage.getItem("token");
  return token ? { Authorization: `Bearer ${token}` } : {};
};

const PersonalityQuestion = () => {
  const [initialValues, setInitialValues] = useState({
    
    question: "",
    
  });
  const [successMsg, setSuccessMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [tableRefreshKey, setTableRefreshKey] = useState(0);

  const initialFields = [
    {
      name: "question",
      label: "question",
      type: "text",
      required: true,
      placeholder: "Enter question",
      icon: "solar:text-bold-duotone",
    },
    
  ];

  const handleSubmit = async (values) => {
    setSuccessMsg("");
    setErrorMsg("");
    try {
      const payload = {
        ...values,
        status: Number(values.status),
        admission_form_fee: Number(values.admission_form_fee),
      };
      await axios.post(`${baseURL}/api/personality-questions`, payload, {
        headers: authHeaders(),
      });
      setSuccessMsg("Personality question added successfully!");
      setInitialValues({
        question: "",
       
      });
      setTableRefreshKey((prev) => prev + 1);
    } catch (error) {
      setErrorMsg(error.response?.data?.message || "Something went wrong");
    }
  };

  const handleReset = () => {
    setInitialValues({
      question: "",
      
    });
    setTableRefreshKey((prev) => prev + 1);
  };

  const handleDelete = async (id, table) => {
    const ok = window.confirm("Are you sure you want to delete this record?");

    if (!ok) return;
    try {
      await axios.delete(`${baseURL}/api/personality-questions/${id}`, {
        headers: authHeaders(),
      });
      alert("Personality question is deleted successfully");
      table.ajax.reload();
    } catch (error) {
      alert(error.response?.data?.message || error.message);
    }
  };

  const handleEdit = (id) => {
    console.log("Edit personality question:", id);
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
        cardTitle="Personality question"
        cardIcon="solar:square-academic-cap-bold-duotone"
      />
      <GenericTableDataLayer
        key={tableRefreshKey}
        url={`${baseURL}/api/personality-questions`}
        columns={[
          { data: "id", name: "id", title: "ID" },
          { data: "question", name: "question", title: "question" },
          
          
          {
            data: null,
            title: "Actions",
            orderable: false,
            searchable: false,
            render: (data, type, row) => {
              return `
                <div class="table-action-group">
                  <button type="button" class="table-action-btn table-action-edit" data-id="${row.id}" title="Edit Personality question">Edit</button>
                  <button type="button" class="table-action-btn table-action-delete" data-id="${row.id}" title="Delete Descriptive question">Delete</button>
                </div>
              `;
            },
          },
        ]}
        pageName="Descriptive questions"
        onEdit={handleEdit}
        onDelete={handleDelete}
      />
    </div>
  );
};

export default PersonalityQuestion;
