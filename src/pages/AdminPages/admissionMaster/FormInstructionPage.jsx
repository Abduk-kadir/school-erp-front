import GenericTableDataLayer from "../../../components/GenericTable";
import FormInstructionStatement from "../../../components/child/master/FormInstruction/FormInstructionStatement";
import axios from "axios";
import baseURL from "../../../utils/baseUrl";
import { useState } from "react";

const FormInstructionPage = () => {
  const [tableRefreshKey, setTableRefreshKey] = useState(0);

  const handleDelete = async (id, table) => {
    const ok = window.confirm("Are you sure you want to delete this record?");
    if (!ok) return;
    try {
      await axios.delete(`${baseURL}/api/form-instructions/${id}`);
      alert("Form instruction is deleted successfully");
      table.ajax.reload();
    } catch (error) {
      alert(error.response?.data?.message || error.message);
    }
  };

  const handleEdit = (id) => {
    console.log("Edit form instruction:", id);
  };

  const handleSubmit = async () => {
    setTableRefreshKey((prev) => prev + 1);
  };

  return (
    <>
      <FormInstructionStatement onParentSubmit={handleSubmit} />
      <GenericTableDataLayer
        key={tableRefreshKey}
        pageName="Form Instructions"
        url={`${baseURL}/api/form-instructions`}
        columns={[
          { data: "id", name: "id", title: "ID" },
          { data: "instruction", name: "instruction", title: "Instruction" },
          {
            data: null,
            title: "Actions",
            orderable: false,
            searchable: false,
            render: (data, type, row) => {
              return `
                <div class="table-action-group">
                  <button type="button" class="table-action-btn table-action-edit" data-id="${row.id}" title="Edit Form Instruction">Edit</button>
                  <button type="button" class="table-action-btn table-action-delete" data-id="${row.id}" title="Delete Form Instruction">Delete</button>
                </div>
              `;
            },
          },
        ]}
        onEdit={handleEdit}
        onDelete={handleDelete}
      />
    </>
  );
};

export default FormInstructionPage;
