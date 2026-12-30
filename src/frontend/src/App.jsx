
import { BrowserRouter, Route, Routes } from "react-router-dom";
import axios from "axios";

import RedirectLogin from "./components/RedirectLogin";
import RedirectIfAuthenticated from "./components/RedirectIfAuthenticated";
import Login from "./pages/Login";
import { AuthProvider } from "./components/AuthContext";
import PrivateRoute from "./components/PrivateRoute";

import Layout from "./masterLayout/Layout";
import AdminLayout from "./masterLayout/AdminLayout";

import AdminDashboard from "./pages/admin/Dashboard";
import StudentDashboard from "./pages/student/Dashboard";

import FeedbackCategoryMaster from "./pages/admin/feedback/FeedbackCategoryMaster";
import FeedbackFormMaster from "./pages/admin/feedback/FeedbackFormMaster";
import FeedbackQuestionsMaster from "./pages/admin/feedback/FeedbackQuestionMaster";
import FeedbackQuestionAssignmentSetting from "./pages/admin/feedback/FeedbackQuestionAssignmentSetting";
import DownloadFeedbackReports from "./pages/admin/feedback/DownloadFeedbackReports";

import TeacherFeedbackList from "./pages/admin/feedback/TeacherFeedbackList";
import TeacherFeedbackInstructions from "./pages/admin/feedback/TeacherFeedbackInstructions";
import TeacherFeedbackStart from "./pages/admin/feedback/TeacherFeedbackStart";

import StudentFeedbackList from "./pages/student/feedback/StudentFeedbackList";
import StudentFeedbackInstructions from "./pages/student/feedback/StudentFeedbackInstructions";
import StudentFeedbackStart from "./pages/student/feedback/StudentFeedbackStart";

axios.defaults.baseURL = import.meta.env.VITE_BASE_URL;
axios.defaults.withCredentials = true;

function App() {
    return (
        <AuthProvider>
            <BrowserRouter>
                <Routes>
                    <Route
                        path="/MobileAppLogin/mobileForcefullyLogin"
                        element={<RedirectLogin />}
                    />

                    {/* Redirect authenticated users away from login */}
                    <Route element={<RedirectIfAuthenticated />}>
                        <Route path="/" element={<Login />} />
                        <Route path="/teacher-login" element={<Login />} />
                        <Route path="/login" element={<Login />} />
                        <Route path="/admin" element={<Login />} />
                        <Route path="/student-login" element={<Login />} />
                    </Route>

                    {/* Protected routes */}
                    <Route element={<PrivateRoute />}>
                        <Route element={<Layout />}>
                            <Route path="/student/dashboard" element={<StudentDashboard />} />
                            <Route path="/student/feedback" element={<StudentFeedbackList />} />
                            <Route path="/student/feedback/:formId/instructions" element={<StudentFeedbackInstructions />} />
                            <Route path="/student/feedback/:formId/start/:assignmentId" element={<StudentFeedbackStart />} />
                        </Route>

                        <Route element={<AdminLayout />}>
                            <Route path="/admin/dashboard" element={<AdminDashboard />} />
                            <Route path="/admin/feedback/categories" element={<FeedbackCategoryMaster />} />
                            <Route path="/admin/feedback/forms" element={<FeedbackFormMaster />} />
                            <Route path="/admin/feedback/questions" element={<FeedbackQuestionsMaster />} />
                            <Route path="/admin/feedback/assignment-settings" element={<FeedbackQuestionAssignmentSetting />} />

                            <Route path="/admin/feedback/download-reports" element={<DownloadFeedbackReports />} />

                            <Route path="/admin/teacher-feedback/list" element={<TeacherFeedbackList />} />
                            <Route path="/admin/teacher-feedback/:formId/instructions" element={<TeacherFeedbackInstructions />} />
                            <Route path="/admin/teacher-feedback/:formId/start/:assignmentId" element={<TeacherFeedbackStart />} />
                            
                        </Route>
                    </Route>

                    <Route path="*" element={<h5>404 Not Found</h5>} />

                </Routes>
            </BrowserRouter>
        </AuthProvider>
    );
}

export default App;