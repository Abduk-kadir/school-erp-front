/* eslint-disable react/prop-types */
import { useCallback, useEffect, useRef, useState } from "react";
import { Formik, Form, Field, ErrorMessage } from "formik";
import * as Yup from "yup";
import { Icon } from "@iconify/react/dist/iconify.js";
import axios from "axios";
import baseURL from "../../utils/baseUrl";

const authHeaders = () => {
  const token = localStorage.getItem("token");
  return token ? { Authorization: `Bearer ${token}` } : {};
};

const emptyValues = {
  fullname: "",
  company_name: "",
  mobile_no: "",
  email_id: "",
  address: "",
  photo: "",
};

const validationSchema = Yup.object({
  fullname: Yup.string().trim().required("Please enter the full name."),
  mobile_no: Yup.string()
    .trim()
    .required("Please enter the mobile number.")
    .min(10, "Mobile number must contain at least 10 characters."),
  email_id: Yup.string().trim().email("Please enter a valid email address."),
});

const fields = [
  {
    name: "fullname",
    label: "Full Name",
    type: "text",
    placeholder: "Enter full name",
    maxLength: 150,
    icon: "solar:user-bold-duotone",
    required: true,
  },
  {
    name: "company_name",
    label: "Company Name",
    type: "text",
    placeholder: "Enter company name",
    maxLength: 150,
    icon: "solar:buildings-bold-duotone",
  },
  {
    name: "mobile_no",
    label: "Mobile Number",
    type: "tel",
    placeholder: "Enter mobile number",
    maxLength: 20,
    icon: "solar:phone-bold-duotone",
    required: true,
  },
  {
    name: "email_id",
    label: "Email",
    type: "email",
    placeholder: "Enter email address",
    maxLength: 150,
    icon: "solar:letter-bold-duotone",
  },
];

const toFormValues = (visitor) =>
  visitor
    ? Object.fromEntries(
        Object.keys(emptyValues).map((key) => [key, String(visitor[key] ?? "")])
      )
    : emptyValues;

const resolvePhotoUrl = (path) => {
  if (!path) return "";
  if (/^(https?:|blob:|data:)/.test(path)) return path;
  return `${baseURL}${path.startsWith("/") ? "" : "/"}${path}`;
};

