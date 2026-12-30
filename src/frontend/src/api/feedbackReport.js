import axios from "axios";

const API_BASE_URL =
    import.meta.env.VITE_API_BASE_URL ||
    "http://localhost:5000/api/admin";

const api = axios.create({
    baseURL: API_BASE_URL,
    withCredentials: true,
    headers: {
        Accept: "application/json",
    },
});

export const downloadFeedbackReport = (payload, format = "pdf") =>
    api.get("/feedback/download-reports", {
        params: { ...payload, format: "pdf" },
        responseType: "blob",
        withCredentials: true,
    });

export const downloadStudentFeedbackReport = (payload, format = "pdf") =>
    api.get("/feedback/download-student-reports", {
        params: { ...payload, format: "pdf" },
        responseType: "blob",
        withCredentials: true,
    });

export const downloadGraphicalFeedbackReport = (payload, format = "pdf") =>
    api.get("/feedback/download-graphical-reports", {
        params: { ...payload, format: "pdf" },
        responseType: "blob",
        withCredentials: true,
    });