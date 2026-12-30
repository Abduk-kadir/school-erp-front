import axios from "axios";
const API_URL = "/api/common";

export const getClasses = () => axios.get(`${API_URL}/classes`, { withCredentials: true });
export const getTerms = () => axios.get(`${API_URL}/terms`, { withCredentials: true });
export const getDivisions = () => axios.get(`${API_URL}/divisions`, { withCredentials: true });
export const getSubjects = () => axios.get(`${API_URL}/subjects`, { withCredentials: true });
export const getChaptersList = () => axios.get(`${API_URL}/subjects`, { withCredentials: true });

export const getBatch = () => axios.get(`${API_URL}/get-batch-list`, { withCredentials: true });

export const getTeachers = async () => {
    try {
        const response = await axios.get(`${API_URL}/teachers`, {
            withCredentials: true,
        });

        return response;
    } catch (error) {
        console.error("GET TEACHERS FAILED", {
            url: error.config?.url,
            status: error.response?.status,
            response: error.response?.data,
            cookies: document.cookie,
        });

        throw error;
    }
};

    