const VisitorForm = ({ visitor = null, onSaved, onCancel, cancelLabel = "Reset" }) => {
  const [errorMsg, setErrorMsg] = useState("");
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState(
    resolvePhotoUrl(visitor?.photo_url)
  );
  const [showCamera, setShowCamera] = useState(false);

  const fileInputRef = useRef(null);
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const previewUrlRef = useRef("");

  const editingId = visitor?.id || 0;

  const setNewPhotoPreview = (url) => {
    if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
    previewUrlRef.current = url?.startsWith("blob:") ? url : "";
    setPhotoPreview(url || "");
  };

  const clearPhoto = () => {
    setPhotoFile(null);
    setNewPhotoPreview("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const stopCamera = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    setShowCamera(false);
  }, []);

  useEffect(() => {
    if (showCamera && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
      videoRef.current.play().catch(() => {});
    }
  }, [showCamera]);

  useEffect(
    () => () => {
      streamRef.current?.getTracks().forEach((track) => track.stop());
      if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
    },
    []
  );

  const handlePhotoChange = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setErrorMsg("Please select a valid image.");
      event.target.value = "";
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setErrorMsg("Photo size must be less than 5 MB.");
      event.target.value = "";
      return;
    }
    setErrorMsg("");
    setPhotoFile(file);
    setNewPhotoPreview(URL.createObjectURL(file));
  };

  const startCamera = async () => {
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error(
          "Camera is unavailable. Use HTTPS or localhost and check browser support."
        );
      }
      stopCamera();
      streamRef.current = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user" },
        audio: false,
      });
      setErrorMsg("");
      setShowCamera(true);
    } catch (error) {
      setErrorMsg(
        error.message || "Unable to access the camera. Please check permissions."
      );
    }
  };

  const capturePhoto = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth) {
      setErrorMsg("Camera is not ready yet.");
      return;
    }
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const context = canvas.getContext("2d");
    if (!context) {
      setErrorMsg("Unable to capture photo.");
      return;
    }
    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          setErrorMsg("Unable to capture photo.");
          return;
        }
        const file = new File([blob], `visitor-${Date.now()}.jpg`, {
          type: "image/jpeg",
        });
        setPhotoFile(file);
        setNewPhotoPreview(URL.createObjectURL(file));
        stopCamera();
      },
      "image/jpeg",
      0.9
    );
  };

  const handleSubmit = async (values, { resetForm, setSubmitting }) => {
    setErrorMsg("");
    const data = {
      ...values,
      fullname: values.fullname.trim(),
      company_name: values.company_name.trim(),
      mobile_no: values.mobile_no.trim(),
      email_id: values.email_id.trim(),
      address: values.address.trim(),
    };
    const formData = new FormData();
    Object.entries(data).forEach(([key, value]) => {
      formData.append(key, value ?? "");
    });
    if (photoFile instanceof File) {
      formData.append("photo", photoFile);
    }

    try {
      const config = { headers: { Accept: "application/json", ...authHeaders() } };
      const res = editingId
        ? await axios.put(
            `${baseURL}/api/admin/visitors/update/${editingId}`,
            formData,
            config
          )
        : await axios.post(`${baseURL}/api/admin/visitors/create`, formData, config);
      const response = res.data;
      if (response?.success !== true && response?.status !== true) {
        throw new Error(response?.message || "Unable to save visitor.");
      }
      stopCamera();
      clearPhoto();
      resetForm({ values: emptyValues });
      await onSaved?.(
        response,
        data,
        response.message ||
          (editingId
            ? "Visitor updated successfully."
            : "Visitor created successfully.")
      );
    } catch (error) {
      setErrorMsg(
        error.response?.data?.message || error.message || "Unable to save visitor."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      {errorMsg && (
        <div className="alert alert-danger alert-dismissible fade show" role="alert">
          {errorMsg}
          <button type="button" className="btn-close" onClick={() => setErrorMsg("")} />
        </div>
      )}
      <Formik
        initialValues={toFormValues(visitor)}
        validationSchema={validationSchema}
        onSubmit={handleSubmit}
      >
        {({ isSubmitting, resetForm }) => (
          <Form className="chfi-root dynamic-form">
            {fields.map((field) => (
              <div className="field-row" key={field.name}>
                <label htmlFor={`visitor_${field.name}`} className="form-label">
                  <span className="label-dot" />
                  {field.label}
                  {field.required && <span className="text-danger"> *</span>}
                </label>
                <div className="icon-field">
                  <span className="icon">
                    <Icon icon={field.icon} width="18" />
                  </span>
                  <Field
                    id={`visitor_${field.name}`}
                    type={field.type}
                    name={field.name}
                    maxLength={field.maxLength}
                    placeholder={field.placeholder}
                    className="form-control"
                  />
                </div>
                <ErrorMessage
                  name={field.name}
                  component="div"
                  className="text-danger field-error"
                />
              </div>
            ))}

            <div className="field-row">
              <label htmlFor="visitor_address" className="form-label">
                <span className="label-dot" />
                Address
              </label>
              <Field
                as="textarea"
                id="visitor_address"
                name="address"
                rows={3}
                placeholder="Enter address"
                className="form-control"
              />
            </div>

            <div className="field-row">
              <label className="form-label">
                <span className="label-dot" />
                Visitor Photo
              </label>
              <div>
                <div className="d-flex flex-wrap align-items-center gap-3">
                  {photoPreview ? (
                    <img
                      src={photoPreview}
                      alt="Visitor preview"
                      className="rounded-circle border"
                      style={{ width: 72, height: 72, objectFit: "cover" }}
                    />
                  ) : (
                    <div
                      className="rounded-circle bg-light border d-flex align-items-center justify-content-center text-secondary"
                      style={{ width: 72, height: 72 }}
                    >
                      <Icon icon="solar:user-bold-duotone" width="32" />
                    </div>
                  )}
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    className="d-none"
                    onChange={handlePhotoChange}
                  />
                  <div className="d-flex flex-wrap gap-2">
                    <button
                      type="button"
                      className="btn btn-reset"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={isSubmitting}
                    >
                      <Icon icon="solar:upload-bold-duotone" width="16" />
                      Browse
                    </button>
                    <button
                      type="button"
                      className="btn btn-reset"
                      onClick={startCamera}
                      disabled={isSubmitting}
                    >
                      <Icon icon="solar:camera-bold-duotone" width="16" />
                      Camera
                    </button>
                    {photoPreview && (
                      <button
                        type="button"
                        className="btn-icon btn-icon-remove"
                        title="Remove photo"
                        onClick={clearPhoto}
                        disabled={isSubmitting}
                      >
                        <Icon icon="solar:trash-bin-trash-bold-duotone" width="18" />
                      </button>
                    )}
                  </div>
                </div>
                {showCamera && (
                  <div className="mt-2">
                    <video
                      ref={videoRef}
                      autoPlay
                      playsInline
                      muted
                      className="w-100 rounded border"
                      style={{ maxHeight: 280, objectFit: "contain" }}
                    />
                    <div className="d-flex flex-wrap gap-2 mt-2">
                      <button type="button" className="btn btn-submit" onClick={capturePhoto}>
                        <Icon icon="solar:camera-bold-duotone" width="16" />
                        Capture
                      </button>
                      <button type="button" className="btn btn-reset" onClick={stopCamera}>
                        Cancel Camera
                      </button>
                    </div>
                  </div>
                )}
                <small className="text-secondary d-block mt-1">
                  JPG, PNG or other supported image formats. Maximum 5 MB.
                </small>
              </div>
            </div>

            <div className="actions">
              <button
                type="button"
                className="btn btn-reset"
                disabled={isSubmitting}
                onClick={() => {
                  stopCamera();
                  clearPhoto();
                  setErrorMsg("");
                  resetForm({ values: emptyValues });
                  onCancel?.();
                }}
              >
                <Icon icon="solar:restart-bold-duotone" width="16" />
                {cancelLabel}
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
                    {editingId ? "Update" : "Save"}
                  </>
                )}
              </button>
            </div>
          </Form>
        )}
      </Formik>
    </>
  );
};

export default VisitorForm;
