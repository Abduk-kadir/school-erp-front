import React, { useMemo, useState, useEffect, useCallback } from "react";
import GenericTableDataLayer from "../../../components/GenericTable";
import baseURL from "../../../utils/baseUrl";

import axios from "axios";

import { useDispatch } from "react-redux";
import { getGenericEdit } from "../../../redux/slices/genericEdit";
import { useNavigate } from "react-router-dom";
import GenericformModal from "../../../components/child/GenericformModal";

const normalizeListResponse = (res) => {
  const payload = res?.data;
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  return [];
};

const pickStaffValues = (staff = {}) => {
  const classid =
    staff.assignclass ??
    staff.assignClassInfo?.id ??
    staff.classid ??
    staff.class_id ??
    staff.classInfo?.id ??
    staff.class?.id ??
    "";
  const divisionid =
    staff.assigndivision ??
    staff.assignDivisionInfo?.id ??
    staff.divisionid ??
    staff.division_id ??
    staff.divisionInfo?.id ??
    staff.division?.id ??
    "";
  const rfid = staff.rfid ?? staff.RFID ?? "";

  return {
    classid: classid === null || classid === undefined ? "" : String(classid),
    divisionid:
      divisionid === null || divisionid === undefined ? "" : String(divisionid),
    rfid: rfid == null ? "" : String(rfid),
  };
};

