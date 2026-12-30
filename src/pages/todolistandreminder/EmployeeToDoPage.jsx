import { useCallback, useRef, useState } from "react";
import { Formik, Form, Field, ErrorMessage } from "formik";
import * as Yup from "yup";
import { Icon } from "@iconify/react/dist/iconify.js";
import axios from "axios";
import baseURL from "../../utils/baseUrl";
import TodoDataTable from "./TodoDataTable";
import "../../assets/css/mastercom.css";

const TODO_API = `${baseURL}/api/admin/EmployeeTodo`;

const authHeaders = () => {
  const token = localStorage.getItem("token");
  return {
    Accept: "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
};

const pad = (n) => String(n).padStart(2, "0");

const getDateTimeParts = (value) => {
  if (!value) return { date: "", time: "" };
  if (typeof value === "string") {
    const match = value.match(/^(\d{4}-\d{2}-\d{2})[T ](\d{2}:\d{2})/);
    if (match) return { date: match[1], time: match[2] };
  }
  const date = new Date(
    typeof value === "string" && /^\d{4}-\d{2}-\d{2} /.test(value)
      ? value.replace(" ", "T")
      : value
  );
  if (Number.isNaN(date.getTime())) return { date: "", time: "" };
  return {
    date: `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`,
    time: `${pad(date.getHours())}:${pad(date.getMinutes())}`,
  };
};

const emptyValues = { message: "", date: "", time: "" };

const validationSchema = Yup.object({
  message: Yup.string().trim().required("Please enter task"),
  date: Yup.string().required("Please select date"),
  time: Yup.string().required("Please select time"),
});

const EmployeeToDoPage = () => {
  const [editingId, setEditingId] = useState(null);
  const [initialValues, setInitialValues] = useState(emptyValues);
  const [formKey, setFormKey] = useState(0);
  const [reloadKey, setReloadKey] = useState(0);
  const [successMsg, setSuccessMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const formRef = useRef(null);

  const openForm = useCallback((todo = null) => {
    setEditingId(todo?.id ?? null);
    setInitialValues(
      todo ? { message: todo.message || "", ...getDateTimeParts(todo.datetime) } : emptyValues
    );
    setFormKey((key) => key + 1);
  }, []);

  const refresh = useCallback(() => {
    setReloadKey((key) => key + 1);
  }, []);

  const handleEdit = useCallback(
    (todo) => {
      setSuccessMsg("");
      setErrorMsg("");
      openForm(todo);
      formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    },
    [openForm]
  );

  const handleDelete = useCallback(
    async (todo) => {
      if (!window.confirm("Are you sure you want to delete this task?")) return;
      setSuccessMsg("");
      setErrorMsg("");
      try {
        const res = await axios.delete(`${TODO_API}/${todo.id}`, { headers: authHeaders() });
        if (res.data?.success === false) {
          throw new Error(res.data.message || "Unable to delete ToDo");
        }
        setSuccessMsg(res.data?.message || "ToDo deleted successfully.");
        if (String(editingId) === String(todo.id)) openForm();
        refresh();
      } catch (error) {
        setErrorMsg(error.response?.data?.message || error.message || "Unable to delete ToDo");
      }
      formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    },
    [editingId, openForm, refresh]
  );

  const handleSubmit = async (values, { setSubmitting }) => {
    setSuccessMsg("");
    setErrorMsg("");
    const payload = {
      message: values.message.trim(),
      datetime: `${values.date}T${values.time}`,
    };
    try {
      const res = editingId
        ? await axios.put(`${TODO_API}/${editingId}`, payload, { headers: authHeaders() })
        : await axios.post(`${TODO_API}/`, payload, { headers: authHeaders() });
      if (res.data?.success === false) {
        throw new Error(res.data.message || "Unable to save ToDo");
      }
      setSuccessMsg(
        res.data?.message || (editingId ? "ToDo updated successfully." : "ToDo saved successfully.")
      );
      openForm();
      refresh();
    } catch (error) {
      setErrorMsg(error.response?.data?.message || error.message || "Unable to save ToDo");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="d-flex flex-column gap-4">
      <div className="chfi-wrapper" ref={formRef}>
        <div className="chfi-card">
          <div className="card-header">
            <div className="header-row">
              <span className="header-icon">
                <Icon icon="solar:bell-bing-bold-duotone" width="24" />
              </span>
              <div>
                <h5 className="card-title">{editingId ? "Edit ToDo" : "Add ToDo"}</h5>
              </div>
            </div>
          </div>

          <div className="card-body">
            {successMsg && (
              <div className="alert alert-success alert-dismissible fade show" role="alert">
                {successMsg}
                <button type="button" className="btn-close" onClick={() => setSuccessMsg("")} />
              </div>
            )}
            {errorMsg && (
              <div className="alert alert-danger alert-dismissible fade show" role="alert">
                {errorMsg}
                <button type="button" className="btn-close" onClick={() => setErrorMsg("")} />
              </div>
            )}

            <div className="form-area">
              <Formik
                key={formKey}
                initialValues={initialValues}
                validationSchema={validationSchema}
                onSubmit={handleSubmit}
              >
                {({ isSubmitting }) => (
                  <Form className="chfi-root dynamic-form">
                    <div className="field-row">
                      <label htmlFor="todo_message" className="form-label">
                        <span className="label-dot" />
                        Task
                        <span className="text-danger"> *</span>
                      </label>
                      <Field
                        as="textarea"
                        id="todo_message"
                        name="message"
                        rows={3}
                        placeholder="Enter your task..."
                        className="form-control"
                      />
                      <ErrorMessage name="message" component="div" className="text-danger field-error" />
                    </div>

                    <div className="field-row">
                      <label htmlFor="todo_date" className="form-label">
                        <span className="label-dot" />
                        Date
                        <span className="text-danger"> *</span>
                      </label>
                      <div className="icon-field">
                        <span className="icon">
                          <Icon icon="solar:calendar-mark-bold-duotone" width="18" />
                        </span>
                        <Field id="todo_date" type="date" name="date" className="form-control" />
                      </div>
                      <ErrorMessage name="date" component="div" className="text-danger field-error" />
                    </div>

                    <div className="field-row">
                      <label htmlFor="todo_time" className="form-label">
                        <span className="label-dot" />
                        Time
                        <span className="text-danger"> *</span>
                      </label>
                      <div className="icon-field">
                        <span className="icon">
                          <Icon icon="solar:clock-circle-bold-duotone" width="18" />
                        </span>
                        <Field id="todo_time" type="time" name="time" className="form-control" />
                      </div>
                      <ErrorMessage name="time" component="div" className="text-danger field-error" />
                    </div>

                    <div className="actions">
                      <button
                        type="button"
                        className="btn btn-reset"
                        disabled={isSubmitting}
                        onClick={() => {
                          setSuccessMsg("");
                          setErrorMsg("");
                          openForm();
                        }}
                      >
                        <Icon icon="solar:restart-bold-duotone" width="16" />
                        {editingId ? "Cancel" : "Reset"}
                      </button>
                      <button type="submit" className="btn btn-submit" disabled={isSubmitting}>
                        {isSubmitting ? (
                          <>
                            <Icon icon="line-md:loading-loop" width="16" />
                            Submitting...
                          </>
                        ) : (
                          <>
                            <Icon icon="solar:check-circle-bold-duotone" width="18" />
                            {editingId ? "Update ToDo" : "Save ToDo"}
                          </>
                        )}
                      </button>
                    </div>
                  </Form>
                )}
              </Formik>
            </div>
          </div>
        </div>
      </div>

      <TodoDataTable onEdit={handleEdit} onDelete={handleDelete} reloadKey={reloadKey} />
    </div>
  );
};

export default EmployeeToDoPage;
