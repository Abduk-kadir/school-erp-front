
import axios from "axios";

const API_BASE_URL =
    import.meta.env.VITE_API_BASE_URL ||
    "http://localhost:5000/api/admin";

const api = axios.create({
    baseURL: API_BASE_URL,
    withCredentials: true,
    headers: {
        Accept: "application/json"
    }
});
// Fetch feedback categories with server-side parameters
export const getFeedbackCategories = async (params = {}) => {
    const response = await api.get("/feedback/categories", {
        params
    });
    return response.data;
};
// Add feedback category
export const addFeedbackCategory = async (category) => {
    const response = await api.post("/feedback/categories", category);
    return response.data;
};
// Update feedback category
export const updateFeedbackCategory = async (id, category) => {
    const response = await api.put(
        `/feedback/categories/${id}`,
        category
    );
    return response.data;
};
// Delete feedback category
export const deleteFeedbackCategory = async (id) => {
    const response = await api.delete(
        `/feedback/categories/${id}`
    );
    return response.data;
};

//Add Feedback Form Master
export const getFeedbackForms = async (params = {}) => {
    const response = await api.get("/feedback/forms", { params });
    return response.data;
};

export const addFeedbackForm = async (payload) => {
    const response = await api.post("/feedback/forms", payload);
    return response.data;
};

export const updateFeedbackForm = async (id, payload) => {
    const response = await api.put(`/feedback/forms/${id}`, payload);
    return response.data;
};

export const deleteFeedbackForm = async (id) => {
    const response = await api.delete(`/feedback/forms/${id}`);
    return response.data;
};

//Question Master
export const getFeedbackQuestions = async (params = {}) => {
    const response = await api.get("/feedback/questions", { params });
    return response.data;
};

export const addFeedbackQuestion = async (payload) => {
    const response = await api.post("/feedback/questions", payload);
    return response.data;
};

export const updateFeedbackQuestion = async (id, payload) => {
    const response = await api.put(`/feedback/questions/${id}`, payload);
    return response.data;
};

export const deleteFeedbackQuestion = async (id) => {
    const response = await api.delete(`/feedback/questions/${id}`);
    return response.data;
};