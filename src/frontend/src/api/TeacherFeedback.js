
import axios from "axios";

const API_BASE_URL =
    import.meta.env.VITE_API_BASE_URL ||
    "http://localhost:5000/api";

const api = axios.create({
    baseURL: API_BASE_URL,
    withCredentials: true,
    headers: {
        Accept: "application/json"
    }
});

export const getTeacherFeedbackList = async () => {
    const response = await api.get("/admin/get-teacher-feedback");
    return response.data;
};


const endpoint = (formId, assignmentId) => `/admin/teacher-feedback/${formId}/assignment/${assignmentId}`;
export const getFeedbackAttempt = (formId, assignmentId) => api.get(endpoint(formId, assignmentId));
export const startFeedbackAttempt = (formId, assignmentId) => api.post(`${endpoint(formId, assignmentId)}/start`);
export const saveFeedbackDraft = (formId, assignmentId, answers) => api.put(`${endpoint(formId, assignmentId)}/draft`, { answers });
export const submitFeedback = (formId, assignmentId, answers) => api.post(`${endpoint(formId, assignmentId)}/submit`, { answers });
export const autoSubmitFeedback = (formId, assignmentId, answers) => api.post(`${endpoint(formId, assignmentId)}/auto-submit`, { answers });
export const getFeedbackStatus = (formId, assignmentId) => api.get(`${endpoint(formId, assignmentId)}/status`);

export default api;
