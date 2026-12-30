
import axios from "axios";

const API_BASE_URL =
    import.meta.env.VITE_API_BASE_URL ||
    "http://localhost:5000/api/admin";

const api = axios.create({
    baseURL: API_BASE_URL,
    withCredentials: true,
    headers: {
        Accept: "application/json",
        "Content-Type": "application/json",

    },
});

// Debug requests and session-related responses
api.interceptors.request.use(
    (config) => {
        config.headers = config.headers || {};

        const token = localStorage.getItem("token");

        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }

        const academicYearId =
            localStorage.getItem("academic_year_id") ||
            localStorage.getItem("academicYearId");

        if (academicYearId) {
            config.headers["X-Academic-Year-Id"] =
                academicYearId;

            config.params = {
                ...(config.params || {}),
                academic_year_id:
                    config.params?.academic_year_id ??
                    academicYearId,
            };
        }

        return config;
    },
    (error) => Promise.reject(error)
);

api.interceptors.response.use(
    (response) => response,
    (error) => {
        console.error("[API ERROR]", {
            url: error.config?.url,
            status: error.response?.status,
            data: error.response?.data,
            message: error.message,
        });

        return Promise.reject(error);
    }
);

// Question assignments
export const getQuestionAssignments = (params = {}) => {
    return api.get("/feedback/question-assignments", {
        params,
    });
};
export const addQuestionAssignment = (payload) =>
    api.post("/feedback/question-assignments", payload)
        .then((res) => res.data);

export const updateQuestionAssignment = (id, payload) =>
    api.put(`/feedback/question-assignments/${id}`, payload)
        .then((res) => res.data);

export const deleteQuestionAssignment = (id) =>
    api.delete(`/feedback/question-assignments/${id}`)
        .then((res) => res.data);

const FEEDBACK_URL = "/feedback";

// Feedback forms
export const getFeedbackForms = (params = {}) =>
    api.get(`${FEEDBACK_URL}/forms/dropdown`, { params })
        .then((res) => res.data);

// Categories
export const getFeedbackCategories = (params = {}) =>
    api.get(`${FEEDBACK_URL}/categories/dropdown`, { params })
        .then((res) => res.data);

// Questions
export const getFeedbackQuestions = ({
    category_ids = [],
    search = "",
} = {}) =>
    api.get(`${FEEDBACK_URL}/questions/dropdown`, {
        params: {
            category_ids: category_ids.join(","),
            search,
        },
    }).then((res) => res.data);

// Teachers
export const getFeedbackTeachersDropdown = (params = {}) =>
    api.get(`${FEEDBACK_URL}/teachers/dropdown`, { params })
        .then((res) => res.data);

export default api;
