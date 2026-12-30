
import { createContext, useEffect, useState } from "react";
import axios from "axios";

export const AuthContext = createContext();

const api = axios.create({
    baseURL: import.meta.env.VITE_API_BASE_URL || "",
    withCredentials: true,
    headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
    },
});

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [data, setData] = useState(null);
    const [checking, setChecking] = useState(true);

    useEffect(() => {
        let active = true;

        const checkSession = async () => {
            try {
                const res = await api.get("/api/auth/check");

                if (!active) return;
                if (res.data.status === "ok" && res.data.user) {
                    const loggedInUser = res.data.user;

                    setUser(loggedInUser);
                    setData(res.data);
                    const academicYearId =
                        loggedInUser?.academic_year_id ||
                        loggedInUser?.user?.academic_year_id ||
                        null;

                    if (academicYearId) {
                        localStorage.setItem(
                            "academic_year_id",
                            String(academicYearId)
                        );
                    } else {
                        localStorage.removeItem("academic_year_id");
                    }
                } else {
                    setUser(null);
                    setData(null);
                    localStorage.removeItem("academic_year_id");
                    localStorage.removeItem("academicYearId");
                }
            } catch (error) {
                if (!active) return;

                setUser(null);
                setData(null);

                localStorage.removeItem("academic_year_id");
                localStorage.removeItem("academicYearId");
            } finally {
                if (active) {
                    setChecking(false);
                }
            }
        };

        checkSession();

        return () => {
            active = false;
        };
    }, []);

    return (
        <AuthContext.Provider value={{ user, setUser, data, setData, checking }}>
            {checking ? null : children}
        </AuthContext.Provider>
    );
};