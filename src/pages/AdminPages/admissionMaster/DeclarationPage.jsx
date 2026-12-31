import GenericTableDataLayer from "../../../components/GenericTable";
import DeclarationStatement from "../../../components/child/master/Declaration/DeclarationStatement";
import axios from "axios"
import baseURL from "../../../utils/baseUrl";
import { useState } from "react";
const DeclarationPage = () => {
  const [tableRefreshKey, setTableRefreshKey] = useState(0);
  const handleDelete = async (id, table) => {
    const ok = window.confirm("Are you sure you want to delete this record?");
    if (!ok) return;
    try {
      console.log(id)
      let { data } = await axios.delete(`${baseURL}/api/declarations/${id}`)
      alert('Institute is deleted successfully')
      table.ajax.reload(); // refresh table
    }
    catch (error) {
      alert(error.response.data.message||error.message)
    }
  };

  const handleEdit = (id) => {
    console.log("Edit institute:", id);
    // open modal or set edit state
  };

  const handleSubmit = async (values) => {
        setTableRefreshKey((prev) => prev + 1);
};
  return (
    <>

       <DeclarationStatement onParentSubmit={handleSubmit}/>
       <GenericTableDataLayer
                key={tableRefreshKey}
                pageName="Declarations"
                url={`${baseURL}/api/declarations`}
                 columns={[
                  {data:"id",name:"id",title : "ID"},
                  {data:"class.class_name",name:"class_name",title:"Class Name"},
                  {data:'content',title:'Content'},
                  {
                    data: null,
                    title: "Actions",
                    orderable: false,
                    searchable: false,
                    render: (data, type, row) => {
                      return `
                                <div class="table-action-group">
                                  <button type="button" class="table-action-btn table-action-edit" data-id="${row.id}" title="Edit institute">Edit</button>
                                  <button type="button" class="table-action-btn table-action-delete" data-id="${row.id}" title="Delete institute">Delete</button>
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

export default DeclarationPage;