const AllStaffPage = () => {
  const staffUrl = `${baseURL}/api/staff`;
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const [showModal, setShowModal] = useState(false);
  const [modalMode, setModalMode] = useState("class"); // "class" | "rfid"
  const [selectedStaffId, setSelectedStaffId] = useState(null);
  const [classes, setClasses] = useState([]);
  const [divisions, setDivisions] = useState([]);
  const [successMsg, setSuccessMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [initialValues, setInitialValues] = useState({
    classid: "",
    divisionid: "",
    rfid: "",
  });

  useEffect(() => {
    const fetchOptions = async () => {
      try {
        const [classRes, divisionRes] = await Promise.all([
          axios.get(`${baseURL}/api/classes`),
          axios.get(`${baseURL}/api/divisions`),
        ]);
        setClasses(normalizeListResponse(classRes));
        setDivisions(normalizeListResponse(divisionRes));
      } catch (error) {
        console.error("Failed to load class or division options", error);
      }
    };
    fetchOptions();
  }, []);

  const classDivisionFields = useMemo(
    () => [
      {
        name: "classid",
        label: "Class",
        type: "select",
        required: true,
        icon: "solar:notebook-bookmark-bold-duotone",
        options: classes.map((cls) => ({
          value: String(cls.id ?? cls._id),
          label: cls.class_name || cls.name || `Class ${cls.id}`,
        })),
      },
      {
        name: "divisionid",
        label: "Division",
        type: "select",
        required: true,
        icon: "solar:layers-minimalistic-bold-duotone",
        options: divisions.map((div) => ({
          value: String(div.id ?? div._id),
          label: div.division_name || div.name || `Division ${div.id}`,
        })),
      },
    ],
    [classes, divisions]
  );

  const rfidFields = useMemo(
    () => [
      {
        name: "rfid",
        label: "RFID",
        type: "text",
        required: true,
        placeholder: "Enter RFID",
        icon: "solar:card-bold-duotone",
      },
    ],
    []
  );

  const modalFields = modalMode === "rfid" ? rfidFields : classDivisionFields;

  const staffColumns = useMemo(
    () => [
      { data: "id", name: "id", title: "ID" },
      { data: "surname", name: "surname", title: "Surname" },
      { data: "firstname", name: "firstname", title: "First name" },
      { data: "email", name: "email", title: "Email" },
      { data: "mobile_number", name: "mobile_number", title: "Mobile" },
      {
        data: "departmentInfo.department_name",
        name: "department",
        title: "Department",
      },
      {
        data: "designationInfo.designation_name",
        name: "designation",
        title: "Designation",
      },
      { data: "userType", name: "userType", title: "User type" },
      {
        data: null,
        title: "Photo",
        orderable: false,
        searchable: false,
        render: (data, type, row) => {
          return `
          <div class="table-action-group">
            <button type="button" class="table-action-btn table-action-view-document" data-id="${row.staff_photo || ""}" title="View photo">View</button>
          </div>`;
        },
      },
      {
        data: null,
        title: "Signature",
        orderable: false,
        searchable: false,
        render: (data, type, row) => {
          return `
          <div class="table-action-group">
            <button type="button" class="table-action-btn table-action-view-document" data-id="${row.staff_sig_photo || ""}" title="View signature">View</button>
          </div>`;
        },
      },
      {
        data: null,
        title: "Actions",
        orderable: false,
        searchable: false,
        render: (data, type, row) => {
          return `
                    <div class="table-action-group">
                      <button type="button" class="table-action-btn table-action-edit" data-id="${row.id}" title="Edit staff">Edit</button>
                      <button type="button" class="table-action-btn table-action-assign-class" data-id="${row.id}" title="Assign Class and Div">Assign Class and Div</button>
                      <button type="button" class="table-action-btn table-action-assign-rfid" data-id="${row.id}" title="Assign RFID">Assign RFID</button>
                    </div>
                  `;
        },
      },
    ],
    []
  );

  const handleEdit = (id) => {
    console.log("Edit staff:", id);
    dispatch(
      getGenericEdit({
        url: `${staffUrl}/detail/${id}`,
        for_page: "staff-edit",
      })
    );
    navigate(`/staff-registration`);
  };

  const openAssignModal = useCallback(
    async (id, rowData, mode) => {
      setSelectedStaffId(id);
      setModalMode(mode);
      setSuccessMsg("");
      setErrorMsg("");
      setInitialValues(pickStaffValues(rowData));
      setShowModal(true);

      try {
        const { data } = await axios.get(`${staffUrl}/detail/${id}`);
        const staff = data?.data ?? data ?? {};
        setInitialValues(pickStaffValues({ ...rowData, ...staff }));
      } catch (error) {
        console.error("Failed to load staff detail for prefill", error);
      }
    },
    [staffUrl]
  );

  const handleAssignClass = useCallback(
    (id, rowData) => openAssignModal(id, rowData, "class"),
    [openAssignModal]
  );

  const handleAssignRfid = useCallback(
    (id, rowData) => openAssignModal(id, rowData, "rfid"),
    [openAssignModal]
  );

  const handleAssignSubmit = async (values) => {
    setSuccessMsg("");
    setErrorMsg("");
    try {
      if (modalMode === "rfid") {
        await axios.put(`${baseURL}/api/staff/${selectedStaffId}`, {
          rfid: values.rfid,
        });
        setSuccessMsg("RFID assigned successfully!");
        setInitialValues((prev) => ({ ...prev, rfid: values.rfid }));
        return;
      }

      const payload = {
        classid: Number(values.classid),
        divisionid: Number(values.divisionid),
      };
      await axios.put(
        `${baseURL}/api/staff/assign-class-division/${selectedStaffId}`,
        payload
      );
      setSuccessMsg("Class and division assigned successfully!");
      setInitialValues((prev) => ({
        ...prev,
        classid: String(values.classid),
        divisionid: String(values.divisionid),
      }));
    } catch (error) {
      setErrorMsg(
        error.response?.data?.message ||
          error.message ||
          (modalMode === "rfid"
            ? "Failed to assign RFID"
            : "Failed to assign class and division")
      );
    }
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setSelectedStaffId(null);
    setSuccessMsg("");
    setErrorMsg("");
    setInitialValues({ classid: "", divisionid: "", rfid: "" });
  };

  return (
    <div className="container py-3">
      {showModal && (
        <GenericformModal
          show={showModal}
          cardTitle={
            modalMode === "rfid" ? "Assign RFID" : "Assign Class and Div"
          }
          cardIcon={
            modalMode === "rfid"
              ? "solar:card-bold-duotone"
              : "solar:link-circle-bold-duotone"
          }
          initialFields={modalFields}
          initialValues={initialValues}
          onSubmit={handleAssignSubmit}
          submitButtonText="Assign"
          successMsg={successMsg}
          errorMsg={errorMsg}
          setSuccessMsg={setSuccessMsg}
          setErrorMsg={setErrorMsg}
          onClose={handleCloseModal}
        />
      )}

      <GenericTableDataLayer
        url={staffUrl}
        columns={staffColumns}
        pageName="All Staff"
        onAssignClass={handleAssignClass}
        onAssignRfid={handleAssignRfid}
        onEdit={handleEdit}
      />
    </div>
  );
};

export default AllStaffPage;
