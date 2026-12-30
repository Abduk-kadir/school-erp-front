import axios from "axios";

const API_BASE_URL =
    import.meta.env.VITE_API_BASE_URL ||
    "http://localhost:5000/api/admin";

const api = axios.create({
    baseURL: API_BASE_URL,
    withCredentials: true,
    headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
    },
});

api.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem("token");
        const academicYearId =
            localStorage.getItem("academic_year_id") ||
            localStorage.getItem("academicYearId");

        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }

        if (academicYearId) {
            config.headers["X-Academic-Year-Id"] =
                academicYearId;
        }

        return config;
    },
    (error) => Promise.reject(error)
);

export default api;