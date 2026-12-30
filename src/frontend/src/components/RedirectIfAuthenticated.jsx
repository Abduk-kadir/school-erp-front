
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useContext } from "react";
import { AuthContext } from "./AuthContext";

const RedirectIfAuthenticated = () => {
    const { user, data, checking } = useContext(AuthContext);
    const location = useLocation();

    if (checking) {
        return <div>Checking session...</div>;
    }
    
    if (user) {
        const userType = data.type || data.user?.type;

        if (userType === "teacher") {
            return <Navigate to="/admin/dashboard" replace />;
        }

        if (userType === "student") {
            return <Navigate to="/student/dashboard" replace />;
        }
    }

    return <Outlet />;
};

export default RedirectIfAuthenticated;